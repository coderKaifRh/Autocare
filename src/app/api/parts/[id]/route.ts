import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireRole(["ADMIN", "ADVISOR"]);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  try {
    const body = await req.json();

    if (body.restockDelta !== undefined) {
      const delta = Math.round(Number(body.restockDelta));
      if (isNaN(delta) || !Number.isFinite(delta)) {
        return NextResponse.json({ error: "Invalid restock amount" }, { status: 400 });
      }
      const existing = await prisma.part.findUnique({ where: { id } });
      if (!existing) {
        return NextResponse.json({ error: "Part not found" }, { status: 404 });
      }
      if (existing.quantityInStock + delta < 0) {
        return NextResponse.json(
          { error: "Stock quantity cannot become negative" },
          { status: 400 }
        );
      }
      const part = await prisma.part.update({
        where: { id },
        data: { quantityInStock: existing.quantityInStock + delta },
      });
      return NextResponse.json({ part });
    }

    const part = await prisma.part.update({
      where: { id },
      data: {
        ...(body.name !== undefined ? { name: body.name.trim() } : {}),
        ...(body.category !== undefined ? { category: body.category.trim() } : {}),
        ...(body.brand !== undefined ? { brand: body.brand?.trim() || null } : {}),
        ...(body.quantityInStock !== undefined
          ? { quantityInStock: Math.max(0, Number(body.quantityInStock)) }
          : {}),
        ...(body.minStockLevel !== undefined
          ? { minStockLevel: Math.max(0, Number(body.minStockLevel)) }
          : {}),
        ...(body.costPrice !== undefined
          ? { costPrice: Math.max(0, Number(body.costPrice)) }
          : {}),
        ...(body.sellPrice !== undefined
          ? { sellPrice: Math.max(0, Number(body.sellPrice)) }
          : {}),
        ...(body.locationBin !== undefined ? { locationBin: body.locationBin?.trim() || null } : {}),
        ...(body.supplierName !== undefined ? { supplierName: body.supplierName?.trim() || null } : {}),
      },
    });

    return NextResponse.json({ part });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update part";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
