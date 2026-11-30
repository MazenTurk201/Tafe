import { floorsApi } from '@/api';
import type { Floor } from '@/types';
import { useApi } from './useApi';

export function useFloors() {
  return useApi<Floor[]>((signal) => floorsApi.list(signal), [], []);
}
