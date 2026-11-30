import type { ReactNode } from 'react';
import type { Floor, RestaurantTable, TableStatus } from '@/types';
import { IconMinus, IconPlus } from './icons';
import { TableNode } from './TableNode';

export const CANVAS_W = 880;
export const CANVAS_H = 540;

interface Props {
  floor?: Floor;
  tables: RestaurantTable[];
  statuses: Map<string, TableStatus>;
  selectedTableId: string | null;
  onSelectTable: (t: RestaurantTable) => void;
  zoom: number;
  onZoom: (z: number) => void;
  loading: boolean;
  /** البوب-أب بتاع الحجز */
  children?: ReactNode;
}

const LEGEND: { key: TableStatus; label: string }[] = [
  { key: 'reserved', label: 'Reserved' },
  { key: 'available', label: 'Available' },
  { key: 'occupied', label: 'Occupied' },
  { key: 'in_service', label: 'In service' },
];

const clamp = (z: number) => Math.min(1.4, Math.max(0.6, Math.round(z * 10) / 10));

export function FloorMap({
  floor,
  tables,
  statuses,
  selectedTableId,
  onSelectTable,
  zoom,
  onZoom,
  loading,
  children,
}: Props) {
  const canvasH = Math.max(CANVAS_H, ...tables.map((t) => t.y + 110));

  return (
    <>
      <div className="map-stage">
        <div className="map-viewport">
          <div className="map-sizer" style={{ width: CANVAS_W * zoom, height: canvasH * zoom }}>
            <div
              className="map-canvas"
              style={{ width: CANVAS_W, height: canvasH, transform: `scale(${zoom})` }}
            >
              {floor?.hasBar && <div className="bar-deco">BAR</div>}
              {tables.map((t) => (
                <TableNode
                  key={t.id}
                  table={t}
                  status={statuses.get(t.id) ?? 'available'}
                  selected={t.id === selectedTableId}
                  onSelect={onSelectTable}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="zoom">
          <button type="button" aria-label="Zoom in" onClick={() => onZoom(clamp(zoom + 0.1))}>
            <IconPlus />
          </button>
          <button type="button" aria-label="Zoom out" onClick={() => onZoom(clamp(zoom - 0.1))}>
            <IconMinus />
          </button>
        </div>

        {loading && <div className="map-note">Loading…</div>}
        {!loading && tables.length === 0 && <div className="map-note">No tables on this floor</div>}

        {children}
      </div>

      <div className="legend">
        {LEGEND.map((l) => (
          <span key={l.key}>
            <i className={`lg lg-${l.key}`} />
            {l.label}
          </span>
        ))}
      </div>
    </>
  );
}
