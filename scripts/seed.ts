/**
 * KAAMORA demonstration seed — Jorhat, Assam as the initial city.
 *
 * Creates: city + localities, 12 service categories with services, demo
 * accounts (customer / professional / admin), verified + pending
 * professionals, bookings across the whole lifecycle, community requests,
 * urgent requests, quotations, reviews and notifications.
 *
 * Demo credentials (development only): see docs/DEMO_CREDENTIALS.md
 *   customer@demo.kaamora.in / professional@demo.kaamora.in / admin@demo.kaamora.in
 *   password for all demo accounts: Demo@1234
 *
 * Run: bun scripts/seed.ts   (or: bun run db:seed)
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { mkdirSync, writeFileSync } from "fs";
import path from "path";

const db = new PrismaClient();

// Multi-city Indian demo dataset (Jorhat as initial city + Guwahati, Jaipur, Indore, Kochi, Pune)
const CITIES: Array<{
  name: string;
  state: string;
  lat: number;
  lng: number;
  localities: Array<{ name: string; lat: number; lng: number; isUnderserved: boolean }>;
}> = [
  {
    name: "Jorhat", state: "Assam", lat: 26.7509, lng: 94.2037,
    localities: [
      { name: "Tarajan", lat: 26.7694, lng: 94.1806, isUnderserved: false },
      { name: "Sadar", lat: 26.7538, lng: 94.2131, isUnderserved: false },
      { name: "Cinnamara", lat: 26.7303, lng: 94.2351, isUnderserved: true },
      { name: "Rowriah", lat: 26.7717, lng: 94.2319, isUnderserved: false },
      { name: "Titabor", lat: 26.5889, lng: 94.3062, isUnderserved: true },
      { name: "Mariani", lat: 26.6667, lng: 94.3333, isUnderserved: true },
    ],
  },
  {
    name: "Guwahati", state: "Assam", lat: 26.1445, lng: 91.7362,
    localities: [
      { name: "Dispur", lat: 26.1433, lng: 91.7898, isUnderserved: false },
      { name: "Zoo Road", lat: 26.1665, lng: 91.7787, isUnderserved: false },
      { name: "Beltola", lat: 26.1264, lng: 91.8012, isUnderserved: false },
      { name: "Paltan Bazar", lat: 26.1816, lng: 91.7512, isUnderserved: false },
      { name: "Maligaon", lat: 26.1624, lng: 91.6897, isUnderserved: true },
    ],
  },
  {
    name: "Jaipur", state: "Rajasthan", lat: 26.9124, lng: 75.7873,
    localities: [
      { name: "Malviya Nagar", lat: 26.8549, lng: 75.8243, isUnderserved: false },
      { name: "Vaishali Nagar", lat: 26.9068, lng: 75.7485, isUnderserved: false },
      { name: "Mansarovar", lat: 26.8682, lng: 75.7646, isUnderserved: false },
      { name: "C-Scheme", lat: 26.9061, lng: 75.8021, isUnderserved: false },
      { name: "Sanganer", lat: 26.8206, lng: 75.7924, isUnderserved: true },
    ],
  },
  {
    name: "Indore", state: "Madhya Pradesh", lat: 22.7196, lng: 75.8577,
    localities: [
      { name: "Vijay Nagar", lat: 22.7533, lng: 75.8937, isUnderserved: false },
      { name: "Palasia", lat: 22.7244, lng: 75.8839, isUnderserved: false },
      { name: "Bhawarkua", lat: 22.6926, lng: 75.8676, isUnderserved: false },
      { name: "Rajwada", lat: 22.7186, lng: 75.8551, isUnderserved: false },
      { name: "Rau", lat: 22.6391, lng: 75.8147, isUnderserved: true },
    ],
  },
  {
    name: "Kochi", state: "Kerala", lat: 9.9312, lng: 76.2673,
    localities: [
      { name: "Edappally", lat: 10.0261, lng: 76.3125, isUnderserved: false },
      { name: "Kakkanad", lat: 10.0159, lng: 76.3419, isUnderserved: false },
      { name: "Fort Kochi", lat: 9.9658, lng: 76.2421, isUnderserved: false },
      { name: "Vyttila", lat: 9.9679, lng: 76.3186, isUnderserved: false },
      { name: "Aluva", lat: 10.1004, lng: 76.3570, isUnderserved: true },
    ],
  },
  {
    name: "Pune", state: "Maharashtra", lat: 18.5204, lng: 73.8567,
    localities: [
      { name: "Kothrud", lat: 18.5074, lng: 73.8077, isUnderserved: false },
      { name: "Baner", lat: 18.5590, lng: 73.7868, isUnderserved: false },
      { name: "Viman Nagar", lat: 18.5679, lng: 73.9143, isUnderserved: false },
      { name: "Hadapsar", lat: 18.5089, lng: 73.9259, isUnderserved: false },
      { name: "Wakad", lat: 18.5987, lng: 73.7610, isUnderserved: true },
    ],
  },
];

const CATEGORIES: Array<{
  name: string; slug: string; icon: string; from: number; description: string;
  services: Array<{ name: string; slug: string; from: number; minutes?: number }>;
}> = [
  {
    name: "Plumbing", slug: "plumbing", icon: "droplets", from: 150,
    description: "Leaks, taps, geysers, tank and pipe fitting by experienced plumbers.",
    services: [
      { name: "Tap & faucet repair", slug: "plumbing-tap-repair", from: 150, minutes: 60 },
      { name: "Leaking pipe repair", slug: "plumbing-leak-pipe", from: 250, minutes: 90 },
      { name: "Water tank cleaning", slug: "plumbing-tank-cleaning", from: 500, minutes: 120 },
      { name: "Toilet & flush repair", slug: "plumbing-toilet-repair", from: 200, minutes: 60 },
      { name: "Bathroom fitting installation", slug: "plumbing-bathroom-fitting", from: 300, minutes: 120 },
    ],
  },
  {
    name: "Electrical", slug: "electrical", icon: "zap", from: 150,
    description: "Wiring, switchboards, fans, inverters and lighting — safely handled.",
    services: [
      { name: "Wiring & switchboard repair", slug: "electrical-wiring", from: 200, minutes: 90 },
      { name: "Fan & light installation", slug: "electrical-fan-light", from: 150, minutes: 60 },
      { name: "Inverter & battery setup", slug: "electrical-inverter", from: 350, minutes: 120 },
      { name: "Mains fault diagnosis", slug: "electrical-mains-fault", from: 250, minutes: 90 },
    ],
  },
  {
    name: "Carpentry", slug: "carpentry", icon: "hammer", from: 200,
    description: "Furniture repair, door fitting, custom woodwork and modular work.",
    services: [
      { name: "Furniture repair", slug: "carpentry-furniture-repair", from: 200, minutes: 90 },
      { name: "Door & lock fitting", slug: "carpentry-door-lock", from: 250, minutes: 90 },
      { name: "Custom shelving & cabinets", slug: "carpentry-shelving", from: 400, minutes: 180 },
    ],
  },
  {
    name: "Appliance Repair", slug: "appliance-repair", icon: "washing-machine", from: 200,
    description: "Washing machines, refrigerators, coolers and kitchen appliances.",
    services: [
      { name: "Washing machine repair", slug: "appliance-washing-machine", from: 250, minutes: 90 },
      { name: "Refrigerator repair", slug: "appliance-refrigerator", from: 300, minutes: 90 },
      { name: "Mixer & grinder repair", slug: "appliance-mixer", from: 200, minutes: 60 },
    ],
  },
  {
    name: "Painting", slug: "painting", icon: "paintbrush", from: 25,
    description: "Interior and exterior painting, putty, primer and finishing coats.",
    services: [
      { name: "Single-room painting", slug: "painting-single-room", from: 1200, minutes: 480 },
      { name: "Full-house painting", slug: "painting-full-house", from: 6000, minutes: 2880 },
      { name: "Wall putty & primer", slug: "painting-wall-putty", from: 800, minutes: 300 },
    ],
  },
  {
    name: "Home Cleaning", slug: "home-cleaning", icon: "sparkles", from: 300,
    description: "Deep cleaning, bathroom & kitchen cleaning, sofa and carpet care.",
    services: [
      { name: "Full home deep cleaning", slug: "cleaning-full-home", from: 1500, minutes: 300 },
      { name: "Bathroom deep cleaning", slug: "cleaning-bathroom", from: 300, minutes: 90 },
      { name: "Sofa & carpet shampooing", slug: "cleaning-sofa-carpet", from: 500, minutes: 120 },
    ],
  },
  {
    name: "Pest Control", slug: "pest-control", icon: "bug", from: 500,
    description: "Cockroach, termite, mosquito and rodent control for homes & shops.",
    services: [
      { name: "General pest control", slug: "pest-general", from: 500, minutes: 90 },
      { name: "Termite treatment", slug: "pest-termite", from: 1500, minutes: 180 },
      { name: "Cockroach gel treatment", slug: "pest-cockroach", from: 700, minutes: 60 },
    ],
  },
  {
    name: "Solar Services", slug: "solar-services", icon: "sun", from: 400,
    description: "Solar panel installation, cleaning, inverter & battery maintenance.",
    services: [
      { name: "Solar panel cleaning", slug: "solar-panel-cleaning", from: 400, minutes: 90 },
      { name: "Solar installation support", slug: "solar-installation", from: 2000, minutes: 480 },
      { name: "Solar inverter repair", slug: "solar-inverter-repair", from: 600, minutes: 120 },
    ],
  },
  {
    name: "Water Pump Repair", slug: "water-pump-repair", icon: "gauge", from: 250,
    description: "Monoblock, submersible and jet pumps — diagnosis and repair.",
    services: [
      { name: "Pump inspection & diagnosis", slug: "pump-inspection", from: 250, minutes: 60 },
      { name: "Submersible pump repair", slug: "pump-submersible", from: 800, minutes: 180 },
      { name: "Motor rewinding", slug: "pump-motor-rewinding", from: 1200, minutes: 600 },
    ],
  },
  {
    name: "Technology Support", slug: "technology-support", icon: "laptop", from: 200,
    description: "Computer, printer, CCTV and home network setup for homes & shops.",
    services: [
      { name: "Computer & laptop repair", slug: "tech-computer", from: 300, minutes: 90 },
      { name: "CCTV installation", slug: "tech-cctv", from: 800, minutes: 180 },
      { name: "Wi-Fi & router setup", slug: "tech-wifi", from: 200, minutes: 60 },
    ],
  },
  {
    name: "General Maintenance", slug: "general-maintenance", icon: "settings", from: 200,
    description: "Multi-skill handymen for odd jobs, fixtures and small repairs.",
    services: [
      { name: "Handyman visit (2 hours)", slug: "maintenance-handyman", from: 200, minutes: 120 },
      { name: "Civil & masonry patch work", slug: "maintenance-civil", from: 400, minutes: 180 },
      { name: "Roof & terrace minor repair", slug: "maintenance-roof", from: 500, minutes: 180 },
    ],
  },
  {
    name: "More Services", slug: "more-services", icon: "grid-3x3", from: 150,
    description: "Gardening, moving help, driver-on-call and other neighbourhood skills.",
    services: [
      { name: "Gardening & plant care", slug: "more-gardening", from: 300, minutes: 120 },
      { name: "Loading & shifting help", slug: "more-shifting", from: 500, minutes: 180 },
    ],
  },
];

const PROFESSIONALS = [
  {
    email: "professional@demo.kaamora.in", name: "Bhaskar Neog", phone: "+91 90001 00001",
    locality: "Tarajan", headline: "Plumbing & water pump specialist",
    bio: "12 years handling household plumbing, tank and pump work across Jorhat town. Demo account for the buildathon.",
    experience: 12, categories: ["plumbing", "water-pump-repair", "general-maintenance"],
    status: "VERIFIED", rating: 4.8, ratingCount: 47, completed: 52, radius: 10, online: true,
  },
  {
    email: "jitumoni.das@demo.kaamora.in", name: "Jitumoni Das", phone: "+91 90001 00002",
    locality: "Sadar", headline: "Licensed electrician — wiring & inverters",
    bio: "Handling wiring, inverter and generator jobs. Safety-first work, always verifies mains before repair.",
    experience: 9, categories: ["electrical", "solar-services", "technology-support"],
    status: "VERIFIED", rating: 4.6, ratingCount: 31, completed: 38, radius: 12, online: true,
  },
  {
    email: "anil.bora@demo.kaamora.in", name: "Anil Bora", phone: "+91 90001 00003",
    locality: "Rowriah", headline: "Carpenter & furniture expert",
    bio: "Custom furniture, door fitting and repair work. Teak and bamboo specialist.",
    experience: 15, categories: ["carpentry", "general-maintenance"],
    status: "VERIFIED", rating: 4.7, ratingCount: 52, completed: 61, radius: 8, online: true,
  },
  {
    email: "rukminip @demo.kaamora.in".replace(" ", ""), name: "Rukmini Pegu", phone: "+91 90001 00004",
    locality: "Cinnamara", headline: "Home cleaning & deep-clean crew lead",
    bio: "Leads a 3-person cleaning crew covering Cinnamara and Sadar. Festival and post-construction cleaning welcome.",
    experience: 6, categories: ["home-cleaning", "pest-control"],
    status: "VERIFIED", rating: 4.9, ratingCount: 29, completed: 33, radius: 9, online: true,
  },
  {
    email: "deep.hazarika@demo.kaamora.in", name: "Deep Hazarika", phone: "+91 90001 00005",
    locality: "Sadar", headline: "Appliance repair — washing machines & fridges",
    bio: "Brand-trained on major appliance brands. Carries common spares on the first visit.",
    experience: 8, categories: ["appliance-repair", "technology-support"],
    status: "VERIFIED", rating: 4.4, ratingCount: 18, completed: 24, radius: 15, online: false,
  },
  {
    email: "parash.gogoi@demo.kaamora.in", name: "Parash Gogoi", phone: "+91 90001 00006",
    city: "Jorhat", locality: "Titabor", headline: "Painter — interior & exterior",
    bio: "Painting crews for homes and small commercial buildings. Putty, primer, enamel and emulsion work.",
    experience: 10, categories: ["painting", "general-maintenance"],
    status: "PENDING", rating: 0, ratingCount: 0, completed: 0, radius: 20, online: false,
  },
  // Guwahati
  {
    email: "nabajit.kalita@demo.kaamora.in", name: "Nabajit Kalita", phone: "+91 90002 00001",
    city: "Guwahati", locality: "Dispur", headline: "Plumber & overhead tank technician",
    bio: "Covers Dispur, Zoo Road and Beltola for bathroom fittings, pipe leaks and borewell pump checks.",
    experience: 11, categories: ["plumbing", "water-pump-repair"],
    status: "VERIFIED", rating: 4.8, ratingCount: 39, completed: 44, radius: 12, online: true,
  },
  {
    email: "priyanka.sarma@demo.kaamora.in", name: "Priyanka Sarma", phone: "+91 90002 00002",
    city: "Guwahati", locality: "Zoo Road", headline: "Electrician & solar inverter specialist",
    bio: "Residential wiring, inverter setup and rooftop solar cleaning/maintenance across Guwahati.",
    experience: 7, categories: ["electrical", "solar-services"],
    status: "VERIFIED", rating: 4.7, ratingCount: 25, completed: 31, radius: 14, online: true,
  },
  // Jaipur
  {
    email: "rajesh.sharma@demo.kaamora.in", name: "Rajesh Sharma", phone: "+91 90003 00001",
    city: "Jaipur", locality: "Malviya Nagar", headline: "AC, fridge & appliance technician",
    bio: "Same-day washing machine, refrigerator and desert cooler servicing across South Jaipur.",
    experience: 10, categories: ["appliance-repair", "electrical"],
    status: "VERIFIED", rating: 4.9, ratingCount: 64, completed: 78, radius: 15, online: true,
  },
  {
    email: "mahendra.kumawat@demo.kaamora.in", name: "Mahendra Kumawat", phone: "+91 90003 00002",
    city: "Jaipur", locality: "Vaishali Nagar", headline: "Carpenter & modular kitchen fitter",
    bio: "Teak doors, wardrobe hinges, modular kitchen repairs and custom shelving.",
    experience: 14, categories: ["carpentry", "general-maintenance"],
    status: "VERIFIED", rating: 4.6, ratingCount: 41, completed: 49, radius: 12, online: true,
  },
  // Indore
  {
    email: "ankit.patidar@demo.kaamora.in", name: "Ankit Patidar", phone: "+91 90004 00001",
    city: "Indore", locality: "Vijay Nagar", headline: "Plumber & water purifier/pump pro",
    bio: "Leak detection, geyser fitting and submersible pump repair around Vijay Nagar & Palasia.",
    experience: 8, categories: ["plumbing", "water-pump-repair"],
    status: "VERIFIED", rating: 4.7, ratingCount: 33, completed: 40, radius: 12, online: true,
  },
  {
    email: "sunita.verma@demo.kaamora.in", name: "Sunita Verma", phone: "+91 90004 00002",
    city: "Indore", locality: "Palasia", headline: "Deep cleaning & pest-control crew",
    bio: "Trained 4-member home deep-cleaning and safe cockroach/termite treatment team.",
    experience: 6, categories: ["home-cleaning", "pest-control"],
    status: "VERIFIED", rating: 4.8, ratingCount: 27, completed: 35, radius: 15, online: true,
  },
  // Kochi
  {
    email: "arjun.menon@demo.kaamora.in", name: "Arjun Menon", phone: "+91 90005 00001",
    city: "Kochi", locality: "Edappally", headline: "Licensed electrician & solar installer",
    bio: "Three-phase fault finding, inverter backups and monsoon-safe earthing across Ernakulam.",
    experience: 11, categories: ["electrical", "solar-services", "technology-support"],
    status: "VERIFIED", rating: 4.9, ratingCount: 51, completed: 63, radius: 14, online: true,
  },
  {
    email: "joseph.mathew@demo.kaamora.in", name: "Joseph Mathew", phone: "+91 90005 00002",
    city: "Kochi", locality: "Kakkanad", headline: "Appliance & plumbing maintenance",
    bio: "Front-load washer, fridge and bathroom fixture repairs for apartments in Kakkanad & Vyttila.",
    experience: 9, categories: ["appliance-repair", "plumbing"],
    status: "VERIFIED", rating: 4.6, ratingCount: 22, completed: 29, radius: 12, online: true,
  },
  // Pune
  {
    email: "sachin.kulkarni@demo.kaamora.in", name: "Sachin Kulkarni", phone: "+91 90006 00001",
    city: "Pune", locality: "Kothrud", headline: "Plumber & waterproofing/painting lead",
    bio: "Bathroom grouting, pipe leak fixes and interior wall painting across Kothrud and Baner.",
    experience: 13, categories: ["plumbing", "painting", "general-maintenance"],
    status: "VERIFIED", rating: 4.8, ratingCount: 58, completed: 71, radius: 15, online: true,
  },
  {
    email: "sneha.patil@demo.kaamora.in", name: "Sneha Patil", phone: "+91 90006 00002",
    city: "Pune", locality: "Baner", headline: "Home deep cleaning & sofa care",
    bio: "Eco-safe kitchen, bathroom and sofa shampooing services across Baner, Wakad and Viman Nagar.",
    experience: 5, categories: ["home-cleaning", "more-services"],
    status: "VERIFIED", rating: 4.7, ratingCount: 31, completed: 37, radius: 15, online: true,
  },
];

async function main() {
  console.log("Seeding KAAMORA demo data…");

  // Wipe existing data in FK-safe order
  await db.auditLog.deleteMany();
  await db.notification.deleteMany();
  await db.dispute.deleteMany();
  await db.quotationShare.deleteMany();
  await db.quotationItem.deleteMany();
  await db.quotation.deleteMany();
  await db.bookingStatusHistory.deleteMany();
  await db.review.deleteMany();
  await db.payment.deleteMany();
  await db.communityParticipant.deleteMany();
  await db.communityRequest.deleteMany();
  await db.urgentRequest.deleteMany();
  await db.booking.deleteMany();
  await db.aiConversation.deleteMany();
  await db.savedProfessional.deleteMany();
  await db.portfolioItem.deleteMany();
  await db.professionalAvailability.deleteMany();
  await db.professionalDocument.deleteMany();
  await db.professionalSkill.deleteMany();
  await db.professionalProfile.deleteMany();
  await db.customerAddress.deleteMany();
  await db.passwordResetToken.deleteMany();
  await db.user.deleteMany();
  await db.service.deleteMany();
  await db.serviceCategory.deleteMany();
  await db.locality.deleteMany();
  await db.city.deleteMany();

  // ─── Cities & localities ──
  const cities: Record<string, { id: string; lat: number; lng: number }> = {};
  const localities: Record<string, { id: string; lat: number; lng: number; cityId: string }> = {};
  let totalLocalities = 0;

  for (const c of CITIES) {
    const createdCity = await db.city.create({
      data: { name: c.name, state: c.state, centerLat: c.lat, centerLng: c.lng, isActive: true },
    });
    cities[c.name] = { id: createdCity.id, lat: c.lat, lng: c.lng };
    for (const loc of c.localities) {
      const createdLoc = await db.locality.create({
        data: { cityId: createdCity.id, name: loc.name, lat: loc.lat, lng: loc.lng, isUnderserved: loc.isUnderserved },
      });
      localities[`${c.name}:${loc.name}`] = { id: createdLoc.id, lat: loc.lat, lng: loc.lng, cityId: createdCity.id };
      if (c.name === "Jorhat") {
        localities[loc.name] = { id: createdLoc.id, lat: loc.lat, lng: loc.lng, cityId: createdCity.id };
      }
      totalLocalities++;
    }
  }
  const jorhat = cities["Jorhat"];

  // ─── Catalogue ──
  const categories: Record<string, { id: string; base: number }> = {};
  const services: Record<string, { id: string; base: number; categoryId: string }> = {};
  let order = 0;
  for (const cat of CATEGORIES) {
    const created = await db.serviceCategory.create({
      data: {
        name: cat.name, slug: cat.slug, description: cat.description,
        icon: cat.icon, basePriceFrom: cat.from, sortOrder: order++,
      },
    });
    categories[cat.slug] = { id: created.id, base: cat.from };
    for (const svc of cat.services) {
      const s = await db.service.create({
        data: {
          categoryId: created.id, name: svc.name, slug: svc.slug,
          description: `${svc.name} — professional service under ${cat.name}.`,
          basePriceFrom: svc.from, durationMinutes: svc.minutes ?? 60,
        },
      });
      services[svc.slug] = { id: s.id, base: svc.from, categoryId: created.id };
    }
  }

  // ─── Users ──
  const passwordHash = await bcrypt.hash("Demo@1234", 10);
  const admin = await db.user.create({
    data: {
      email: "admin@demo.kaamora.in", passwordHash, role: "ADMIN", name: "Operations Admin",
      phone: "+91 90000 00000", cityId: jorhat.id, onboardingComplete: true,
    },
  });
  const customer = await db.user.create({
    data: {
      email: "customer@demo.kaamora.in", passwordHash, role: "CUSTOMER", name: "Priyanka Sharma",
      phone: "+91 90000 00001", cityId: jorhat.id, onboardingComplete: true,
    },
  });
  const customer2 = await db.user.create({
    data: {
      email: "neighbor@demo.kaamora.in", passwordHash, role: "CUSTOMER", name: "Babin Gogoi",
      phone: "+91 90000 00002", cityId: jorhat.id, onboardingComplete: true,
    },
  });
  const customer3 = await db.user.create({
    data: {
      email: "neighbor2@demo.kaamora.in", passwordHash, role: "CUSTOMER", name: "Mitali Phukan",
      phone: "+91 90000 00003", cityId: jorhat.id, onboardingComplete: true,
    },
  });

  await db.customerAddress.createMany({
    data: [
      { userId: customer.id, label: "Home", line1: "KB Road, Near Jorhat Gymkhana Club", localityId: localities["Tarajan"].id, cityId: jorhat.id, lat: 26.7682, lng: 94.1853, isDefault: true },
      { userId: customer2.id, label: "Home", line1: "AT Road, Opposite Marwari Patty", localityId: localities["Tarajan"].id, cityId: jorhat.id, lat: 26.7651, lng: 94.1822, isDefault: true },
      { userId: customer3.id, label: "Home", line1: "Tarajan Borghula, Lane 3", localityId: localities["Tarajan"].id, cityId: jorhat.id, lat: 26.7711, lng: 94.1788, isDefault: true },
    ],
  });

  // ─── Professionals ──
  const profs: Record<string, { profileId: string; userId: string }> = {};
  for (const p of PROFESSIONALS) {
    const cityName = ("city" in p && typeof p.city === "string") ? p.city : "Jorhat";
    const city = cities[cityName];
    const loc = localities[`${cityName}:${p.locality}`] ?? localities[p.locality];
    const u = await db.user.create({
      data: {
        email: p.email, passwordHash, role: "PROFESSIONAL", name: p.name, phone: p.phone,
        cityId: city.id, onboardingComplete: true,
      },
    });
    const profile = await db.professionalProfile.create({
      data: {
        userId: u.id, headline: p.headline, bio: p.bio, experienceYears: p.experience,
        serviceRadiusKm: p.radius, cityId: city.id, localityId: loc.id,
        lat: loc.lat + (Math.random() - 0.5) * 0.01, lng: loc.lng + (Math.random() - 0.5) * 0.01,
        isOnline: p.online, verificationStatus: p.status,
        verifiedAt: p.status === "VERIFIED" ? new Date(Date.now() - 30 * 86400000) : null,
        completedJobsCount: p.completed, avgRating: p.rating, ratingCount: p.ratingCount,
        passportCode: `${p.name.split(" ")[0].toLowerCase()}-${Math.random().toString(36).slice(2, 8)}`,
        profileCompletion: p.status === "VERIFIED" ? 90 : 60,
      },
    });
    for (const catSlug of p.categories) {
      await db.professionalSkill.create({
        data: { professionalId: profile.id, categoryId: categories[catSlug].id, experienceYears: p.experience },
      });
    }
    for (let weekday = 1; weekday <= 6; weekday++) {
      await db.professionalAvailability.create({
        data: { professionalId: profile.id, weekday, startMinute: 8 * 60, endMinute: 18 * 60, isEnabled: true },
      });
    }
    profs[p.email] = { profileId: profile.id, userId: u.id };
  }

  // Pending verification documents for the admin demo (private demo file)
  const demoUploadDir = path.join(process.env.UPLOAD_DIR ?? path.join(process.cwd(), "uploads"), "demo");
  mkdirSync(demoUploadDir, { recursive: true });
  const demoIdPath = path.join(demoUploadDir, "id-proof-parash.txt");
  writeFileSync(demoIdPath, "DEMO DOCUMENT — Aadhaar (masked) of Parash Gogoi. Replace via real upload flow in production.");
  const parash = profs["parash.gogoi@demo.kaamora.in"];
  await db.professionalDocument.create({
    data: { professionalId: parash.profileId, docType: "ID_PROOF", fileName: "aadhaar-parash.txt", storagePath: demoIdPath, mimeType: "text/plain", status: "PENDING" },
  });

  // Portfolio images for passport demo
  await db.portfolioItem.createMany({
    data: [
      { professionalId: profs["professional@demo.kaamora.in"].profileId, caption: "Overhead tank plumbing — Tarajan", storagePath: "demo://portfolio-1", mimeType: "text/plain" },
      { professionalId: profs["professional@demo.kaamora.in"].profileId, caption: "Submersible pump rewiring — Sadar", storagePath: "demo://portfolio-2", mimeType: "text/plain" },
    ],
  });

  // ─── Bookings across the lifecycle (demo customer = Priyanka) ──
  const bhaskar = profs["professional@demo.kaamora.in"];
  const jitumoni = profs["jitumoni.das@demo.kaamora.in"];
  const now = Date.now();

  async function history(bookingId: string, rows: Array<[string | null, string, string]>) {
    for (const [from, to, role] of rows) {
      await db.bookingStatusHistory.create({ data: { bookingId, fromStatus: from, toStatus: to, changedByRole: role } });
    }
  }

  // 1) REVIEWED — fully closed loop
  const b1 = await db.booking.create({
    data: {
      code: "KMB-DEMO01", customerId: customer.id, professionalId: bhaskar.profileId,
      serviceId: services["plumbing-leak-pipe"].id, categoryId: categories["plumbing"].id,
      kind: "STANDARD", status: "REVIEWED",
      problemDescription: "Kitchen drain pipe leaking under the sink since morning.",
      addressText: "KB Road, Near Jorhat Gymkhana Club, Tarajan", cityId: jorhat.id, localityId: localities["Tarajan"].id,
      lat: 26.7682, lng: 94.1853, scheduledAt: new Date(now - 3 * 86400000), acceptedAt: new Date(now - 4 * 86400000),
      completedAt: new Date(now - 3 * 86400000 + 5400000), paymentConfirmedAt: new Date(now - 2 * 86400000),
    },
  });
  await history(b1.id, [["REQUESTED", "ACCEPTED", "PROFESSIONAL"], ["ACCEPTED", "QUOTATION_SUBMITTED", "PROFESSIONAL"], ["QUOTATION_SUBMITTED", "QUOTATION_APPROVED", "CUSTOMER"], ["QUOTATION_APPROVED", "SCHEDULED", "CUSTOMER"], ["SCHEDULED", "PROFESSIONAL_EN_ROUTE", "PROFESSIONAL"], ["PROFESSIONAL_EN_ROUTE", "IN_PROGRESS", "PROFESSIONAL"], ["IN_PROGRESS", "COMPLETED", "PROFESSIONAL"], ["COMPLETED", "PAYMENT_CONFIRMED", "CUSTOMER"], ["PAYMENT_CONFIRMED", "REVIEWED", "CUSTOMER"]]);
  const q1 = await db.quotation.create({
    data: { bookingId: b1.id, professionalId: bhaskar.profileId, labourTotal: 350, materialTotal: 180, total: 530, status: "APPROVED", note: "Includes replacement 1.5m drain pipe segment and seals.", validUntil: new Date(now + 86400000) },
  });
  await db.quotationItem.createMany({
    data: [
      { quotationId: q1.id, kind: "LABOUR", description: "Pipe repair labour", qty: 1, unitPrice: 350, lineTotal: 350 },
      { quotationId: q1.id, kind: "MATERIAL", description: "1.5m PVC drain pipe + seals", qty: 1, unitPrice: 180, lineTotal: 180 },
    ],
  });
  await db.payment.create({
    data: { bookingId: b1.id, payerId: customer.id, payeeId: bhaskar.userId, amount: 530, method: "DEMO", status: "PAID", isDemo: true, idempotencyKey: `demo-pay-${b1.code}`, providerOrderId: "demo_order_1", providerPaymentId: "demo_pay_1", createdAt: new Date(now - 2 * 86400000) },
  });
  await db.review.create({
    data: { bookingId: b1.id, customerId: customer.id, professionalId: bhaskar.profileId, rating: 5, comment: "Fixed the leak quickly, explained what caused it. Very tidy work." },
  });

  // 2) QUOTATION_SUBMITTED — demo gold path (customer approves in demo script)
  const b2 = await db.booking.create({
    data: {
      code: "KMB-DEMO02", customerId: customer.id, professionalId: bhaskar.profileId,
      serviceId: services["plumbing-tap-repair"].id, categoryId: categories["plumbing"].id,
      kind: "STANDARD", status: "QUOTATION_SUBMITTED",
      problemDescription: "Bathroom tap dripping continuously; handle feels loose.",
      addressText: "KB Road, Near Jorhat Gymkhana Club, Tarajan", cityId: jorhat.id, localityId: localities["Tarajan"].id,
      lat: 26.7682, lng: 94.1853, acceptedAt: new Date(now - 3600000),
    },
  });
  await history(b2.id, [["REQUESTED", "ACCEPTED", "PROFESSIONAL"], ["ACCEPTED", "QUOTATION_SUBMITTED", "PROFESSIONAL"]]);
  const q2 = await db.quotation.create({
    data: { bookingId: b2.id, professionalId: bhaskar.profileId, labourTotal: 150, materialTotal: 120, total: 270, status: "SUBMITTED", note: "Ceramic disc cartridge replacement likely; will confirm on opening.", validUntil: new Date(now + 2 * 86400000) },
  });
  await db.quotationItem.createMany({
    data: [
      { quotationId: q2.id, kind: "LABOUR", description: "Tap repair labour", qty: 1, unitPrice: 150, lineTotal: 150 },
      { quotationId: q2.id, kind: "MATERIAL", description: "Ceramic disc cartridge", qty: 1, unitPrice: 120, lineTotal: 120 },
    ],
  });

  // 3) REQUESTED — new job awaiting the professional demo account
  const b3 = await db.booking.create({
    data: {
      code: "KMB-DEMO03", customerId: customer.id,
      serviceId: services["pump-inspection"].id, categoryId: categories["water-pump-repair"].id,
      kind: "STANDARD", status: "REQUESTED",
      problemDescription: "Water pump running but no water reaching the overhead tank.",
      addressText: "KB Road, Near Jorhat Gymkhana Club, Tarajan", cityId: jorhat.id, localityId: localities["Tarajan"].id,
      lat: 26.7682, lng: 94.1853,
    },
  });
  await history(b3.id, [[null, "REQUESTED", "CUSTOMER"]]);

  // 4) IN_PROGRESS — with Jitumoni
  const b4 = await db.booking.create({
    data: {
      code: "KMB-DEMO04", customerId: customer2.id, professionalId: jitumoni.profileId,
      serviceId: services["electrical-wiring"].id, categoryId: categories["electrical"].id,
      kind: "STANDARD", status: "IN_PROGRESS",
      problemDescription: "Drawing room switchboard sparking; two sockets not working.",
      addressText: "AT Road, Opposite Marwari Patty, Tarajan", cityId: jorhat.id, localityId: localities["Tarajan"].id,
      lat: 26.7651, lng: 94.1822, scheduledAt: new Date(now + 3600000), acceptedAt: new Date(now - 86400000),
    },
  });
  await history(b4.id, [["REQUESTED", "ACCEPTED", "PROFESSIONAL"], ["ACCEPTED", "QUOTATION_SUBMITTED", "PROFESSIONAL"], ["QUOTATION_SUBMITTED", "QUOTATION_APPROVED", "CUSTOMER"], ["QUOTATION_APPROVED", "SCHEDULED", "PROFESSIONAL"], ["SCHEDULED", "PROFESSIONAL_EN_ROUTE", "PROFESSIONAL"], ["PROFESSIONAL_EN_ROUTE", "IN_PROGRESS", "PROFESSIONAL"]]);
  const q3 = await db.quotation.create({
    data: { bookingId: b4.id, professionalId: jitumoni.profileId, labourTotal: 400, materialTotal: 260, total: 660, status: "APPROVED", note: "Switchboard module + MCB replacement.", validUntil: new Date(now + 86400000) },
  });
  await db.quotationItem.createMany({
    data: [
      { quotationId: q3.id, kind: "LABOUR", description: "Switchboard repair labour", qty: 1, unitPrice: 400, lineTotal: 400 },
      { quotationId: q3.id, kind: "MATERIAL", description: "Modular switchboard parts + MCB", qty: 1, unitPrice: 260, lineTotal: 260 },
    ],
  });

  // 5) CANCELLED
  const b5 = await db.booking.create({
    data: {
      code: "KMB-DEMO05", customerId: customer.id,
      serviceId: services["cleaning-bathroom"].id, categoryId: categories["home-cleaning"].id,
      kind: "STANDARD", status: "CANCELLED", cancellationReason: "Family function postponed; will rebook later.",
      problemDescription: "Deep cleaning of two bathrooms before a family function.",
      addressText: "KB Road, Near Jorhat Gymkhana Club, Tarajan", cityId: jorhat.id, localityId: localities["Tarajan"].id,
      lat: 26.7682, lng: 94.1853, createdAt: new Date(now - 6 * 86400000),
    },
  });
  await history(b5.id, [[null, "REQUESTED", "CUSTOMER"], ["REQUESTED", "CANCELLED", "CUSTOMER"]]);

  // ─── Community Fix ──
  const cf1 = await db.communityRequest.create({
    data: {
      code: "CFX-DEMO01", creatorId: customer.id, categoryId: categories["plumbing"].id,
      serviceId: services["plumbing-tank-cleaning"].id, cityId: jorhat.id, localityId: localities["Tarajan"].id,
      title: "Overhead tank cleaning — Tarajan (pre-Diwali)",
      description: "Six households in our lane want to clean overhead tanks before the festive season. Looking for one professional visit covering all homes in a day.",
      targetParticipants: 8, currentParticipants: 3, deadline: new Date(now + 4 * 86400000),
      status: "OPEN",
    },
  });
  await db.communityParticipant.createMany({
    data: [
      { requestId: cf1.id, userId: customer.id, addressText: "KB Road, Tarajan", shareApproved: null },
      { requestId: cf1.id, userId: customer2.id, addressText: "AT Road, Tarajan" },
      { requestId: cf1.id, userId: customer3.id, addressText: "Tarajan Borghula, Lane 3" },
    ],
  });
  const cf2 = await db.communityRequest.create({
    data: {
      code: "CFX-DEMO02", creatorId: customer3.id, categoryId: categories["pest-control"].id,
      serviceId: services["pest-general"].id, cityId: jorhat.id, localityId: localities["Tarajan"].id,
      title: "General pest control — 4 homes, same building",
      description: "Cockroach and ant problem across ground floor flats. One combined treatment visit would be cheaper for everyone.",
      targetParticipants: 4, currentParticipants: 4, deadline: new Date(now + 2 * 86400000),
      status: "GROUPED",
    },
  });
  await db.communityParticipant.createMany({
    data: [
      { requestId: cf2.id, userId: customer3.id, addressText: "Tarajan Borghula, Lane 3", shareApproved: null },
      { requestId: cf2.id, userId: customer.id, addressText: "KB Road, Tarajan" },
      { requestId: cf2.id, userId: customer2.id, addressText: "AT Road, Tarajan" },
      { requestId: cf2.id, userId: admin.id, addressText: "DEMO participant (admin family flat)" },
    ],
  });

  // ─── FixNow urgent request (open, awaiting professional) ──
  await db.urgentRequest.create({
    data: {
      code: "FIX-DEMO01", customerId: customer2.id, categoryId: categories["plumbing"].id,
      serviceId: services["plumbing-leak-pipe"].id, description: "Burst pipe in the courtyard — water spreading fast, mains closed for now.",
      addressText: "AT Road, Opposite Marwari Patty, Tarajan", cityId: jorhat.id, localityId: localities["Tarajan"].id,
      lat: 26.7651, lng: 94.1822, status: "OPEN",
    },
  });

  // ─── Notifications ──
  await db.notification.createMany({
    data: [
      { userId: customer.id, type: "BOOKING", title: "Quotation ready to review", body: "Bhaskar Neog submitted ₹270 for your tap repair (KMB-DEMO02).", linkUrl: "/customer/bookings" },
      { userId: customer.id, type: "COMMUNITY", title: "Neighbours joined your group", body: "2 neighbours joined your tank cleaning group in Tarajan.", linkUrl: "/customer/community" },
      { userId: bhaskar.userId, type: "BOOKING", title: "New job request nearby", body: "Water pump inspection request in Tarajan (KMB-DEMO03).", linkUrl: "/professional/jobs" },
      { userId: admin.id, type: "VERIFICATION", title: "Verification pending", body: "Parash Gogoi submitted ID documents for review.", linkUrl: "/admin/verifications" },
    ],
  });

  await db.auditLog.create({
    data: { actorUserId: admin.id, action: "SEED_DEMO_DATA", entityType: "system", metadataJson: JSON.stringify({ city: "Jorhat", professionals: PROFESSIONALS.length }) },
  });

  console.log("Seed complete:");
  console.log(`  Cities: ${CITIES.map((c) => c.name).join(", ")} (${totalLocalities} localities)`);
  console.log(`  Categories: ${CATEGORIES.length}, Services: ${Object.keys(services).length}`);
  console.log(`  Users: ${5 + PROFESSIONALS.length} (3 customers + admin + ${PROFESSIONALS.length} professionals)`);
  console.log(`  Bookings: 5 · Community: 2 · Urgent: 1`);
  console.log("  Demo logins (password Demo@1234):");
  console.log("    customer@demo.kaamora.in · professional@demo.kaamora.in · admin@demo.kaamora.in");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => db.$disconnect());
