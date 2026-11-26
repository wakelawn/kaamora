import {
  Droplets, Zap, Hammer, WashingMachine, Paintbrush, Sparkles, Bug, Sun, Gauge, Laptop, Settings, Grid3x3, Wrench,
  type LucideIcon,
} from "lucide-react";

// Static map from the ServiceCategory.icon field to lucide components.
export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  droplets: Droplets,
  zap: Zap,
  hammer: Hammer,
  "washing-machine": WashingMachine,
  paintbrush: Paintbrush,
  sparkles: Sparkles,
  bug: Bug,
  sun: Sun,
  gauge: Gauge,
  laptop: Laptop,
  settings: Settings,
  wrench: Wrench,
  "grid-3x3": Grid3x3,
};

export function CategoryIcon({ icon, className }: { icon: string; className?: string }) {
  const Icon = CATEGORY_ICONS[icon] ?? Wrench;
  return <Icon className={className} aria-hidden />;
}
