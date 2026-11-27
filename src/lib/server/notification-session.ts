import type { NextRequest } from "next/server";
import type { PlatformDashboard, Session } from "../types";
import { COOKIE_NAME } from "./proxy-response";

async function readNotificationApi<T>(request: NextRequest, resource: string) {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const base = (
    process.env.LARAVEL_API_URL || "http://127.0.0.1:8000/api/v1"
  ).replace(/\/+$/, "");
  const response = await fetch(`${base}/${resource}`, {
    headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (response.status === 401 || response.status === 403) return null;
  if (!response.ok) throw new Error("Could not verify notification access.");
  return (await response.json()) as T;
}

export function readNotificationSession(request: NextRequest) {
  return readNotificationApi<Session>(request, "me");
}

export function readNotificationBusinesses(request: NextRequest) {
  return readNotificationApi<PlatformDashboard>(request, "admin/dashboard");
}

export function canSendPlatformPush(session: Session) {
  return (
    session.user.is_platform_admin &&
    session.user.platform_permissions?.includes("platform.dashboard.view")
  );
}
