// KAAMORA brand asset generator — geometry from the official logo artwork:
// tilted teardrop pin + bold X arms + outlined open-end wrench + house with
// four-pane window. Tileless mark; PWA icons render it on the deep-olive tile.
import { mkdirSync, writeFileSync } from "fs";
import sharp from "sharp";

const BRAND = "/home/z/my-project/public/brand";
const ICONS = "/home/z/my-project/public/icons";
mkdirSync(BRAND, { recursive: true });
mkdirSync(ICONS, { recursive: true });

const C = { deep: "#151C08", forest: "#4C621A", lime: "#A4C639", soft: "#D8EB8A", cream: "#F5F9DC" };

function mark({ base, accent, surface }) {
  return `
  <g transform="rotate(45 30 26)">
    <path d="M30 74 C21 61 11 46 11 27 A19 19 0 1 1 49 27 C49 46 39 61 30 74 Z" fill="${base}"/>
  </g>
  <circle cx="30" cy="26" r="8" fill="${surface}"/>
  <g stroke="${base}" stroke-width="28" stroke-linecap="round" fill="none">
    <line x1="58" y1="50" x2="90" y2="18"/>
    <line x1="58" y1="56" x2="88" y2="86"/>
  </g>
  <path d="M52 92 L70 80 L88 92 L88 112 L52 112 Z" fill="${base}"/>
  <g stroke="${surface}" stroke-width="3.5" fill="none">
    <line x1="70" y1="82" x2="70" y2="112"/>
    <line x1="52" y1="97" x2="88" y2="97"/>
  </g>
  <g fill="none" stroke-linecap="round">
    <line x1="30" y1="92" x2="76" y2="40" stroke="${accent}" stroke-width="9"/>
    <line x1="30" y1="92" x2="76" y2="40" stroke="${surface}" stroke-width="3"/>
    <circle cx="82" cy="33" r="11" stroke="${accent}" stroke-width="5" stroke-dasharray="52 17" transform="rotate(-40 82 33)"/>
    <circle cx="82" cy="33" r="11" stroke="${surface}" stroke-width="1.5" stroke-dasharray="52 17" transform="rotate(-40 82 33)"/>
  </g>`;
}

// Tileless marks (transparent background)
const logoOnDark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" role="img" aria-label="KAAMORA logo">
${mark({ base: C.lime, accent: C.cream, surface: C.deep })}
</svg>`;

const logoOnLight = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" role="img" aria-label="KAAMORA mark">
${mark({ base: C.deep, accent: C.deep, surface: C.cream })}
</svg>`;

// Horizontal lockup per the artwork: mark | KAAMORA | tagline (transparent bg)
const logoHorizontal = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 120" role="img" aria-label="KAAMORA — Making Local Work.">
${mark({ base: C.lime, accent: C.cream, surface: C.deep })}
<rect x="152" y="24" width="2.5" height="72" rx="1.25" fill="${C.cream}" opacity="0.4"/>
<text x="184" y="62" font-family="Helvetica, Arial, sans-serif" font-size="38" font-weight="700" letter-spacing="5">
  <tspan fill="${C.cream}">KAAM</tspan><tspan fill="${C.lime}">ORA</tspan>
</text>
<text x="186" y="90" font-family="Helvetica, Arial, sans-serif" font-size="13" font-weight="500" letter-spacing="5.5" fill="${C.cream}" opacity="0.8">MAKING LOCAL WORK.</text>
</svg>`;

writeFileSync(`${BRAND}/logo.svg`, logoOnDark);
writeFileSync(`${BRAND}/logo-mark.svg`, logoOnLight);
writeFileSync(`${BRAND}/logo-horizontal.svg`, logoHorizontal);

// PWA icons: tileless mark centred on the deep-olive tile
const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
<rect width="120" height="120" rx="28" fill="${C.deep}"/>
<g transform="translate(9 6) scale(0.85)">
${mark({ base: C.lime, accent: C.cream, surface: C.deep })}
</g>
</svg>`;

for (const size of [192, 512]) {
  await sharp(Buffer.from(iconSvg)).resize(size, size).png().toFile(`${ICONS}/icon-${size}.png`);
}
await sharp(Buffer.from(iconSvg)).resize(180, 180).png().toFile(`${ICONS}/apple-touch-icon.png`);

const manifest = {
  name: "KAAMORA — Making Local Work.",
  short_name: "KAAMORA",
  description: "Trusted local professionals for repairs, maintenance and essential services across Tier 2 and Tier 3 India.",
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
console.log("Regenerated: tileless pin-X mark, divider lockup, PWA icons");
