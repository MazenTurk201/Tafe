import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { tablesApi } from "@/api/tablesApi";
import { customersApi } from "@/api/customersApi";
import { getApiError } from "@/lib/api-error";
import { useAuth } from "@/context/AuthContext";
import type { CafeTable, CanceledReservation } from "@/types/cafeTable";
import type { CustomerProfile } from "@/types/customer";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/animate-ui/components/radix/dialog";

type Tab = "tables" | "deleted" | "reservations" | "canceled";

export default function TablesPage() {
  const { t } = useTranslation();
  const { hasRole } = useAuth();
  const isManager = hasRole("Admin") || hasRole("Manager");

  const [tab, setTab] = useState<Tab>("tables");
  const [tables, setTables] = useState<CafeTable[]>([]);
  const [deletedTables, setDeletedTables] = useState<Array<{ id: number; name: string }>>([]);
  const [activeReservations, setActiveReservations] = useState<CafeTable[]>([]);
  const [canceledReservations, setCanceledReservations] = useState<CanceledReservation[]>([]);
  const [customers, setCustomers] = useState<CustomerProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Add table dialog
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);

  // Edit table dialog
  const [editTable, setEditTable] = useState<CafeTable | null>(null);
  const [editName, setEditName] = useState("");
  const [editCapacity, setEditCapacity] = useState(4);
  const [editOccupied, setEditOccupied] = useState(false);

  // Add reservation dialog
  const [resOpen, setResOpen] = useState(false);
  const [resTableId, setResTableId] = useState<number>(0);
  const [resCustomerId, setResCustomerId] = useState<string>("");
  const [resStart, setResStart] = useState("");
  const [resEnd, setResEnd] = useState("");
  const [resGuests, setResGuests] = useState(2);
  const [resNotes, setResNotes] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [allTables, activeRes, canceledRes] = await Promise.all([
        tablesApi.getAll(),
        tablesApi.getActiveReservations().catch(() => []),
        tablesApi.getCanceledReservations().catch(() => []),
      ]);
      setTables(allTables);
      setActiveReservations(activeRes);
      setCanceledReservations(canceledRes);
      if (allTables.length > 0 && resTableId === 0) {
        setResTableId(allTables[0].id);
      }
      if (isManager) {
        setDeletedTables(await tablesApi.getDeleted().catch(() => []));
        setCustomers(await customersApi.getAll().catch(() => []));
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

  const handleAddTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      setSaving(true);
      await tablesApi.create(newName.trim());
      setNewName("");
      setAddOpen(false);
      await loadData();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (table: CafeTable) => {
    setEditTable(table);
    setEditName(table.name);
    setEditCapacity(table.capacity);
    setEditOccupied(table.isOccupied);
  };

  const handleEditTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTable) return;
    try {
      setSaving(true);
      await tablesApi.update({
        id: editTable.id,
        name: editName.trim(),
        capacity: Number(editCapacity),
        isOccupied: editOccupied,
      });
      setEditTable(null);
      await loadData();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleOccupied = async (table: CafeTable) => {
    try {
      await tablesApi.update({
        id: table.id,
        name: table.name,
        capacity: table.capacity,
        isOccupied: !table.isOccupied,
      });
      await loadData();
    } catch (err) {
      setError(getApiError(err));
    }
  };

  const handleDeleteTable = async (id: number) => {
    try {
      await tablesApi.delete(id);
      await loadData();
    } catch (err) {
      setError(getApiError(err));
    }
  };

  const handleRestoreTable = async (id: number) => {
    try {
      await tablesApi.restore(id);
      await loadData();
    } catch (err) {
      setError(getApiError(err));
    }
  };

  const handleAddReservation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resTableId || !resStart || !resEnd) return;
    try {
      setSaving(true);
      await tablesApi.addReservation({
        tableId: resTableId,
        customerId: resCustomerId || null,
        startTime: new Date(resStart).toISOString(),
        endTime: new Date(resEnd).toISOString(),
        guests: Number(resGuests),
        notes: resNotes.trim() || undefined,
      });
      setResOpen(false);
      setResNotes("");
      await loadData();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleRestoreReservation = async (id: number) => {
    try {
      await tablesApi.restoreReservation(id);
      await loadData();
    } catch (err) {
      setError(getApiError(err));
    }
  };

  const tabBtn = (active: boolean) =>
    `rounded-full px-4 py-2 text-sm font-medium transition ${
      active
        ? "bg-linear-to-br from-[#C58B4E] to-[#B5573A] text-white shadow"
        : "border border-stone-200 bg-white text-stone-700 hover:border-[#C58B4E] dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300"
    }`;

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl px-4 py-12 pt-24 md:pt-32">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">{t("tablesTitle", "Tables & Reservations")}</h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            {t("tablesSubtitle", "Manage café tables, occupancy status, and reservations")}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setResOpen(true)}
            className="rounded-xl border border-[#C58B4E] px-4 py-2.5 text-sm font-semibold text-[#B5573A] transition hover:bg-[#C58B4E]/10 dark:text-[#C58B4E]"
          >
            + {t("addReservation", "Add Reservation")}
          </button>
          {isManager && (
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="rounded-xl bg-linear-to-br from-[#C58B4E] to-[#B5573A] px-4 py-2.5 text-sm font-semibold text-white shadow transition hover:opacity-90"
            >
              + {t("addTable", "Add Table")}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        <button type="button" onClick={() => setTab("tables")} className={tabBtn(tab === "tables")}>
          {t("allTables", "Tables")} ({tables.length})
        </button>
        <button type="button" onClick={() => setTab("reservations")} className={tabBtn(tab === "reservations")}>
          {t("activeReservations", "Active Reservations")} ({activeReservations.length})
        </button>
        <button type="button" onClick={() => setTab("canceled")} className={tabBtn(tab === "canceled")}>
          {t("canceledReservations", "Canceled Reservations")} ({canceledReservations.length})
        </button>
        {isManager && (
          <button type="button" onClick={() => setTab("deleted")} className={tabBtn(tab === "deleted")}>
            {t("deleted", "Deleted")} ({deletedTables.length})
          </button>
        )}
      </div>

      {loading ? (
        <div className="py-20 text-center text-stone-400 animate-pulse">{t("loading", "Loading...")}</div>
      ) : tab === "tables" ? (
        tables.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 py-16 text-center text-stone-400 dark:border-stone-700">
            {t("empty", "No tables found")}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tables.map((table) => (
              <div
                key={table.id}
                className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-xl font-bold">{table.name}</h3>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        table.isOccupied
                          ? "bg-red-500/15 text-red-600 dark:text-red-400"
                          : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                      }`}
                    >
                      {table.isOccupied ? t("occupied", "Occupied") : t("available", "Available")}
                    </span>
                  </div>
                  <p className="text-sm text-stone-500 dark:text-stone-400">
                    {t("capacity", "Capacity")}: <span className="font-semibold">{table.capacity}</span>
                  </p>
                  {table.reservations && table.reservations.length > 0 && (
                    <div className="mt-3 space-y-1">
                      <p className="text-xs font-semibold uppercase text-stone-400">
                        {t("reservations", "Reservations")}
                      </p>
                      {table.reservations.slice(0, 2).map((r, i) => (
                        <p key={i} className="text-xs text-stone-600 dark:text-stone-300">
                          {new Date(r.start).toLocaleString()} {r.note ? `— ${r.note}` : ""}
                        </p>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-stone-100 pt-3 dark:border-stone-800">
                  <button
                    type="button"
                    onClick={() => handleToggleOccupied(table)}
                    className="rounded-lg bg-stone-100 px-3 py-1.5 text-xs font-medium hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700"
                  >
                    {table.isOccupied ? t("markAvailable", "Set Available") : t("markOccupied", "Set Occupied")}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(table)}
                    className="rounded-lg bg-blue-500/10 px-3 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-500/20 dark:text-blue-400"
                  >
                    {t("edit", "Edit")}
                  </button>
                  {isManager && (
                    <button
                      type="button"
                      onClick={() => handleDeleteTable(table.id)}
                      className="rounded-lg bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-500/20 dark:text-red-400"
                    >
                      {t("delete", "Delete")}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : tab === "reservations" ? (
        activeReservations.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 py-16 text-center text-stone-400 dark:border-stone-700">
            {t("noActiveReservations", "No active reservations right now")}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {activeReservations.map((table) => (
              <div
                key={table.id}
                className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900"
              >
                <h3 className="text-lg font-bold">{table.name}</h3>
                <p className="text-sm text-stone-500">{t("capacity", "Capacity")}: {table.capacity}</p>
              </div>
            ))}
          </div>
        )
      ) : tab === "canceled" ? (
        canceledReservations.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 py-16 text-center text-stone-400 dark:border-stone-700">
            {t("empty", "No canceled reservations")}
          </div>
        ) : (
          <div className="tableCover">
            <table>
              <thead>
                <tr>
                  <th>{t("table", "Table")}</th>
                  <th>{t("customer", "Customer")}</th>
                  <th>{t("guests", "Guests")}</th>
                  <th>{t("from", "Start")}</th>
                  <th>{t("to", "End")}</th>
                  <th>{t("funcs", "Actions")}</th>
                </tr>
              </thead>
              <tbody>
                {canceledReservations.map((r) => (
                  <tr key={r.id}>
                    <td>#{r.tableId}</td>
                    <td>{r.custName ?? "—"}</td>
                    <td>{r.guests}</td>
                    <td>{new Date(r.startTime).toLocaleString()}</td>
                    <td>{new Date(r.endTime).toLocaleString()}</td>
                    <td>
                      <button
                        type="button"
                        onClick={() => handleRestoreReservation(r.id)}
                        className="rounded-lg bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-600"
                      >
                        {t("restore", "Restore")}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <div className="tableCover">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>{t("name", "Name")}</th>
                <th>{t("funcs", "Actions")}</th>
              </tr>
            </thead>
            <tbody>
              {deletedTables.map((dt) => (
                <tr key={dt.id}>
                  <td>{dt.id}</td>
                  <td>{dt.name}</td>
                  <td>
                    <button
                      type="button"
                      onClick={() => handleRestoreTable(dt.id)}
                      className="rounded-lg bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-600"
                    >
                      {t("restore", "Restore")}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Table Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("addTable", "Add Table")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddTable} className="space-y-4 py-2">
            <div>
              <label className="mb-1 block text-sm font-medium">{t("name", "Table Name")}</label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Table 1"
                className="w-full rounded-lg border px-3 py-2"
              />
            </div>
            <DialogFooter>
              <button type="submit" disabled={saving || !newName.trim()}>
                {saving ? t("loading", "Saving...") : t("create", "Create")}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Table Dialog */}
      <Dialog open={!!editTable} onOpenChange={(o) => !o && setEditTable(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("editTable", "Edit Table")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditTable} className="space-y-4 py-2">
            <div>
              <label className="mb-1 block text-sm font-medium">{t("name", "Name")}</label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full rounded-lg border px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">{t("capacity", "Capacity")}</label>
              <input
                type="number"
                min={0}
                value={editCapacity}
                onChange={(e) => setEditCapacity(Number(e.target.value))}
                className="w-full rounded-lg border px-3 py-2"
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={editOccupied}
                onChange={(e) => setEditOccupied(e.target.checked)}
              />
              {t("occupied", "Occupied")}
            </label>
            <DialogFooter>
              <button type="submit" disabled={saving}>
                {saving ? t("loading", "Saving...") : t("save", "Save")}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Reservation Dialog */}
      <Dialog open={resOpen} onOpenChange={setResOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("addReservation", "Add Reservation")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddReservation} className="space-y-3 py-2">
            <div>
              <label className="mb-1 block text-sm font-medium">{t("table", "Table")}</label>
              <select
                value={resTableId}
                onChange={(e) => setResTableId(Number(e.target.value))}
                className="w-full rounded-lg border px-3 py-2 bg-transparent"
              >
                {tables.map((tb) => (
                  <option key={tb.id} value={tb.id} className="text-black">
                    {tb.name}
                  </option>
                ))}
              </select>
            </div>
            {customers.length > 0 && (
              <div>
                <label className="mb-1 block text-sm font-medium">{t("customer", "Customer (Optional)")}</label>
                <select
                  value={resCustomerId}
                  onChange={(e) => setResCustomerId(e.target.value)}
                  className="w-full rounded-lg border px-3 py-2 bg-transparent"
                >
                  <option value="" className="text-black">—</option>
                  {customers.map((c) => (
                    <option key={c.userId} value={c.userId} className="text-black">
                      {c.fullName} ({c.userName})
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium">{t("from", "Start Time")}</label>
                <input
                  type="datetime-local"
                  required
                  value={resStart}
                  onChange={(e) => setResStart(e.target.value)}
                  className="w-full rounded-lg border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">{t("to", "End Time")}</label>
                <input
                  type="datetime-local"
                  required
                  value={resEnd}
                  onChange={(e) => setResEnd(e.target.value)}
                  className="w-full rounded-lg border px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">{t("guests", "Guests")}</label>
              <input
                type="number"
                min={1}
                value={resGuests}
                onChange={(e) => setResGuests(Number(e.target.value))}
                className="w-full rounded-lg border px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">{t("notes", "Notes")}</label>
              <input
                type="text"
                value={resNotes}
                onChange={(e) => setResNotes(e.target.value)}
                className="w-full rounded-lg border px-3 py-2"
              />
            </div>
            <DialogFooter>
              <button type="submit" disabled={saving}>
                {saving ? t("loading", "Saving...") : t("create", "Create")}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  );
}
