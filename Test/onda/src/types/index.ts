/**
 * ============================================================
 *  Domain types — الأنواع اللي الـ UI كله بيشتغل بيها.
 *  دي ثابتة. لو الباك شكله مختلف، عدّل src/api/dto.ts و src/api/adapters.ts بس.
 * ============================================================
 */

export type FloorIcon = 'home' | 'building' | 'vip' | 'garden';

export interface Floor {
  id: string;
  name: string;
  icon: FloorIcon;
  /** يرسم "BAR" على يسار الخريطة */
  hasBar?: boolean;
}

export type TableShape = 'small' | 'wide';

/** حالة الترابيزة نفسها (مش حالتها في وقت معين) */
export type TableBaseStatus = 'active' | 'in_service';

export interface RestaurantTable {
  id: string;
  number: number;
  floorId: string;
  /** إحداثيات على كانفس الخريطة (880 × 540) */
  x: number;
  y: number;
  seats: number;
  shape: TableShape;
  baseStatus: TableBaseStatus;
  /** من الباك: الترابيزة قاعد عليها ناس دلوقتي */
  isOccupied?: boolean;
}

/** حالة الترابيزة اللي بتتلوّن في الخريطة عند وقت معين */
export type TableStatus = 'reserved' | 'available' | 'occupied' | 'in_service';

export type ReservationStatus = 'confirmed' | 'seated' | 'waiting' | 'completed' | 'cancelled';

export interface Reservation {
  id: string;
  guestName: string;
  phone: string;
  guests: number;
  tableId: string | null;
  tableNumber: number | null;
  /** ISO string */
  start: string;
  /** ISO string */
  end: string;
  notes: string;
  status: ReservationStatus;
}

/** اللي بيتبعت عند إنشاء حجز */
export interface ReservationInput {
  guestName: string;
  phone: string;
  guests: number;
  tableId: string | null;
  start: string;
  end: string;
  notes: string;
  status?: ReservationStatus;
  /** id العميل (string) — لو متبعتش بيتاخد من VITE_DEFAULT_CUSTOMER_ID */
  customerId?: string;
}

export type ReservationPatch = Partial<ReservationInput>;
