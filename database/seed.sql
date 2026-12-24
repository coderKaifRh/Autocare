-- AutoCare Pro Demo Seed Data (PostgreSQL)
-- Note: Replace placeholder password hashes before production use (generate with bcryptjs).

INSERT INTO "WorkshopSettings" ("id", "shopName", "shopPhone", "shopAddress", "currencySymbol", "currencyCode", "defaultTaxRate", "laborHourlyRate", "autoNotifyReady")
VALUES ('default', 'AutoCare Pro Service Center', '+1 (555) 234-5678', '420 Motorway Blvd, Suite 100', '$', 'USD', 8.5, 85.0, true)
ON CONFLICT ("id") DO NOTHING;

INSERT INTO "User" ("id", "name", "email", "passwordHash", "role", "specialty", "phone", "active")
VALUES ('user_admin_1', 'Alex Mercer', 'admin@example.com', '$2b$10$PLACEHOLDERHASHREPLACEBEFOREPRODUCTIONUSE0000000000000', 'ADMIN', 'Workshop Director', '+15551000001', true)
ON CONFLICT ("id") DO NOTHING;

INSERT INTO "Bay" ("id", "name", "type", "isActive") VALUES
('bay_1', 'Bay 1 - General Lift', 'GENERAL', true),
('bay_2', 'Bay 2 - Diagnostics & ECU', 'DIAGNOSTIC', true),
('bay_3', 'Bay 3 - Alignment & Tires', 'ALIGNMENT', true),
('bay_4', 'Bay 4 - Express Oil', 'GENERAL', true)
ON CONFLICT ("id") DO NOTHING;

INSERT INTO "Part" ("id", "sku", "name", "category", "brand", "quantityInStock", "minStockLevel", "costPrice", "sellPrice", "locationBin", "supplierName", "updatedAt") VALUES
('part_1', 'OIL-5W30-SYN', 'Full Synthetic Motor Oil 5W-30 (5L)', 'Fluids & Oils', 'Mobil 1', 24, 8, 28.0, 48.0, 'A-01', 'Metro Auto Supply', CURRENT_TIMESTAMP),
('part_2', 'FLT-OIL-TOY', 'Spin-On Oil Filter (Toyota/Lexus)', 'Filters', 'Denso', 3, 6, 6.5, 15.0, 'B-12', 'Metro Auto Supply', CURRENT_TIMESTAMP),
('part_3', 'BRK-PAD-FRT', 'Ceramic Front Brake Pad Set', 'Brakes', 'Brembo', 9, 4, 42.0, 85.0, 'C-04', 'Apex Brake Co.', CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;

INSERT INTO "Customer" ("id", "name", "phone", "whatsappOptIn", "smsOptIn", "email", "address")
VALUES ('cust_1', 'Elena Rostova', '+15552014411', true, true, 'elena.r@example.com', '78 Oakridge Ave')
ON CONFLICT ("id") DO NOTHING;

INSERT INTO "Vehicle" ("id", "customerId", "plateNumber", "vin", "make", "model", "year", "color", "mileage", "fuelType")
VALUES ('veh_1', 'cust_1', 'KLM-4821', '4T1BF1FK5GU123456', 'Toyota', 'Camry SE', 2021, 'Midnight Blue', 48200, 'Hybrid')
ON CONFLICT ("id") DO NOTHING;

INSERT INTO "JobCard" ("id", "jobNumber", "customerId", "vehicleId", "bayId", "status", "priority", "complaint", "odometerIn", "estimatedHours", "taxRate", "paymentStatus", "updatedAt")
VALUES ('job_1', 'JC-1001', 'cust_1', 'veh_1', 'bay_1', 'READY', 'NORMAL', 'Front brake squealing and 50k oil service', 48200, 2.5, 8.5, 'UNPAID', CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;

INSERT INTO "JobLineItem" ("id", "jobCardId", "type", "partId", "description", "quantity", "unitPrice", "totalPrice", "approved", "deductedFromStock")
VALUES ('item_1', 'job_1', 'PART', 'part_3', 'Ceramic Front Brake Pad Set', 1, 85.0, 85.0, true, true)
ON CONFLICT ("id") DO NOTHING;
