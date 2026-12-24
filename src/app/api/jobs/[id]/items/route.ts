import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { addJobLineItem, removeJobLineItem } from "@/lib/jobService";

const VALID_ITEM_TYPES = new Set(["PART", "LABOR"]);

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireRole(["ADMIN", "ADVISOR", "MECHANIC"]);
  if (errorResponse || !user) return errorResponse;

  const { id: jobCardId } = await context.params;
  const existingJob = await prisma.jobCard.findUnique({
    where: { id: jobCardId },
    select: { id: true, mechanicId: true },
  });
  if (!existingJob) {
    return NextResponse.json({ error: "Job card not found" }, { status: 404 });
  }
  if (user.role === "MECHANIC" && existingJob.mechanicId !== user.id) {
    return NextResponse.json(
      { error: "Forbidden: you can only modify items on jobs assigned to you" },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const { type, partId, description, quantity, unitPrice } = body;
    const qty = Number(quantity);
    let price = Number(unitPrice);
    if (
      !VALID_ITEM_TYPES.has(type) ||
      !description?.trim() ||
      !Number.isFinite(qty) ||
      qty <= 0 ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      return NextResponse.json(
        { error: "Valid type, description, positive quantity, and non-negative unit price are required" },
        { status: 400 }
      );
    }

    // Only ADMIN/ADVISOR may override unit prices; MECHANIC uses catalog/shop rates
    if (user.role === "MECHANIC") {
      if (type === "PART" && partId) {
        const part = await prisma.part.findUnique({
          where: { id: partId },
          select: { sellPrice: true },
        });
        if (!part) {
          return NextResponse.json({ error: "Selected part not found" }, { status: 404 });
        }
        price = part.sellPrice;
      } else {
        const settings = await prisma.workshopSettings.findUnique({
          where: { id: "default" },
          select: { laborHourlyRate: true },
        });
        price = settings?.laborHourlyRate ?? 85;
      }
    }

    const item = await addJobLineItem({
      jobCardId,
      type,
      partId,
      description,
      quantity: qty,
      unitPrice: price,
    });
    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to add line item";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireRole(["ADMIN", "ADVISOR", "MECHANIC"]);
  if (errorResponse || !user) return errorResponse;

  const { id: jobCardId } = await context.params;
  const existingJob = await prisma.jobCard.findUnique({
    where: { id: jobCardId },
    select: { id: true, mechanicId: true },
  });
  if (!existingJob) {
    return NextResponse.json({ error: "Job card not found" }, { status: 404 });
  }
  if (user.role === "MECHANIC" && existingJob.mechanicId !== user.id) {
    return NextResponse.json(
      { error: "Forbidden: you can only remove items from jobs assigned to you" },
      { status: 403 }
    );
  }

  const itemId = new URL(req.url).searchParams.get("itemId");
  if (!itemId) {
    return NextResponse.json({ error: "itemId is required" }, { status: 400 });
  }

  try {
    await removeJobLineItem(jobCardId, itemId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to remove item";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
