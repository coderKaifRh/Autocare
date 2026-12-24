import { prisma } from "./prisma";

export async function addJobLineItem(params: {
  jobCardId: string;
  type: "PART" | "LABOR";
  partId?: string | null;
  description: string;
  quantity: number;
  unitPrice: number;
}) {
  const { jobCardId, type, partId, description, quantity, unitPrice } = params;

  return prisma.$transaction(async (tx) => {
    const job = await tx.jobCard.findUnique({ where: { id: jobCardId } });
    if (!job) throw new Error("Job card not found");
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
      if (!part) throw new Error("Selected part not found");
      const deductQty = Math.ceil(quantity);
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

    return tx.jobLineItem.create({
      data: {
        jobCardId,
        type,
        partId: type === "PART" && partId ? partId : null,
        description: description.trim().slice(0, 250),
        quantity,
        unitPrice,
        totalPrice: +(quantity * unitPrice).toFixed(2),
        approved: true,
        deductedFromStock,
      },
      include: { part: true },
    });
  });
}

export async function removeJobLineItem(jobCardId: string, itemId: string) {
  return prisma.$transaction(async (tx) => {
    const job = await tx.jobCard.findUnique({ where: { id: jobCardId } });
    if (!job) throw new Error("Job card not found");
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
    if (!item) throw new Error("Line item not found");

    if (item.deductedFromStock && item.partId) {
      await tx.part.update({
        where: { id: item.partId },
        data: { quantityInStock: { increment: Math.ceil(item.quantity) } },
      });
    }

    await tx.jobLineItem.delete({ where: { id: itemId } });
  });
}

export async function restoreJobPartsOnCancel(jobCardId: string) {
  return prisma.$transaction(async (tx) => {
    const items = await tx.jobLineItem.findMany({
      where: { jobCardId, deductedFromStock: true, partId: { not: null } },
    });
    for (const item of items) {
      if (item.partId) {
        await tx.part.update({
          where: { id: item.partId },
          data: { quantityInStock: { increment: Math.ceil(item.quantity) } },
        });
        await tx.jobLineItem.update({
          where: { id: item.id },
          data: { deductedFromStock: false },
        });
      }
    }
  });
}
