import { del, get, patch, post } from "../lib/request";

export interface InventoryCountRecord {
  id: number;
  name: string;
  actualQuantity: number;
  difference: number;
  systemQuantity: number;
  fullName: string;
  notes?: string;
}

export interface InventoryCountCreateDTO {
  ingredientId: number;
  quantity: number;
  notes?: string;
}

export const inventoryCountApi = {
  getAll: () => get<InventoryCountRecord[]>("/InventoryCount"),
  getDeleted: () => get<Array<{ id: number; name: string }>>("/InventoryCount/Deleted"),
  create: (data: InventoryCountCreateDTO) => post<void>("/InventoryCount", data),
  delete: (id: number) => del<void>(`/InventoryCount?id=${id}`),
  restore: (id: number) => patch<void>(`/InventoryCount/Restore?id=${id}`),
};
