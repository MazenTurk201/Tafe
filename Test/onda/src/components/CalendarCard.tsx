import { addDays, startOfWeek, toDateKey } from '@/utils/time';
import { IconChevronLeft, IconChevronRight } from './icons';

interface Props {
  date: Date;
  onChange: (d: Date) => void;
}

const NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function CalendarCard({ date, onChange }: Props) {
  const monday = startOfWeek(date);
  const days = NAMES.map((name, i) => ({ name, d: addDays(monday, i) }));
  const selectedKey = toDateKey(date);
  const title = date.toLocaleString('en-US', { month: 'long', year: 'numeric' });

  return (
    <section className="cal">
      <div className="cal-head">
        <h2>{title}</h2>
        <div className="cal-nav">
          <button type="button" aria-label="Previous week" onClick={() => onChange(addDays(date, -7))}>
            <IconChevronLeft width={16} height={16} />
          </button>
          <button type="button" aria-label="Next week" onClick={() => onChange(addDays(date, 7))}>
            <IconChevronRight width={16} height={16} />
          </button>
        </div>
      </div>

      <div className="cal-week">
        {days.map(({ name, d }) => {
          const on = toDateKey(d) === selectedKey;
          return (
            <button
              key={name}
              type="button"
              className={`cal-day${on ? ' on' : ''}`}
              aria-pressed={on}
              onClick={() => onChange(d)}
            >
              <span className="cal-name">{name}</span>
              <span className="cal-num">{d.getDate()}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
