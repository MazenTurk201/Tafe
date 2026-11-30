import type { Reservation, ReservationInput, RestaurantTable } from '@/types';
import { pad } from '@/utils/time';
import type { AddReservationDTO, CafeTableDTO, ReservationDTO } from './dto';
import { config } from './config';

/** Adapters: شكل الباك (DTO) ↔ شكل الـ UI (Domain). */

export function asList<T>(res: unknown): T[] {
  if (Array.isArray(res)) return res as T[];
  if (res && typeof res === 'object') {
    const o = res as Record<string, unknown>;
    for (const k of ['items', 'data', 'results', 'rows', 'value']) {
      if (Array.isArray(o[k])) return o[k] as T[];
    }
  }
  return [];
}

/** "T-5" / "Table 12" → 5 / 12 ، ولو مفيش أرقام في الاسم نستخدم الـ id */
export const numberFromName = (name: string | null | undefined, fallback: number) => {
  const m = name?.match(/\d+/);
  return m ? Number(m[0]) : fallback;
};

/* ───────── Tables ───────── */

export const MAIN_FLOOR_ID = 'main';

// الباك مفيهوش طوابق/إحداثيات → بنرتّب الترابيزات في شبكة تلقائيًا (كانفس 880 عرض)
const COLS = 5;
const GAP_X = 160;
const GAP_Y = 150;
const ORIGIN_X = 70;
const ORIGIN_Y = 40;

export function toTable(d: CafeTableDTO, index: number): RestaurantTable {
  return {
    id: String(d.id),
    number: numberFromName(d.name, d.id),
    floorId: MAIN_FLOOR_ID,
    x: ORIGIN_X + (index % COLS) * GAP_X,
    y: ORIGIN_Y + Math.floor(index / COLS) * GAP_Y,
    seats: d.capacity,
    shape: d.capacity > 2 ? 'wide' : 'small',
    baseStatus: 'active',
    isOccupied: d.isOccupied,
  };
}

export const tableToDTO = (t: RestaurantTable, name?: string): CafeTableDTO => ({
  id: Number(t.id),
  name: name ?? `Table ${t.number}`,
  capacity: t.seats,
  isOccupied: !!t.isOccupied,
});

/* ───────── Reservations ───────── */

export function toReservation(d: ReservationDTO): Reservation {
  const c = d.customer;
  const tableName = d.tableName ?? d.table?.name;
  return {
    id: String(d.id),
    guestName: d.customerName ?? c?.fullName ?? c?.name ?? c?.userName ?? d.customerId ?? 'Guest',
    phone: c?.phoneNumber ?? '',
    guests: d.guests ?? 1,
    tableId: String(d.tableId),
    tableNumber: numberFromName(tableName, d.tableId),
    start: d.startTime,
    end: d.endTime,
    notes: d.notes ?? '',
    status: d.isCanceled ? 'cancelled' : 'confirmed',
  };
}

/** Date → string للباك */
export function toBackendDate(iso: string): string {
  if (!config.sendLocalTime) return iso;
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
}

export function toAddReservationDTO(i: ReservationInput): AddReservationDTO {
  return {
    tableId: Number(i.tableId),
    startTime: toBackendDate(i.start),
    endTime: toBackendDate(i.end),
    notes: i.notes,
    customerId: i.customerId ?? config.defaultCustomerId,
    guests: i.guests,
  };
}
