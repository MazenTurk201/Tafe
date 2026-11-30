import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { config } from '@/api';
import type { Reservation, ReservationInput, ReservationPatch, RestaurantTable } from '@/types';
import { fmtRange, fromTimeInput, minutesToInput, toTimeInput } from '@/utils/time';
import { IconClose, IconMail, IconPhone } from './icons';

export interface PanelDraft {
  tableId: string | null;
  /** دقايق من أول اليوم */
  start: number;
  end: number;
}

interface Props {
  mode: 'edit' | 'create';
  reservation?: Reservation;
  draft?: PanelDraft;
  day: Date;
  tables: RestaurantTable[];
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onCreate: (input: ReservationInput) => void;
  onUpdate: (id: string, patch: ReservationPatch) => void;
  onCancel: (id: string) => void;
}

interface FormState {
  name: string;
  phone: string;
  guests: string;
  notes: string;
  tableId: string;
  start: string;
  end: string;
}

function initialState(reservation?: Reservation, draft?: PanelDraft): FormState {
  if (reservation) {
    return {
      name: reservation.guestName,
      phone: reservation.phone,
      guests: String(reservation.guests),
      notes: reservation.notes,
      tableId: reservation.tableId ?? '',
      start: toTimeInput(reservation.start),
      end: toTimeInput(reservation.end),
    };
  }
  return {
    name: '',
    phone: '',
    guests: '2',
    notes: '',
    tableId: draft?.tableId ?? '',
    start: minutesToInput(draft?.start ?? 12 * 60),
    end: minutesToInput(draft?.end ?? 13 * 60 + 30),
  };
}

export function ReservationPanel({
  mode,
  reservation,
  draft,
  day,
  tables,
  busy,
  error,
  onClose,
  onCreate,
  onUpdate,
  onCancel,
}: Props) {
  const [form, setForm] = useState<FormState>(() => initialState(reservation, draft));
  const [localError, setLocalError] = useState<string | null>(null);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const guests = Number(form.guests);
    // الباك مفيهوش اسم ضيف، فالاسم مطلوب بس في وضع الـ mock
    if (config.useMock && !form.name.trim()) return setLocalError('Guest name is required');
    if (!config.useMock && !form.tableId) return setLocalError('Select a table');
    if (!Number.isFinite(guests) || guests < 1) return setLocalError('Guests must be at least 1');
    if (form.end <= form.start) return setLocalError('End time must be after start time');
    setLocalError(null);

    const base = {
      guestName: form.name.trim(),
      phone: form.phone.trim(),
      guests,
      tableId: form.tableId || null,
      start: fromTimeInput(day, form.start),
      end: fromTimeInput(day, form.end),
      notes: form.notes.trim(),
    };

    if (mode === 'create') {
      onCreate(base);
    } else if (reservation) {
      // حجز في الانتظار واتحدد له ترابيزة → يتأكد
      const status = reservation.status === 'waiting' && base.tableId ? 'confirmed' : undefined;
      onUpdate(reservation.id, status ? { ...base, status } : base);
    }
  };

  const title = mode === 'create' ? 'New Reservation' : 'Reservation Table';
  const sub =
    mode === 'create'
      ? 'Pick a table and time'
      : `Table: ${reservation?.tableNumber ?? '—'}  •  Time: ${
          reservation ? fmtRange(reservation.start, reservation.end) : ''
        }`;

  const hasCurrentTable = !reservation?.tableId || tables.some((t) => t.id === reservation.tableId);
  const shownError = localError ?? error;

  return (
    <form className="panel" onSubmit={submit} aria-label={title}>
      <button type="button" className="panel-close" aria-label="Close" onClick={onClose}>
        <IconClose width={18} height={18} />
      </button>
      <h3>{title}</h3>
      <p className="sub">{sub}</p>

      <div className="fields">
        <label className="field">
          <span>Name</span>
          <input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Guest name" />
        </label>

        <div className="grid2">
          <label className="field">
            <span>Guest</span>
            <input
              type="number"
              min={1}
              value={form.guests}
              onChange={(e) => set('guests', e.target.value)}
            />
          </label>
          <label className="field">
            <span>Phone</span>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => set('phone', e.target.value)}
              placeholder="+1 (000) 000-0000"
            />
          </label>
        </div>

        <div className="grid2">
          <label className="field">
            <span>From</span>
            <input type="time" step={900} value={form.start} onChange={(e) => set('start', e.target.value)} />
          </label>
          <label className="field">
            <span>To</span>
            <input type="time" step={900} value={form.end} onChange={(e) => set('end', e.target.value)} />
          </label>
        </div>

        <label className="field">
          <span>Table</span>
          <select value={form.tableId} onChange={(e) => set('tableId', e.target.value)}>
            <option value="">{config.useMock ? 'No table (waiting list)' : 'Select a table'}</option>
            {!hasCurrentTable && reservation && (
              <option value={reservation.tableId ?? ''}>Table {reservation.tableNumber}</option>
            )}
            {tables.map((t) => (
              <option key={t.id} value={t.id} disabled={t.baseStatus === 'in_service'}>
                Table {t.number} · {t.seats} seats
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Notes</span>
          <textarea rows={4} value={form.notes} onChange={(e) => set('notes', e.target.value)} />
        </label>
      </div>

      {shownError && (
        <p className="form-error" role="alert">
          {shownError}
        </p>
      )}

      <div className="panel-actions">
        <a
          className={`btn btn-dark${form.phone ? '' : ' disabled'}`}
          href={form.phone ? `sms:${form.phone}` : undefined}
          aria-disabled={!form.phone}
        >
          <IconMail width={16} height={16} /> Send message
        </a>
        <a
          className={`btn${form.phone ? '' : ' disabled'}`}
          href={form.phone ? `tel:${form.phone}` : undefined}
          aria-disabled={!form.phone}
        >
          <IconPhone width={16} height={16} /> Call
        </a>
        <button type="submit" className="btn btn-orange" disabled={busy}>
          {busy ? 'Saving…' : mode === 'create' ? 'Create' : 'Save'}
        </button>
      </div>

      {mode === 'edit' && reservation && (
        <button type="button" className="link-danger" disabled={busy} onClick={() => onCancel(reservation.id)}>
          Cancel this reservation
        </button>
      )}
    </form>
  );
}
