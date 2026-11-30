import { tablesApi } from '@/api';
import type { RestaurantTable } from '@/types';
import { useApi } from './useApi';

export function useTables(floorId: string | null) {
  return useApi<RestaurantTable[]>(
    (signal) => (floorId ? tablesApi.listByFloor(floorId, signal) : Promise.resolve([])),
    [floorId],
    [],
  );
}
