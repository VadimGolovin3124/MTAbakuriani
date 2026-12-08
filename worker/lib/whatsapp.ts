export const HOST_WHATSAPP = '972547927001';
export function normalizePhone(v: string) {
  if (!/^\+?[\d\s().-]+$/.test(v)) return null;
  const n = v.replace(/\D/g, '');
  return /^[1-9]\d{7,14}$/.test(n) ? n : null;
}
