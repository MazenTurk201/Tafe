import type { Reservation, RestaurantTable, TableStatus } from '@/types';
import { minutesOfDay } from './time';

export const isActiveAt = (r: Reservation, minute: number) =>
  minutesOfDay(r.start) <= minute && minute < minutesOfDay(r.end);

/** الحجز اللي شغال على الترابيزة دي في الوقت ده (لو موجود) */
export function reservationAtTable(reservations: Reservation[], tableId: string, minute: number) {
  return reservations.find(
    (r) => r.tableId === tableId && (r.status === 'confirmed' || r.status === 'seated') && isActiveAt(r, minute),
  );
}

/**
 * لون الترابيزة في وقت معين:
 *  - in_service : الترابيزة نفسها مقفولة/صيانة
 *  - occupied   : فيه حجز قاعد (seated)
 *  - reserved   : فيه حجز مأكّد (confirmed)
 *  - available  : فاضية
 *
 * لو الباك بيرجّع الحالة جاهزة، بدّل الدالة دي بقراءة الحقل مباشرة.
 */
export function getTableStatus(table: RestaurantTable, reservations: Reservation[], minute: number): TableStatus {
  if (table.baseStatus === 'in_service') return 'in_service';
  if (table.isOccupied) return 'occupied';
  const r = reservationAtTable(reservations, table.id, minute);
  if (!r) return 'available';
  return r.status === 'seated' ? 'occupied' : 'reserved';
}
