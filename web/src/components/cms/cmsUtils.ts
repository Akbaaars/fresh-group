export function formatRp(value: number): string {
  return `Rp ${Math.round(value).toLocaleString('id-ID')}`;
}

export function formatCompactRp(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) {
    return `Rp ${(value / 1_000_000_000).toFixed(1).replace('.', ',')} M`;
  }
  if (abs >= 1_000_000) {
    return `Rp ${(value / 1_000_000).toFixed(1).replace('.', ',')} jt`;
  }
  if (abs >= 1_000) {
    return `Rp ${Math.round(value / 1_000).toLocaleString('id-ID')} rb`;
  }
  return formatRp(value);
}

export function formatDateTimeId(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(date);
}

export function formatDateShortId(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(date);
}

export function orderStatusLabel(status: string): string {
  switch (status) {
    case 'pending':
      return 'Menunggu';
    case 'confirmed':
      return 'Dikonfirmasi';
    case 'preparing':
      return 'Disiapkan';
    case 'delivering':
      return 'Dikirim';
    case 'ready_pickup':
      return 'Siap Ambil';
    case 'completed':
      return 'Selesai';
    case 'cancelled':
      return 'Dibatalkan';
    default:
      return status;
  }
}

export function orderStatusBadgeClass(status: string): string {
  switch (status) {
    case 'pending':
    case 'confirmed':
      return 'cms-badge cms-badge-pending';
    case 'preparing':
      return 'cms-badge cms-badge-preparing';
    case 'delivering':
    case 'ready_pickup':
      return 'cms-badge cms-badge-delivering';
    case 'completed':
      return 'cms-badge cms-badge-completed';
    case 'cancelled':
      return 'cms-badge cms-badge-cancelled';
    default:
      return 'cms-badge cms-badge-completed';
  }
}

export function formatOperationalHours(hours?: Record<string, string>): string {
  if (!hours) return '07:00 - 21:00';
  const open = hours.open ?? hours.weekday;
  const close = hours.close;
  if (open && close) return `${open} - ${close}`;
  const firstVal = Object.values(hours).find((value) => value.trim().length > 0);
  return firstVal ?? '07:00 - 21:00';
}

export function downloadCsvFile(filename: string, csv: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

const SAFE_IMAGE_URL_RE =
  /^(?:\/[A-Za-z0-9/_\-.%]+|https?:\/\/[^\s<>'"]+|data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+)$/;

export function isSafeImageUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 350_000) return false;
  return SAFE_IMAGE_URL_RE.test(trimmed);
}

export async function resizeImageFileToDataUrl(
  file: File,
  maxWidth = 1080,
  maxLength = 260_000,
): Promise<string> {
  const allowedTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Gunakan gambar berformat PNG, JPG, WebP, atau GIF.');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Gagal membaca file gambar.'));
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });

  if (rawDataUrl.length <= maxLength && isSafeImageUrl(rawDataUrl)) {
    return rawDataUrl;
  }

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gambar tidak valid atau rusak.'));
    img.src = rawDataUrl;
  });

  const scale = image.width > maxWidth ? maxWidth / image.width : 1;
  const targetWidth = Math.max(1, Math.round(image.width * scale));
  const targetHeight = Math.max(1, Math.round(image.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Browser tidak mendukung pemrosesan gambar.');
  ctx.drawImage(image, 0, 0, targetWidth, targetHeight);

  const qualities = [0.84, 0.72, 0.6];
  for (const quality of qualities) {
    const webp = canvas.toDataURL('image/webp', quality);
    if (webp.length <= maxLength && isSafeImageUrl(webp)) return webp;
    const jpeg = canvas.toDataURL('image/jpeg', quality);
    if (jpeg.length <= maxLength && isSafeImageUrl(jpeg)) return jpeg;
  }

  throw new Error('Ukuran gambar terlalu besar. Gunakan gambar dengan resolusi lebih kecil.');
}
