import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { salaryPaymentsApi, type SalaryPayment } from "@/api/salaryPaymentsApi";
import { EmployeesApi, type EmployeeProfile } from "@/api/employeesApi";
import { getApiError } from "@/lib/api-error";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/animate-ui/components/radix/dialog";

export default function SalaryPaymentsPage() {
  const { t } = useTranslation();

  const [payments, setPayments] = useState<SalaryPayment[]>([]);
  const [deleted, setDeleted] = useState<Array<{ id: number; name?: string }>>([]);
  const [employees, setEmployees] = useState<EmployeeProfile[]>([]);
  const [showDeleted, setShowDeleted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [employeeId, setEmployeeId] = useState("");
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [amount, setAmount] = useState(0);
  const [paidAt, setPaidAt] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [list, delList, emps] = await Promise.all([
        salaryPaymentsApi.getAll(),
        salaryPaymentsApi.getDeleted().catch(() => []),
        EmployeesApi.GetEmployees().catch(() => []),
      ]);
      setPayments(list);
      setDeleted(delList);
      setEmployees(emps);
      if (emps.length > 0 && !employeeId) {
        setEmployeeId(emps[0].userId);
        setAmount(emps[0].salary);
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

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId) return;
    try {
      setSaving(true);
      await salaryPaymentsApi.create({
        employeeProfileId: employeeId,
        month: Number(month),
        year: Number(year),
        amount: Number(amount),
        paidAt: new Date(paidAt).toISOString(),
        notes: notes.trim() || undefined,
      });
      setOpen(false);
      setNotes("");
      await loadData();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await salaryPaymentsApi.delete(id);
      await loadData();
    } catch (err) {
      setError(getApiError(err));
    }
  };

  const handleRestore = async (id: number) => {
    try {
      await salaryPaymentsApi.restore(id);
      await loadData();
    } catch (err) {
      setError(getApiError(err));
    }
  };

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl px-4 py-12 pt-24 md:pt-32">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">{t("salariesTitle", "Salary Payments")}</h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            {t("salariesSubtitle", "Record and manage employee monthly salary payments")}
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
            onClick={() => setOpen(true)}
            className="rounded-xl bg-linear-to-br from-[#C58B4E] to-[#B5573A] px-4 py-2.5 text-sm font-semibold text-white shadow"
          >
            + {t("paySalary", "Pay Salary")}
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center animate-pulse text-stone-400">{t("loading", "Loading...")}</div>
      ) : showDeleted ? (
        deleted.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 py-16 text-center text-stone-400 dark:border-stone-700">
            {t("empty", "No deleted records")}
          </div>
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
                {deleted.map((d) => (
                  <tr key={d.id}>
                    <td>{d.id}</td>
                    <td>{d.name ?? "—"}</td>
                    <td>
                      <button
                        type="button"
                        onClick={() => handleRestore(d.id)}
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
      ) : payments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 py-16 text-center text-stone-400 dark:border-stone-700">
          {t("empty", "No salary payments recorded")}
        </div>
      ) : (
        <div className="tableCover">
          <table>
            <thead>
              <tr>
                <th>{t("employee", "Employee")}</th>
                <th>{t("month", "Month / Year")}</th>
                <th>{t("amount", "Amount")}</th>
                <th>{t("paidAt", "Paid At")}</th>
                <th>{t("funcs", "Actions")}</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="font-medium">{p.employee?.fullName ?? p.employee?.userName}</td>
                  <td>
                    {p.month}/{p.year}
                  </td>
                  <td className="font-bold text-emerald-600 dark:text-emerald-400">${p.amount.toFixed(2)}</td>
                  <td>{new Date(p.paidAt).toLocaleDateString()}</td>
                  <td>
                    <button
                      type="button"
                      onClick={() => handleDelete(p.id)}
                      className="rounded-lg bg-red-500/15 px-3 py-1 text-xs font-semibold text-red-600"
                    >
                      {t("delete", "Delete")}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("paySalary", "Record Salary Payment")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3 py-2">
            <div>
              <label className="mb-1 block text-xs">{t("employee", "Employee")}</label>
              <select
                value={employeeId}
                onChange={(e) => {
                  const id = e.target.value;
                  setEmployeeId(id);
                  const emp = employees.find((x) => x.userId === id);
                  if (emp) setAmount(emp.salary);
                }}
                className="w-full rounded-lg border px-3 py-2 text-sm bg-transparent"
              >
                {employees.map((emp) => (
                  <option key={emp.userId} value={emp.userId} className="text-black">
                    {emp.fullName} ({emp.userName}) — ${emp.salary}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs">{t("month", "Month")}</label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  required
                  value={month}
                  onChange={(e) => setMonth(Number(e.target.value))}
                  className="w-full rounded-lg border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs">{t("year", "Year")}</label>
                <input
                  type="number"
                  min={2020}
                  max={2100}
                  required
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="w-full rounded-lg border px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs">{t("amount", "Amount")}</label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  required
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="w-full rounded-lg border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs">{t("paidAt", "Paid At")}</label>
                <input
                  type="date"
                  required
                  value={paidAt}
                  onChange={(e) => setPaidAt(e.target.value)}
                  className="w-full rounded-lg border px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs">{t("notes", "Notes")}</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
            <DialogFooter>
              <button type="submit" disabled={saving || !employeeId}>
                {saving ? t("loading", "Saving...") : t("create", "Create")}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  );
}
