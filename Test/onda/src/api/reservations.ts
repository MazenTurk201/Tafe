import type { Reservation, ReservationInput, ReservationPatch, ReservationStatus } from '@/types';
import { toDateKey } from '@/utils/time';
import { asList, toAddReservationDTO, toReservation } from './adapters';
import { ApiError, request } from './client';
import { config } from './config';
import type { ReservationDTO } from './dto';
import { endpoints } from './endpoints';
import * as mock from './mock';

export interface ListReservationsParams {
  /** YYYY-MM-DD */
  date: string;
  status?: ReservationStatus;
  tableId?: string;
}

/** الباك مبيرجّعش الحجز الجديد بشكل مضمون → نبنيه من الـ input (الـ hook بيعمل reload بعدها) */
const fromInput = (id: string, i: ReservationInput): Reservation => ({
  id,
  guestName: i.guestName,
  phone: i.phone,
  guests: i.guests,
  tableId: i.tableId,
  tableNumber: null,
  start: i.start,
  end: i.end,
  notes: i.notes,
  status: 'confirmed',
});

async function cancel(id: string) {
  await request<unknown>(endpoints.reservationCancel, { method: 'DELETE', query: { reservationId: id } });
}

async function restore(id: string) {
  await request<unknown>(endpoints.reservationRestore, { method: 'PATCH', query: { reservationId: id } });
}

async function add(input: ReservationInput): Promise<Reservation> {
  if (!input.tableId) throw new ApiError(400, 'Select a table first');
  const res = await request<unknown>(endpoints.reservationAdd, {
    method: 'POST',
    body: toAddReservationDTO(input),
  });
  const id = res && typeof res === 'object' && 'id' in res ? String((res as { id: unknown }).id) : 'new';
  return fromInput(id, input);
}

export const reservationsApi = {
  /**
   * GET /api/CafeTables/Reservation/Active
   * الباك بيرجّع كل الحجوزات النشطة (مفيش فلتر بالتاريخ) → بنفلتر على اليوم في الفرونت.
   */
  async list(params: ListReservationsParams, signal?: AbortSignal): Promise<Reservation[]> {
    if (config.useMock) return mock.listReservations(params);
    const res = await request<unknown>(endpoints.reservationsActive, { signal });
    return asList<ReservationDTO>(res)
      .map(toReservation)
      .filter(
        (r) =>
          toDateKey(new Date(r.start)) === params.date &&
          (!params.tableId || r.tableId === params.tableId) &&
          (!params.status || r.status === params.status),
      );
  },

  /** GET /api/CafeTables/Reservation/Active/{id}  (افترضت إن الـ id هو id الحجز) */
  async get(id: string, signal?: AbortSignal): Promise<Reservation> {
    if (config.useMock) return mock.getReservation(id);
    return toReservation(await request<ReservationDTO>(endpoints.reservationActive(id), { signal }));
  },

  /** GET /api/CafeTables/Reservation/Active/Count */
  count: (signal?: AbortSignal) => request<number>(endpoints.reservationsActiveCount, { signal }),

  /** GET /api/CafeTables/Reservation/CanceledReservation */
  async listCanceled(signal?: AbortSignal): Promise<Reservation[]> {
    const res = await request<unknown>(endpoints.reservationsCanceled, { signal });
    return asList<ReservationDTO>(res).map((d) => ({ ...toReservation(d), status: 'cancelled' as const }));
  },

  /** POST /api/CafeTables/Reservation/AddReservation */
  async create(input: ReservationInput): Promise<Reservation> {
    if (config.useMock) return mock.createReservation(input);
    return add(input);
  },

  /**
   * الباك مفيهوش تعديل حجز → بنعمل: إلغاء القديم ← إضافة الجديد،
   * ولو الإضافة فشلت (مثلا تعارض) بنرجّع القديم بـ RestoreReservation.
   * ⚠️ لو عندك endpoint تعديل (PUT/PATCH) استخدمه هنا بدل كده — أنضف وأأمن.
   */
  async update(id: string, patch: ReservationPatch): Promise<Reservation> {
    if (config.useMock) return mock.updateReservation(id, patch);
    await cancel(id);
    try {
      return await add(patch as ReservationInput);
    } catch (e) {
      await restore(id).catch(() => undefined);
      throw e;
    }
  },

  /** الباك بيدعم الإلغاء بس (CancelReservation) — أي status تاني مش مدعوم */
  async setStatus(id: string, status: ReservationStatus): Promise<Reservation> {
    if (config.useMock) return mock.setReservationStatus(id, status);
    if (status === 'cancelled') {
      await cancel(id);
      return { ...fromInput(id, { guestName: '', phone: '', guests: 0, tableId: null, start: '', end: '', notes: '' }), status };
    }
    if (status === 'confirmed') {
      await restore(id);
      return { ...fromInput(id, { guestName: '', phone: '', guests: 0, tableId: null, start: '', end: '', notes: '' }), status };
    }
    throw new ApiError(400, `Status "${status}" is not supported by the backend`);
  },

  /** DELETE /api/CafeTables/Reservation/CancelReservation?reservationId= */
  async remove(id: string): Promise<void> {
    if (config.useMock) return mock.deleteReservation(id);
    await cancel(id);
  },

  /** PATCH /api/CafeTables/Reservation/RestoreReservation?reservationId= */
  restore,
};
