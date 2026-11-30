import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  attendanceApi,
  type AttendanceRecord,
  type AttendanceSummary,
} from "@/api/attendanceApi";
import { getApiError } from "@/lib/api-error";
import { useAuth } from "@/context/AuthContext";

type Tab = "my" | "today" | "all" | "summary";

export default function AttendancePage() {
  const { t } = useTranslation();
  const { hasRole } = useAuth();
  const isManager = hasRole("Admin") || hasRole("Manager");

  const [tab, setTab] = useState<Tab>("my");
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [summary, setSummary] = useState<AttendanceSummary[]>([]);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadData = async (currentTab = tab) => {
    try {
      setLoading(true);
      setError(null);
      if (currentTab === "my") {
        setRecords(await attendanceApi.getMy(fromDate || undefined, toDate || undefined));
      } else if (currentTab === "today") {
        setRecords(await attendanceApi.getToday());
      } else if (currentTab === "all") {
        setRecords(await attendanceApi.getAll(fromDate || undefined, toDate || undefined));
      } else {
        setSummary(await attendanceApi.getSummary(fromDate || undefined, toDate || undefined));
      }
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

  const handleCheckIn = async () => {
    try {
      setActionLoading(true);
      setError(null);
      setMessage(null);
      await attendanceApi.checkIn();
      setMessage(t("checkedInSuccess", "Checked in successfully"));
      await loadData(tab);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckOut = async () => {
    try {
      setActionLoading(true);
      setError(null);
      setMessage(null);
      await attendanceApi.checkOut();
      setMessage(t("checkedOutSuccess", "Checked out successfully"));
      await loadData(tab);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setActionLoading(false);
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
          <h1 className="text-3xl font-bold">{t("attendanceTitle", "Attendance")}</h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            {t("attendanceSubtitle", "Check in/out and track employee working hours")}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={actionLoading}
            onClick={handleCheckIn}
            className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow transition hover:bg-emerald-700 disabled:opacity-50"
          >
            {t("checkIn", "Check In")}
          </button>
          <button
            type="button"
            disabled={actionLoading}
            onClick={handleCheckOut}
            className="rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow transition hover:bg-rose-700 disabled:opacity-50"
          >
            {t("checkOut", "Check Out")}
          </button>
        </div>
      </div>

      {message && (
        <div className="mb-4 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-400">
          {message}
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400">
          {error}
        </div>
      )}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setTab("my")} className={tabBtn(tab === "my")}>
            {t("myAttendance", "My Attendance")}
          </button>
          {isManager && (
            <>
              <button type="button" onClick={() => setTab("today")} className={tabBtn(tab === "today")}>
                {t("today", "Today")}
              </button>
              <button type="button" onClick={() => setTab("all")} className={tabBtn(tab === "all")}>
                {t("allAttendance", "All Records")}
              </button>
              <button type="button" onClick={() => setTab("summary")} className={tabBtn(tab === "summary")}>
                {t("summary", "Summary")}
              </button>
            </>
          )}
        </div>

        {tab !== "today" && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="rounded-lg border px-3 py-1.5 text-sm"
            />
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="rounded-lg border px-3 py-1.5 text-sm"
            />
            <button
              type="button"
              onClick={() => loadData(tab)}
              className="rounded-lg bg-stone-900 px-3 py-1.5 text-sm font-medium text-white dark:bg-stone-100 dark:text-stone-900"
            >
              {t("filter", "Filter")}
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="py-20 text-center animate-pulse text-stone-400">{t("loading", "Loading...")}</div>
      ) : tab === "summary" ? (
        summary.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 py-16 text-center text-stone-400 dark:border-stone-700">
            {t("empty", "No data available")}
          </div>
        ) : (
          <div className="tableCover">
            <table>
              <thead>
                <tr>
                  <th>{t("employee", "Employee")}</th>
                  <th>{t("userName", "Username")}</th>
                  <th>{t("days", "Days")}</th>
                  <th>{t("totalHours", "Total Hours")}</th>
                  <th>{t("openShifts", "Open")}</th>
                </tr>
              </thead>
              <tbody>
                {summary.map((s) => (
                  <tr key={s.employeeId}>
                    <td className="font-medium">{s.fullName}</td>
                    <td>{s.userName}</td>
                    <td>{s.days}</td>
                    <td className="font-bold">{s.totalHours}h</td>
                    <td>{s.openAttendance}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : records.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 py-16 text-center text-stone-400 dark:border-stone-700">
          {t("empty", "No attendance records")}
        </div>
      ) : (
        <div className="tableCover">
          <table>
            <thead>
              <tr>
                <th>{t("employee", "Employee")}</th>
                <th>{t("checkIn", "Check In")}</th>
                <th>{t("checkOut", "Check Out")}</th>
                <th>{t("hours", "Hours")}</th>
                <th>{t("status", "Status")}</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id}>
                  <td className="font-medium">{r.employee?.fullName ?? r.employee?.userName}</td>
                  <td>{new Date(r.checkIn).toLocaleString()}</td>
                  <td>{r.checkOut ? new Date(r.checkOut).toLocaleString() : "—"}</td>
                  <td className="font-semibold">{r.hours}h</td>
                  <td>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        r.isOpen
                          ? "bg-emerald-500/15 text-emerald-600"
                          : "bg-stone-500/15 text-stone-500"
                      }`}
                    >
                      {r.isOpen ? t("active", "Active") : t("completed", "Completed")}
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
