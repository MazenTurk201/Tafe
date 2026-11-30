import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ShiftApi } from "@/api/shiftsApi";
import type { ShiftRecord } from "@/types/shifts";
import { getApiError } from "@/lib/api-error";
import ShiftCashDialog from "../Widgets/ShiftCashDialog";

type Tab = "all" | "active" | "today";

export default function ShiftsPage() {
  const { t } = useTranslation();

  const [tab, setTab] = useState<Tab>("all");
  const [shifts, setShifts] = useState<ShiftRecord[]>([]);
  const [hasActiveShift, setHasActiveShift] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async (currentTab = tab) => {
    try {
      setLoading(true);
      setError(null);
      const [status, list] = await Promise.all([
        ShiftApi.GetStatus().catch(() => false),
        currentTab === "active"
          ? ShiftApi.GetActive()
          : currentTab === "today"
          ? ShiftApi.GetToday()
          : ShiftApi.GetAll(),
      ]);
      setHasActiveShift(status);
      setShifts(list);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const handleOpenShift = async (cash: number) => {
    await ShiftApi.OpenShift(cash);
    await loadData(tab);
  };

  const handleCloseShift = async (cash: number) => {
    await ShiftApi.CloseShift(cash);
    await loadData(tab);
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
          <h1 className="text-3xl font-bold">{t("shiftsTitle", "Shifts")}</h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            {t("shiftsSubtitle", "Monitor cashier shifts, opening/closing cash, and variance")}
          </p>
        </div>

        <ShiftCashDialog
          mode={hasActiveShift ? "close" : "open"}
          onConfirm={hasActiveShift ? handleCloseShift : handleOpenShift}
        />
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400">
          {error}
        </div>
      )}

      <div className="mb-6 flex flex-wrap gap-2">
        <button type="button" onClick={() => setTab("all")} className={tabBtn(tab === "all")}>
          {t("all", "All Shifts")}
        </button>
        <button type="button" onClick={() => setTab("active")} className={tabBtn(tab === "active")}>
          {t("active", "Active")}
        </button>
        <button type="button" onClick={() => setTab("today")} className={tabBtn(tab === "today")}>
          {t("today", "Today")}
        </button>
      </div>

      {loading ? (
        <div className="py-20 text-center animate-pulse text-stone-400">{t("loading", "Loading...")}</div>
      ) : shifts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 py-16 text-center text-stone-400 dark:border-stone-700">
          {t("empty", "No shifts found")}
        </div>
      ) : (
        <div className="tableCover">
          <table>
            <thead>
              <tr>
                <th>{t("employee", "Cashier")}</th>
                <th>{t("openedAt", "Opened")}</th>
                <th>{t("closedAt", "Closed")}</th>
                <th>{t("openingCash", "Opening")}</th>
                <th>{t("closingCash", "Closing")}</th>
                <th>{t("expectedCash", "Expected")}</th>
                <th>{t("difference", "Diff")}</th>
                <th>{t("status", "Status")}</th>
              </tr>
            </thead>
            <tbody>
              {shifts.map((s) => (
                <tr key={s.id}>
                  <td className="font-medium">{s.user?.fullName ?? s.user?.userName ?? "—"}</td>
                  <td>{new Date(s.openedAt).toLocaleString()}</td>
                  <td>{s.closedAt ? new Date(s.closedAt).toLocaleString() : "—"}</td>
                  <td>${s.openingCash.toFixed(2)}</td>
                  <td>${s.closingCash.toFixed(2)}</td>
                  <td>${s.expectedCash.toFixed(2)}</td>
                  <td
                    className={`font-bold ${
                      s.difference < 0
                        ? "text-red-600"
                        : s.difference > 0
                        ? "text-emerald-600"
                        : "text-stone-500"
                    }`}
                  >
                    ${s.difference.toFixed(2)}
                  </td>
                  <td>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        s.isClosed
                          ? "bg-stone-500/15 text-stone-500"
                          : "bg-emerald-500/15 text-emerald-600"
                      }`}
                    >
                      {s.isClosed ? t("shiftClosed", "Closed") : t("shiftOpen", "Open")}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
