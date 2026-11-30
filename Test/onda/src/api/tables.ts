import type { RestaurantTable } from '@/types';
import { asList, tableToDTO, toTable } from './adapters';
import { request } from './client';
import { config } from './config';
import type { CafeTableDTO } from './dto';
import { endpoints } from './endpoints';
import * as mock from './mock';

const fetchAll = async (path: string, signal?: AbortSignal) =>
  asList<CafeTableDTO>(await request<unknown>(path, { signal })).map(toTable);

export const tablesApi = {
  /** GET /api/CafeTables (الباك مفيهوش فلتر بالطابق فـ floorId بيتتجاهل) */
  async listByFloor(floorId: string, signal?: AbortSignal): Promise<RestaurantTable[]> {
    if (config.useMock) return mock.listTables(floorId);
    return fetchAll(endpoints.tables, signal);
  },

  /** POST /api/CafeTables?Name=T-1 */
  async create(name: string): Promise<void> {
    await request<unknown>(endpoints.tables, { method: 'POST', query: { Name: name } });
  },

  /** PATCH /api/CafeTables  body: { id, name, capacity, isOccupied } */
  async update(table: RestaurantTable, patch: { name?: string; capacity?: number; isOccupied?: boolean }) {
    const dto = { ...tableToDTO(table), ...patch };
    await request<unknown>(endpoints.tables, { method: 'PATCH', body: dto });
  },

  /** DELETE /api/CafeTables?id= (soft delete) */
  async remove(id: string): Promise<void> {
    await request<unknown>(endpoints.tables, { method: 'DELETE', query: { id } });
  },

  /** GET /api/CafeTables/Deleted */
  listDeleted: (signal?: AbortSignal) => fetchAll(endpoints.tablesDeleted, signal),

  /** PATCH /api/CafeTables/Restore?id= */
  async restore(id: string): Promise<void> {
    await request<unknown>(endpoints.tableRestore, { method: 'PATCH', query: { id } });
  },
};
