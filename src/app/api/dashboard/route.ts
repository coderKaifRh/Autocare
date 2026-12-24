import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { calculateJobTotals } from "@/lib/calculations";

export async function GET() {
  const { user, errorResponse } = await requireRole(["ADMIN", "ADVISOR", "MECHANIC"]);
  if (errorResponse || !user) return errorResponse;

  const [
    settings,
    jobs,
    parts,
    bays,
    mechanics,
    vehiclesDue,
    recentNotifications,
  ] = await Promise.all([
    prisma.workshopSettings.findUnique({ where: { id: "default" } }),
    prisma.jobCard.findMany({
      include: {
        customer: true,
        vehicle: true,
        mechanic: { select: { id: true, name: true, specialty: true } },
        bay: true,
        lineItems: true,
      },
      orderBy: { checkedInAt: "desc" },
    }),
    prisma.part.findMany({ orderBy: { quantityInStock: "asc" } }),
    prisma.bay.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
    prisma.user.findMany({
      where: { role: "MECHANIC", active: true },
      select: { id: true, name: true, specialty: true },
    }),
    prisma.vehicle.findMany({
      where: {
        OR: [
          { nextServiceDate: { lte: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000) } },
        ],
      },
      include: { customer: true },
      orderBy: { nextServiceDate: "asc" },
    }),
    prisma.notificationLog.findMany({
      take: 8,
      orderBy: { createdAt: "desc" },
      include: {
        customer: { select: { id: true, name: true } },
        jobCard: { select: { id: true, jobNumber: true } },
      },
    }),
  ]);

  const activeStatuses = ["CHECKED_IN", "DIAGNOSING", "AWAITING_APPROVAL", "IN_PROGRESS", "READY"];
  const allActiveJobs = jobs.filter((j) => activeStatuses.includes(j.status));
  const activeJobs =
    user.role === "MECHANIC"
      ? allActiveJobs.filter((j) => j.mechanicId === user.id)
      : allActiveJobs;
  const readyJobs = activeJobs.filter((j) => j.status === "READY");
  const awaitingApproval = activeJobs.filter((j) => j.status === "AWAITING_APPROVAL");

  const paidRevenue = jobs
    .filter((j) => j.paymentStatus === "PAID")
    .reduce((sum, j) => sum + j.paidAmount, 0);

  const pendingRevenue = activeJobs.reduce((sum, j) => {
    const totals = calculateJobTotals(j.lineItems, j.taxRate, j.discountAmount);
    return sum + Math.max(0, totals.grandTotal - j.paidAmount);
  }, 0);

  const lowStockParts = parts.filter((p) => p.quantityInStock <= p.minStockLevel);

  const bayStatus = bays.map((bay) => {
    const currentJob = activeJobs.find((j) => j.bayId === bay.id && j.status !== "READY");
    return {
      ...bay,
      occupied: Boolean(currentJob),
      currentJob: currentJob
        ? {
            id: currentJob.id,
            jobNumber: currentJob.jobNumber,
            vehicle: `${currentJob.vehicle.year} ${currentJob.vehicle.make} ${currentJob.vehicle.model}`,
            plateNumber: currentJob.vehicle.plateNumber,
            mechanicName: currentJob.mechanic?.name || "Unassigned",
            status: currentJob.status,
          }
        : null,
    };
  });

  return NextResponse.json({
    settings,
    kpis: {
      activeJobsCount: activeJobs.length,
      readyForPickupCount: readyJobs.length,
      awaitingApprovalCount: awaitingApproval.length,
      lowStockCount: lowStockParts.length,
      serviceRemindersCount: vehiclesDue.length,
      paidRevenue: +paidRevenue.toFixed(2),
      pendingRevenue: +pendingRevenue.toFixed(2),
    },
    activeJobs: activeJobs.map((j) => ({
      ...j,
      totals: calculateJobTotals(j.lineItems, j.taxRate, j.discountAmount),
    })),
    lowStockParts,
    bayStatus,
    mechanics,
    vehiclesDue,
    recentNotifications,
  });
}
