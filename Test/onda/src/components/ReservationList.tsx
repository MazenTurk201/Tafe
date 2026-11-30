import { useMemo } from 'react';
import type { Reservation } from '@/types';
import { fmtClock, fmtRange, minutesOfDay } from '@/utils/time';

export type ListTab = 'reservation' | 'waiting';

interface Props {
  reservations: Reservation[];
  minute: number;
  query: string;
  tab: ListTab;
  onTab: (t: ListTab) => void;
  selectedId: string | null;
  onSelect: (r: Reservation) => void;
  loading: boolean;
}

const GRADIENTS = [
  ['#fbbf24', '#f97316'],
  ['#60a5fa', '#2563eb'],
  ['#4ade80', '#16a34a'],
  ['#f472b6', '#db2777'],
  ['#a78bfa', '#7c3aed'],
];

function avatarStyle(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 997;
  const [a, b] = GRADIENTS[h % GRADIENTS.length];
  return { background: `linear-gradient(135deg, ${a}, ${b})` };
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

/** الحجز بيظهر لو متداخل مع الساعة اللي جاية من الوقت المختار */
const WINDOW = 60;

export function ReservationList({
  reservations,
  minute,
  query,
  tab,
  onTab,
  selectedId,
  onSelect,
  loading,
}: Props) {
  const q = query.trim().toLowerCase();

  const waitingCount = useMemo(() => reservations.filter((r) => r.status === 'waiting').length, [reservations]);

  const items = useMemo(() => {
    const live = reservations.filter((r) => r.status !== 'cancelled' && r.status !== 'completed');
    let out: Reservation[];
    if (q) {
      out = live.filter((r) => r.guestName.toLowerCase().includes(q) || r.phone.includes(q));
    } else if (tab === 'waiting') {
      out = live.filter((r) => r.status === 'waiting');
    } else {
      out = live.filter(
        (r) =>
          r.status !== 'waiting' && minutesOfDay(r.start) < minute + WINDOW && minutesOfDay(r.end) > minute,
      );
    }
    return out.sort((a, b) => +new Date(a.start) - +new Date(b.start));
  }, [reservations, q, tab, minute]);

  return (
    <section className="list-card">
      <div className="seg" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'reservation'}
          className={tab === 'reservation' ? 'on' : ''}
          onClick={() => onTab('reservation')}
        >
          Reservation
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'waiting'}
          className={tab === 'waiting' ? 'on' : ''}
          onClick={() => onTab('waiting')}
        >
          Waiting <span className="count">{waitingCount}</span>
        </button>
      </div>

      <p className="list-sub">{q ? `Results for “${query.trim()}”` : `Time: ${fmtClock(minute)}`}</p>

      <div className="list-scroll">
        {loading && items.length === 0 && <p className="empty">Loading…</p>}
        {!loading && items.length === 0 && <p className="empty">Nothing here</p>}

        {items.map((r) => (
          <button
            key={r.id}
            type="button"
            className={`res-item${r.id === selectedId ? ' selected' : ''}`}
            onClick={() => onSelect(r)}
          >
            <span className="avatar" style={avatarStyle(r.guestName)}>
              {initials(r.guestName)}
            </span>
            <span className="res-main">
              <strong>{r.guestName}</strong>
              <em>{r.phone || '—'}</em>
            </span>
            <span className="res-meta">
              <span>
                {r.guests} Guest / {r.tableNumber ?? '—'} table
              </span>
              <span>{fmtRange(r.start, r.end)}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
