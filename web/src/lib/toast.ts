import { toast } from 'sonner';

const GLOBAL_TOAST_ID = 'fresh-global-toast';
const SUCCESS_DURATION_MS = 1800;
const ERROR_DURATION_MS = 3000;

const ERROR_MESSAGE_PATTERN =
  /\b(gagal|habis|tidak valid|tidak didukung|tidak tersedia|belum tersedia|belum mencukupi|tidak dapat|koneksi|kadaluarsa|kedaluwarsa|kesalahan|wajib|harus|memerlukan kamera|ketik nama|tambah belanja|penuh|maksimal|maksimum|sesi anda berakhir|berakhir|gagal menyinkronkan|diubah kembali|dikembalikan)\b/i;

export function showSuccessToast(message: string): void {
  const trimmed = message.trim();
  if (!trimmed) return;
  toast.success(trimmed, {
    id: GLOBAL_TOAST_ID,
    duration: SUCCESS_DURATION_MS,
  });
}

export function showErrorToast(message: string): void {
  const trimmed = message.trim();
  if (!trimmed) return;
  toast.error(trimmed, {
    id: GLOBAL_TOAST_ID,
    duration: ERROR_DURATION_MS,
  });
}

export function showToast(message: string): void {
  const trimmed = message.trim();
  if (!trimmed) return;
  if (ERROR_MESSAGE_PATTERN.test(trimmed)) {
    showErrorToast(trimmed);
    return;
  }
  showSuccessToast(trimmed);
}
