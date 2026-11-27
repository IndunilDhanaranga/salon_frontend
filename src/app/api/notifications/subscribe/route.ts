import { NextRequest, NextResponse } from "next/server";
import { createHmac, randomBytes } from "node:crypto";
import {
  addPushSubscription,
  removePushSubscription,
  getPushSubscriptions,
} from "@/lib/server/notification-store";
import { isSameOrigin } from "@/lib/server/proxy-policy";
import {
  canSendPlatformPush,
  readNotificationSession,
} from "@/lib/server/notification-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET: Return current subscription count (admin info) */
export async function GET(req: NextRequest) {
  const session = await readNotificationSession(req);
  if (!session || !canSendPlatformPush(session)) {
    return NextResponse.json({ error: "Access denied." }, { status: 403 });
  }
  const subs = await getPushSubscriptions();
  return NextResponse.json({ count: subs.length });
}

/** POST: Register or remove a Web Push subscription */
export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) {
    return NextResponse.json({ error: "Access denied." }, { status: 403 });
  }
  try {
    const body = await req.json();
    const { subscription, deviceId, action, renewalToken } = body as {
      subscription?: object;
      deviceId?: string;
      action?: "subscribe" | "unsubscribe" | "resubscribe";
      renewalToken?: string;
    };
    if (
      typeof deviceId !== "string" ||
      !deviceId ||
      deviceId.length > 191 ||
      (action !== "unsubscribe" &&
        (!subscription || typeof subscription !== "object"))
    ) {
      return NextResponse.json(
        { error: "subscription and deviceId are required" },
        { status: 400 },
      );
    }

    const existing = (await getPushSubscriptions()).find(
      (item) => item.deviceId === deviceId,
    );
    // Renewals keep the identity from the foreground subscription even after sign-out.
    const session =
      action === "resubscribe" ? null : await readNotificationSession(req);
    const hasRenewalToken = Boolean(
      existing?.renewalToken && existing.renewalToken === renewalToken,
    );
    if (
      existing?.recipient &&
      !hasRenewalToken &&
      (!session ||
        (action === "unsubscribe" &&
          session.user.id !== existing.recipient.userId))
    ) {
      return NextResponse.json({ error: "Access denied." }, { status: 403 });
    }
    if (action === "unsubscribe") {
      await removePushSubscription(deviceId);
      return NextResponse.json({ success: true, action: "unsubscribed" });
    }

    const recipient = session
      ? {
          userId: session.user.id,
          platformAdmin: session.user.is_platform_admin,
        }
      : existing?.recipient;
    const secret =
      process.env.NOTIFICATION_STORE_TOKEN || process.env.VAPID_PRIVATE_KEY;
    const token = !recipient
      ? undefined
      : existing?.recipient?.userId === recipient.userId &&
          existing.renewalToken
        ? existing.renewalToken
        : secret
          ? createHmac("sha256", secret)
              .update(
                JSON.stringify(["push-renewal", deviceId, recipient.userId]),
              )
              .digest("hex")
          : randomBytes(32).toString("hex");

    await addPushSubscription(deviceId, subscription!, {
      recipient,
      renewalToken: token,
    });
    return NextResponse.json({
      success: true,
      action: action === "resubscribe" ? "resubscribed" : "subscribed",
      renewalToken: token,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to process subscription" },
      { status: 500 },
    );
  }
}
