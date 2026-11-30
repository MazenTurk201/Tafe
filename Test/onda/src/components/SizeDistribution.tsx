import { useMemo } from 'react';
import type { Reservation } from '@/types';
import { minutesOfDay } from '@/utils/time';
import { TIMELINE_END, TIMELINE_START } from './Timeline';
import { IconDots } from './icons';

const STEP = 30;

interface Props {
  reservations: Reservation[];
  minute: number;
}

export function SizeDistribution({ reservations, minute }: Props) {
  const slots = useMemo(() => {
    const out: { m: number; v: number }[] = [];
    for (let m = TIMELINE_START; m < TIMELINE_END; m += STEP) {
      const v = reservations
        .filter(
          (r) =>
            r.status !== 'cancelled' &&
            r.status !== 'waiting' &&
            minutesOfDay(r.start) < m + STEP &&
            minutesOfDay(r.end) > m,
        )
        .reduce((sum, r) => sum + r.guests, 0);
      out.push({ m, v });
    }
    return out;
  }, [reservations]);

  const max = Math.max(1, ...slots.map((s) => s.v));

  return (
    <section className="size-card">
      <div className="size-head">
        <h2>Size Distribution</h2>
        <IconDots />
      </div>
      <p>Reservations by group size</p>

      <div className="bars" role="img" aria-label="Guests per half hour">
        {slots.map((s) => {
          const h = Math.max(6, (s.v / max) * 100);
          const active = minute >= s.m && minute < s.m + STEP;
          return (
            <span key={s.m} className="bar" title={`${s.v} guests`}>
              <i className="ghost" style={{ height: `${Math.min(100, h + 18)}%` }} />
              <i className={`fill${active ? ' active' : ''}`} style={{ height: `${h}%` }} />
            </span>
          );
        })}
      </div>
    </section>
  );
}
