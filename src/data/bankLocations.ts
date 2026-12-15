import type { BloodBank } from '../types/schema';

export interface GeoCoords {
  lat: number;
  lng: number;
}

export const BANK_COORDINATES: Record<number, GeoCoords> = {
  1: { lat: 18.9281, lng: 72.8318 }, // Life Care Blood Bank — MG Road, Mumbai
  2: { lat: 18.5226, lng: 73.8414 }, // Red Cross Blood Bank — FC Road, Pune
  3: { lat: 19.1197, lng: 72.8464 }, // City Blood Bank — Andheri, Mumbai
  4: { lat: 18.559, lng: 73.7868 }, // Hope Blood Bank — Baner Road, Pune
  5: { lat: 19.2183, lng: 72.9781 }, // Care Blood Bank — Thane West, Thane
  6: { lat: 19.0178, lng: 72.8478 }, // National Blood Bank — Dadar, Mumbai
  7: { lat: 19.9547, lng: 73.835 }, // Unity Blood Bank — Nashik Road, Nashik
  8: { lat: 18.5158, lng: 73.879 }, // Global Blood Bank — Camp Area, Pune
  9: { lat: 16.705, lng: 74.2433 }, // Safe Life Blood Bank — Kolhapur Road, Kolhapur
  10: { lat: 21.1458, lng: 79.0882 }, // Sunrise Blood Bank — Nagpur Road, Nagpur
};

export function getBankCoordinates(bank: BloodBank): GeoCoords {
  return BANK_COORDINATES[bank.bank_id] ?? { lat: 19.076, lng: 72.8777 };
}

export function getBankMapEmbedUrl(bank: BloodBank): string {
  const { lat, lng } = getBankCoordinates(bank);
  const label = `${bank.bank_name}, ${bank.address}, ${bank.city}`;
  return `https://maps.google.com/maps?q=${lat},${lng}(${encodeURIComponent(label)})&t=&z=15&ie=UTF8&iwloc=&output=embed`;
}

export function getBankDirectionsUrl(bank: BloodBank, origin?: GeoCoords | null): string {
  const { lat, lng } = getBankCoordinates(bank);
  const base = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;
  if (origin) {
    return `${base}&origin=${origin.lat},${origin.lng}`;
  }
  return base;
}

export function haversineDistanceKm(from: GeoCoords, to: GeoCoords): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthKm = 6371;
  const dLat = toRad(to.lat - from.lat);
  const dLng = toRad(to.lng - from.lng);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(from.lat)) *
      Math.cos(toRad(to.lat)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return earthKm * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function formatDistanceKm(km: number): string {
  if (km < 1) return `${Math.max(100, Math.round(km * 1000))} m away`;
  if (km < 20) return `${km.toFixed(1)} km away`;
  return `${Math.round(km)} km away`;
}
