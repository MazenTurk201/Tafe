import type { Floor } from '@/types';
import { MAIN_FLOOR_ID } from './adapters';
import { config } from './config';
import * as mock from './mock';

export const floorsApi = {
  /** الباك مفيهوش Floors → طابق واحد ثابت. لو ضفت endpoint بعدين اربطه هنا. */
  async list(_signal?: AbortSignal): Promise<Floor[]> {
    if (config.useMock) return mock.listFloors();
    return [{ id: MAIN_FLOOR_ID, name: 'Main hall', icon: 'home' }];
  },
};
