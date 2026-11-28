"use client";

import Link from "next/link";
import { LocateFixed, Loader2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CityDemandMap, type MapPoint } from "./city-map-lazy";
import { useActiveCity, type HeroCity } from "./location-sync";

export type CityMapDataset = {
  city: HeroCity;
  points: MapPoint[];
  verifiedProsCount: number;
};

export function CityImpactSection({
  datasets,
  initialCityId,
}: {
  datasets: CityMapDataset[];
  initialCityId?: string;
}) {
  const cities = datasets.map((d) => d.city);
  const { activeCity, cityId, selectCity, detectLocation, locating, locationNote } = useActiveCity(
    cities,
    initialCityId
  );

  const current = datasets.find((d) => d.city.id === cityId) ?? datasets[0];

  if (!current) {
    return (
      <p className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
        City map activates once the first city is seeded.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {datasets.map((d) => {
            const active = d.city.id === current.city.id;
            return (
              <button
                key={d.city.id}
                type="button"
                onClick={() => selectCity(d.city.id, null)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "border-lime-brand bg-[#163832] text-cream"
                    : "border-[#8EB69B]/25 bg-[#0B2B26]/50 text-cream/75 hover:border-lime-brand/50 hover:text-cream"
                }`}
              >
                {d.city.name}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {locationNote && <span className="text-xs text-lime-soft">{locationNote}</span>}
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={detectLocation}
            disabled={locating}
            className="border-[#8EB69B]/30 bg-[#0B2B26]/60 text-xs text-lime-soft hover:bg-olive-hover"
          >
            {locating ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <LocateFixed className="mr-1.5 h-3.5 w-3.5 text-lime-brand" />
            )}
            Use my location
          </Button>
          <Link href={`/services?city=${current.city.id}`}>
            <Button size="sm" variant="ghost" className="text-xs text-lime-soft hover:text-cream">
              {current.verifiedProsCount} verified pros in {activeCity?.name}{" "}
              <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </div>

      {current.points.length > 0 ? (
        <CityDemandMap
          center={{ lat: current.city.centerLat, lng: current.city.centerLng }}
          points={current.points}
        />
      ) : (
        <p className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
          No localities configured for {current.city.name} yet.
        </p>
      )}
    </div>
  );
}
