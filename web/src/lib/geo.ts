import type { Branch } from '../data/seed';
import { firstOf } from './collections';

export interface Coordinates {
  lat: number;
  lng: number;
}

const EARTH_RADIUS_KM = 6371;

/** Jarak garis lurus (haversine) antara dua titik, dalam kilometer. */
export function distanceKm(from: Coordinates, to: Coordinates): number {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(to.lat - from.lat);
  const dLng = toRad(to.lng - from.lng);
  const lat1 = toRad(from.lat);
  const lat2 = toRad(to.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export interface RankedBranch {
  branch: Branch;
  km: number;
}

/** Cabang terdekat dari satu titik, memakai koordinat cabang dari database. */
export function rankBranches(branches: readonly Branch[], from: Coordinates): RankedBranch[] {
  return branches
    .map((branch) => ({ branch, km: distanceKm(from, branch) }))
    .sort((a, b) => a.km - b.km);
}

export function nearestBranch(branches: readonly Branch[], from: Coordinates): RankedBranch {
  return firstOf(rankBranches(branches, from));
}

export function citiesOfBranches(branches: readonly Branch[]): string[] {
  return Array.from(new Set(branches.map((branch) => branch.city)));
}

/** Format jarak garis lurus dari koordinat perangkat ke koordinat cabang (mis. "±1,2 km"). */
export function formatKm(km: number): string {
  const value = km.toLocaleString('id-ID', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  return `±${value} km`;
}

export function geoErrorMessage(code: number): string {
  if (code === 1) {
    return 'Izin lokasi ditolak. Aktifkan izin lokasi di browser atau pilih cabang manual di bawah.';
  }
  if (code === 2) {
    return 'Lokasi tidak tersedia saat ini. Coba lagi atau pilih cabang manual di bawah.';
  }
  return 'Pencarian lokasi terlalu lama. Coba lagi atau pilih cabang manual di bawah.';
}

export async function geoPermissionState(): Promise<PermissionState | 'unsupported'> {
  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
    return 'unsupported';
  }
  if (!('permissions' in navigator) || typeof navigator.permissions?.query !== 'function') {
    return 'prompt';
  }
  try {
    const status = await navigator.permissions.query({ name: 'geolocation' });
    return status.state;
  } catch {
    return 'prompt';
  }
}

export function detectCurrentCoordinates(): Promise<Coordinates> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      reject(new Error('UNSUPPORTED'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({ lat: position.coords.latitude, lng: position.coords.longitude });
      },
      (error) => {
        reject(error);
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    );
  });
}
