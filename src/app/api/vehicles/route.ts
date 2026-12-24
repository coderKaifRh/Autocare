import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const { errorResponse } = await requireRole(["ADMIN", "ADVISOR"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const {
      customerId,
      plateNumber,
      vin,
      make,
      model,
      year,
      color,
      mileage,
      fuelType,
    } = body;

    if (!customerId || !plateNumber?.trim() || !make?.trim() || !model?.trim()) {
      return NextResponse.json(
        { error: "Customer, plate number, make, and model are required" },
        { status: 400 }
      );
    }

    const vehicle = await prisma.vehicle.create({
      data: {
        customerId,
        plateNumber: plateNumber.trim().toUpperCase(),
        vin: vin?.trim() || null,
        make: make.trim(),
        model: model.trim(),
        year: Number(year) || new Date().getFullYear(),
        color: color?.trim() || null,
        mileage: Number(mileage) || 0,
        fuelType: fuelType || "Petrol",
      },
    });

    return NextResponse.json({ vehicle }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to add vehicle";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
