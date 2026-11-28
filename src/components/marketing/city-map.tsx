"use client";

import { useEffect } from "react";
import { MapContainer, TileLayer, CircleMarker, Tooltip, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";

function MapRecenter({ center }: { center: { lat: number; lng: number } }) {
  const map = useMap();
  useEffect(() => {
    map.setView([center.lat, center.lng], 11, { animate: true });
  }, [map, center.lat, center.lng]);
  return null;
}

export type MapPoint = {
  locality: string;
  lat: number;
  lng: number;
  demand: number; // demo booking count
  professionals: number;
  underserved: boolean;
};

/**
 * Anonymized city-level demand map (demo data, labelled). Circle size encodes
 * demand; solid lime = active demand, dashed ring = underserved neighbourhood.
 */
export function CityDemandMap({
  center,
  points,
}: {
  center: { lat: number; lng: number };
  points: MapPoint[];
}) {
  const maxDemand = Math.max(1, ...points.map((p) => p.demand));

  useEffect(() => {
    // Ensure Leaflet tiles resize correctly inside the card
    window.dispatchEvent(new Event("resize"));
  }, []);

  return (
    <div className="overflow-hidden rounded-2xl border border-border">
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={11}
        scrollWheelZoom={false}
        style={{ height: 420, width: "100%" }}
        attributionControl
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapRecenter center={center} />
        {points.map((p) => {
          const radius = 10 + (p.demand / maxDemand) * 22;
          return (
            <CircleMarker
              key={p.locality}
              center={[p.lat, p.lng]}
              radius={radius}
              pathOptions={{
                color: p.underserved ? "#A4C639" : "#4C621A",
                weight: p.underserved ? 2.5 : 1.5,
                dashArray: p.underserved ? "5 4" : undefined,
                fillColor: p.underserved ? "transparent" : "#A4C639",
                fillOpacity: p.underserved ? 0.12 : 0.45,
              }}
            >
              <Tooltip direction="top" offset={[0, -4]}>
                <strong>{p.locality}</strong>
                <br />
                Demand: {p.demand} bookings
                <br />
                Active professionals: {p.professionals}
                {p.underserved && <><br />⚠ Underserved neighbourhood</>}
              </Tooltip>
            </CircleMarker>
          );
        })}
      </MapContainer>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border bg-card px-4 py-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-lime-brand/50 ring-1 ring-olive-forest" /> Service demand
        </span>
        <span className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full border-2 border-dashed border-lime-brand bg-transparent" /> Underserved neighbourhood
        </span>
        <span className="ml-auto">Anonymized · City demand overview</span>
      </div>
    </div>
  );
}
