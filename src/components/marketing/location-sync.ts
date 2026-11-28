"use client";

import { useState, useEffect, useCallback } from "react";

export type HeroCity = {
  id: string;
  name: string;
  state: string;
  centerLat: number;
  centerLng: number;
};

const CITY_EVENT = "kaamora:city";
const STORAGE_KEY = "kaamora:selectedCityId";

function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findNearestCity(lat: number, lng: number, cities: HeroCity[]) {
  let best: HeroCity | null = null;
  let minKm = Infinity;
  for (const c of cities) {
    const km = distanceKm(lat, lng, c.centerLat, c.centerLng);
    if (km < minKm) {
      minKm = km;
      best = c;
    }
  }
  return best ? { city: best, distanceKm: Math.round(minKm) } : null;
}

export function useActiveCity(cities: HeroCity[], initialCityId?: string) {
  const fallbackId = initialCityId || cities[0]?.id || "";
  const [cityId, setCityIdState] = useState<string>(fallbackId);
  const [locating, setLocating] = useState(false);
  const [locationNote, setLocationNote] = useState<string | null>(null);

  const selectCity = useCallback((id: string, note?: string | null) => {
    setCityIdState(id);
    if (note !== undefined) setLocationNote(note);
    try {
      localStorage.setItem(STORAGE_KEY, id);
      const url = new URL(window.location.href);
      url.searchParams.set("city", id);
      window.history.replaceState({}, "", url.toString());
      window.dispatchEvent(new CustomEvent(CITY_EVENT, { detail: { id, note } }));
    } catch {
      // ignore storage/history errors
    }
  }, []);

  useEffect(() => {
    const onCityEvent = (e: Event) => {
      const detail = (e as CustomEvent<{ id?: string; note?: string | null }>).detail;
      if (detail?.id) {
        setCityIdState(detail.id);
      }
      if (detail?.note !== undefined) {
        setLocationNote(detail.note);
      }
    };
    window.addEventListener(CITY_EVENT, onCityEvent);
    return () => window.removeEventListener(CITY_EVENT, onCityEvent);
  }, []);

  const detectLocation = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocationNote("Browser geolocation is unavailable.");
      return;
    }
    setLocating(true);
    setLocationNote(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const match = findNearestCity(pos.coords.latitude, pos.coords.longitude, cities);
        if (match) {
          const note =
            match.distanceKm <= 60
              ? `Detected near ${match.city.name} (${match.distanceKm} km away)`
              : `Nearest active hub: ${match.city.name}, ${match.city.state}`;
          selectCity(match.city.id, note);
        }
      },
      (err) => {
        setLocating(false);
        setLocationNote(
          err.code === err.PERMISSION_DENIED
            ? "Location permission denied — pick a city from the list."
            : "Could not read GPS location — pick a city from the list."
        );
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
    );
  }, [cities, selectCity]);

  const activeCity = cities.find((c) => c.id === cityId) ?? cities[0] ?? null;

  return { activeCity, cityId: activeCity?.id ?? "", selectCity, detectLocation, locating, locationNote };
}
