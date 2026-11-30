import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { customersApi } from "@/api/customersApi";
import { getApiError } from "@/lib/api-error";
import { getPointsSettings, savePointsSettings } from "@/lib/pointsSettings";
import { useAuth } from "@/context/AuthContext";
import type { CustomerProfile } from "@/types/customer";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/animate-ui/components/radix/dialog";

export default function CustomersPage() {
  const { t } = useTranslation();
  const { hasRole } = useAuth();
  const isManager = hasRole("Admin") || hasRole("Manager");

  const [customers, setCustomers] = useState<CustomerProfile[]>([]);
  const [deletedCustomers, setDeletedCustomers] = useState<CustomerProfile[]>([]);
  const [showDeleted, setShowDeleted] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Create customer dialog
  const [createOpen, setCreateOpen] = useState(false);
  const [cFirstName, setCFirstName] = useState("");
  const [cLastName, setCLastName] = useState("");
  const [cUserName, setCUserName] = useState("");
  const [cEmail, setCEmail] = useState("");
  const [cPassword, setCPassword] = useState("");
  const [cAddress, setCAddress] = useState("");
  const [cBirthDate, setCBirthDate] = useState("2000-01-01");
  const [cVip, setCVip] = useState(false);
  const [cPoints, setCPoints] = useState(0);

  // Edit customer dialog
  const [editCust, setEditCust] = useState<CustomerProfile | null>(null);
  const [eVip, setEVip] = useState(false);
  const [eAddress, setEAddress] = useState("");
  const [eBirthDate, setEBirthDate] = useState("");

  // Points dialog
  const [pointsTarget, setPointsTarget] = useState<CustomerProfile | null>(null);
  const [pointsMode, setPointsMode] = useState<"add" | "deduct">("add");
  const [pointsAmount, setPointsAmount] = useState(10);
  const [pointsReason, setPointsReason] = useState("");

  // Points settings dialog
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pointsSettings, setPointsSettings] = useState(() => getPointsSettings());
  const [earnAmount, setEarnAmount] = useState(pointsSettings.earnAmountPerPoint);
  const [redeemPoints, setRedeemPoints] = useState(pointsSettings.pointsPerCurrency);

  const loadCustomers = async (term = search) => {
    try {
      setLoading(true);
      setError(null);
      const q = term.trim();
      const [activeRes, deletedRes] = await Promise.all([
        q ? customersApi.search(q) : customersApi.getAll(),
        isManager ? customersApi.getDeleted().catch(() => []) : Promise.resolve([]),
      ]);
      setCustomers(activeRes);
      setDeletedCustomers(deletedRes);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadCustomers(search);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await customersApi.create({
        user: {
          firstName: cFirstName.trim(),
          lastName: cLastName.trim(),
          userName: cUserName.trim(),
          email: cEmail.trim(),
          password: cPassword,
          confirmPassword: cPassword,
          address: cAddress.trim(),
        },
        vip: cVip,
        points: Number(cPoints),
        birthDate: cBirthDate,
      });
      setCreateOpen(false);
      setCFirstName("");
      setCLastName("");
      setCUserName("");
      setCEmail("");
      setCPassword("");
      setCAddress("");
      await loadCustomers();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (c: CustomerProfile) => {
    setEditCust(c);
    setEVip(c.vip);
    setEAddress(c.address ?? "");
    setEBirthDate(c.birthDate?.slice(0, 10) ?? "");
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editCust) return;
    try {
      setSaving(true);
      await customersApi.update({
        userId: editCust.userId,
        vip: eVip,
        address: eAddress.trim(),
        birthDate: eBirthDate || undefined,
      });
      setEditCust(null);
      await loadCustomers();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (userName: string) => {
    try {
      await customersApi.delete(userName);
      await loadCustomers();
    } catch (err) {
      setError(getApiError(err));
    }
  };

  const handleRestore = async (userName: string) => {
    try {
      await customersApi.restore(userName);
      await loadCustomers();
    } catch (err) {
      setError(getApiError(err));
    }
  };

  const handlePointsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pointsTarget || pointsAmount <= 0) return;
    try {
      setSaving(true);
      if (pointsMode === "add") {
        await customersApi.addPoints(pointsTarget.userName, pointsAmount, pointsReason || "Bonus");
      } else {
        await customersApi.deductPoints(pointsTarget.userName, pointsAmount, pointsReason || "Redeem");
      }
      setPointsTarget(null);
      setPointsReason("");
      await loadCustomers();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const list = showDeleted ? deletedCustomers : customers;

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl px-4 py-12 pt-24 md:pt-32">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">{t("customersTitle", "Customers & Loyalty")}</h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            {t("customersSubtitle", "Manage customer profiles, VIP status, and loyalty points")}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {isManager && (
            <>
              <button
                type="button"
                onClick={() => {
                  setEarnAmount(pointsSettings.earnAmountPerPoint);
                  setRedeemPoints(pointsSettings.pointsPerCurrency);
                  setSettingsOpen(true);
                }}
                className="rounded-xl border border-[#C58B4E] px-4 py-2.5 text-sm font-semibold text-[#B5573A] dark:text-[#C58B4E]"
              >
                ⚙ {t("pointsSettings", "Points Settings")}
              </button>
              <button
                type="button"
                onClick={() => setShowDeleted(!showDeleted)}
                className="rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-medium dark:border-stone-700"
              >
                {showDeleted ? t("activeCustomers", "Active Customers") : `${t("deleted", "Deleted")} (${deletedCustomers.length})`}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="rounded-xl bg-linear-to-br from-[#C58B4E] to-[#B5573A] px-4 py-2.5 text-sm font-semibold text-white shadow"
          >
            + {t("addCustomer", "Add Customer")}
          </button>
        </div>
      </div>

      {/* Active Points Rate Banner */}
      <div className="mb-6 flex flex-wrap items-center gap-4 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-2.5 text-sm dark:border-amber-900/50 dark:bg-amber-950/30">
        <span>
          <strong>{t("rewardRate", "Reward Rate")}:</strong> 1 pt / ${pointsSettings.earnAmountPerPoint}
        </span>
        <span className="text-stone-400">•</span>
        <span>
          <strong>{t("redeemRate", "Redeem Rate")}:</strong> {pointsSettings.pointsPerCurrency} pts = $1
        </span>
      </div>

      {/* Search */}
      {!showDeleted && (
        <form onSubmit={handleSearch} className="mb-6 flex max-w-md gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("searchCustomers", "Search by name or username...")}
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
          {t("empty", "No customers found")}
        </div>
      ) : (
        <div className="tableCover">
          <table>
            <thead>
              <tr>
                <th>{t("fullName", "Name")}</th>
                <th>{t("userName", "Username")}</th>
                <th>{t("points", "Points")}</th>
                <th>{t("totalSpent", "Total Spent")}</th>
                <th>VIP</th>
                <th>{t("funcs", "Actions")}</th>
              </tr>
            </thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.userId}>
                  <td className="font-medium">{c.fullName}</td>
                  <td>{c.userName}</td>
                  <td className="font-bold text-[#B5573A] dark:text-[#C58B4E]">{c.points}</td>
                  <td>${(c.totalSpent ?? 0).toFixed(2)}</td>
                  <td>
                    {c.vip ? (
                      <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-bold text-amber-600 dark:text-amber-400">
                        VIP
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>
                    <div className="flex flex-wrap gap-1.5">
                      {showDeleted ? (
                        <button
                          type="button"
                          onClick={() => handleRestore(c.userName)}
                          className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-600"
                        >
                          {t("restore", "Restore")}
                        </button>
                      ) : (
                        <>
                          {isManager && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setPointsTarget(c);
                                  setPointsMode("add");
                                }}
                                className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-600"
                              >
                                + {t("points", "Pts")}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setPointsTarget(c);
                                  setPointsMode("deduct");
                                }}
                                className="rounded-lg bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-600"
                              >
                                - {t("points", "Pts")}
                              </button>
                              <button
                                type="button"
                                onClick={() => openEdit(c)}
                                className="rounded-lg bg-blue-500/15 px-2.5 py-1 text-xs font-semibold text-blue-600"
                              >
                                {t("edit", "Edit")}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(c.userName)}
                                className="rounded-lg bg-red-500/15 px-2.5 py-1 text-xs font-semibold text-red-600"
                              >
                                {t("delete", "Delete")}
                              </button>
                            </>
                          )}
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

      {/* Create Customer Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("addCustomer", "Add Customer")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3 py-2">
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder={t("firstName", "First Name")}
                value={cFirstName}
                onChange={(e) => setCFirstName(e.target.value)}
                className="rounded-lg border px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder={t("lastName", "Last Name")}
                value={cLastName}
                onChange={(e) => setCLastName(e.target.value)}
                className="rounded-lg border px-3 py-2 text-sm"
              />
            </div>
            <input
              type="text"
              required
              pattern="^[a-zA-Z0-9]+$"
              placeholder={t("userName", "Username (letters & numbers)")}
              value={cUserName}
              onChange={(e) => setCUserName(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
            <input
              type="email"
              required
              placeholder={t("email", "Email")}
              value={cEmail}
              onChange={(e) => setCEmail(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
            <input
              type="password"
              required
              placeholder={t("password", "Password")}
              value={cPassword}
              onChange={(e) => setCPassword(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder={t("address", "Address")}
              value={cAddress}
              onChange={(e) => setCAddress(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-3 items-center">
              <input
                type="date"
                required
                value={cBirthDate}
                onChange={(e) => setCBirthDate(e.target.value)}
                className="rounded-lg border px-3 py-2 text-sm"
              />
              <input
                type="number"
                min={0}
                placeholder={t("points", "Initial Points")}
                value={cPoints}
                onChange={(e) => setCPoints(Number(e.target.value))}
                className="rounded-lg border px-3 py-2 text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={cVip} onChange={(e) => setCVip(e.target.checked)} />
              VIP
            </label>
            <DialogFooter>
              <button type="submit" disabled={saving}>
                {saving ? t("loading", "Saving...") : t("create", "Create")}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Customer Dialog */}
      <Dialog open={!!editCust} onOpenChange={(o) => !o && setEditCust(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("editCustomer", "Edit Customer")} — {editCust?.fullName}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEdit} className="space-y-3 py-2">
            <div>
              <label className="mb-1 block text-xs">{t("address", "Address")}</label>
              <input
                type="text"
                value={eAddress}
                onChange={(e) => setEAddress(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs">{t("birthDate", "Birth Date")}</label>
              <input
                type="date"
                value={eBirthDate}
                onChange={(e) => setEBirthDate(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={eVip} onChange={(e) => setEVip(e.target.checked)} />
              VIP
            </label>
            <DialogFooter>
              <button type="submit" disabled={saving}>
                {saving ? t("loading", "Saving...") : t("save", "Save")}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Points Dialog */}
      <Dialog open={!!pointsTarget} onOpenChange={(o) => !o && setPointsTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {pointsMode === "add" ? t("addPoints", "Add Points") : t("deductPoints", "Deduct Points")} —{" "}
              {pointsTarget?.fullName}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handlePointsSubmit} className="space-y-3 py-2">
            <div>
              <label className="mb-1 block text-xs">{t("points", "Points")}</label>
              <input
                type="number"
                min={1}
                required
                value={pointsAmount}
                onChange={(e) => setPointsAmount(Number(e.target.value))}
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs">{t("reason", "Reason")}</label>
              <input
                type="text"
                required
                placeholder="e.g. Loyalty bonus"
                value={pointsReason}
                onChange={(e) => setPointsReason(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
            <DialogFooter>
              <button type="submit" disabled={saving}>
                {saving ? t("loading", "Saving...") : t("confirm", "Confirm")}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {/* Points Settings Dialog */}
      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("pointsSettings", "Loyalty Points Settings")}</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const saved = savePointsSettings({
                earnAmountPerPoint: earnAmount,
                pointsPerCurrency: redeemPoints,
              });
              setPointsSettings(saved);
              setSettingsOpen(false);
            }}
            className="space-y-4 py-2"
          >
            <div>
              <label className="mb-1 block text-xs font-medium">
                {t("earnAmountPerPoint", "Spend Amount ($) to Earn 1 Point")}
              </label>
              <input
                type="number"
                min={0.01}
                step="any"
                required
                value={earnAmount}
                onChange={(e) => setEarnAmount(Number(e.target.value))}
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">
                {t("pointsPerCurrency", "Points Equal to $1")}
              </label>
              <input
                type="number"
                min={1}
                step="any"
                required
                value={redeemPoints}
                onChange={(e) => setRedeemPoints(Number(e.target.value))}
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
            <DialogFooter>
              <button type="submit">{t("save", "Save")}</button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  );
}
