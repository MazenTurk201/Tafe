import { del, get, patch, post } from "../lib/request";
import type {
  CafeTable,
  CafeTableUpdateDTO,
  CanceledReservation,
  ReservationCreateDTO,
} from "../types/cafeTable";

export const tablesApi = {
  getAll: () => get<CafeTable[]>("/CafeTables"),
  getDeleted: () => get<Array<{ id: number; name: string }>>("/CafeTables/Deleted"),
  create: (name: string) => post<void>(`/CafeTables?Name=${encodeURIComponent(name)}`),
  update: (data: CafeTableUpdateDTO) => patch<CafeTable>("/CafeTables", data),
  delete: (id: number) => del<void>(`/CafeTables?id=${id}`),
  restore: (id: number) => patch<void>(`/CafeTables/Restore?id=${id}`),

  getActiveReservations: () => get<CafeTable[]>("/CafeTables/Reservation/Active"),
  getActiveReservationsCount: () => get<number>("/CafeTables/Reservation/Active/Count"),
  addReservation: (data: ReservationCreateDTO) =>
    post<void>("/CafeTables/Reservation/AddReservation", data),
  cancelReservation: (reservationId: number) =>
    del<void>(`/CafeTables/Reservation/CancelReservation?reservationId=${reservationId}`),
  getCanceledReservations: () =>
    get<CanceledReservation[]>("/CafeTables/Reservation/CanceledReservation"),
  restoreReservation: (reservationId: number) =>
    patch<void>(`/CafeTables/Reservation/RestoreReservation?reservationId=${reservationId}`),
};
