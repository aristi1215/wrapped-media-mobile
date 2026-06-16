export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

export function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

export function formatImpressions(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1000).toFixed(0)}K`;
  return String(n);
}

export function formatCurrency(amount: number, currency = 'CAD'): string {
  return new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 10);
  if (digits.length < 4) return digits;
  if (digits.length < 7) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function wrapTypeLabel(type: string): string {
  switch (type) {
    case 'full':
      return 'Full Wrap';
    case 'partial':
      return 'Partial Wrap';
    case 'tablet':
      return 'In-Car Tablet';
    default:
      return type;
  }
}

export function platformLabel(platform: string): string {
  switch (platform) {
    case 'uber':
      return 'Uber';
    case 'doordash':
      return 'DoorDash';
    case 'skip':
      return 'Skip the Dishes';
    case 'lyft':
      return 'Lyft';
    case 'other':
      return 'Other';
    default:
      return platform;
  }
}

export function driverStatusLabel(status: string): string {
  switch (status) {
    case 'pending':
      return 'Under Review';
    case 'approved':
      return 'Approved';
    case 'rejected':
      return 'Not Approved';
    case 'suspended':
      return 'Suspended';
    default:
      return status;
  }
}
