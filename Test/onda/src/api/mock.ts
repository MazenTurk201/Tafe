/**
 * داتا تجريبية في الميموري — بتشتغل لما VITE_USE_MOCK=true.
 * بتحاكي سلوك الباك (409 لو الترابيزة محجوزة في نفس الوقت، 404 لو الحجز مش موجود).
 */
import type {
  Floor,
  Reservation,
  ReservationInput,
  ReservationPatch,
  ReservationStatus,
  RestaurantTable,
  TableShape,
} from '@/types';
import { isoAt, parseDateKey, toDateKey } from '@/utils/time';
import { ApiError } from './client';

const wait = <T>(v: T, ms = 220) => new Promise<T>((r) => setTimeout(() => r(v), ms));
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/* ───────── Floors & tables ───────── */

const floors: Floor[] = [
  { id: 'f1', name: '1st floor', icon: 'home', hasBar: true },
  { id: 'f2', name: '2nd floor', icon: 'building' },
  { id: 'vip', name: 'VIP', icon: 'vip' },
  { id: 'garden', name: 'Garden', icon: 'garden' },
];

const mk = (
  floorId: string,
  number: number,
  x: number,
  y: number,
  seats = 2,
  shape: TableShape = 'small',
  inService = false,
): RestaurantTable => ({
  id: `${floorId}-${number}`,
  number,
  floorId,
  x,
  y,
  seats,
  shape,
  baseStatus: inService ? 'in_service' : 'active',
});

const tables: RestaurantTable[] = [
  // 1st floor
  mk('f1', 1, 150, 50),
  mk('f1', 2, 290, 50),
  mk('f1', 3, 430, 50, 2, 'small', true),
  mk('f1', 4, 570, 50),
  mk('f1', 5, 710, 50),
  mk('f1', 10, 230, 220, 4, 'wide'),
  mk('f1', 13, 560, 220, 4, 'wide'),
  mk('f1', 6, 150, 410),
  mk('f1', 7, 290, 410),
  mk('f1', 8, 430, 410),
  mk('f1', 9, 570, 410),
  mk('f1', 11, 710, 410),
  // 2nd floor
  ...Array.from({ length: 6 }, (_, i) =>
    mk('f2', i + 1, 120 + (i % 3) * 240, 70 + Math.floor(i / 3) * 220, 4, 'wide'),
  ),
  // VIP
  mk('vip', 1, 200, 100, 6, 'wide'),
  mk('vip', 2, 500, 100, 6, 'wide'),
  mk('vip', 3, 200, 330, 6, 'wide'),
  mk('vip', 4, 500, 330, 6, 'wide'),
  // Garden
  ...Array.from({ length: 8 }, (_, i) =>
    mk('garden', i + 1, 100 + (i % 4) * 170, 90 + Math.floor(i / 4) * 220),
  ),
];

const tableNumber = (id: string | null) => (id ? tables.find((t) => t.id === id)?.number ?? null : null);

/* ───────── Reservations ───────── */

interface Seed {
  name: string;
  phone: string;
  guests: number;
  table: string | null;
  from: string;
  to: string;
  status: ReservationStatus;
  notes?: string;
}

const seeds: Seed[] = [
  {
    name: 'Alex Smith',
    phone: '+1 (646) 555-0243',
    guests: 3,
    table: 'f1-5',
    from: '12:00',
    to: '15:00',
    status: 'confirmed',
    notes:
      "I will be with my fiancée-to-be and I'd like to propose to her. We would really appreciate a quiet, private spot where I can get down on one knee.",
  },
  { name: 'Michael Johnson', phone: '+1 (213) 555-0174', guests: 2, table: 'f1-2', from: '12:00', to: '12:45', status: 'confirmed' },
  { name: 'Jessica Wilson', phone: '+1 (646) 555-0243', guests: 2, table: 'f1-8', from: '11:30', to: '13:20', status: 'seated' },
  { name: 'Christopher Miller', phone: '+1 (415) 555-0312', guests: 2, table: 'f1-11', from: '12:15', to: '15:00', status: 'confirmed' },
  { name: 'Sofia Garcia', phone: '+1 (305) 555-0188', guests: 4, table: 'f1-10', from: '11:00', to: '13:00', status: 'seated' },
  { name: 'Isabella Hall', phone: '+1 (917) 555-0103', guests: 2, table: 'f1-9', from: '12:00', to: '13:30', status: 'confirmed' },
  { name: 'Emma Davis', phone: '+1 (212) 555-0126', guests: 4, table: 'f1-13', from: '13:00', to: '15:00', status: 'confirmed' },
  { name: 'Liam Brown', phone: '+1 (718) 555-0165', guests: 2, table: 'f1-1', from: '18:30', to: '20:00', status: 'confirmed' },
  { name: 'William Scott', phone: '+1 (201) 555-0111', guests: 5, table: 'f1-4', from: '19:00', to: '21:00', status: 'confirmed' },
  { name: 'Noah Martinez', phone: '+1 (917) 555-0107', guests: 2, table: 'f2-1', from: '20:00', to: '22:00', status: 'confirmed' },
  { name: 'Olivia Taylor', phone: '+1 (332) 555-0139', guests: 6, table: 'f2-3', from: '19:00', to: '21:30', status: 'confirmed' },
  { name: 'Ethan Clark', phone: '+1 (646) 555-0199', guests: 2, table: null, from: '12:30', to: '13:30', status: 'waiting' },
  { name: 'Lucas Gray', phone: '+1 (347) 555-0171', guests: 3, table: null, from: '13:00', to: '14:00', status: 'waiting' },
  { name: 'Mia Lopez', phone: '+1 (929) 555-0150', guests: 4, table: null, from: '19:30', to: '21:00', status: 'waiting' },
  { name: 'Ava King', phone: '+1 (516) 555-0182', guests: 2, table: null, from: '20:15', to: '21:15', status: 'waiting' },
];

const db: Reservation[] = [];
const seeded = new Set<string>();
let seq = 100;

function seedDay(dateKey: string) {
  if (seeded.has(dateKey)) return;
  seeded.add(dateKey);
  const day = parseDateKey(dateKey);
  const isToday = dateKey === toDateKey(new Date());
  seeds.forEach((s, i) => {
    db.push({
      id: `${dateKey}-${i + 1}`,
      guestName: s.name,
      phone: s.phone,
      guests: s.guests,
      tableId: s.table,
      tableNumber: tableNumber(s.table),
      start: isoAt(day, toMin(s.from)),
      end: isoAt(day, toMin(s.to)),
      notes: s.notes ?? '',
      // "seated" ملهاش معنى في يوم تاني غير النهارده
      status: s.status === 'seated' && !isToday ? 'confirmed' : s.status,
    });
  });
}

function assertNoConflict(tableId: string | null, startIso: string, endIso: string, ignoreId?: string) {
  if (!tableId) return;
  const s = +new Date(startIso);
  const e = +new Date(endIso);
  const clash = db.find(
    (r) =>
      r.id !== ignoreId &&
      r.tableId === tableId &&
      (r.status === 'confirmed' || r.status === 'seated') &&
      +new Date(r.start) < e &&
      +new Date(r.end) > s,
  );
  if (clash) throw new ApiError(409, `Table is already reserved for ${clash.guestName} at that time`);
}

const find = (id: string) => {
  const r = db.find((x) => x.id === id);
  if (!r) throw new ApiError(404, 'Reservation not found');
  return r;
};

/* ───────── API surface (نفس شكل الـ api الحقيقي) ───────── */

export const listFloors = () => wait(clone(floors));

export const listTables = (floorId: string) => wait(clone(tables.filter((t) => t.floorId === floorId)));

export function listReservations(params: { date: string; status?: ReservationStatus; tableId?: string }) {
  seedDay(params.date);
  const out = db.filter(
    (r) =>
      toDateKey(new Date(r.start)) === params.date &&
      (!params.status || r.status === params.status) &&
      (!params.tableId || r.tableId === params.tableId),
  );
  return wait(clone(out));
}

export function getReservation(id: string) {
  return wait(clone(find(id)));
}

export function createReservation(input: ReservationInput) {
  seedDay(toDateKey(new Date(input.start)));
  assertNoConflict(input.tableId, input.start, input.end);
  const r: Reservation = {
    id: `new-${++seq}`,
    guestName: input.guestName,
    phone: input.phone,
    guests: input.guests,
    tableId: input.tableId,
    tableNumber: tableNumber(input.tableId),
    start: input.start,
    end: input.end,
    notes: input.notes,
    status: input.status ?? (input.tableId ? 'confirmed' : 'waiting'),
  };
  db.push(r);
  return wait(clone(r));
}

export function updateReservation(id: string, patch: ReservationPatch) {
  const r = find(id);
  const next = { ...r, ...patch };
  if (next.status === 'confirmed' || next.status === 'seated') {
    assertNoConflict(next.tableId, next.start, next.end, id);
  }
  Object.assign(r, next, { tableNumber: tableNumber(next.tableId) });
  return wait(clone(r));
}

export function setReservationStatus(id: string, status: ReservationStatus) {
  return updateReservation(id, { status });
}

export function deleteReservation(id: string) {
  const i = db.findIndex((x) => x.id === id);
  if (i === -1) throw new ApiError(404, 'Reservation not found');
  db.splice(i, 1);
  return wait(undefined);
}
