import type { RestaurantTable, TableStatus } from '@/types';

interface Props {
  table: RestaurantTable;
  status: TableStatus;
  selected: boolean;
  onSelect: (t: RestaurantTable) => void;
}

const STATUS_LABEL: Record<TableStatus, string> = {
  reserved: 'reserved',
  available: 'available',
  occupied: 'occupied',
  in_service: 'in service',
};

export function TableNode({ table, status, selected, onSelect }: Props) {
  const chairs = table.shape === 'wide' ? 2 : 1;
  const width = table.shape === 'wide' ? 116 : 56;

  const Chairs = ({ pos }: { pos: 'top' | 'bottom' }) => (
    <span className={`chairs ${pos}`} aria-hidden="true">
      {Array.from({ length: chairs }, (_, i) => (
        <i key={i} />
      ))}
    </span>
  );

  return (
    <button
      type="button"
      className={`tbl tbl-${status}${selected ? ' is-selected' : ''}`}
      style={{ left: table.x, top: table.y, width }}
      disabled={status === 'in_service'}
      onClick={() => onSelect(table)}
      aria-label={`Table ${table.number}, ${table.seats} seats, ${STATUS_LABEL[status]}`}
      aria-pressed={selected}
    >
      <Chairs pos="top" />
      <span className="body">{selected ? <b className="sel-dot" /> : table.number}</span>
      <Chairs pos="bottom" />
    </button>
  );
}
