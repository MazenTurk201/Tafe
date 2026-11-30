import { useRef } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { minutesToInput, pad } from '@/utils/time';

export const TIMELINE_START = 10 * 60;
export const TIMELINE_END = 23 * 60;
const STEP = 15;

interface Props {
  /** دقايق من أول اليوم (720 = 12:00) */
  value: number;
  onChange: (minutes: number) => void;
}

const pct = (m: number) => ((m - TIMELINE_START) / (TIMELINE_END - TIMELINE_START)) * 100;

export function Timeline({ value, onChange }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const setFromX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const raw = TIMELINE_START + ratio * (TIMELINE_END - TIMELINE_START);
    onChange(Math.round(raw / STEP) * STEP);
  };

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    setFromX(e.clientX);
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragging.current) setFromX(e.clientX);
  };
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    dragging.current = false;
    e.currentTarget.releasePointerCapture(e.pointerId);
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') onChange(Math.min(TIMELINE_END, value + STEP));
    if (e.key === 'ArrowLeft') onChange(Math.max(TIMELINE_START, value - STEP));
  };

  const ticks: number[] = [];
  for (let m = TIMELINE_START; m <= TIMELINE_END; m += STEP) ticks.push(m);
  const hours: number[] = [];
  for (let h = TIMELINE_START / 60; h <= TIMELINE_END / 60; h++) hours.push(h);

  return (
    <div className="timeline">
      <div
        className="track"
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label="Time of day"
        aria-valuemin={TIMELINE_START}
        aria-valuemax={TIMELINE_END}
        aria-valuenow={value}
        aria-valuetext={minutesToInput(value)}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onKeyDown={onKey}
      >
        {ticks.map((m) => (
          <span
            key={m}
            className={`tick${m % 60 === 0 ? ' major' : ''}${m < value ? ' past' : ''}`}
            style={{ left: `${pct(m)}%` }}
          />
        ))}
        <span className="marker" style={{ left: `${pct(value)}%` }} />
      </div>

      <div className="labels">
        {hours.map((h) => (
          <span
            key={h}
            className={h * 60 === value ? 'active' : undefined}
            style={{ left: `${pct(h * 60)}%` }}
          >
            {pad(h)}:00
          </span>
        ))}
        {value % 60 !== 0 && (
          <span className="active" style={{ left: `${pct(value)}%` }}>
            {minutesToInput(value)}
          </span>
        )}
      </div>
    </div>
  );
}
