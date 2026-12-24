import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const { user, errorResponse } = await requireRole(["ADMIN", "ADVISOR", "MECHANIC"]);
  if (errorResponse || !user) return errorResponse;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim();

  const searchFilter = q
    ? {
        OR: [
          { name: { contains: q } },
          { phone: { contains: q } },
          { email: { contains: q } },
          { vehicles: { some: { plateNumber: { contains: q } } } },
        ],
      }
    : {};

  const mechanicScope =
    user.role === "MECHANIC"
      ? { jobCards: { some: { mechanicId: user.id } } }
      : {};

  const customers = await prisma.customer.findMany({
    where: {
      ...searchFilter,
      ...mechanicScope,
    },
    include: {
      vehicles: {
        orderBy: { createdAt: "desc" },
      },
      jobCards: {
        where: user.role === "MECHANIC" ? { mechanicId: user.id } : undefined,
        orderBy: { checkedInAt: "desc" },
        take: 10,
        include: {
          vehicle: { select: { plateNumber: true, make: true, model: true } },
          lineItems: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ customers });
}

export async function POST(req: NextRequest) {
  const { errorResponse } = await requireRole(["ADMIN", "ADVISOR"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const {
      name,
      phone,
      email,
      address,
      whatsappOptIn = true,
      smsOptIn = true,
      vehicle,
    } = body;

    if (!name?.trim() || !phone?.trim()) {
      return NextResponse.json(
        { error: "Customer name and phone are required" },
        { status: 400 }
      );
    }

    const phoneDigits = String(phone).replace(/[^\d]/g, "");
    if (phoneDigits.length < 7 || phoneDigits.length > 15) {
      return NextResponse.json(
        { error: "Please enter a valid phone number (7–15 digits)" },
        { status: 400 }
      );
    }

    const customer = await prisma.customer.create({
      data: {
        name: name.trim(),
        phone: phone.trim(),
        email: email?.trim() || null,
        address: address?.trim() || null,
        whatsappOptIn: Boolean(whatsappOptIn),
        smsOptIn: Boolean(smsOptIn),
        ...(vehicle && vehicle.plateNumber?.trim()
          ? {
              vehicles: {
                create: {
                  plateNumber: vehicle.plateNumber.trim().toUpperCase(),
                  vin: vehicle.vin?.trim() || null,
                  make: vehicle.make?.trim() || "Unknown",
                  model: vehicle.model?.trim() || "Unknown",
                  year: Number(vehicle.year) || new Date().getFullYear(),
                  color: vehicle.color?.trim() || null,
                  mileage: Number(vehicle.mileage) || 0,
                  fuelType: vehicle.fuelType || "Petrol",
                },
              },
            }
          : {}),
      },
      include: { vehicles: true },
    });

    return NextResponse.json({ customer }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create customer";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
