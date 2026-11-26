// Geospatial helpers. The SQLite demo deployment stores lat/lng floats and
// computes distance in application code; the production Postgres path uses
// PostGIS (see supabase/migrations). Same semantics, same thresholds.

const EARTH_RADIUS_KM = 6371;

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

/** Approximate distance-based fee bump for urgent dispatch (indicative only). */
export function urgencyBandbox(distanceKm: number): "near" | "mid" | "far" {
  if (distanceKm <= 4) return "near";
  if (distanceKm <= 10) return "mid";
  return "far";
}
