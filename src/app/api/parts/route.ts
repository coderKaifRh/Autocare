import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const { errorResponse } = await requireRole(["ADMIN", "ADVISOR", "MECHANIC"]);
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim();
  const lowOnly = searchParams.get("lowOnly") === "true";

  const parts = await prisma.part.findMany({
    where: q
      ? {
          OR: [
            { sku: { contains: q } },
            { name: { contains: q } },
            { category: { contains: q } },
            { brand: { contains: q } },
          ],
        }
      : undefined,
    orderBy: [{ quantityInStock: "asc" }, { name: "asc" }],
  });

  const filtered = lowOnly
    ? parts.filter((p) => p.quantityInStock <= p.minStockLevel)
    : parts;

  return NextResponse.json({ parts: filtered });
}

export async function POST(req: NextRequest) {
  const { errorResponse } = await requireRole(["ADMIN", "ADVISOR"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const {
      sku,
      name,
      category,
      brand,
      quantityInStock,
      minStockLevel,
      costPrice,
      sellPrice,
      locationBin,
      supplierName,
    } = body;

    if (!sku?.trim() || !name?.trim() || !category?.trim()) {
      return NextResponse.json(
        { error: "SKU, name, and category are required" },
        { status: 400 }
      );
    }

    const qty = Number(quantityInStock ?? 0);
    const minQty = Number(minStockLevel ?? 5);
    const cost = Number(costPrice ?? 0);
    const sell = Number(sellPrice ?? 0);
    if (
      !Number.isFinite(qty) ||
      !Number.isFinite(minQty) ||
      !Number.isFinite(cost) ||
      !Number.isFinite(sell) ||
      qty < 0 ||
      minQty < 0 ||
      cost < 0 ||
      sell < 0
    ) {
      return NextResponse.json(
        { error: "Stock quantities and prices must be finite non-negative numbers" },
        { status: 400 }
      );
    }

    const part = await prisma.part.create({
      data: {
        sku: sku.trim().toUpperCase(),
        name: name.trim(),
        category: category.trim(),
        brand: brand?.trim() || null,
        quantityInStock: Math.floor(qty),
        minStockLevel: Math.floor(minQty),
        costPrice: cost,
        sellPrice: sell,
        locationBin: locationBin?.trim() || null,
        supplierName: supplierName?.trim() || null,
      },
    });

    return NextResponse.json({ part }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create part";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
