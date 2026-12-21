// --- Open-now check from the "hours" string (e.g. "Tue–Sun · 5:00 PM – 11:00 PM") ---
export function isOpenNow(hours: string | undefined): boolean {
  if (!hours) return false;
  // Extract the time range — match "H:MM AM/PM – H:MM AM/PM" at the end
  const m = hours.match(/(\d{1,2}):(\d{2})\s*(AM|PM)\s*[–-]\s*(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!m) return false;
  const toMinutes = (h: string, mm: string, ap: string) => {
    let hh = parseInt(h, 10);
    const mmm = parseInt(mm, 10);
    const upper = ap.toUpperCase();
    if (upper === 'PM' && hh !== 12) hh += 12;
    if (upper === 'AM' && hh === 12) hh = 0;
    return hh * 60 + mmm;
  };
  const openMin = toMinutes(m[1], m[2], m[3]);
  const closeMin = toMinutes(m[4], m[5], m[6]);
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  if (closeMin > openMin) {
    return nowMin >= openMin && nowMin <= closeMin;
  }
  // Wraps past midnight
  return nowMin >= openMin || nowMin <= closeMin;
}
