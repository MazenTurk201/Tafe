import { del, get, patch, post } from "../lib/request";

export interface DeliveryProfile {
  userId: string;
  userName: string;
  fullName: string;
  email: string;
  vehicle?: string;
  deliveryFees: number;
}

export interface DeliveryCreateDTO {
  user: {
    firstName: string;
    lastName?: string;
    userName: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
    address?: string;
  };
  vehicle?: string;
  deliveryFees: number;
}

export interface DeliveryUpdateDTO {
  userId: string;
  vehicle?: string;
  deliveryFees: number;
}

export const deliveryApi = {
  getAll: () => get<DeliveryProfile[]>("/DeliveryProfile"),
  getById: (userId: string) => get<DeliveryProfile>(`/DeliveryProfile/${userId}`),
  search: (term: string) =>
    get<DeliveryProfile[]>(`/DeliveryProfile/Search/${encodeURIComponent(term)}`),
  getDeleted: () => get<DeliveryProfile[]>("/DeliveryProfile/Deleted"),
  create: (data: DeliveryCreateDTO) => post<void>("/DeliveryProfile", data),
  update: (data: DeliveryUpdateDTO) => patch<void>("/DeliveryProfile", data),
  delete: (userName: string) =>
    del<void>(`/DeliveryProfile/${encodeURIComponent(userName)}`),
  restore: (userName: string) =>
    patch<void>(`/DeliveryProfile/Restore/${encodeURIComponent(userName)}`),
};
