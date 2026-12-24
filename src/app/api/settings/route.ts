import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

export async function GET() {
  const { errorResponse } = await requireRole(["ADMIN", "ADVISOR", "MECHANIC"]);
  if (errorResponse) return errorResponse;

  const [settings, bays, staff] = await Promise.all([
    prisma.workshopSettings.findUnique({ where: { id: "default" } }),
    prisma.bay.findMany({ orderBy: { name: "asc" } }),
    prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        specialty: true,
        phone: true,
        active: true,
      },
      orderBy: { role: "asc" },
    }),
  ]);

  return NextResponse.json({
    settings,
    bays,
    staff,
    notificationMode: process.env.NOTIFICATION_MODE || "demo",
    hasTwilio: Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN),
    hasMetaWhatsapp: Boolean(process.env.WHATSAPP_CLOUD_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID),
  });
}

export async function PATCH(req: NextRequest) {
  const { errorResponse } = await requireRole(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();

    if (body.defaultTaxRate !== undefined) {
      const tax = Number(body.defaultTaxRate);
      if (!Number.isFinite(tax) || tax < 0 || tax > 100) {
        return NextResponse.json(
          { error: "Default tax rate must be between 0 and 100" },
          { status: 400 }
        );
      }
    }
    if (body.laborHourlyRate !== undefined) {
      const rate = Number(body.laborHourlyRate);
      if (!Number.isFinite(rate) || rate < 0) {
        return NextResponse.json(
          { error: "Labor hourly rate must be a non-negative number" },
          { status: 400 }
        );
      }
    }

    const settings = await prisma.workshopSettings.upsert({
      where: { id: "default" },
      update: {
        ...(body.shopName !== undefined ? { shopName: body.shopName.trim() } : {}),
        ...(body.shopPhone !== undefined ? { shopPhone: body.shopPhone.trim() } : {}),
        ...(body.shopAddress !== undefined ? { shopAddress: body.shopAddress.trim() } : {}),
        ...(body.currencySymbol !== undefined ? { currencySymbol: body.currencySymbol.trim() } : {}),
        ...(body.currencyCode !== undefined ? { currencyCode: body.currencyCode.trim() } : {}),
        ...(body.defaultTaxRate !== undefined ? { defaultTaxRate: Number(body.defaultTaxRate) } : {}),
        ...(body.laborHourlyRate !== undefined ? { laborHourlyRate: Number(body.laborHourlyRate) } : {}),
        ...(body.autoNotifyReady !== undefined ? { autoNotifyReady: Boolean(body.autoNotifyReady) } : {}),
      },
      create: {
        id: "default",
        shopName: body.shopName || "AutoCare Pro Service Center",
      },
    });

    return NextResponse.json({ settings });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update settings";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
