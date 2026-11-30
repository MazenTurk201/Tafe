import { del, get, patch, post } from "../lib/request";

export interface SalaryPayment {
  id: number;
  name?: string;
  amount: number;
  month: number;
  year: number;
  paidAt: string;
  employee: {
    userId: string;
    userName: string;
    fullName: string;
  };
}

export interface SalaryPaymentCreateDTO {
  employeeProfileId: string;
  month: number;
  year: number;
  amount: number;
  paidAt: string;
  notes?: string;
}

export const salaryPaymentsApi = {
  getAll: () => get<SalaryPayment[]>("/SalaryPayments"),
  getDeleted: () => get<Array<{ id: number; name?: string }>>("/SalaryPayments/Deleted"),
  create: (data: SalaryPaymentCreateDTO) => post<void>("/SalaryPayments", data),
  delete: (id: number) => del<void>(`/SalaryPayments?id=${id}`),
  restore: (id: number) => patch<void>(`/SalaryPayments/Restore?id=${id}`),
};
