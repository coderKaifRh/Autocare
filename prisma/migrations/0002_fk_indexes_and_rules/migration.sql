-- CreateIndex
CREATE INDEX IF NOT EXISTS "Vehicle_customerId_idx" ON "Vehicle"("customerId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "JobCard_vehicleId_idx" ON "JobCard"("vehicleId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "JobCard_bayId_idx" ON "JobCard"("bayId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "JobLineItem_jobCardId_idx" ON "JobLineItem"("jobCardId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "JobLineItem_partId_idx" ON "JobLineItem"("partId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "NotificationLog_customerId_idx" ON "NotificationLog"("customerId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "NotificationLog_jobCardId_idx" ON "NotificationLog"("jobCardId");

-- DropForeignKey
ALTER TABLE "JobLineItem" DROP CONSTRAINT IF EXISTS "JobLineItem_partId_fkey";

-- AddForeignKey
ALTER TABLE "JobLineItem" ADD CONSTRAINT "JobLineItem_partId_fkey" FOREIGN KEY ("partId") REFERENCES "Part"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
