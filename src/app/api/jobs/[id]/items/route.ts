import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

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
    select: { id: true, mechanicId: true, status: true, paymentStatus: true },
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
    const price = Number(unitPrice);
    if (
      !VALID_ITEM_TYPES.has(type) ||
      !description?.trim() ||
      !Number.isFinite(qty) ||
      qty <= 0 ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      return NextResponse.json(
        {
          error:
            "Valid type (PART or LABOR), description, finite positive quantity, and non-negative unit price are required",
        },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const job = await tx.jobCard.findUnique({ where: { id: jobCardId } });
      if (!job) {
        throw new Error("Job card not found");
      }
      if (
        job.status === "COMPLETED" ||
        job.status === "CANCELLED" ||
        job.paymentStatus === "PAID"
      ) {
        throw new Error(
          "Cannot modify line items on a completed, cancelled, or paid job card"
        );
      }

      let deductedFromStock = false;

      if (type === "PART" && partId) {
        const part = await tx.part.findUnique({ where: { id: partId } });
        if (!part) {
          throw new Error("Selected part not found");
        }
        const deductQty = Math.ceil(qty);
        if (part.quantityInStock < deductQty) {
          throw new Error(
            `Insufficient stock for ${part.name} (Available: ${part.quantityInStock})`
          );
        }
        await tx.part.update({
          where: { id: partId },
          data: { quantityInStock: { decrement: deductQty } },
        });
        deductedFromStock = true;
      }

      const item = await tx.jobLineItem.create({
        data: {
          jobCardId,
          type,
          partId: type === "PART" && partId ? partId : null,
          description: description.trim().slice(0, 250),
          quantity: qty,
          unitPrice: price,
          totalPrice: +(qty * price).toFixed(2),
          approved: true,
          deductedFromStock,
        },
        include: { part: true },
      });

      return item;
    });

    return NextResponse.json({ item: result }, { status: 201 });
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
  const { searchParams } = new URL(req.url);
  const itemId = searchParams.get("itemId");

  if (!itemId) {
    return NextResponse.json({ error: "itemId is required" }, { status: 400 });
  }

  try {
    await prisma.$transaction(async (tx) => {
      const job = await tx.jobCard.findUnique({ where: { id: jobCardId } });
      if (!job) {
        throw new Error("Job card not found");
      }
      if (
        job.status === "COMPLETED" ||
        job.status === "CANCELLED" ||
        job.paymentStatus === "PAID"
      ) {
        throw new Error(
          "Cannot remove line items from a completed, cancelled, or paid job card"
        );
      }

      const item = await tx.jobLineItem.findFirst({
        where: { id: itemId, jobCardId },
      });
      if (!item) {
        throw new Error("Line item not found");
      }

      if (item.deductedFromStock && item.partId) {
        await tx.part.update({
          where: { id: item.partId },
          data: { quantityInStock: { increment: Math.ceil(item.quantity) } },
        });
      }

      await tx.jobLineItem.delete({ where: { id: itemId } });
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to remove item";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
