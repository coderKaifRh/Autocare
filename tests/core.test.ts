import test from "node:test";
import assert from "node:assert/strict";
import { calculateJobTotals } from "../src/lib/calculations";
import { signSession, verifySession } from "../src/lib/auth";
import { checkLoginRateLimit, clearLoginRateLimit } from "../src/lib/rateLimit";
import { buildWhatsAppWebUrl } from "../src/lib/whatsappLink";

test("calculateJobTotals computes parts, labor, discount, and tax accurately", () => {
  const totals = calculateJobTotals(
    [
      { type: "PART", quantity: 2, unitPrice: 50 },
      { type: "LABOR", quantity: 1.5, unitPrice: 80 },
    ],
    10,
    20
  );

  assert.equal(totals.partsSubtotal, 100);
  assert.equal(totals.laborSubtotal, 120);
  assert.equal(totals.subtotal, 220);
  assert.equal(totals.taxAmount, 20); // (220 - 20) * 10%
  assert.equal(totals.grandTotal, 220);
});

test("signSession and verifySession reject tampered, expired, and malformed tokens", () => {
  const validToken = signSession({
    userId: "user_123",
    role: "ADMIN",
    tv: 1,
    exp: Date.now() + 60_000,
  });

  const verified = verifySession(validToken);
  assert.ok(verified);
  assert.equal(verified.userId, "user_123");
  assert.equal(verified.role, "ADMIN");
  assert.equal(verified.tv, 1);

  const tampered = validToken.slice(0, -3) + "xyz";
  assert.equal(verifySession(tampered), null);

  const expiredToken = signSession({
    userId: "user_123",
    role: "ADMIN",
    tv: 1,
    exp: Date.now() - 1000,
  });
  assert.equal(verifySession(expiredToken), null);

  // Reject payload with invalid field types even if validly signed
  const malformedPayload = signSession({
    userId: 123 as unknown as string,
    role: "ADMIN",
    tv: "bad" as unknown as number,
    exp: "never" as unknown as number,
  });
  assert.equal(verifySession(malformedPayload), null);
});

test("checkLoginRateLimit blocks after 10 failed attempts and resets on clear", () => {
  const key = "127.0.0.1:test@example.com";
  clearLoginRateLimit(key);

  for (let i = 0; i < 10; i++) {
    assert.equal(checkLoginRateLimit(key).allowed, true);
  }
  const blocked = checkLoginRateLimit(key);
  assert.equal(blocked.allowed, false);
  assert.ok((blocked.retryAfterSeconds ?? 0) > 0);

  clearLoginRateLimit(key);
  assert.equal(checkLoginRateLimit(key).allowed, true);
});

test("buildWhatsAppWebUrl strips formatting from phone and encodes message", () => {
  const url = buildWhatsAppWebUrl("+1 (555) 234-5678", "Your car is READY!");
  assert.equal(
    url,
    "https://wa.me/15552345678?text=Your%20car%20is%20READY!"
  );
});
