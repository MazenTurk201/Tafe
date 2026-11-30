import { get, post } from "../lib/request";
import type { ShiftRecord } from "@/types/shifts";

export const ShiftApi = {
  GetAll: () => get<ShiftRecord[]>("/Shifts"),
  GetActive: () => get<ShiftRecord[]>("/Shifts/Active"),
  GetToday: () => get<ShiftRecord[]>("/Shifts/Today"),
  GetByDateRange: (startDate: string, endDate: string) =>
    get<ShiftRecord[]>(`/Shifts/${encodeURIComponent(startDate)}/${encodeURIComponent(endDate)}`),
  GetStatus: () => get<boolean>("/Shifts/Status"),
  OpenShift: (OpeningCash: number) =>
    post<void>(`/Shifts/OpenShift?OpeningCash=${OpeningCash}`),
  CloseShift: (ClosingCash: number) =>
    post<void>(`/Shifts/CloseShift?ClosingCash=${ClosingCash}`),
};