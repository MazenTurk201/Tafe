import { del, get, patch, post } from "../lib/request";
import type {
  CustomerCreateDTO,
  CustomerProfile,
  CustomerUpdateDTO,
} from "../types/customer";

export const customersApi = {
  getAll: () => get<CustomerProfile[]>("/CustomerProfile"),
  getById: (userId: string) => get<CustomerProfile>(`/CustomerProfile/${userId}`),
  getMyProfile: () => get<CustomerProfile>("/CustomerProfile/Profile"),
  getDeleted: () => get<CustomerProfile[]>("/CustomerProfile/Deleted"),
  search: (term: string) =>
    get<CustomerProfile[]>(`/CustomerProfile/Search/${encodeURIComponent(term)}`),
  create: (data: CustomerCreateDTO) => post<void>("/CustomerProfile", data),
  update: (data: CustomerUpdateDTO) => patch<void>("/CustomerProfile", data),
  delete: (userName: string) =>
    del<void>(`/CustomerProfile/${encodeURIComponent(userName)}`),
  restore: (userName: string) =>
    patch<void>(`/CustomerProfile/Restore/${encodeURIComponent(userName)}`),

  addPoints: (username: string, points: number, reason: string) =>
    post<void>(
      `/CustomerPoints/Add?Username=${encodeURIComponent(username)}&Points=${points}&Reason=${encodeURIComponent(reason)}`
    ),
  deductPoints: (username: string, points: number, reason: string) =>
    post<void>(
      `/CustomerPoints/Deduct?Username=${encodeURIComponent(username)}&Points=${points}&Reason=${encodeURIComponent(reason)}`
    ),
};
