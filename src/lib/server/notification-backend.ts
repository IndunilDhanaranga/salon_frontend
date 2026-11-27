type Collection = "devices" | "broadcasts" | "subscriptions" | "recipients";

export function useNotificationBackend(): boolean {
  if (process.env.NOTIFICATION_STORE_TOKEN) return true;
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "NOTIFICATION_STORE_TOKEN is required for durable notification storage",
    );
  }
  return false;
}

/** Server-only transport. Never fall back to an ephemeral file on API failure. */
export async function notificationBackend<T>(
  collection: Collection,
  method = "GET",
  body?: object,
  query?: URLSearchParams,
): Promise<T> {
  const base = (
    process.env.LARAVEL_API_URL || "http://127.0.0.1:8000/api/v1"
  ).replace(/\/+$/, "");
  const response = await fetch(
    `${base}/internal/notification-store/${collection}${query ? `?${query}` : ""}`,
    {
      method,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "X-Notification-Store-Token":
          process.env.NOTIFICATION_STORE_TOKEN || "",
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    },
  );
  if (!response.ok) {
    throw new Error(
      `Notification database request failed (${response.status})`,
    );
  }
  return (await response.json()).data as T;
}

export async function getBusinessPushRecipients(
  tenant: string,
  ownersOnly: boolean,
) {
  const query = new URLSearchParams({
    tenant,
    owners_only: ownersOnly ? "1" : "0",
  });
  const users = await notificationBackend<unknown>(
    "recipients",
    "GET",
    undefined,
    query,
  );
  if (!Array.isArray(users) || !users.every((id) => typeof id === "string")) {
    throw new Error("Invalid business push recipients.");
  }
  return users as string[];
}
