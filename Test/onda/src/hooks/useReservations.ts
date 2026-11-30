import { reservationsApi } from '@/api';
import type { Reservation, ReservationInput, ReservationPatch, ReservationStatus } from '@/types';
import { useApi } from './useApi';

/** حجوزات يوم معين + عمليات الإنشاء/التعديل/الإلغاء (بتعمل reload بعد كل عملية) */
export function useReservations(dateKey: string) {
  const { data, loading, error, reload } = useApi<Reservation[]>(
    (signal) => reservationsApi.list({ date: dateKey }, signal),
    [dateKey],
    [],
  );

  const create = async (input: ReservationInput) => {
    const r = await reservationsApi.create(input);
    reload();
    return r;
  };

  const update = async (id: string, patch: ReservationPatch) => {
    const r = await reservationsApi.update(id, patch);
    reload();
    return r;
  };

  const setStatus = async (id: string, status: ReservationStatus) => {
    const r = await reservationsApi.setStatus(id, status);
    reload();
    return r;
  };

  const remove = async (id: string) => {
    await reservationsApi.remove(id);
    reload();
  };

  return { data, loading, error, reload, create, update, setStatus, remove };
}
