import { useMemo, useState } from 'react';
import { config } from '@/api';
import { CalendarCard } from '@/components/CalendarCard';
import { FloorMap } from '@/components/FloorMap';
import { FloorTabs } from '@/components/FloorTabs';
import { Header } from '@/components/Header';
import { ReservationList } from '@/components/ReservationList';
import type { ListTab } from '@/components/ReservationList';
import { ReservationPanel } from '@/components/ReservationPanel';
import type { PanelDraft } from '@/components/ReservationPanel';
import { SizeDistribution } from '@/components/SizeDistribution';
import { Timeline } from '@/components/Timeline';
import { useFloors } from '@/hooks/useFloors';
import { useReservations } from '@/hooks/useReservations';
import { useTables } from '@/hooks/useTables';
import type { Reservation, ReservationInput, ReservationPatch, RestaurantTable, TableStatus } from '@/types';
import { getTableStatus, reservationAtTable } from '@/utils/tableStatus';
import { toDateKey } from '@/utils/time';

type PanelState = { mode: 'edit'; reservationId: string } | { mode: 'create'; draft: PanelDraft };

const DEFAULT_DURATION = 90;
const LAST_MINUTE = 23 * 60 + 45;

export default function App() {
  const [date, setDate] = useState(() => new Date());
  const [minute, setMinute] = useState(12 * 60);
  const [floorId, setFloorId] = useState<string | null>(null);
  const [tab, setTab] = useState<ListTab>('reservation');
  const [query, setQuery] = useState('');
  const [zoom, setZoom] = useState(1);
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [panel, setPanel] = useState<PanelState | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const dateKey = toDateKey(date);

  /* ── data ── */
  const floors = useFloors();
  const activeFloorId = floorId ?? floors.data[0]?.id ?? null;
  const activeFloor = floors.data.find((f) => f.id === activeFloorId);
  const tables = useTables(activeFloorId);
  const reservations = useReservations(dateKey);

  const statuses = useMemo(() => {
    const m = new Map<string, TableStatus>();
    tables.data.forEach((t) => m.set(t.id, getTableStatus(t, reservations.data, minute)));
    return m;
  }, [tables.data, reservations.data, minute]);

  const editing =
    panel?.mode === 'edit' ? reservations.data.find((r) => r.id === panel.reservationId) : undefined;

  /* ── actions ── */
  const closePanel = () => {
    setPanel(null);
    setSelectedTableId(null);
    setActionError(null);
  };

  const openCreate = (tableId: string | null) => {
    setActionError(null);
    setPanel({
      mode: 'create',
      draft: { tableId, start: minute, end: Math.min(minute + DEFAULT_DURATION, LAST_MINUTE) },
    });
  };

  const handleSelectTable = (t: RestaurantTable) => {
    setSelectedTableId(t.id);
    setActionError(null);
    const r = reservationAtTable(reservations.data, t.id, minute);
    if (r) setPanel({ mode: 'edit', reservationId: r.id });
    else if (statuses.get(t.id) === 'available') openCreate(t.id);
  };

  const handleSelectReservation = (r: Reservation) => {
    setSelectedTableId(r.tableId);
    setActionError(null);
    setPanel({ mode: 'edit', reservationId: r.id });
  };

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setActionError(null);
    try {
      await fn();
      closePanel();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  };

  const handleCreate = (input: ReservationInput) => run(() => reservations.create(input));
  const handleUpdate = (id: string, patch: ReservationPatch) => run(() => reservations.update(id, patch));
  const handleCancel = (id: string) => run(() => reservations.setStatus(id, 'cancelled'));

  const loadError = floors.error ?? tables.error ?? reservations.error;
  const retry = () => {
    floors.reload();
    tables.reload();
    reservations.reload();
  };

  return (
    <div className="app">
      <Header query={query} onQuery={setQuery} onNew={() => openCreate(null)} />

      {config.useMock && <span className="pill-mock">Mock data — set VITE_USE_MOCK=false to use your API</span>}

      {loadError && (
        <div className="banner" role="alert">
          <span>Couldn’t load data: {loadError.message}</span>
          <button type="button" className="btn" onClick={retry}>
            Retry
          </button>
        </div>
      )}

      <div className="layout">
        <section className="left">
          <Timeline value={minute} onChange={setMinute} />

          <div className="map-card">
            <FloorTabs
              floors={floors.data}
              activeId={activeFloorId}
              onSelect={(id) => {
                setFloorId(id);
                setSelectedTableId(null);
                setPanel(null);
              }}
            />

            <FloorMap
              floor={activeFloor}
              tables={tables.data}
              statuses={statuses}
              selectedTableId={selectedTableId}
              onSelectTable={handleSelectTable}
              zoom={zoom}
              onZoom={setZoom}
              loading={tables.loading}
            >
              {panel && (
                <ReservationPanel
                  key={panel.mode === 'edit' ? panel.reservationId : 'create'}
                  mode={panel.mode}
                  reservation={editing}
                  draft={panel.mode === 'create' ? panel.draft : undefined}
                  day={date}
                  tables={tables.data}
                  busy={busy}
                  error={actionError}
                  onClose={closePanel}
                  onCreate={handleCreate}
                  onUpdate={handleUpdate}
                  onCancel={handleCancel}
                />
              )}
            </FloorMap>
          </div>
        </section>

        <aside className="right">
          <CalendarCard date={date} onChange={setDate} />
          <ReservationList
            reservations={reservations.data}
            minute={minute}
            query={query}
            tab={tab}
            onTab={setTab}
            selectedId={panel?.mode === 'edit' ? panel.reservationId : null}
            onSelect={handleSelectReservation}
            loading={reservations.loading}
          />
          <SizeDistribution reservations={reservations.data} minute={minute} />
        </aside>
      </div>
    </div>
  );
}
