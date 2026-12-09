const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY = 864e5;

// Today at local midnight, expressed as a UTC timestamp so day math ignores DST.
export const todayUtc = () => { const n = new Date(); return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()); };
const toIso = ms => new Date(ms).toISOString().slice(0, 10);

export const daysUntil = iso => { const [y, m, d] = iso.split('-').map(Number); return Math.round((Date.UTC(y, m - 1, d) - todayUtc()) / DAY); };
export const statusFor = days => (days <= 0 ? 'Expired' : days <= 30 ? 'Expiring Soon' : 'Active');
export const formatDate = iso => { const [y, m, d] = iso.split('-'); return `${MONTHS[+m - 1]} ${d}, ${y}`; };
export const isoFromOffset = days => toIso(todayUtc() + days * DAY);
export const todayLabel = () => formatDate(toIso(todayUtc()));

// Derives every date-dependent label from the stored expiry date.
export const withStatus = b => { const days = daysUntil(b.expiry); return { ...b, days, status: statusFor(days), date: formatDate(b.expiry), notice: days <= 7 }; };
export const todayIso = () => toIso(todayUtc());
