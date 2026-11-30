import { del, get, patch, post } from "../lib/request";
import type {
  CafeTable,
  CafeTableUpdateDTO,
  CanceledReservation,
  ReservationCreateDTO,
  ReservationRecord,
} from "../types/cafeTable";

export const tablesApi = {
  getAll: () => get<CafeTable[]>("/CafeTables"),
  getDeleted: () => get<Array<{ id: number; name: string }>>("/CafeTables/Deleted"),
  create: (name: string, capacity = 4) =>
    post<void>(`/CafeTables?Name=${encodeURIComponent(name)}&Capacity=${capacity}`),
  update: (data: CafeTableUpdateDTO) => patch<CafeTable>("/CafeTables", data),
  delete: (id: number) => del<void>(`/CafeTables?id=${id}`),
  restore: (id: number) => patch<void>(`/CafeTables/Restore?id=${id}`),

  getAllReservations: () => get<ReservationRecord[]>("/CafeTables/Reservation/All"),
  getActiveReservations: () => get<CafeTable[]>("/CafeTables/Reservation/Active"),
  getActiveReservationsCount: () => get<number>("/CafeTables/Reservation/Active/Count"),
  addReservation: (data: ReservationCreateDTO) =>
    post<void>("/CafeTables/Reservation/AddReservation", data),
  updateReservation: (id: number, data: ReservationCreateDTO) =>
    patch<void>(`/CafeTables/Reservation/UpdateReservation?id=${id}`, data),
  cancelReservation: (reservationId: number) =>
    del<void>(`/CafeTables/Reservation/CancelReservation?reservationId=${reservationId}`),
  getCanceledReservations: () =>
    get<CanceledReservation[]>("/CafeTables/Reservation/CanceledReservation"),
  restoreReservation: (reservationId: number) =>
    patch<void>(`/CafeTables/Reservation/RestoreReservation?reservationId=${reservationId}`),
};
