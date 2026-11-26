// KAAMORA brand asset generator — mark geometry from the official
// Brand Identity Kit: pin-K monogram + chevron arms + diagonal wrench +
// house glyph. Outputs logo SVGs, PWA PNG icons and the web manifest.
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

// Shared mark geometry on a 120×120 grid (matches src/components/layout/logo.tsx)
function mark({ tile, base, accent }) {
  return `
  <rect width="120" height="120" rx="28" fill="${tile}"/>
  <g fill="${base}">
    <rect x="24" y="10" width="34" height="52" rx="16"/>
    <path d="M24 50 L41 86 L58 50 Z" stroke="${base}" stroke-width="8" stroke-linejoin="round"/>
  </g>
  <circle cx="41" cy="28" r="9.5" fill="${tile}"/>
  <g stroke="${base}" stroke-width="16" stroke-linecap="round" fill="none">
    <line x1="58" y1="46" x2="87" y2="15"/>
    <line x1="58" y1="52" x2="90" y2="93"/>
  </g>
  <g stroke="${accent}" fill="none" stroke-linecap="round">
    <line x1="33" y1="97" x2="79" y2="37" stroke-width="10"/>
    <circle cx="84" cy="29" r="12" stroke-width="6.5" stroke-dasharray="56.5 18.9" transform="rotate(-38 84 29)"/>
  </g>
  <path d="M14 92 L24 82.5 L34 92 L34 103 L14 103 Z" fill="${accent}"/>`;
}

// Dark tile mark (app icon / favicon / hero surfaces)
const logoFull = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" role="img" aria-label="KAAMORA logo">
${mark({ tile: C.deep, base: C.lime, accent: C.cream })}
</svg>`;

// Lime chip mark (light surfaces, per kit chip lockup)
const logoChip = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" role="img" aria-label="KAAMORA mark">
${mark({ tile: C.lime, base: C.deep, accent: C.deep })}
</svg>`;

// Horizontal lockup: dark tile mark + two-tone wordmark + tagline
const logoHorizontal = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 120" role="img" aria-label="KAAMORA — Making Local Work.">
<rect width="560" height="120" rx="28" fill="${C.deep}"/>
${mark({ tile: C.deep, base: C.lime, accent: C.cream })}
<text x="150" y="60" font-family="Helvetica, Arial, sans-serif" font-size="34" font-weight="700" letter-spacing="5.5">
  <tspan fill="${C.cream}">KAAM</tspan><tspan fill="${C.lime}">ORA</tspan>
</text>
<text x="151" y="88" font-family="Helvetica, Arial, sans-serif" font-size="12" letter-spacing="4.2" fill="${C.cream}" opacity="0.72">MAKING LOCAL WORK.</text>
</svg>`;

writeFileSync(`${BRAND}/logo.svg`, logoFull);
writeFileSync(`${BRAND}/logo-mark.svg`, logoChip);
writeFileSync(`${BRAND}/logo-horizontal.svg`, logoHorizontal);

// PWA PNG icons from the dark tile mark
for (const size of [192, 512]) {
  await sharp(Buffer.from(logoFull)).resize(size, size).png().toFile(`${ICONS}/icon-${size}.png`);
}
await sharp(Buffer.from(logoFull)).resize(180, 180).png().toFile(`${ICONS}/apple-touch-icon.png`);

// Web manifest (unchanged brand tokens)
const manifest = {
  name: "KAAMORA — Making Local Work.",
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
console.log("Brand kit assets regenerated (pin-K mark, chip + dark variants, two-tone lockups)");
