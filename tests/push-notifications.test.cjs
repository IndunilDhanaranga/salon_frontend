const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");

function loadSource(file, globals = {}) {
  const module = { exports: {} };
  vm.runInNewContext(
    ts.transpileModule(fs.readFileSync(file, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
    }).outputText,
    {
      module,
      exports: module.exports,
      Response,
      console,
      Uint8Array,
      ...globals,
    },
  );
  return module.exports;
}

test("subscription success requires server acknowledgement, and retries reuse the endpoint", async () => {
  let status = 500;
  let creates = 0;
  const calls = [];
  const subscription = {
    endpoint: "https://push.test/phone",
    keys: { auth: "a", p256dh: "p" },
  };
  const registration = {
    pushManager: {
      getSubscription: async () => subscription,
      subscribe: async () => {
        creates++;
        return subscription;
      },
    },
  };
  const storage = new Map([["salon_device_id", "phone"]]);
  const notification = { permission: "granted" };
  const cache = new Map();
  const { subscribeToWebPush } = loadSource("src/lib/device-registry.ts", {
    process: { env: { NEXT_PUBLIC_VAPID_PUBLIC_KEY: "public-key" } },
    window: {
      isSecureContext: true,
      PushManager: {},
      Notification: notification,
      caches: {},
    },
    Notification: notification,
    navigator: {
      serviceWorker: {
        register: async () => registration,
        ready: Promise.resolve(registration),
        addEventListener() {},
      },
      userAgent: "Android Chrome",
      maxTouchPoints: 1,
    },
    localStorage: {
      getItem: (key) => storage.get(key),
      setItem: (key, value) => storage.set(key, value),
    },
    caches: {
      open: async () => ({ put: async (key, value) => cache.set(key, value) }),
    },
    fetch: async (url, options) => {
      calls.push({ url, options });
      return Response.json({ renewalToken: "phone-renewal" }, { status });
    },
  });
  assert.equal(await subscribeToWebPush(), "pending");
  status = 200;
  assert.equal(await subscribeToWebPush(), "granted");
  assert.equal(creates, 0);
  assert.equal(JSON.parse(calls[0].options.body).deviceId, "phone");
  const context = await cache.get("/__salon-push-context").json();
  assert.equal(context.deviceId, "phone");
  assert.equal(context.renewalToken, "phone-renewal");
});

test("background renewal sends the saved device ID and retries failed synchronization", async () => {
  const handlers = {};
  const requests = [];
  const retries = [];
  let ok = false;
  const subscription = {
    toJSON: () => ({ endpoint: "https://push.test/renewed" }),
  };
  vm.runInNewContext(fs.readFileSync("public/sw.js", "utf8"), {
    self: {
      location: { origin: "https://salon.test" },
      addEventListener: (name, handler) => {
        handlers[name] = handler;
      },
      registration: {
        pushManager: { getSubscription: async () => subscription },
        sync: { register: async (tag) => retries.push(tag) },
      },
    },
    caches: {
      open: async () => ({
        match: async () =>
          Response.json({ deviceId: "phone", renewalToken: "phone-renewal" }),
      }),
    },
    fetch: async (url, options) => {
      requests.push(JSON.parse(options.body));
      return { ok };
    },
  });
  let completion;
  handlers.pushsubscriptionchange({
    waitUntil: (promise) => {
      completion = promise;
    },
  });
  await completion;
  assert.equal(requests[0].deviceId, "phone");
  assert.equal(requests[0].renewalToken, "phone-renewal");
  assert.equal(requests[0].subscription.endpoint, "https://push.test/renewed");
  assert.deepEqual(retries, ["salon-push-resubscribe"]);
  ok = true;
  handlers.sync({
    tag: "salon-push-resubscribe",
    waitUntil: (promise) => {
      completion = promise;
    },
  });
  await completion;
  assert.equal(requests.length, 2);
});

test("production storage fails explicitly without durable storage configuration", () => {
  const { useNotificationBackend } = loadSource(
    "src/lib/server/notification-backend.ts",
    {
      process: { env: { NODE_ENV: "production" } },
    },
  );
  assert.throws(useNotificationBackend, /NOTIFICATION_STORE_TOKEN/);
});

test("backend storage outages do not silently save subscriptions to a temporary file", async () => {
  const { notificationBackend } = loadSource(
    "src/lib/server/notification-backend.ts",
    {
      process: { env: { NOTIFICATION_STORE_TOKEN: "private-test-token" } },
      AbortSignal,
      fetch: async (_url, options) => {
        assert.equal(
          options.headers["X-Notification-Store-Token"],
          "private-test-token",
        );
        return { ok: false, status: 503 };
      },
    },
  );
  await assert.rejects(notificationBackend("subscriptions", "POST", {}), /503/);
});

test("business push selects only matching subscriptions and can restrict delivery to the owner", async () => {
  const subscription = (
    deviceId,
    userId,
    endpoint = deviceId,
    subscribedAt = "2026-11-24T12:00:00Z",
  ) => ({
    deviceId,
    subscription: { endpoint: `https://push.test/${endpoint}` },
    subscribedAt,
    recipient: userId ? { userId } : undefined,
  });
  const stored = [
    subscription("owner-phone", "owner"),
    subscription("owner-tablet", "owner"),
    subscription("staff-phone", "staff"),
    subscription("other-business", "other"),
    subscription("former-staff", "removed"),
    subscription("legacy", null),
    subscription("shared-old", "owner", "shared"),
    subscription("shared-new", "other", "shared", "2026-11-26T12:00:00Z"),
  ];
  const sent = [];
  const { getBroadcastSubscriptions, broadcastWebPush } = loadSource(
    "src/lib/server/notification-store.ts",
    {
      process: {
        cwd: () => ".",
        env: {
          NEXT_PUBLIC_VAPID_PUBLIC_KEY: "public",
          VAPID_PRIVATE_KEY: "private",
        },
      },
      require: (name) => {
        if (name === "./notification-backend")
          return {
            useNotificationBackend: () => true,
            notificationBackend: async () => stored.slice(),
          };
        if (name === "web-push")
          return {
            setVapidDetails() {},
            sendNotification: async ({ endpoint }) => sent.push(endpoint),
          };
        return require(name);
      },
    },
  );
  const all = await getBroadcastSubscriptions(["owner", "staff", "owner"]);
  assert.deepEqual(
    all.map((record) => record.deviceId),
    ["owner-phone", "owner-tablet", "staff-phone"],
  );
  const owners = await getBroadcastSubscriptions(["owner"]);
  const result = await broadcastWebPush(
    { id: "test", title: "Notice", body: "Owner notice" },
    owners,
  );
  assert.equal(result.sent, 2);
  assert.equal(result.failed, 0);
  assert.deepEqual(sent, [
    "https://push.test/owner-phone",
    "https://push.test/owner-tablet",
  ]);
});

test("notification route resolves owner on the server and scopes in-app history", async () => {
  const owner = { id: "owner", name: "Owner" };
  const staff = { id: "staff", name: "Staff" };
  const admin = {
    name: "Admin",
    email: "admin@salon.test",
    is_platform_admin: true,
    platform_permissions: ["platform.dashboard.view"],
  };
  const selected = { slug: "selected" };
  const other = { slug: "other" };
  const messages = [];
  const selectedUsers = [];
  let pushCount = 0;
  let backendAvailable = true;
  const { GET, POST } = loadSource(
    "src/app/api/notifications/broadcast/route.ts",
    {
      require: (name) => {
        if (name === "next/server") return { NextResponse: Response };
        if (name.endsWith("proxy-policy")) return { isSameOrigin: () => true };
        if (name.endsWith("notification-session"))
          return {
            readNotificationSession: async ({ session }) => session,
            readNotificationBusinesses: async () => ({
              tenants: [selected, other],
            }),
            canSendPlatformPush: ({ user }) => user.is_platform_admin === true,
          };
        if (name.endsWith("notification-backend"))
          return {
            getBusinessPushRecipients: async (slug, ownersOnly) => {
              if (!backendAvailable) throw new Error("Unavailable");
              if (slug === other.slug)
                return ownersOnly ? [] : [owner.id, staff.id];
              assert.equal(slug, selected.slug);
              return ownersOnly ? [owner.id] : [owner.id, staff.id];
            },
          };
        if (name.endsWith("notification-store"))
          return {
            getServerBroadcasts: async () => messages,
            getBroadcastSubscriptions: async (ids) => {
              selectedUsers.push(ids);
              return [];
            },
            addServerBroadcast: async (message) => {
              messages.push(message);
              return message;
            },
            broadcastWebPush: async () => {
              pushCount++;
              return { sent: 2, failed: 1 };
            },
          };
        return require(name);
      },
    },
  );
  const request = (user, tenant, body = {}, membership = tenant) => ({
    session: user ? { user, tenants: membership ? [membership] : [] } : null,
    nextUrl: new URL(
      `https://salon.test/api/notifications/broadcast?tenant=${tenant?.slug || ""}`,
    ),
    json: async () => body,
  });
  const payload = {
    title: "Notice",
    message: "Private",
    platformPush: true,
    tenantSlug: "selected",
    ownersOnly: true,
    ownerUserIds: [staff.id],
  };
  assert.equal((await POST(request(staff, selected, payload))).status, 403);
  assert.equal(
    (await POST(request(admin, null, { ...payload, tenantSlug: "missing" })))
      .status,
    404,
  );
  const response = await POST(request(admin, null, payload));
  assert.equal(response.status, 200);
  assert.deepEqual(Array.from(messages[0].ownerUserIds), [owner.id]);
  assert.deepEqual(Array.from(selectedUsers[0]), [owner.id]);
  assert.equal((await response.json()).webPushSent, 2);
  assert.equal((await GET(request(null, selected))).status, 401);
  assert.equal((await GET(request(staff, selected, {}, other))).status, 403);
  assert.equal(
    (await (await GET(request(staff, selected))).json()).broadcasts.length,
    0,
  );
  assert.equal(
    (await (await GET(request(staff, other))).json()).broadcasts.length,
    0,
  );
  assert.equal(
    (await (await GET(request(owner, selected))).json()).broadcasts.length,
    1,
  );

  await POST(
    request(admin, null, {
      ...payload,
      ownersOnly: false,
      message: "Everyone",
    }),
  );
  const { broadcasts } = await (await GET(request(staff, selected))).json();
  assert.deepEqual(Array.from(selectedUsers[1]), [owner.id, staff.id]);
  assert.deepEqual(
    broadcasts.map((message) => message.message),
    ["Everyone"],
  );

  const multi = {
    title: "Mixed notice",
    message: "Mixed audience",
    platformPush: true,
    targets: [
      { tenantSlug: selected.slug, ownersOnly: true },
      { tenantSlug: other.slug, ownersOnly: false },
    ],
  };
  assert.equal((await POST(request(staff, selected, multi))).status, 403);
  for (const targets of [
    [],
    [multi.targets[0], multi.targets[0]],
    [{ tenantSlug: selected.slug }],
  ]) {
    assert.equal(
      (await POST(request(admin, null, { ...multi, targets }))).status,
      400,
    );
  }
  assert.equal(
    (
      await POST(
        request(admin, null, {
          ...multi,
          targets: [
            multi.targets[0],
            { tenantSlug: "missing", ownersOnly: false },
          ],
        }),
      )
    ).status,
    404,
  );
  assert.equal(
    (
      await POST(
        request(admin, null, {
          ...multi,
          targets: [
            multi.targets[0],
            { ...multi.targets[1], ownersOnly: true },
          ],
        }),
      )
    ).status,
    422,
  );
  backendAvailable = false;
  assert.equal((await POST(request(admin, null, multi))).status, 500);
  assert.equal(messages.length, 2);
  assert.equal(selectedUsers.length, 2);
  assert.equal(pushCount, 2);

  backendAvailable = true;
  const batch = await POST(request(admin, null, multi));
  assert.equal(batch.status, 200);
  assert.equal(messages.length, 3);
  assert.equal(pushCount, 3);
  assert.deepEqual(Array.from(selectedUsers[2]), [
    owner.id,
    owner.id,
    staff.id,
  ]);
  const { broadcast } = await batch.json();
  assert.equal(broadcast.tenantTargets, undefined);

  const readBatch = async (user, tenant) => {
    const { broadcasts } = await (await GET(request(user, tenant))).json();
    return broadcasts.find((entry) => entry.id === broadcast.id);
  };
  assert.equal(await readBatch(staff, selected), undefined);
  assert.equal(await readBatch(owner, null), undefined);
  assert.equal((await readBatch(owner, selected)).tenantSlug, selected.slug);
  const staffNotice = await readBatch(staff, other);
  assert.equal(staffNotice.tenantSlug, other.slug);
  assert.equal(staffNotice.tenantTargets, undefined);
});

test("a signed-out worker can renew an attributed device only with its token", async () => {
  const records = new Map();
  const { POST } = loadSource("src/app/api/notifications/subscribe/route.ts", {
    process: { env: { NOTIFICATION_STORE_TOKEN: "test-secret" } },
    require: (name) => {
      if (name === "next/server") return { NextResponse: Response };
      if (name.endsWith("proxy-policy")) return { isSameOrigin: () => true };
      if (name.endsWith("notification-session"))
        return {
          readNotificationSession: async ({ session }) => session,
        };
      if (name.endsWith("notification-store"))
        return {
          getPushSubscriptions: async () => [...records.values()],
          addPushSubscription: async (deviceId, subscription, attribution) => {
            records.set(deviceId, { deviceId, subscription, ...attribution });
          },
        };
      return require(name);
    },
  });
  const request = (action, endpoint, session, renewalToken) => ({
    session,
    json: async () => ({
      deviceId: "phone",
      action,
      subscription: { endpoint },
      renewalToken,
      recipient: { userId: "forged" },
    }),
  });
  const session = {
    user: { id: "owner", email: "OWNER@salon.test", is_platform_admin: false },
    tenants: [{ slug: "first" }, { slug: "second" }],
  };
  const signup = await POST(
    request("subscribe", "https://push.test/first", session),
  );
  const { renewalToken } = await signup.json();
  assert.ok(renewalToken);
  assert.equal(records.get("phone").recipient.userId, "owner");
  assert.equal(
    (await POST(request("resubscribe", "https://push.test/untrusted"))).status,
    403,
  );
  assert.equal(
    (
      await POST(
        request("resubscribe", "https://push.test/second", null, renewalToken),
      )
    ).status,
    200,
  );
  assert.equal(records.get("phone").recipient.userId, "owner");
  assert.equal(
    records.get("phone").subscription.endpoint,
    "https://push.test/second",
  );
});
