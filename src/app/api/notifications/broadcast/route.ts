import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import {
  addServerBroadcast,
  broadcastWebPush,
  getBroadcastSubscriptions,
  getServerBroadcasts,
  type ServerBroadcastMessage,
} from "@/lib/server/notification-store";
import {
  canSendPlatformPush,
  readNotificationBusinesses,
  readNotificationSession,
} from "@/lib/server/notification-session";
import { isSameOrigin } from "@/lib/server/proxy-policy";
import { getBusinessPushRecipients } from "@/lib/server/notification-backend";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function errorResponse(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

export async function GET(req: NextRequest) {
  try {
    const session = await readNotificationSession(req);
    if (!session) return errorResponse("Please sign in to continue.", 401);
    const params = req.nextUrl.searchParams;
    const tenantSlug = params.get("tenant");
    if (
      tenantSlug &&
      !session.tenants.some((tenant) => tenant.slug === tenantSlug)
    ) {
      return errorResponse("Access denied.", 403);
    }
    const broadcasts = await getServerBroadcasts(
      params.get("since") || undefined,
    );
    const visible = broadcasts.filter((broadcast) => {
      if (broadcast.targetAudience === "platform_admin") {
        return !tenantSlug && session.user.is_platform_admin;
      }
      // Earlier subscription announcements recorded the business in targetAudience.
      const target =
        broadcast.tenantSlug ||
        (broadcast.category === "subscription" &&
        broadcast.targetAudience !== "all"
          ? broadcast.targetAudience
          : undefined);
      if (target) {
        return (
          tenantSlug === target &&
          (!broadcast.ownerUserIds ||
            broadcast.ownerUserIds.includes(session.user.id))
        );
      }
      // Earlier workspace notices have no business recorded and cannot be scoped.
      return !broadcast.id.startsWith("bcast-");
    });
    return NextResponse.json(
      {
        broadcasts: visible.map(
          ({ ownerUserIds: _ownerUserIds, ...message }) => message,
        ),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return errorResponse("Could not load notifications.", 502);
  }
}

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return errorResponse("Access denied.", 403);
  try {
    const body = (await req.json().catch(() => null)) as
      | (Partial<ServerBroadcastMessage> & {
          type?: string;
          platformPush?: boolean;
          ownersOnly?: boolean;
        })
      | null;
    if (
      typeof body?.title !== "string" ||
      !body.title.trim() ||
      typeof body.message !== "string" ||
      !body.message.trim()
    ) {
      return errorResponse("Title and message are required.", 400);
    }
    if (
      (body.tenantSlug !== undefined &&
        (typeof body.tenantSlug !== "string" ||
          !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(body.tenantSlug))) ||
      (body.ownersOnly !== undefined && typeof body.ownersOnly !== "boolean") ||
      (body.ownersOnly && !body.tenantSlug)
    ) {
      return errorResponse("Select a valid business and recipient group.", 400);
    }

    const session = await readNotificationSession(req);
    if (!session) return errorResponse("Please sign in to continue.", 401);

    const platformPush =
      body.platformPush === true || body.type === "PLATFORM_PUSH";
    const platformRenewal =
      session.user.is_platform_admin &&
      body.category === "subscription" &&
      session.user.platform_permissions?.includes(
        "platform.subscriptions.manage",
      );
    let tenantSlug = body.tenantSlug;
    let targetAudience = "all";
    if (platformPush || platformRenewal) {
      if (platformPush && !canSendPlatformPush(session))
        return errorResponse("Access denied.", 403);
      if (tenantSlug || platformRenewal || body.ownersOnly) {
        const dashboard = await readNotificationBusinesses(req);
        const target = tenantSlug ?? body.targetAudience;
        const business = dashboard?.tenants.find(
          (tenant) => tenant.slug === target || tenant.id === target,
        );
        if (!business)
          return errorResponse("Business not found or unavailable.", 404);
        tenantSlug = business.slug;
      }
    } else {
      if (body.ownersOnly) return errorResponse("Access denied.", 403);
      if (
        body.category === "renewal_submitted" &&
        body.targetAudience === "platform_admin"
      ) {
        if (!session.tenants.some((tenant) => tenant.slug === tenantSlug)) {
          return errorResponse("Access denied.", 403);
        }
        targetAudience = "platform_admin";
        tenantSlug = undefined;
      } else {
        tenantSlug ??=
          session.tenants.length === 1 ? session.tenants[0].slug : undefined;
        if (!session.tenants.some((tenant) => tenant.slug === tenantSlug)) {
          return errorResponse("Select one of your businesses.", 403);
        }
      }
    }

    const userIds = tenantSlug
      ? await getBusinessPushRecipients(tenantSlug, body.ownersOnly === true)
      : undefined;
    if (body.ownersOnly && !userIds?.length) {
      return errorResponse("This business has no owner account.", 422);
    }
    const broadcast: ServerBroadcastMessage = {
      id:
        !platformPush &&
        typeof body.id === "string" &&
        /^bcast-[\w-]{1,100}$/.test(body.id)
          ? body.id
          : `push-${randomUUID()}`,
      title: body.title.trim(),
      message: body.message.trim(),
      priority: body.priority === "urgent" ? "urgent" : "normal",
      category: typeof body.category === "string" ? body.category : "system",
      targetAudience,
      tenantSlug,
      ownerUserIds: body.ownersOnly ? userIds : undefined,
      targetView:
        typeof body.targetView === "string" ? body.targetView : undefined,
      sentBy: session.user.name,
      sentAt: new Date().toISOString(),
    };

    const subscriptions = await getBroadcastSubscriptions(
      userIds,
      targetAudience === "platform_admin",
    );
    const saved = await addServerBroadcast(broadcast);

    const { sent, failed } = await broadcastWebPush(
      {
        id: saved.id,
        title: saved.title,
        body: saved.message,
        icon: "/icon.svg",
        url: "/",
        tag: `salon-broadcast-${saved.id}`,
        priority: saved.priority,
        targetView: saved.targetView,
      },
      subscriptions,
    );
    const { ownerUserIds: _ownerUserIds, ...result } = saved;

    return NextResponse.json({
      success: true,
      broadcast: result,
      deliveredTo: sent,
      webPushSent: sent,
      webPushFailed: failed,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to broadcast notification." },
      { status: 500 },
    );
  }
}
