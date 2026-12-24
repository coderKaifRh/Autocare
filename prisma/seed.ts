import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  if ((await prisma.user.count()) > 0) return;

  const isDemoMode =
    (process.env.NOTIFICATION_MODE || "demo").toLowerCase() === "demo" ||
    process.env.SEED_DEMO === "true";

  await prisma.workshopSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      shopName: "AutoCare Pro Service Center",
      shopPhone: "+1 (555) 234-5678",
      shopAddress: "420 Motorway Blvd, Suite 100",
      currencySymbol: "$",
      currencyCode: "USD",
      defaultTaxRate: 8.5,
      laborHourlyRate: 85.0,
      autoNotifyReady: true,
    },
  });

  if (!isDemoMode && !process.env.SEED_ADMIN_PASSWORD) {
    console.log("Skipping demo user seed (set SEED_DEMO=true or SEED_ADMIN_PASSWORD).");
    return;
  }

  const adminPass = process.env.SEED_ADMIN_PASSWORD || "aaa";
  const [hAdmin, hAdv, hMech] = await Promise.all([
    bcrypt.hash(adminPass, 10),
    bcrypt.hash("ddd", 10),
    bcrypt.hash("mmm", 10),
  ]);

  const admin = await prisma.user.create({ data: { name: "Alex Mercer", email: "aaa", passwordHash: hAdmin, role: "ADMIN", specialty: "Workshop Director", phone: "+15551000001" } });
  const advisor = await prisma.user.create({ data: { name: "Sarah Jenkins", email: "ddd", passwordHash: hAdv, role: "ADVISOR", specialty: "Service Advisor", phone: "+15551000002" } });
  const mech1 = await prisma.user.create({ data: { name: "Marco Rossi", email: "mmm", passwordHash: hMech, role: "MECHANIC", specialty: "Engine & Diagnostics", phone: "+15551000003" } });
  const mech2 = await prisma.user.create({ data: { name: "David Chen", email: "david@autocare.local", passwordHash: hMech, role: "MECHANIC", specialty: "Brakes & Alignment", phone: "+15551000004" } });

  const [bay1, bay2, bay3, bay4] = await Promise.all([
    prisma.bay.create({ data: { name: "Bay 1 - General Lift", type: "GENERAL" } }),
    prisma.bay.create({ data: { name: "Bay 2 - Diagnostics & ECU", type: "DIAGNOSTIC" } }),
    prisma.bay.create({ data: { name: "Bay 3 - Alignment & Tires", type: "ALIGNMENT" } }),
    prisma.bay.create({ data: { name: "Bay 4 - Express Oil", type: "GENERAL" } }),
  ]);

  const [oil5w30, oilFilter, brakePads, brakeRotor, battery, sparkPlugs, airFilter] = await Promise.all([
    prisma.part.create({ data: { sku: "OIL-5W30-SYN", name: "Full Synthetic Motor Oil 5W-30 (5L)", category: "Fluids & Oils", brand: "Mobil 1", quantityInStock: 24, minStockLevel: 8, costPrice: 28, sellPrice: 48, locationBin: "A-01", supplierName: "Metro Auto Supply" } }),
    prisma.part.create({ data: { sku: "FLT-OIL-TOY", name: "Spin-On Oil Filter (Toyota/Lexus)", category: "Filters", brand: "Denso", quantityInStock: 3, minStockLevel: 6, costPrice: 6.5, sellPrice: 15, locationBin: "B-12", supplierName: "Metro Auto Supply" } }),
    prisma.part.create({ data: { sku: "BRK-PAD-FRT", name: "Ceramic Front Brake Pad Set", category: "Brakes", brand: "Brembo", quantityInStock: 9, minStockLevel: 4, costPrice: 42, sellPrice: 85, locationBin: "C-04", supplierName: "Apex Brake Co." } }),
    prisma.part.create({ data: { sku: "BRK-ROT-FRT", name: "Vented Front Brake Rotor (Each)", category: "Brakes", brand: "Brembo", quantityInStock: 2, minStockLevel: 4, costPrice: 48, sellPrice: 95, locationBin: "C-05", supplierName: "Apex Brake Co." } }),
    prisma.part.create({ data: { sku: "BAT-AGM-650", name: "12V AGM Car Battery 650CCA", category: "Electrical", brand: "Bosch", quantityInStock: 5, minStockLevel: 3, costPrice: 115, sellPrice: 195, locationBin: "D-02", supplierName: "VoltParts Wholesale" } }),
    prisma.part.create({ data: { sku: "SPK-IRID-04", name: "Iridium Spark Plug (Set of 4)", category: "Ignition", brand: "NGK", quantityInStock: 12, minStockLevel: 5, costPrice: 32, sellPrice: 64, locationBin: "B-03", supplierName: "Metro Auto Supply" } }),
    prisma.part.create({ data: { sku: "FLT-AIR-UNI", name: "Engine Air Filter Panel", category: "Filters", brand: "Mann-Filter", quantityInStock: 1, minStockLevel: 5, costPrice: 12, sellPrice: 28, locationBin: "B-14", supplierName: "Metro Auto Supply" } }),
    prisma.part.create({ data: { sku: "AC-R134A-CAN", name: "A/C Refrigerant R-134a Recharge", category: "HVAC", brand: "ACDelco", quantityInStock: 14, minStockLevel: 6, costPrice: 14, sellPrice: 35, locationBin: "E-01", supplierName: "CoolAir Distributors" } }),
  ]);

  const [cust1, cust2, cust3, cust4] = await Promise.all([
    prisma.customer.create({ data: { name: "Elena Rostova", phone: "+15552014411", email: "elena.r@example.com", whatsappOptIn: true, smsOptIn: true, address: "78 Oakridge Ave" } }),
    prisma.customer.create({ data: { name: "Marcus Vance", phone: "+15553098822", email: "mvance@example.com", whatsappOptIn: true, smsOptIn: true, address: "190 Pine St" } }),
    prisma.customer.create({ data: { name: "Priya Nair", phone: "+15554127733", email: "priya.nair@example.com", whatsappOptIn: true, smsOptIn: false, address: "14 Lakeview Dr" } }),
    prisma.customer.create({ data: { name: "Liam O'Connor", phone: "+15556239944", email: "liam.oc@example.com", whatsappOptIn: false, smsOptIn: true, address: "502 Harbor Rd" } }),
  ]);

  const now = Date.now();
  const day = 86400000;
  const [v1, v2, v3, v4] = await Promise.all([
    prisma.vehicle.create({ data: { customerId: cust1.id, plateNumber: "KLM-4821", vin: "4T1BF1FK5GU123456", make: "Toyota", model: "Camry SE", year: 2021, color: "Midnight Blue", mileage: 48200, fuelType: "Hybrid", nextServiceDate: new Date(now + 180 * day), nextServiceMileage: 53200 } }),
    prisma.vehicle.create({ data: { customerId: cust2.id, plateNumber: "VNC-9032", vin: "1HGCV1F34LA098765", make: "Honda", model: "Accord Sport", year: 2020, color: "Pearl White", mileage: 61500, fuelType: "Petrol", nextServiceDate: new Date(now + 5 * day), nextServiceMileage: 62000 } }),
    prisma.vehicle.create({ data: { customerId: cust3.id, plateNumber: "PRY-1104", vin: "5YJ3E1EA1MF776543", make: "Ford", model: "Escape Titanium", year: 2019, color: "Magnetic Gray", mileage: 74900, fuelType: "Petrol", nextServiceDate: new Date(now - 3 * day), nextServiceMileage: 75000 } }),
    prisma.vehicle.create({ data: { customerId: cust4.id, plateNumber: "LOC-7720", vin: "WBAPH5C55BA443322", make: "BMW", model: "330i xDrive", year: 2022, color: "Alpine White", mileage: 32400, fuelType: "Petrol", nextServiceDate: new Date(now + 180 * day), nextServiceMileage: 40000 } }),
  ]);

  const jobReady = await prisma.jobCard.create({
    data: {
      jobNumber: "JC-1001", customerId: cust1.id, vehicleId: v1.id, mechanicId: mech2.id, bayId: bay1.id,
      status: "READY", priority: "NORMAL", complaint: "Front brake squealing and 50k oil service",
      diagnosisNotes: "Replaced front pads, rotors, oil & filter.", odometerIn: 48200, estimatedHours: 2.5, actualHours: 2.2, taxRate: 8.5,
      readyNotifiedAt: new Date(now - 45 * 60000),
      lineItems: { create: [
        { type: "PART", partId: brakePads.id, description: brakePads.name, quantity: 1, unitPrice: brakePads.sellPrice, totalPrice: brakePads.sellPrice, deductedFromStock: true },
        { type: "PART", partId: brakeRotor.id, description: brakeRotor.name, quantity: 2, unitPrice: brakeRotor.sellPrice, totalPrice: brakeRotor.sellPrice * 2, deductedFromStock: true },
        { type: "PART", partId: oil5w30.id, description: oil5w30.name, quantity: 1, unitPrice: oil5w30.sellPrice, totalPrice: oil5w30.sellPrice, deductedFromStock: true },
        { type: "LABOR", description: "Front Brake Overhaul & Synthetic Oil Service", quantity: 2.2, unitPrice: 85, totalPrice: 187 },
      ] },
    },
  });

  const jobInProgress = await prisma.jobCard.create({
    data: {
      jobNumber: "JC-1002", customerId: cust2.id, vehicleId: v2.id, mechanicId: mech1.id, bayId: bay2.id,
      status: "IN_PROGRESS", priority: "URGENT", complaint: "Check engine light flashing & rough idle",
      diagnosisNotes: "P0302/P0303 misfire; replacing spark plugs.", odometerIn: 61500, estimatedHours: 2.0, actualHours: 1.0, taxRate: 8.5,
      lineItems: { create: [
        { type: "PART", partId: sparkPlugs.id, description: sparkPlugs.name, quantity: 1, unitPrice: sparkPlugs.sellPrice, totalPrice: sparkPlugs.sellPrice, deductedFromStock: true },
        { type: "LABOR", description: "OBD-II Diagnostics & Spark Plug Replacement", quantity: 2.0, unitPrice: 85, totalPrice: 170 },
      ] },
    },
  });

  const jobApproval = await prisma.jobCard.create({
    data: {
      jobNumber: "JC-1003", customerId: cust3.id, vehicleId: v3.id, mechanicId: mech1.id, bayId: bay4.id,
      status: "AWAITING_APPROVAL", priority: "NORMAL", complaint: "Slow cranking and weak A/C cooling",
      diagnosisNotes: "Battery 310 CCA; air filter clogged.", odometerIn: 74900, estimatedHours: 1.5, taxRate: 8.5,
      lineItems: { create: [
        { type: "PART", partId: battery.id, description: battery.name, quantity: 1, unitPrice: battery.sellPrice, totalPrice: battery.sellPrice, approved: false, deductedFromStock: false },
        { type: "PART", partId: airFilter.id, description: airFilter.name, quantity: 1, unitPrice: airFilter.sellPrice, totalPrice: airFilter.sellPrice, approved: false, deductedFromStock: false },
        { type: "LABOR", description: "Battery Replacement & Filter", quantity: 1.2, unitPrice: 85, totalPrice: 102, approved: false },
      ] },
    },
  });

  await prisma.jobCard.create({
    data: {
      jobNumber: "JC-1004", customerId: cust4.id, vehicleId: v4.id, mechanicId: mech2.id, bayId: bay3.id,
      status: "CHECKED_IN", priority: "NORMAL", complaint: "Pulling right at highway speed", odometerIn: 32400, estimatedHours: 1.5, taxRate: 8.5,
      lineItems: { create: [{ type: "LABOR", description: "4-Wheel Laser Alignment & Balance", quantity: 1.5, unitPrice: 85, totalPrice: 127.5 }] },
    },
  });

  await prisma.jobCard.create({
    data: {
      jobNumber: "JC-1005", customerId: cust1.id, vehicleId: v1.id, mechanicId: mech1.id,
      status: "COMPLETED", priority: "NORMAL", complaint: "45k routine inspection & oil change",
      odometerIn: 45100, estimatedHours: 1.0, actualHours: 1.0, taxRate: 8.5,
      paymentStatus: "PAID", paidAmount: 160.58, paymentMethod: "CARD",
      checkedInAt: new Date(now - 14 * day), completedAt: new Date(now - 14 * day),
      lineItems: { create: [
        { type: "PART", partId: oil5w30.id, description: oil5w30.name, quantity: 1, unitPrice: oil5w30.sellPrice, totalPrice: oil5w30.sellPrice, deductedFromStock: true },
        { type: "PART", partId: oilFilter.id, description: oilFilter.name, quantity: 1, unitPrice: oilFilter.sellPrice, totalPrice: oilFilter.sellPrice, deductedFromStock: true },
        { type: "LABOR", description: "Express Oil & Inspection", quantity: 1, unitPrice: 85, totalPrice: 85 },
      ] },
    },
  });

  await prisma.notificationLog.createMany({
    data: [
      { jobCardId: jobReady.id, customerId: cust1.id, channel: "WHATSAPP", recipientPhone: cust1.phone, templateType: "CAR_READY", messageBody: "Hi Elena! Your 2021 Toyota Camry SE (KLM-4821) is READY for pickup! Job #JC-1001 total: $553.35.", status: "SENT", providerMessageId: "wa_1001" },
      { jobCardId: jobApproval.id, customerId: cust3.id, channel: "WHATSAPP", recipientPhone: cust3.phone, templateType: "ESTIMATE_APPROVAL", messageBody: "Hi Priya, estimate for 2019 Ford Escape (PRY-1104) Job #JC-1003 is $352.63. Reply YES to approve.", status: "SENT", providerMessageId: "wa_1003" },
      { jobCardId: jobInProgress.id, customerId: cust2.id, channel: "SMS", recipientPhone: cust2.phone, templateType: "CHECK_IN", messageBody: "AutoCare Pro: Your 2020 Honda Accord (VNC-9032) is checked in (Job #JC-1002).", status: "SENT", providerMessageId: "sms_1002" },
    ],
  });

  console.log("Seeded:", { admin: admin.email, advisor: advisor.email, mechanics: [mech1.email, mech2.email] });
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
