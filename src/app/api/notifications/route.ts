import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import {
  NotificationChannel,
  NotificationTemplate,
  sendCustomerNotification,
} from "@/lib/notifications";

const VALID_CHANNELS = new Set(["SMS", "WHATSAPP"]);
const VALID_TEMPLATES = new Set([
  "CAR_READY",
  "ESTIMATE_APPROVAL",
  "SERVICE_REMINDER",
  "CHECK_IN",
]);

export async function GET() {
  const { errorResponse } = await requireRole(["ADMIN", "ADVISOR"]);
  if (errorResponse) return errorResponse;

  const logs = await prisma.notificationLog.findMany({
    take: 50,
    orderBy: { createdAt: "desc" },
    include: {
      customer: { select: { id: true, name: true, phone: true } },
      jobCard: { select: { id: true, jobNumber: true } },
    },
  });

  return NextResponse.json({
    logs,
    mode: process.env.NOTIFICATION_MODE || "demo",
  });
}

export async function POST(req: NextRequest) {
  const { errorResponse } = await requireRole(["ADMIN", "ADVISOR"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const {
      customerId,
      jobCardId,
      vehicleLabel,
      channel = "WHATSAPP",
      templateType = "CAR_READY",
      customMessage,
    } = body;

    if (!customerId) {
      return NextResponse.json({ error: "customerId is required" }, { status: 400 });
    }
    if (!VALID_CHANNELS.has(channel)) {
      return NextResponse.json({ error: "Invalid notification channel" }, { status: 400 });
    }
    if (!VALID_TEMPLATES.has(templateType)) {
      return NextResponse.json({ error: "Invalid notification template" }, { status: 400 });
    }
    if (customMessage && String(customMessage).length > 1000) {
      return NextResponse.json(
        { error: "Custom message must be 1000 characters or fewer" },
        { status: 400 }
      );
    }

    const log = await sendCustomerNotification({
      customerId,
      jobCardId,
      vehicleLabel,
      channel: channel as NotificationChannel,
      templateType: templateType as NotificationTemplate,
      customMessage,
    });

    return NextResponse.json({ log }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Notification failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
