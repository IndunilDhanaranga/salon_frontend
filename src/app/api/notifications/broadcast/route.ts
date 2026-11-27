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

type BusinessTarget = { tenantSlug: string; ownersOnly: boolean };

function isTenantSlug(value: unknown): value is string {
  return typeof value === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

function isBusinessTarget(value: unknown): value is BusinessTarget {
  return (
    !!value &&
    typeof value === "object" &&
    "tenantSlug" in value &&
    isTenantSlug(value.tenantSlug) &&
    "ownersOnly" in value &&
    typeof value.ownersOnly === "boolean"
  );
}

function errorResponse(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

function publicBroadcast(
  broadcast: ServerBroadcastMessage,
  tenantSlug = broadcast.tenantSlug,
) {
  const {
    ownerUserIds: _ownerUserIds,
    tenantTargets: _tenantTargets,
    ...message
  } = broadcast;
  return { ...message, tenantSlug };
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
      if (broadcast.tenantTargets) {
        return broadcast.tenantTargets.some(
          (target) =>
            target.tenantSlug === tenantSlug &&
            (!target.ownerUserIds ||
              target.ownerUserIds.includes(session.user.id)),
        );
      }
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
        broadcasts: visible.map((broadcast) =>
          publicBroadcast(
            broadcast,
            broadcast.tenantTargets
              ? (tenantSlug ?? undefined)
              : broadcast.tenantSlug,
          ),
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
          targets?: unknown;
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
      (body.tenantSlug !== undefined && !isTenantSlug(body.tenantSlug)) ||
      (body.ownersOnly !== undefined && typeof body.ownersOnly !== "boolean") ||
      (body.ownersOnly && !body.tenantSlug)
    ) {
      return errorResponse("Select a valid business and recipient group.", 400);
    }
    let targets: BusinessTarget[] | undefined;
    if (body.targets !== undefined) {
      if (
        !Array.isArray(body.targets) ||
        !body.targets.length ||
        !body.targets.every(isBusinessTarget) ||
        new Set(body.targets.map((target) => target.tenantSlug)).size !==
          body.targets.length ||
        body.tenantSlug !== undefined ||
        body.ownersOnly !== undefined
      ) {
        return errorResponse("Select one recipient group per business.", 400);
      }
      targets = body.targets;
    }

    const session = await readNotificationSession(req);
    if (!session) return errorResponse("Please sign in to continue.", 401);

    const platformPush =
      body.platformPush === true || body.type === "PLATFORM_PUSH";
    if (targets && !platformPush) return errorResponse("Access denied.", 403);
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
      if (targets || tenantSlug || platformRenewal) {
        const dashboard = await readNotificationBusinesses(req);
        const businesses = dashboard?.tenants ?? [];
        if (targets) {
          const allowed = new Set(businesses.map((business) => business.slug));
          if (targets.some((target) => !allowed.has(target.tenantSlug))) {
            return errorResponse(
              "A selected business is no longer available.",
              404,
            );
          }
        } else {
          const target = tenantSlug ?? body.targetAudience;
          const business = businesses.find(
            (tenant) => tenant.slug === target || tenant.id === target,
          );
          if (!business)
            return errorResponse("Business not found or unavailable.", 404);
          tenantSlug = business.slug;
        }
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

    const selected =
      targets ??
      (tenantSlug
        ? [{ tenantSlug, ownersOnly: body.ownersOnly === true }]
        : []);
    const resolved = await Promise.all(
      selected.map(async (target) => ({
        ...target,
        userIds: await getBusinessPushRecipients(
          target.tenantSlug,
          target.ownersOnly,
        ),
      })),
    );
    const missingOwner = resolved.find(
      (target) => target.ownersOnly && !target.userIds.length,
    );
    if (missingOwner) {
      return errorResponse(
        `No owner account was found for ${missingOwner.tenantSlug}.`,
        422,
      );
    }
    const userIds = selected.length
      ? resolved.flatMap((target) => target.userIds)
      : undefined;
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
      tenantTargets: targets
        ? resolved.map((target) => ({
            tenantSlug: target.tenantSlug,
            ownerUserIds: target.ownersOnly ? target.userIds : undefined,
          }))
        : undefined,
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
    return NextResponse.json({
      success: true,
      broadcast: publicBroadcast(saved),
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
