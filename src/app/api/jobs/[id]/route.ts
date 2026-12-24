import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { calculateJobTotals } from "@/lib/calculations";
import { sendCustomerNotification } from "@/lib/notifications";

const VALID_STATUSES = new Set([
  "CHECKED_IN",
  "DIAGNOSING",
  "AWAITING_APPROVAL",
  "IN_PROGRESS",
  "READY",
  "COMPLETED",
  "CANCELLED",
]);
const VALID_PRIORITIES = new Set(["NORMAL", "URGENT"]);
const VALID_PAYMENT_STATUSES = new Set(["UNPAID", "PARTIAL", "PAID"]);
const VALID_PAYMENT_METHODS = new Set(["CASH", "CARD", "TRANSFER", "OTHER"]);

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireRole(["ADMIN", "ADVISOR", "MECHANIC"]);
  if (errorResponse || !user) return errorResponse;

  const { id } = await context.params;
  const job = await prisma.jobCard.findUnique({
    where: { id },
    include: {
      customer: true,
      vehicle: true,
      mechanic: { select: { id: true, name: true, specialty: true } },
      bay: true,
      lineItems: {
        include: { part: true },
        orderBy: { createdAt: "asc" },
      },
      notifications: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!job) {
    return NextResponse.json({ error: "Job card not found" }, { status: 404 });
  }
  if (user.role === "MECHANIC" && job.mechanicId !== user.id) {
    return NextResponse.json(
      { error: "Forbidden: you can only view jobs assigned to you" },
      { status: 403 }
    );
  }

  return NextResponse.json({
    job: {
      ...job,
      totals: calculateJobTotals(job.lineItems, job.taxRate, job.discountAmount),
    },
  });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireRole(["ADMIN", "ADVISOR", "MECHANIC"]);
  if (errorResponse || !user) return errorResponse;

  const { id } = await context.params;
  try {
    const body = await req.json();

    const isBillingOrAdminEdit =
      body.discountAmount !== undefined ||
      body.taxRate !== undefined ||
      body.paymentStatus !== undefined ||
      body.paidAmount !== undefined ||
      body.paymentMethod !== undefined;

    if (isBillingOrAdminEdit && !["ADMIN", "ADVISOR"].includes(user.role)) {
      return NextResponse.json(
        { error: "Forbidden: only Admin or Advisor can modify billing or payments" },
        { status: 403 }
      );
    }

    if (body.status !== undefined && !VALID_STATUSES.has(body.status)) {
      return NextResponse.json({ error: "Invalid job status" }, { status: 400 });
    }
    if (body.priority !== undefined && !VALID_PRIORITIES.has(body.priority)) {
      return NextResponse.json({ error: "Invalid priority" }, { status: 400 });
    }
    if (
      body.paymentStatus !== undefined &&
      !VALID_PAYMENT_STATUSES.has(body.paymentStatus)
    ) {
      return NextResponse.json({ error: "Invalid payment status" }, { status: 400 });
    }
    if (
      body.paymentMethod !== undefined &&
      body.paymentMethod !== null &&
      !VALID_PAYMENT_METHODS.has(body.paymentMethod)
    ) {
      return NextResponse.json({ error: "Invalid payment method" }, { status: 400 });
    }

    const existing = await prisma.jobCard.findUnique({
      where: { id },
      include: { customer: true, vehicle: true, lineItems: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Job card not found" }, { status: 404 });
    }
    if (user.role === "MECHANIC" && existing.mechanicId !== user.id) {
      return NextResponse.json(
        { error: "Forbidden: you can only update jobs assigned to you" },
        { status: 403 }
      );
    }

    if (body.bayId && body.bayId !== existing.bayId) {
      const occupiedJob = await prisma.jobCard.findFirst({
        where: {
          bayId: body.bayId,
          id: { not: id },
          status: { in: ["CHECKED_IN", "DIAGNOSING", "AWAITING_APPROVAL", "IN_PROGRESS"] },
        },
        select: { jobNumber: true },
      });
      if (occupiedJob) {
        return NextResponse.json(
          { error: `Selected service bay is currently occupied by ${occupiedJob.jobNumber}` },
          { status: 400 }
        );
      }
    }

    const updateData: Record<string, unknown> = {};
    if (body.status !== undefined) updateData.status = body.status;
    if (body.priority !== undefined) updateData.priority = body.priority;
    if (body.mechanicId !== undefined) updateData.mechanicId = body.mechanicId || null;
    if (body.bayId !== undefined) updateData.bayId = body.bayId || null;
    if (body.diagnosisNotes !== undefined) {
      updateData.diagnosisNotes = String(body.diagnosisNotes).slice(0, 4000);
    }
    if (body.actualHours !== undefined) {
      updateData.actualHours = Math.max(0, Number(body.actualHours) || 0);
    }
    if (body.discountAmount !== undefined) {
      updateData.discountAmount = Math.max(0, Number(body.discountAmount) || 0);
    }
    if (body.taxRate !== undefined) {
      updateData.taxRate = Math.min(100, Math.max(0, Number(body.taxRate) || 0));
    }
    if (body.paymentStatus !== undefined) updateData.paymentStatus = body.paymentStatus;
    if (body.paidAmount !== undefined) {
      updateData.paidAmount = Math.max(0, Number(body.paidAmount) || 0);
    }
    if (body.paymentMethod !== undefined) updateData.paymentMethod = body.paymentMethod;

    if (body.status === "COMPLETED" && !existing.completedAt) {
      updateData.completedAt = new Date();
    }

    // Restore deducted parts stock if job is cancelled
    if (body.status === "CANCELLED" && existing.status !== "CANCELLED") {
      await prisma.$transaction(async (tx) => {
        for (const item of existing.lineItems) {
          if (item.deductedFromStock && item.partId) {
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

    const updated = await prisma.jobCard.update({
      where: { id },
      data: updateData,
      include: {
        customer: true,
        vehicle: true,
        mechanic: { select: { id: true, name: true, specialty: true } },
        bay: true,
        lineItems: { include: { part: true }, orderBy: { createdAt: "asc" } },
        notifications: { orderBy: { createdAt: "desc" } },
      },
    });

    // Update vehicle next service recommendation when job is completed
    if (body.nextServiceDate || body.nextServiceMileage) {
      await prisma.vehicle.update({
        where: { id: existing.vehicleId },
        data: {
          ...(body.nextServiceDate ? { nextServiceDate: new Date(body.nextServiceDate) } : {}),
          ...(body.nextServiceMileage ? { nextServiceMileage: Number(body.nextServiceMileage) } : {}),
        },
      });
    }

    // Auto-notify customer when status transitions to READY
    let autoNotification = null;
    if (
      body.status === "READY" &&
      existing.status !== "READY" &&
      !existing.readyNotifiedAt
    ) {
      const settings = await prisma.workshopSettings.findUnique({
        where: { id: "default" },
      });
      if (settings?.autoNotifyReady !== false) {
        const channel = existing.customer.whatsappOptIn ? "WHATSAPP" : "SMS";
        autoNotification = await sendCustomerNotification({
          customerId: existing.customerId,
          jobCardId: existing.id,
          channel,
          templateType: "CAR_READY",
        });
      }
    }

    return NextResponse.json({
      job: {
        ...updated,
        totals: calculateJobTotals(updated.lineItems, updated.taxRate, updated.discountAmount),
      },
      autoNotification,
    });
  } catch (err) {
    console.error("Update job error:", err);
    return NextResponse.json({ error: "Failed to update job card" }, { status: 500 });
  }
}
