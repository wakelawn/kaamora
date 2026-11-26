// KAAMORA brand asset generator: logo SVGs + PWA PNG icons + web manifest.
import { mkdirSync, writeFileSync } from "fs";
import sharp from "sharp";

const BRAND = "/home/z/my-project/public/brand";
const ICONS = "/home/z/my-project/public/icons";
mkdirSync(BRAND, { recursive: true });
mkdirSync(ICONS, { recursive: true });

const C = {
  deep: "#151C08",
  forest: "#4C621A",
  lime: "#A4C639",
  soft: "#D8EB8A",
  cream: "#F5F9DC",
};

// Shared mark: location pin + house silhouette + wrench (repair) motif
function mark(inner) {
  return `
  <g>
    <!-- location pin -->
    <path d="M66 16c-12.2 0-21 8.8-21 20.4C45 51.5 66 66 66 66s21-14.5 21-29.6C87 24.8 78.2 16 66 16z" fill="${C.lime}"/>
    <circle cx="66" cy="36" r="10.5" fill="${C.deep}"/>
    <!-- house silhouette inside pin -->
    <path d="M59.5 38.5 66 32.2l6.5 6.3v7.2h-13z" fill="${C.cream}"/>
    <!-- wrench, lower right of pin -->
    <g stroke="${C.cream}" fill="none" stroke-linecap="round">
      <line x1="56" y1="70" x2="73.5" y2="53.5" stroke-width="4.6"/>
      <circle cx="79.5" cy="48" r="6.2" stroke-width="3.8" stroke-dasharray="30 9" transform="rotate(215 79.5 48)"/>
    </g>
    ${inner}
  </g>`;
}

// Full logo tile: K letterform + mark on deep olive tile
const logoFull = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" role="img" aria-label="KAAMORA logo">
  <rect width="96" height="96" rx="22" fill="${C.deep}"/>
  <!-- K stem -->
  <rect x="16" y="23" width="8.5" height="50" rx="3" fill="${C.cream}"/>
  <!-- K arms -->
  <g stroke="${C.cream}" stroke-width="8" stroke-linecap="round">
    <line x1="24" y1="47" x2="37" y2="25"/>
    <line x1="24" y1="49" x2="38" y2="71"/>
  </g>
  ${mark("")}
</svg>`;

// Standalone mark (favicon / app icon): pin on transparent bg with subtle tile
const logoMark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" role="img" aria-label="KAAMORA mark">
  <rect width="96" height="96" rx="22" fill="${C.deep}"/>
  ${mark("")}
</svg>`;

// Horizontal lockup for docs / email
const logoHorizontal = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 96" role="img" aria-label="KAAMORA — Making Local Work">
  <rect width="420" height="96" rx="22" fill="${C.deep}"/>
  <rect x="16" y="23" width="8.5" height="50" rx="3" fill="${C.cream}"/>
  <g stroke="${C.cream}" stroke-width="8" stroke-linecap="round">
    <line x1="24" y1="47" x2="37" y2="25"/>
    <line x1="24" y1="49" x2="38" y2="71"/>
  </g>
  ${mark("")}
  <text x="108" y="52" font-family="Helvetica, Arial, sans-serif" font-size="26" font-weight="700" letter-spacing="4.5" fill="${C.cream}">KAAMORA</text>
  <text x="108" y="72" font-family="Helvetica, Arial, sans-serif" font-size="12" letter-spacing="2.5" fill="${C.lime}">MAKING LOCAL WORK</text>
</svg>`;

writeFileSync(`${BRAND}/logo.svg`, logoFull);
writeFileSync(`${BRAND}/logo-mark.svg`, logoMark);
writeFileSync(`${BRAND}/logo-horizontal.svg`, logoHorizontal);

// PWA PNG icons via sharp
for (const size of [192, 512]) {
  await sharp(Buffer.from(logoFull))
    .resize(size, size)
    .png()
    .toFile(`${ICONS}/icon-${size}.png`);
}
await sharp(Buffer.from(logoFull)).resize(180, 180).png().toFile(`${ICONS}/apple-touch-icon.png`);

// Web manifest
const manifest = {
  name: "KAAMORA — Making Local Work",
  short_name: "KAAMORA",
  description:
    "Trusted local professionals for repairs, maintenance and essential services across Tier 2 and Tier 3 India.",
  start_url: "/",
  display: "standalone",
  background_color: "#F5F9DC",
  theme_color: "#151C08",
  icons: [
    { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
};
writeFileSync("/home/z/my-project/public/manifest.webmanifest", JSON.stringify(manifest, null, 2));
console.log("Brand assets generated");
