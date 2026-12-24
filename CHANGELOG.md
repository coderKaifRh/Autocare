# Changelog

All notable changes to **AutoCare Pro** are documented in this file.

## [1.0.0] - 2026-12-12
### Added
- **Authentication & RBAC:** HMAC-SHA256 signed HTTP-only session cookies, bcrypt password hashing, login rate limiting, and role-gated access (`ADMIN`, `ADVISOR`, `MECHANIC`).
- **Workshop Command Center (`/`):** Live KPIs, service bay occupancy grid, active job board, low-stock alerts, service-due reminders, and recent SMS/WhatsApp feed.
- **Digital Job Cards (`/jobs`, `/jobs/[id]`):** Vehicle check-in, bay & mechanic assignment, workflow status stepper, diagnosis notes, parts & labor line items, tax/discount calculation, payment recording, and printable PDF/invoice view.
- **Parts Inventory (`/inventory`):** SKU tracking, cost/sell pricing, bin locations, atomic stock deduction on job cards, automatic stock restoration on item removal or job cancellation, and 1-click restocking.
- **Customers & Vehicles (`/customers`):** Customer profiles, vehicle registry (plate, VIN, mileage, next service due), service history, and 1-click maintenance reminders.
- **SMS & WhatsApp Alerts (`/notifications`):** Automated *"Your car is ready"* alerts on `READY` status, estimate approval messages, Twilio & Meta WhatsApp Cloud API integration, plus 1-click WhatsApp Web (`wa.me`) links.
- **Workshop Settings (`/settings`):** Admin-gated shop branding, currency symbol, default tax rate, hourly labor rate, and auto-notify toggle.
- **Deployment & Documentation:** Added `HowToSetup.md`, `LICENSE-NOTE.md`, `database/schema.sql`, `database/seed.sql`, `Dockerfile`, `docker-compose.yml`, and `docs/ERD.md`.
