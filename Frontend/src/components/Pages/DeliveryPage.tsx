import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { deliveryApi, type DeliveryProfile } from "@/api/deliveryApi";
import { getApiError } from "@/lib/api-error";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/animate-ui/components/radix/dialog";

export default function DeliveryPage() {
  const { t } = useTranslation();

  const [drivers, setDrivers] = useState<DeliveryProfile[]>([]);
  const [deleted, setDeleted] = useState<DeliveryProfile[]>([]);
  const [showDeleted, setShowDeleted] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Create
  const [createOpen, setCreateOpen] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [userName, setUserName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [vehicle, setVehicle] = useState("");
  const [fees, setFees] = useState(0);

  // Edit
  const [editDriver, setEditDriver] = useState<DeliveryProfile | null>(null);
  const [editVehicle, setEditVehicle] = useState("");
  const [editFees, setEditFees] = useState(0);

  const loadData = async (term = search) => {
    try {
      setLoading(true);
      setError(null);
      const q = term.trim();
      const [activeRes, delRes] = await Promise.all([
        q ? deliveryApi.search(q) : deliveryApi.getAll(),
        deliveryApi.getDeleted().catch(() => []),
      ]);
      setDrivers(activeRes);
      setDeleted(delRes);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await deliveryApi.create({
        user: {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          userName: userName.trim(),
          email: email.trim(),
          password,
          confirmPassword: password,
        },
        vehicle: vehicle.trim(),
        deliveryFees: Number(fees),
      });
      setCreateOpen(false);
      setFirstName("");
      setLastName("");
      setUserName("");
      setEmail("");
      setPassword("");
      setVehicle("");
      setFees(0);
      await loadData();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (d: DeliveryProfile) => {
    setEditDriver(d);
    setEditVehicle(d.vehicle ?? "");
    setEditFees(d.deliveryFees);
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editDriver) return;
    try {
      setSaving(true);
      await deliveryApi.update({
        userId: editDriver.userId,
        vehicle: editVehicle.trim(),
        deliveryFees: Number(editFees),
      });
      setEditDriver(null);
      await loadData();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (uName: string) => {
    try {
      await deliveryApi.delete(uName);
      await loadData();
    } catch (err) {
      setError(getApiError(err));
    }
  };

  const handleRestore = async (uName: string) => {
    try {
      await deliveryApi.restore(uName);
      await loadData();
    } catch (err) {
      setError(getApiError(err));
    }
  };

  const list = showDeleted ? deleted : drivers;

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl px-4 py-12 pt-24 md:pt-32">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">{t("deliveryTitle", "Delivery Drivers")}</h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            {t("deliverySubtitle", "Manage delivery staff, vehicles, and delivery fees")}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowDeleted(!showDeleted)}
            className="rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-medium dark:border-stone-700"
          >
            {showDeleted ? t("active", "Active") : `${t("deleted", "Deleted")} (${deleted.length})`}
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="rounded-xl bg-linear-to-br from-[#C58B4E] to-[#B5573A] px-4 py-2.5 text-sm font-semibold text-white shadow"
          >
            + {t("addDelivery", "Add Driver")}
          </button>
        </div>
      </div>

      {!showDeleted && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadData(search);
          }}
          className="mb-6 flex max-w-md gap-2"
        >
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("searchDelivery", "Search drivers...")}
            className="flex-1 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#C58B4E] dark:border-stone-700 dark:bg-stone-900"
          />
          <button
            type="submit"
            className="rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-medium text-white dark:bg-stone-100 dark:text-stone-900"
          >
            {t("search", "Search")}
          </button>
        </form>
      )}

      {error && (
        <div className="mb-6 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center animate-pulse text-stone-400">{t("loading", "Loading...")}</div>
      ) : list.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 py-16 text-center text-stone-400 dark:border-stone-700">
          {t("empty", "No delivery drivers found")}
        </div>
      ) : (
        <div className="tableCover">
          <table>
            <thead>
              <tr>
                <th>{t("fullName", "Name")}</th>
                <th>{t("userName", "Username")}</th>
                <th>{t("vehicle", "Vehicle")}</th>
                <th>{t("deliveryFees", "Delivery Fees")}</th>
                <th>{t("funcs", "Actions")}</th>
              </tr>
            </thead>
            <tbody>
              {list.map((d) => (
                <tr key={d.userId}>
                  <td className="font-medium">{d.fullName}</td>
                  <td>{d.userName}</td>
                  <td>{d.vehicle ?? "—"}</td>
                  <td className="font-semibold">${(d.deliveryFees ?? 0).toFixed(2)}</td>
                  <td>
                    <div className="flex flex-wrap gap-1.5">
                      {showDeleted ? (
                        <button
                          type="button"
                          onClick={() => handleRestore(d.userName)}
                          className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-600"
                        >
                          {t("restore", "Restore")}
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => openEdit(d)}
                            className="rounded-lg bg-blue-500/15 px-2.5 py-1 text-xs font-semibold text-blue-600"
                          >
                            {t("edit", "Edit")}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(d.userName)}
                            className="rounded-lg bg-red-500/15 px-2.5 py-1 text-xs font-semibold text-red-600"
                          >
                            {t("delete", "Delete")}
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("addDelivery", "Add Delivery Driver")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3 py-2">
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder={t("firstName", "First Name")}
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="rounded-lg border px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder={t("lastName", "Last Name")}
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="rounded-lg border px-3 py-2 text-sm"
              />
            </div>
            <input
              type="text"
              required
              pattern="^[a-zA-Z0-9]+$"
              placeholder={t("userName", "Username")}
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
            <input
              type="email"
              required
              placeholder={t("email", "Email")}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
            <input
              type="password"
              required
              placeholder={t("password", "Password")}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                placeholder={t("vehicle", "Vehicle")}
                value={vehicle}
                onChange={(e) => setVehicle(e.target.value)}
                className="rounded-lg border px-3 py-2 text-sm"
              />
              <input
                type="number"
                min={0}
                step="any"
                placeholder={t("deliveryFees", "Delivery Fees")}
                value={fees}
                onChange={(e) => setFees(Number(e.target.value))}
                className="rounded-lg border px-3 py-2 text-sm"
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

      {/* Edit Dialog */}
      <Dialog open={!!editDriver} onOpenChange={(o) => !o && setEditDriver(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("editDelivery", "Edit Driver")} — {editDriver?.fullName}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEdit} className="space-y-3 py-2">
            <div>
              <label className="mb-1 block text-xs">{t("vehicle", "Vehicle")}</label>
              <input
                type="text"
                value={editVehicle}
                onChange={(e) => setEditVehicle(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs">{t("deliveryFees", "Delivery Fees")}</label>
              <input
                type="number"
                min={0}
                step="any"
                value={editFees}
                onChange={(e) => setEditFees(Number(e.target.value))}
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
            <DialogFooter>
              <button type="submit" disabled={saving}>
                {saving ? t("loading", "Saving...") : t("save", "Save")}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  );
}
