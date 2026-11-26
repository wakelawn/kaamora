"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

// Leaflet touches `window` at import time — load it client-side only.
const CityDemandMap = dynamic(() => import("./city-map").then((m) => m.CityDemandMap), {
  ssr: false,
  loading: () => <Skeleton className="h-[468px] w-full rounded-2xl" />,
});

export type { MapPoint } from "./city-map";
export { CityDemandMap };
