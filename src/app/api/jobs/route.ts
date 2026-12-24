import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { calculateJobTotals } from "@/lib/calculations";
import { sendCustomerNotification } from "@/lib/notifications";

export async function GET(req: NextRequest) {
  const { user, errorResponse } = await requireRole(["ADMIN", "ADVISOR", "MECHANIC"]);
  if (errorResponse || !user) return errorResponse;

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const q = searchParams.get("q")?.trim();
  const mechanicIdParam = searchParams.get("mechanicId");
  const effectiveMechanicId =
    user.role === "MECHANIC" ? user.id : mechanicIdParam || undefined;

  const jobs = await prisma.jobCard.findMany({
    where: {
      ...(status && status !== "ALL" ? { status } : {}),
      ...(effectiveMechanicId ? { mechanicId: effectiveMechanicId } : {}),
      ...(q
        ? {
            OR: [
              { jobNumber: { contains: q } },
              { complaint: { contains: q } },
              { customer: { name: { contains: q } } },
              { customer: { phone: { contains: q } } },
              { vehicle: { plateNumber: { contains: q } } },
              { vehicle: { make: { contains: q } } },
              { vehicle: { model: { contains: q } } },
            ],
          }
        : {}),
    },
    include: {
      customer: true,
      vehicle: true,
      mechanic: { select: { id: true, name: true, specialty: true } },
      bay: true,
      lineItems: true,
    },
    orderBy: { checkedInAt: "desc" },
  });

  return NextResponse.json({
    jobs: jobs.map((j) => ({
      ...j,
      totals: calculateJobTotals(j.lineItems, j.taxRate, j.discountAmount),
    })),
  });
}

export async function POST(req: NextRequest) {
  const { errorResponse } = await requireRole(["ADMIN", "ADVISOR"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const {
      customerId,
      vehicleId,
      mechanicId,
      bayId,
      priority,
      complaint,
      odometerIn,
      estimatedHours,
      sendCheckInAlert,
    } = body;

    if (!customerId || !vehicleId || !complaint?.trim()) {
      return NextResponse.json(
        { error: "Customer, vehicle, and complaint are required" },
        { status: 400 }
      );
    }

    const settings = await prisma.workshopSettings.findUnique({
      where: { id: "default" },
    });

    if (bayId) {
      const occupiedJob = await prisma.jobCard.findFirst({
        where: {
          bayId,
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

    const allJobNumbers = await prisma.jobCard.findMany({
      select: { jobNumber: true },
    });
    const maxNum = allJobNumbers.reduce((max, j) => {
      const n = parseInt(j.jobNumber.replace(/\D/g, ""), 10);
      return Number.isFinite(n) && n > max ? n : max;
    }, 1000);
    const jobNumber = `JC-${maxNum + 1}`;

    const job = await prisma.jobCard.create({
      data: {
        jobNumber,
        customerId,
        vehicleId,
        mechanicId: mechanicId || null,
        bayId: bayId || null,
        priority: priority === "URGENT" ? "URGENT" : "NORMAL",
        complaint: complaint.trim(),
        odometerIn: Number(odometerIn) || 0,
        estimatedHours: Number(estimatedHours) || 1.0,
        taxRate: settings?.defaultTaxRate ?? 8.5,
      },
      include: {
        customer: true,
        vehicle: true,
        mechanic: { select: { id: true, name: true } },
        bay: true,
        lineItems: true,
      },
    });

    if (Number(odometerIn) > 0) {
      await prisma.vehicle.update({
        where: { id: vehicleId },
        data: { mileage: Number(odometerIn) },
      });
    }

    if (sendCheckInAlert) {
      const channel = job.customer.whatsappOptIn ? "WHATSAPP" : "SMS";
      await sendCustomerNotification({
        customerId: job.customerId,
        jobCardId: job.id,
        channel,
        templateType: "CHECK_IN",
      });
    }

    return NextResponse.json(
      {
        job: {
          ...job,
          totals: calculateJobTotals(job.lineItems, job.taxRate, job.discountAmount),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create job error:", err);
    return NextResponse.json({ error: "Failed to create job card" }, { status: 500 });
  }
}
