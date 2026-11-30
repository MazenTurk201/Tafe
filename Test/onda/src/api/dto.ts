/**
 * DTOs — شكل الداتا زي ما الباك (ASP.NET, camelCase) بيبعتها/بيستقبلها.
 * الـ request bodies واخدها من الـ Swagger. الـ responses مش ظاهرة في الـ Swagger
 * فالحقول الاختيارية (؟) تخمين — ابعتلي JSON الرد الحقيقي وأظبطها.
 */

/** GET /api/CafeTables  +  PATCH body */
export interface CafeTableDTO {
  id: number;
  name: string;
  capacity: number;
  isOccupied: boolean;
  isDeleted?: boolean;
}

/** GET /api/CafeTables/Reservation/Active */
export interface ReservationDTO {
  id: number;
  tableId: number;
  tableName?: string | null;
  table?: { id?: number; name?: string } | null;
  startTime: string;
  endTime: string;
  notes?: string | null;
  customerId?: string | null;
  customerName?: string | null;
  customer?: { userName?: string; fullName?: string; name?: string; phoneNumber?: string } | null;
  guests?: number;
  isCanceled?: boolean;
}

/** POST /api/CafeTables/Reservation/AddReservation */
export interface AddReservationDTO {
  tableId: number;
  startTime: string;
  endTime: string;
  notes: string;
  customerId: string;
  guests: number;
}
