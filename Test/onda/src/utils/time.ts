export const pad = (n: number) => String(n).padStart(2, '0');

export const toDateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const parseDateKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const minutesOfDay = (iso: string) => {
  const d = new Date(iso);
  return d.getHours() * 60 + d.getMinutes();
};

/** ISO string ليوم معين + دقايق من أول اليوم */
export const isoAt = (day: Date, minutes: number) =>
  new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minutes).toISOString();

/** 720 → "12 PM" ، 740 → "12:20 PM" */
export function fmtClock(min: number) {
  const h = Math.floor(min / 60) % 24;
  const m = min % 60;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m ? `${h12}:${pad(m)} ${suffix}` : `${h12} ${suffix}`;
}

export const fmtRange = (startIso: string, endIso: string) =>
  `${fmtClock(minutesOfDay(startIso))} – ${fmtClock(minutesOfDay(endIso))}`;

/** 720 → "12:00" (لـ <input type="time">) */
export const minutesToInput = (m: number) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;

export const toTimeInput = (iso: string) => minutesToInput(minutesOfDay(iso));

export const fromTimeInput = (day: Date, v: string) => {
  const [h, m] = v.split(':').map(Number);
  return isoAt(day, h * 60 + m);
};

export const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

/** بداية الأسبوع (الاتنين) */
export function startOfWeek(d: Date) {
  const x = new Date(d);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  x.setHours(0, 0, 0, 0);
  return x;
}
