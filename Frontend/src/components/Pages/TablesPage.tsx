import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Search,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { tablesApi } from "@/api/tablesApi";
import { customersApi } from "@/api/customersApi";
import { getApiError } from "@/lib/api-error";
import { useAuth } from "@/context/AuthContext";
import type {
  CafeTable,
  CanceledReservation,
  ReservationRecord,
} from "@/types/cafeTable";
import type { CustomerProfile } from "@/types/customer";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/animate-ui/components/radix/dialog";

type TableVisualStatus = "available" | "reserved" | "occupied";
type ListTab = "active" | "canceled" | "deleted";
type PanelState =
  | { mode: "create"; tableId: number | null }
  | { mode: "edit"; reservation: ReservationRecord }
  | { mode: "table"; table: CafeTable }
  | null;

const START_HOUR = 9;
const END_HOUR = 24;
const START_MINUTE = START_HOUR * 60;
const END_MINUTE = END_HOUR * 60 - 15;
const DEFAULT_DURATION = 90;

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatMinute(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function combineDateAndMinute(dateKey: string, minute: number): string {
  const h = String(Math.floor(minute / 60)).padStart(2, "0");
  const m = String(minute % 60).padStart(2, "0");
  return new Date(`${dateKey}T${h}:${m}:00`).toISOString();
}

function isoToLocalMinute(iso: string): number {
  const d = new Date(iso);
  return d.getHours() * 60 + d.getMinutes();
}

export default function TablesPage() {
  const { t } = useTranslation();
  const { hasRole } = useAuth();
  const isManager = hasRole("Admin") || hasRole("Manager");

  // Date & Timeline state
  const [date, setDate] = useState(() => new Date());
  const [calendarMonth, setCalendarMonth] = useState(() => new Date());
  const [minute, setMinute] = useState(() => {
    const now = new Date();
    const cur = now.getHours() * 60 + now.getMinutes();
    return Math.min(END_MINUTE, Math.max(START_MINUTE, Math.round(cur / 15) * 15));
  });

  // Data
  const [tables, setTables] = useState<CafeTable[]>([]);
  const [deletedTables, setDeletedTables] = useState<Array<{ id: number; name: string }>>([]);
  const [reservations, setReservations] = useState<ReservationRecord[]>([]);
  const [canceledReservations, setCanceledReservations] = useState<CanceledReservation[]>([]);
  const [customers, setCustomers] = useState<CustomerProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // UI state
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<ListTab>("active");
  const [zoom, setZoom] = useState(1);
  const [selectedTableId, setSelectedTableId] = useState<number | null>(null);
  const [panel, setPanel] = useState<PanelState>(null);
  const [busy, setBusy] = useState(false);

  // Add Table modal
  const [addTableOpen, setAddTableOpen] = useState(false);
  const [newTableName, setNewTableName] = useState("");
  const [newTableCapacity, setNewTableCapacity] = useState(4);

  // Panel form state (Reservation create/edit)
  const [formTableId, setFormTableId] = useState<number>(0);
  const [formCustomerId, setFormCustomerId] = useState<string>("");
  const [formStartMin, setFormStartMin] = useState<number>(minute);
  const [formEndMin, setFormEndMin] = useState<number>(minute + DEFAULT_DURATION);
  const [formGuests, setFormGuests] = useState<number>(2);
  const [formNotes, setFormNotes] = useState<string>("");

  // Panel form state (Table edit)
  const [editTableName, setEditTableName] = useState("");
  const [editTableCapacity, setEditTableCapacity] = useState(4);
  const [editTableOccupied, setEditTableOccupied] = useState(false);

  const trackRef = useRef<HTMLDivElement>(null);
  const dateKey = toDateKey(date);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [allTables, allRes, canceledRes] = await Promise.all([
        tablesApi.getAll(),
        tablesApi.getAllReservations().catch(() => []),
        tablesApi.getCanceledReservations().catch(() => []),
      ]);
      setTables(allTables);
      setReservations(allRes);
      setCanceledReservations(canceledRes);
      if (allTables.length > 0 && formTableId === 0) {
        setFormTableId(allTables[0].id);
      }
      if (isManager) {
        const [delRes, custRes] = await Promise.all([
          tablesApi.getDeleted().catch(() => []),
          customersApi.getAll().catch(() => []),
        ]);
        setDeletedTables(delRes);
        setCustomers(custRes);
      }
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reservations for selected date
  const dayReservations = useMemo(() => {
    return reservations.filter((r) => toDateKey(new Date(r.startTime)) === dateKey);
  }, [reservations, dateKey]);

  // Days in current calendar month that have reservations
  const daysWithReservations = useMemo(() => {
    const set = new Set<string>();
    reservations.forEach((r) => set.add(toDateKey(new Date(r.startTime))));
    return set;
  }, [reservations]);

  // Active reservation at selected minute for a table
  const reservationAtTable = (tableId: number): ReservationRecord | undefined => {
    const targetMs = new Date(`${dateKey}T${formatMinute(minute)}:00`).getTime();
    return dayReservations.find((r) => {
      if (r.tableId !== tableId) return false;
      const startMs = new Date(r.startTime).getTime();
      const endMs = new Date(r.endTime).getTime();
      return targetMs >= startMs && targetMs <= endMs;
    });
  };

  // Status map
  const statuses = useMemo(() => {
    const map = new Map<number, TableVisualStatus>();
    tables.forEach((tbl) => {
      if (tbl.isOccupied) {
        map.set(tbl.id, "occupied");
      } else if (reservationAtTable(tbl.id)) {
        map.set(tbl.id, "reserved");
      } else {
        map.set(tbl.id, "available");
      }
    });
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tables, dayReservations, minute, dateKey]);

  // Size distribution
  const sizeDistribution = useMemo(() => {
    const counts = new Map<number, number>();
    tables.forEach((tbl) => {
      const cap = tbl.capacity || 4;
      counts.set(cap, (counts.get(cap) ?? 0) + 1);
    });
    return Array.from(counts.entries()).sort((a, b) => a[0] - b[0]);
  }, [tables]);

  // Filtered reservation list
  const filteredDayReservations = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return dayReservations;
    return dayReservations.filter(
      (r) =>
        (r.custName ?? "").toLowerCase().includes(q) ||
        (r.tableName ?? "").toLowerCase().includes(q) ||
        (r.notes ?? "").toLowerCase().includes(q)
    );
  }, [dayReservations, query]);

  // Timeline drag/click
  const updateMinuteFromPointer = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const rawMin = START_MINUTE + ratio * (END_MINUTE - START_MINUTE);
    const snapped = Math.round(rawMin / 15) * 15;
    setMinute(Math.min(END_MINUTE, Math.max(START_MINUTE, snapped)));
  };

  // Open panels
  const openCreatePanel = (tableId: number | null) => {
    setSelectedTableId(tableId);
    setFormTableId(tableId ?? tables[0]?.id ?? 0);
    setFormCustomerId("");
    setFormStartMin(minute);
    setFormEndMin(Math.min(END_MINUTE, minute + DEFAULT_DURATION));
    setFormGuests(2);
    setFormNotes("");
    setPanel({ mode: "create", tableId });
  };

  const openEditReservation = (r: ReservationRecord) => {
    setSelectedTableId(r.tableId);
    setFormTableId(r.tableId);
    setFormCustomerId(r.customerId ?? "");
    setFormStartMin(isoToLocalMinute(r.startTime));
    setFormEndMin(isoToLocalMinute(r.endTime));
    setFormGuests(r.guests);
    setFormNotes(r.notes ?? "");
    setPanel({ mode: "edit", reservation: r });
  };

  const openTablePanel = (table: CafeTable) => {
    setSelectedTableId(table.id);
    setEditTableName(table.name);
    setEditTableCapacity(table.capacity);
    setEditTableOccupied(table.isOccupied);
    setPanel({ mode: "table", table });
  };

  const handleTableClick = (table: CafeTable) => {
    const activeRes = reservationAtTable(table.id);
    if (activeRes) {
      openEditReservation(activeRes);
    } else {
      openTablePanel(table);
    }
  };

  // Actions
  const handleSaveReservation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTableId) return;
    try {
      setBusy(true);
      const payload = {
        tableId: formTableId,
        customerId: formCustomerId || null,
        startTime: combineDateAndMinute(dateKey, formStartMin),
        endTime: combineDateAndMinute(dateKey, formEndMin),
        guests: Number(formGuests),
        notes: formNotes.trim() || undefined,
      };
      if (panel?.mode === "edit") {
        await tablesApi.updateReservation(panel.reservation.id, payload);
      } else {
        await tablesApi.addReservation(payload);
      }
      setPanel(null);
      await loadData();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCancelReservation = async (id: number) => {
    try {
      setBusy(true);
      await tablesApi.cancelReservation(id);
      setPanel(null);
      await loadData();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreReservation = async (id: number) => {
    try {
      setBusy(true);
      await tablesApi.restoreReservation(id);
      await loadData();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (panel?.mode !== "table") return;
    try {
      setBusy(true);
      await tablesApi.update({
        id: panel.table.id,
        name: editTableName.trim(),
        capacity: Number(editTableCapacity),
        isOccupied: editTableOccupied,
      });
      setPanel(null);
      await loadData();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteTable = async (id: number) => {
    try {
      setBusy(true);
      await tablesApi.delete(id);
      setPanel(null);
      await loadData();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreTable = async (id: number) => {
    try {
      setBusy(true);
      await tablesApi.restore(id);
      await loadData();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleAddTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTableName.trim()) return;
    try {
      setBusy(true);
      await tablesApi.create(newTableName.trim(), Number(newTableCapacity) || 4);
      setNewTableName("");
      setNewTableCapacity(4);
      setAddTableOpen(false);
      await loadData();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setBusy(false);
    }
  };

  // Calendar grid
  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<Date | null> = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
    return cells;
  }, [calendarMonth]);

  const timelinePct = ((minute - START_MINUTE) / (END_MINUTE - START_MINUTE)) * 100;

  return (
    <main className="mx-auto min-h-screen w-full max-w-[1440px] px-4 py-10 pt-24 md:px-8 md:pt-28 text-stone-900 dark:text-stone-100">
      <div className="rounded-3xl border border-stone-200 bg-stone-50/90 p-5 shadow-xl sm:p-7 dark:border-stone-800 dark:bg-stone-900/80">
        {/* ── Header (Test/onda style) ── */}
        <header className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-stone-200 dark:border-stone-800">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-linear-to-br from-[#C58B4E] to-[#B5573A] text-white shadow">
              <CalendarIcon className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight">
                {t("tablesTitle", "Tables & Reservations")}
              </h1>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                {date.toLocaleDateString(undefined, {
                  weekday: "long",
                  month: "short",
                  day: "numeric",
                })}{" "}
                • {formatMinute(minute)}
              </p>
            </div>
          </div>

          <div className="flex flex-1 flex-wrap items-center justify-end gap-3">
            <div className="relative flex w-full max-w-xs items-center rounded-full border border-stone-200 bg-white px-4 py-2 dark:border-stone-700 dark:bg-stone-950">
              <Search className="me-2 h-4 w-4 text-stone-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("searchReservations", "Search guest or table...")}
                className="w-full bg-transparent text-sm outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => openCreatePanel(null)}
              className="inline-flex items-center gap-2 rounded-xl bg-linear-to-br from-[#C58B4E] to-[#B5573A] px-4 py-2.5 text-sm font-semibold text-white shadow transition hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              {t("addReservation", "New Reservation")}
            </button>

            {isManager && (
              <button
                type="button"
                onClick={() => setAddTableOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-[#C58B4E] bg-white px-4 py-2.5 text-sm font-semibold text-[#B5573A] transition hover:bg-[#C58B4E]/10 dark:bg-stone-950 dark:text-[#C58B4E]"
              >
                <Plus className="h-4 w-4" />
                {t("addTable", "Add Table")}
              </button>
            )}
          </div>
        </header>

        {error && (
          <div className="mt-4 flex items-center justify-between rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400">
            <span>{error}</span>
            <button
              type="button"
              onClick={loadData}
              className="rounded-lg bg-red-600 px-3 py-1 text-xs font-semibold text-white"
            >
              {t("retry", "Retry")}
            </button>
          </div>
        )}

        {/* ── Main 2-column Layout ── */}
        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_330px]">
          {/* Left Column: Timeline + Floor Map */}
          <section className="flex min-w-0 flex-col gap-5">
            {/* Timeline */}
            <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-950">
              <div className="mb-2 flex items-center justify-between text-xs font-medium text-stone-500">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#B5573A] dark:text-[#C58B4E]">
                  <Clock className="h-3.5 w-3.5" />
                  {t("timeline", "Timeline")}: {formatMinute(minute)}
                </span>
                <span>09:00 — 23:45</span>
              </div>

              <div
                ref={trackRef}
                onPointerDown={(e) => {
                  updateMinuteFromPointer(e.clientX);
                  const onMove = (ev: PointerEvent) => updateMinuteFromPointer(ev.clientX);
                  const onUp = () => {
                    window.removeEventListener("pointermove", onMove);
                    window.removeEventListener("pointerup", onUp);
                  };
                  window.addEventListener("pointermove", onMove);
                  window.addEventListener("pointerup", onUp);
                }}
                className="relative h-11 cursor-pointer select-none"
              >
                <div className="absolute inset-x-0 bottom-2 h-0.5 bg-stone-200 dark:bg-stone-800" />
                {Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, i) => {
                  const h = START_HOUR + i;
                  const pct = (((h * 60) - START_MINUTE) / (END_MINUTE - START_MINUTE)) * 100;
                  if (pct < 0 || pct > 100) return null;
                  return (
                    <div
                      key={h}
                      style={{ left: `${pct}%` }}
                      className="absolute bottom-2 -translate-x-1/2 flex flex-col items-center"
                    >
                      <div className="h-5 w-0.5 bg-stone-300 dark:bg-stone-700" />
                      <span className="mt-1 text-[10px] text-stone-400">
                        {String(h).padStart(2, "0")}
                      </span>
                    </div>
                  );
                })}
                {/* Active Marker */}
                <div
                  style={{ left: `${timelinePct}%` }}
                  className="pointer-events-none absolute bottom-1.5 -translate-x-1/2"
                >
                  <div className="h-8 w-1 rounded-full bg-[#B5573A] shadow" />
                  <div className="mx-auto mt-0.5 h-2 w-2 rounded-full bg-[#B5573A]" />
                </div>
              </div>
            </div>

            {/* Floor Map Card */}
            <div className="relative rounded-3xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-950">
              {/* Top Bar: Legend + Zoom */}
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    {t("available", "Available")} (
                    {tables.filter((x) => statuses.get(x.id) === "available").length})
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                    {t("reserved", "Reserved")} (
                    {tables.filter((x) => statuses.get(x.id) === "reserved").length})
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                    {t("occupied", "Occupied")} (
                    {tables.filter((x) => statuses.get(x.id) === "occupied").length})
                  </span>
                </div>

                <div className="flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 p-1 dark:border-stone-800 dark:bg-stone-900">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.1).toFixed(2))))}
                    className="rounded-lg p-1.5 hover:bg-stone-200 dark:hover:bg-stone-800"
                    title="Zoom Out"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </button>
                  <span className="px-2 text-xs font-semibold">{Math.round(zoom * 100)}%</span>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(1.3, Number((z + 0.1).toFixed(2))))}
                    className="rounded-lg p-1.5 hover:bg-stone-200 dark:hover:bg-stone-800"
                    title="Zoom In"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Visual Floor Grid */}
              {loading ? (
                <div className="py-24 text-center animate-pulse text-stone-400">
                  {t("loading", "Loading floor map...")}
                </div>
              ) : tables.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-300 py-20 text-center text-stone-400 dark:border-stone-700">
                  {t("empty", "No tables configured yet")}
                </div>
              ) : (
                <div
                  className="min-h-[420px] rounded-2xl border border-stone-100 bg-stone-50/70 p-6 dark:border-stone-800/80 dark:bg-stone-900/40"
                  style={{
                    backgroundImage:
                      "radial-gradient(circle, rgba(197,139,78,0.18) 1px, transparent 1px)",
                    backgroundSize: "20px 20px",
                  }}
                >
                  <div
                    className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:grid-cols-4 transition-transform origin-top-left"
                    style={{ transform: `scale(${zoom})` }}
                  >
                    {tables.map((table) => {
                      const status = statuses.get(table.id) ?? "available";
                      const res = reservationAtTable(table.id);
                      const isSelected = selectedTableId === table.id;
                      const seats = Math.min(8, Math.max(2, table.capacity || 4));

                      const statusRing =
                        status === "occupied"
                          ? "border-rose-400 bg-rose-50/90 dark:border-rose-700 dark:bg-rose-950/40"
                          : status === "reserved"
                          ? "border-amber-400 bg-amber-50/90 dark:border-amber-700 dark:bg-amber-950/40"
                          : "border-emerald-300 bg-white hover:border-[#C58B4E] dark:border-emerald-800 dark:bg-stone-900";

                      const dotColor =
                        status === "occupied"
                          ? "bg-rose-500"
                          : status === "reserved"
                          ? "bg-amber-500"
                          : "bg-emerald-500";

                      return (
                        <button
                          key={table.id}
                          type="button"
                          onClick={() => handleTableClick(table)}
                          className={`group relative flex flex-col items-center justify-center rounded-2xl border-2 p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${statusRing} ${
                            isSelected ? "ring-2 ring-[#B5573A] ring-offset-2 dark:ring-offset-stone-950" : ""
                          }`}
                        >
                          {/* Top seat dots */}
                          <div className="mb-2 flex gap-1.5">
                            {Array.from({ length: Math.ceil(seats / 2) }).map((_, i) => (
                              <span
                                key={i}
                                className="h-1.5 w-4 rounded-full bg-stone-300 dark:bg-stone-700"
                              />
                            ))}
                          </div>

                          <div className="flex items-center gap-2">
                            <span className={`h-2.5 w-2.5 rounded-full ${dotColor}`} />
                            <span className="text-base font-bold">{table.name}</span>
                          </div>

                          <div className="mt-1 flex items-center gap-1 text-xs text-stone-500 dark:text-stone-400">
                            <Users className="h-3.5 w-3.5" />
                            <span>{table.capacity}</span>
                          </div>

                          {res && (
                            <span className="mt-2 max-w-full truncate rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                              {res.custName ?? `${res.guests} guests`} •{" "}
                              {formatMinute(isoToLocalMinute(res.startTime))}
                            </span>
                          )}

                          {/* Bottom seat dots */}
                          <div className="mt-2 flex gap-1.5">
                            {Array.from({ length: Math.floor(seats / 2) }).map((_, i) => (
                              <span
                                key={i}
                                className="h-1.5 w-4 rounded-full bg-stone-300 dark:bg-stone-700"
                              />
                            ))}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Slide-over Panel (Test/onda ReservationPanel style) */}
              {panel && (
                <div className="absolute inset-y-4 end-4 z-20 flex w-full max-w-sm flex-col rounded-2xl border border-stone-200 bg-white p-5 shadow-2xl dark:border-stone-700 dark:bg-stone-900">
                  <div className="mb-4 flex items-center justify-between border-b border-stone-100 pb-3 dark:border-stone-800">
                    <h3 className="text-lg font-bold">
                      {panel.mode === "create"
                        ? t("addReservation", "New Reservation")
                        : panel.mode === "edit"
                        ? t("editReservation", "Edit Reservation")
                        : `${panel.table.name}`}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setPanel(null)}
                      className="rounded-lg p-1.5 hover:bg-stone-100 dark:hover:bg-stone-800"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {panel.mode === "table" ? (
                    <form onSubmit={handleSaveTable} className="flex flex-1 flex-col justify-between gap-4">
                      <div className="space-y-4">
                        <div>
                          <label className="mb-1 block text-xs font-medium text-stone-500">
                            {t("name", "Table Name")}
                          </label>
                          <input
                            type="text"
                            required
                            value={editTableName}
                            onChange={(e) => setEditTableName(e.target.value)}
                            className="w-full rounded-xl border px-3 py-2 text-sm"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-stone-500">
                            {t("capacity", "Seats / Capacity")}
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={editTableCapacity}
                            onChange={(e) => setEditTableCapacity(Number(e.target.value))}
                            className="w-full rounded-xl border px-3 py-2 text-sm"
                          />
                        </div>
                        <label className="flex items-center justify-between rounded-xl border border-stone-200 px-3 py-2.5 text-sm dark:border-stone-800">
                          <span>{t("occupied", "Currently Occupied")}</span>
                          <input
                            type="checkbox"
                            checked={editTableOccupied}
                            onChange={(e) => setEditTableOccupied(e.target.checked)}
                            className="h-4 w-4 accent-[#B5573A]"
                          />
                        </label>

                        <button
                          type="button"
                          onClick={() => openCreatePanel(panel.table.id)}
                          className="w-full rounded-xl border border-[#C58B4E] py-2 text-sm font-semibold text-[#B5573A] hover:bg-[#C58B4E]/10 dark:text-[#C58B4E]"
                        >
                          + {t("reserveThisTable", "Reserve This Table")}
                        </button>
                      </div>

                      <div className="flex gap-2 border-t border-stone-100 pt-3 dark:border-stone-800">
                        {isManager && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDeleteTable(panel.table.id)}
                            className="rounded-xl bg-red-500/10 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-500/20"
                          >
                            {t("delete", "Delete")}
                          </button>
                        )}
                        <button
                          type="submit"
                          disabled={busy}
                          className="flex-1 rounded-xl bg-linear-to-br from-[#C58B4E] to-[#B5573A] py-2 text-sm font-semibold text-white"
                        >
                          {busy ? t("loading", "Saving...") : t("save", "Save Changes")}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <form onSubmit={handleSaveReservation} className="flex flex-1 flex-col justify-between gap-3 overflow-y-auto">
                      <div className="space-y-3">
                        <div>
                          <label className="mb-1 block text-xs font-medium text-stone-500">
                            {t("table", "Table")}
                          </label>
                          <select
                            value={formTableId}
                            onChange={(e) => setFormTableId(Number(e.target.value))}
                            className="w-full rounded-xl border px-3 py-2 text-sm bg-transparent"
                          >
                            {tables.map((tb) => (
                              <option key={tb.id} value={tb.id} className="text-black">
                                {tb.name} ({tb.capacity} seats)
                              </option>
                            ))}
                          </select>
                        </div>

                        {customers.length > 0 && (
                          <div>
                            <label className="mb-1 block text-xs font-medium text-stone-500">
                              {t("customer", "Customer")}
                            </label>
                            <select
                              value={formCustomerId}
                              onChange={(e) => setFormCustomerId(e.target.value)}
                              className="w-full rounded-xl border px-3 py-2 text-sm bg-transparent"
                            >
                              <option value="" className="text-black">
                                Walk-in / Guest
                              </option>
                              {customers.map((c) => (
                                <option key={c.userId} value={c.userId} className="text-black">
                                  {c.fullName} ({c.userName})
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="mb-1 block text-xs font-medium text-stone-500">
                              {t("from", "Start")}
                            </label>
                            <input
                              type="time"
                              value={formatMinute(formStartMin)}
                              onChange={(e) => {
                                const [h, m] = e.target.value.split(":").map(Number);
                                setFormStartMin(h * 60 + m);
                              }}
                              className="w-full rounded-xl border px-3 py-2 text-sm"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-medium text-stone-500">
                              {t("to", "End")}
                            </label>
                            <input
                              type="time"
                              value={formatMinute(formEndMin)}
                              onChange={(e) => {
                                const [h, m] = e.target.value.split(":").map(Number);
                                setFormEndMin(h * 60 + m);
                              }}
                              className="w-full rounded-xl border px-3 py-2 text-sm"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium text-stone-500">
                            {t("guests", "Guests")}
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={formGuests}
                            onChange={(e) => setFormGuests(Number(e.target.value))}
                            className="w-full rounded-xl border px-3 py-2 text-sm"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium text-stone-500">
                            {t("notes", "Notes")}
                          </label>
                          <textarea
                            rows={2}
                            value={formNotes}
                            onChange={(e) => setFormNotes(e.target.value)}
                            className="w-full rounded-xl border px-3 py-2 text-sm"
                          />
                        </div>
                      </div>

                      <div className="flex gap-2 border-t border-stone-100 pt-3 dark:border-stone-800">
                        {panel.mode === "edit" && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleCancelReservation(panel.reservation.id)}
                            className="rounded-xl bg-red-500/10 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-500/20"
                          >
                            {t("cancel", "Cancel")}
                          </button>
                        )}
                        <button
                          type="submit"
                          disabled={busy || !formTableId}
                          className="flex-1 rounded-xl bg-linear-to-br from-[#C58B4E] to-[#B5573A] py-2 text-sm font-semibold text-white"
                        >
                          {busy
                            ? t("loading", "Saving...")
                            : panel.mode === "edit"
                            ? t("save", "Update")
                            : t("create", "Reserve")}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* Right Column: Calendar + Size Distribution + Reservation List */}
          <aside className="flex flex-col gap-5">
            {/* Calendar Card */}
            <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-950">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold">
                  {calendarMonth.toLocaleDateString(undefined, {
                    month: "long",
                    year: "numeric",
                  })}
                </h3>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setCalendarMonth(
                        new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1)
                      )
                    }
                    className="rounded-lg p-1 hover:bg-stone-100 dark:hover:bg-stone-800"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCalendarMonth(
                        new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1)
                      )
                    }
                    className="rounded-lg p-1 hover:bg-stone-100 dark:hover:bg-stone-800"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-stone-400 mb-1">
                {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-xs">
                {calendarDays.map((d, idx) => {
                  if (!d) return <span key={idx} />;
                  const k = toDateKey(d);
                  const isSelected = k === dateKey;
                  const hasRes = daysWithReservations.has(k);
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setDate(d)}
                      className={`relative flex h-8 items-center justify-center rounded-lg font-medium transition ${
                        isSelected
                          ? "bg-linear-to-br from-[#C58B4E] to-[#B5573A] text-white font-bold"
                          : "hover:bg-stone-100 dark:hover:bg-stone-800"
                      }`}
                    >
                      {d.getDate()}
                      {hasRes && !isSelected && (
                        <span className="absolute bottom-1 h-1 w-1 rounded-full bg-[#B5573A]" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Size Distribution */}
            <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-950">
              <h3 className="mb-3 text-sm font-bold">
                {t("tableSizes", "Table Size Distribution")}
              </h3>
              <div className="flex flex-wrap gap-2">
                {sizeDistribution.map(([cap, count]) => (
                  <span
                    key={cap}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-stone-100 px-3 py-1.5 text-xs font-semibold dark:bg-stone-800"
                  >
                    <Users className="h-3.5 w-3.5 text-[#B5573A] dark:text-[#C58B4E]" />
                    {cap} seats: <span className="font-bold">{count}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Reservation List */}
            <div className="flex flex-1 flex-col rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-950">
              <div className="mb-3 flex gap-1 rounded-xl bg-stone-100 p-1 dark:bg-stone-900">
                <button
                  type="button"
                  onClick={() => setTab("active")}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                    tab === "active"
                      ? "bg-white shadow dark:bg-stone-800"
                      : "text-stone-500"
                  }`}
                >
                  {t("reservations", "Reservations")} ({filteredDayReservations.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTab("canceled")}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                    tab === "canceled"
                      ? "bg-white shadow dark:bg-stone-800"
                      : "text-stone-500"
                  }`}
                >
                  {t("canceled", "Canceled")} ({canceledReservations.length})
                </button>
                {isManager && (
                  <button
                    type="button"
                    onClick={() => setTab("deleted")}
                    className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                      tab === "deleted"
                        ? "bg-white shadow dark:bg-stone-800"
                        : "text-stone-500"
                    }`}
                  >
                    {t("deleted", "Deleted")} ({deletedTables.length})
                  </button>
                )}
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto max-h-[340px]">
                {tab === "active" ? (
                  filteredDayReservations.length === 0 ? (
                    <p className="py-10 text-center text-xs text-stone-400">
                      {t("noReservationsDay", "No reservations for this date")}
                    </p>
                  ) : (
                    filteredDayReservations.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => {
                          setMinute(isoToLocalMinute(r.startTime));
                          openEditReservation(r);
                        }}
                        className="flex w-full items-center justify-between rounded-xl border border-stone-100 bg-stone-50 p-3 text-start transition hover:border-[#C58B4E] dark:border-stone-800 dark:bg-stone-900"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold">
                            {r.custName ?? t("guest", "Walk-in Guest")}
                          </p>
                          <p className="text-xs text-stone-500">
                            {r.tableName ?? `Table #${r.tableId}`} • {r.guests}{" "}
                            {t("guests", "guests")}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-lg bg-[#C58B4E]/15 px-2.5 py-1 text-xs font-bold text-[#B5573A] dark:text-[#C58B4E]">
                          {formatMinute(isoToLocalMinute(r.startTime))}
                        </span>
                      </button>
                    ))
                  )
                ) : tab === "canceled" ? (
                  canceledReservations.length === 0 ? (
                    <p className="py-10 text-center text-xs text-stone-400">
                      {t("empty", "No canceled reservations")}
                    </p>
                  ) : (
                    canceledReservations.map((r) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between rounded-xl border border-stone-100 bg-stone-50 p-3 text-xs dark:border-stone-800 dark:bg-stone-900"
                      >
                        <div>
                          <p className="font-bold">{r.custName ?? `Table #${r.tableId}`}</p>
                          <p className="text-stone-500">
                            {new Date(r.startTime).toLocaleDateString()} • {r.guests} guests
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRestoreReservation(r.id)}
                          className="rounded-lg bg-emerald-500/15 px-2.5 py-1 font-semibold text-emerald-600"
                        >
                          {t("restore", "Restore")}
                        </button>
                      </div>
                    ))
                  )
                ) : deletedTables.length === 0 ? (
                  <p className="py-10 text-center text-xs text-stone-400">
                    {t("empty", "No deleted tables")}
                  </p>
                ) : (
                  deletedTables.map((dt) => (
                    <div
                      key={dt.id}
                      className="flex items-center justify-between rounded-xl border border-stone-100 bg-stone-50 p-3 text-xs dark:border-stone-800 dark:bg-stone-900"
                    >
                      <span className="font-bold">{dt.name}</span>
                      <button
                        type="button"
                        onClick={() => handleRestoreTable(dt.id)}
                        className="rounded-lg bg-emerald-500/15 px-2.5 py-1 font-semibold text-emerald-600"
                      >
                        {t("restore", "Restore")}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Add Table Modal */}
      <Dialog open={addTableOpen} onOpenChange={setAddTableOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("addTable", "Add Table")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddTable} className="space-y-4 py-2">
            <div>
              <label className="mb-1 block text-xs font-medium">{t("name", "Table Name")}</label>
              <input
                type="text"
                required
                value={newTableName}
                onChange={(e) => setNewTableName(e.target.value)}
                placeholder="e.g. Table 1"
                className="w-full rounded-xl border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">
                {t("capacity", "Seats / Capacity")}
              </label>
              <input
                type="number"
                min={1}
                required
                value={newTableCapacity}
                onChange={(e) => setNewTableCapacity(Number(e.target.value))}
                className="w-full rounded-xl border px-3 py-2 text-sm"
              />
            </div>
            <DialogFooter>
              <button type="submit" disabled={busy || !newTableName.trim()}>
                {busy ? t("loading", "Saving...") : t("create", "Create")}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  );
}
