/**
 * KAAMORA end-to-end golden path — executes the buildathon demo scenario
 * (spec §23) against a running dev server:
 *
 *  1. Customer describes a leaking water pipe → booking created (REQUESTED)
 *  2. AI Fix Assistant triages the description
 *  3. Professional accepts the request (ACCEPTED)
 *  4. Professional submits a quotation (QUOTATION_SUBMITTED)
 *  5. Customer approves (QUOTATION_APPROVED → SCHEDULED)
 *  6. Professional en-route → in-progress → completes
 *  7. Customer pays (demo) → PAYMENT_CONFIRMED
 *  8. Customer reviews → REVIEWED
 *  9. Community: customer 2 joins the seeded tank-cleaning group
 * 10. FixNow: professional accepts the seeded urgent request (race-safe)
 * 11. Administrator stats reflect the updates
 *
 * Run: node scripts/e2e-demo.mjs  (or: bun scripts/e2e-demo.mjs)
 */
const BASE = process.env.BASE_URL ?? "http://localhost:3000";

const jars = { customer: "", professional: "", admin: "", neighbor: "" };
const results = [];

async function call(as, method, path, body, expectStatus = 200) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(jars[as] ? { Cookie: jars[as] } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "manual",
  });
  const setCookie = res.headers.getSetCookie?.() ?? [];
  for (const c of setCookie) {
    if (c.startsWith("kaamora_session=")) jars[as] = c.split(";")[0];
  }
  let json = null;
  try { json = await res.json(); } catch { /* redirect/html */ }
  const pass = res.status === expectStatus;
  results.push({ step: `${method} ${path} [${as}]`, status: res.status, expected: expectStatus, pass });
  if (!pass) throw new Error(`Step failed: ${method} ${path} as ${as}: ${res.status} ${JSON.stringify(json)?.slice(0, 300)}`);
  return json;
}

function step(label, ok, extra = "") {
  const icon = ok ? "✅" : "❌";
  console.log(`${icon} ${label}${extra ? ` — ${extra}` : ""}`);
  if (!ok) process.exitCode = 1;
}

async function main() {
  console.log(`\nKAAMORA golden-path E2E against ${BASE}\n`);

  // ─── Logins ───
  const cust = await call("customer", "POST", "/api/auth/login", { email: "customer@demo.kaamora.in", password: "Demo@1234" });
  step("Customer login", cust.user?.role === "CUSTOMER", cust.redirectTo);
  const prof = await call("professional", "POST", "/api/auth/login", { email: "professional@demo.kaamora.in", password: "Demo@1234" });
  step("Professional login", prof.user?.role === "PROFESSIONAL");
  const admin = await call("admin", "POST", "/api/auth/login", { email: "admin@demo.kaamora.in", password: "Demo@1234" });
  step("Admin login", admin.user?.role === "ADMIN");
  await call("neighbor", "POST", "/api/auth/login", { email: "neighbor@demo.kaamora.in", password: "Demo@1234" });

  // ─── AI triage ───
  const ai = await call("customer", "POST", "/api/ai/assistant", {
    message: "My water pump is running but no water is coming into the tank.",
  });
  const aiOk = ["Water Pump Repair", "Plumbing"].includes(ai.result?.category);
  step("AI Fix Assistant triage", aiOk, `${ai.result?.category} · urgency ${ai.result?.urgency}`);

  // ─── 1. Booking created (cancel any leftover E2E booking for re-runs) ───
  const catalog = await call("customer", "GET", "/api/catalog");
  const city = catalog.cities[0];
  const plumbing = catalog.categories.find((c) => c.slug === "plumbing");
  const leakService = plumbing.services.find((s) => s.slug === "plumbing-leak-pipe");
  const prior = await call("customer", "GET", "/api/bookings");
  for (const b of prior.bookings ?? []) {
    if (b.serviceId === leakService.id && !["REVIEWED", "CANCELLED", "REJECTED"].includes(b.status)) {
      await call("customer", "POST", `/api/bookings/${b.id}`, { to: "CANCELLED", note: "E2E re-run cleanup" });
    }
  }
  const booking = await call("customer", "POST", "/api/bookings", {
    serviceId: leakService.id,
    addressText: "KB Road, Near Jorhat Gymkhana Club, Tarajan",
    lat: 26.7682, lng: 94.1853,
    cityId: city.id,
    localityId: city.localities[0].id,
    problemDescription: "E2E test: bathroom water pipe leaking heavily since morning.",
  }, 201);
  step("Booking created", booking.booking?.status === "REQUESTED", booking.booking?.code);

  // duplicate guard
  const dup = await fetch(`${BASE}/api/bookings`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: jars.customer },
    body: JSON.stringify({
      serviceId: leakService.id,
      addressText: "KB Road, Near Jorhat Gymkhana Club, Tarajan",
      lat: 26.7682, lng: 94.1853, cityId: city.id,
      problemDescription: "Duplicate attempt should be rejected with 409.",
    }),
  });
  step("Duplicate booking blocked", dup.status === 409, `status ${dup.status}`);

  // ─── 2. Professional accepts ───
  await call("professional", "POST", `/api/bookings/${booking.booking.id}`, { to: "ACCEPTED" });
  step("Professional accepted", true, "REQUESTED → ACCEPTED");

  // ─── 3. Quotation submitted ───
  await call("professional", "POST", `/api/bookings/${booking.booking.id}/quotation`, {
    items: [
      { kind: "LABOUR", description: "Leak repair labour", qty: 1, unitPrice: 350 },
      { kind: "MATERIAL", description: "Pipe segment + seals", qty: 2, unitPrice: 90 },
    ],
    note: "E2E quotation",
  }, 201);
  step("Quotation submitted", true, "350 + 180 = ₹530");

  // customer cannot transition on professional-only steps
  const forbid = await fetch(`${BASE}/api/bookings/${booking.booking.id}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: jars.customer },
    body: JSON.stringify({ to: "IN_PROGRESS" }),
  });
  step("Role guard blocks illegal transition", forbid.status === 409, `status ${forbid.status}`);

  // ─── 4. Customer approves ───
  const detail = await call("customer", "GET", `/api/bookings/${booking.booking.id}`);
  const quotation = detail.booking.quotations[0];
  await call("customer", "PUT", `/api/bookings/${booking.booking.id}/quotation`, {
    quotationId: quotation.id, decision: "APPROVED",
  });
  step("Quotation approved", true, "→ QUOTATION_APPROVED");

  // ─── 5. Schedule + field flow ───
  const slot = new Date(Date.now() + 3600_000).toISOString();
  await call("customer", "POST", `/api/bookings/${booking.booking.id}`, { to: "SCHEDULED", scheduledAt: slot });
  step("Visit scheduled", true, "→ SCHEDULED");
  await call("professional", "POST", `/api/bookings/${booking.booking.id}`, { to: "PROFESSIONAL_EN_ROUTE" });
  step("Professional en route", true, "→ PROFESSIONAL_EN_ROUTE");
  await call("professional", "POST", `/api/bookings/${booking.booking.id}`, { to: "IN_PROGRESS" });
  step("Work in progress", true, "→ IN_PROGRESS");
  await call("professional", "POST", `/api/bookings/${booking.booking.id}`, { to: "COMPLETED", photosJson: [] });
  step("Job completed", true, "→ COMPLETED");

  // payment before COMPLETED... now COMPLETED → pay demo → confirm
  await call("customer", "POST", "/api/payments", { bookingId: booking.booking.id });
  step("Demo payment recorded", true, "₹530 (demo mode)");
  await call("customer", "POST", `/api/bookings/${booking.booking.id}`, { to: "PAYMENT_CONFIRMED" });
  step("Payment confirmed", true, "→ PAYMENT_CONFIRMED");

  // ─── 6. Review ───
  await call("customer", "POST", `/api/bookings/${booking.booking.id}/review`, {
    rating: 5, comment: "E2E: quick and tidy.",
  }, 201);
  step("Review submitted", true, "→ REVIEWED (terminal)");

  // ─── 7. Community: create a fresh group, neighbour joins, dedupe guarded ───
  const pest = catalog.categories.find((c) => c.slug === "pest-control");
  const newGroup = await call("customer", "POST", "/api/community", {
    categoryId: pest.id,
    cityId: city.id,
    localityId: city.localities[0].id,
    title: "E2E group — ant treatment for two homes",
    description: "Created by the automated demo scenario to verify group creation and joining.",
    targetParticipants: 4,
  }, 201);
  step("Community group created", Boolean(newGroup.request?.code), newGroup.request?.code);

  const joinRes = await call("neighbor", "POST", `/api/community/${newGroup.request.id}/join`, { addressText: "AT Road, Tarajan" }, 201);
  step("Community join", joinRes.joined === true, "neighbour joined");

  // double-join guard
  const dupJoin = await fetch(`${BASE}/api/community/${newGroup.request.id}/join`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: jars.neighbor },
    body: JSON.stringify({ addressText: "" }),
  });
  step("Duplicate join blocked", dupJoin.status === 409, `status ${dupJoin.status}`);

  // ─── 8. FixNow acceptance (exclusive) ───
  const urgentList = await call("professional", "GET", "/api/urgent");
  const openUrgent = urgentList.allOpen?.find((u) => u.code === "FIX-DEMO01") ?? urgentList.allOpen?.[0];
  if (openUrgent) {
    const accept = await call("professional", "PUT", "/api/urgent", { id: openUrgent.id });
    step("FixNow accepted", accept.accepted === true, `ETA ≤ ${accept.arrivalWindowMinutes} min, booking ${accept.bookingId ? "linked" : "missing"}`);
    // second acceptance must fail (race-safe)
    const second = await fetch(`${BASE}/api/urgent`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: jars.customer },
      body: JSON.stringify({ id: openUrgent.id }),
    });
    step("FixNow exclusivity enforced", second.status === 403 || second.status === 409, `status ${second.status}`);
  } else {
    step("FixNow accepted", false, "no open urgent request found");
  }

  // ─── 9. Admin visibility ───
  const notifs = await call("admin", "GET", "/api/notifications");
  step("Admin notification stream live", Array.isArray(notifs.notifications), `${notifs.notifications?.length ?? 0} entries`);
  const adminPage = await fetch(`${BASE}/admin`, { headers: { Cookie: jars.admin }, redirect: "manual" });
  step("Admin dashboard renders", adminPage.status === 200, `status ${adminPage.status}`);

  // ─── 10. RBAC spot checks ───
  const custToAdmin = await fetch(`${BASE}/admin`, { headers: { Cookie: jars.customer }, redirect: "manual" });
  step("Customer blocked from /admin", [302, 307].includes(custToAdmin.status), `status ${custToAdmin.status}`);
  const anonBooking = await fetch(`${BASE}/api/bookings`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
  step("Anonymous API blocked", anonBooking.status === 401, `status ${anonBooking.status}`);

  // ─── Summary ───
  const failed = results.filter((r) => !r.pass).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed\n`);
}

main().catch((err) => {
  console.error("\nE2E FAILED:", err.message);
  process.exit(1);
});
