import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { inventoryCountApi, type InventoryCountRecord } from "@/api/inventoryCountApi";
import { IngredientsApi } from "@/api/ingredientsApi";
import type { Ingredient } from "@/types/ingredient";
import { getApiError } from "@/lib/api-error";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/animate-ui/components/radix/dialog";

export default function InventoryCountPage() {
  const { t } = useTranslation();

  const [counts, setCounts] = useState<InventoryCountRecord[]>([]);
  const [deleted, setDeleted] = useState<Array<{ id: number; name: string }>>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [showDeleted, setShowDeleted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [ingredientId, setIngredientId] = useState<number>(0);
  const [quantity, setQuantity] = useState<number>(0);
  const [notes, setNotes] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [list, delList, ings] = await Promise.all([
        inventoryCountApi.getAll(),
        inventoryCountApi.getDeleted().catch(() => []),
        IngredientsApi.GetIngredients().catch(() => []),
      ]);
      setCounts(list);
      setDeleted(delList);
      setIngredients(ings);
      if (ings.length > 0 && ingredientId === 0) {
        setIngredientId(ings[0].id);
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
    if (!ingredientId) return;
    try {
      setSaving(true);
      await inventoryCountApi.create({
        ingredientId: Number(ingredientId),
        quantity: Number(quantity),
        notes: notes.trim() || undefined,
      });
      setOpen(false);
      setNotes("");
      setQuantity(0);
      await loadData();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await inventoryCountApi.delete(id);
      await loadData();
    } catch (err) {
      setError(getApiError(err));
    }
  };

  const handleRestore = async (id: number) => {
    try {
      await inventoryCountApi.restore(id);
      await loadData();
    } catch (err) {
      setError(getApiError(err));
    }
  };

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl px-4 py-12 pt-24 md:pt-32">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">{t("inventoryCountTitle", "Inventory Counts")}</h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            {t("inventoryCountSubtitle", "Audit physical ingredient stock against system quantities")}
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
            + {t("newCount", "New Count")}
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
                  <th>{t("name", "Reference")}</th>
                  <th>{t("funcs", "Actions")}</th>
                </tr>
              </thead>
              <tbody>
                {deleted.map((d) => (
                  <tr key={d.id}>
                    <td>{d.id}</td>
                    <td>{d.name}</td>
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
      ) : counts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 py-16 text-center text-stone-400 dark:border-stone-700">
          {t("empty", "No inventory counts recorded")}
        </div>
      ) : (
        <div className="tableCover">
          <table>
            <thead>
              <tr>
                <th>{t("name", "Ref")}</th>
                <th>{t("systemQty", "System Qty")}</th>
                <th>{t("actualQty", "Actual Qty")}</th>
                <th>{t("difference", "Difference")}</th>
                <th>{t("employee", "Counted By")}</th>
                <th>{t("notes", "Notes")}</th>
                <th>{t("funcs", "Actions")}</th>
              </tr>
            </thead>
            <tbody>
              {counts.map((c) => (
                <tr key={c.id}>
                  <td className="font-mono text-xs">{c.name}</td>
                  <td>{c.systemQuantity}</td>
                  <td className="font-semibold">{c.actualQuantity}</td>
                  <td
                    className={`font-bold ${
                      c.difference < 0
                        ? "text-red-600"
                        : c.difference > 0
                        ? "text-emerald-600"
                        : "text-stone-500"
                    }`}
                  >
                    {c.difference > 0 ? `+${c.difference}` : c.difference}
                  </td>
                  <td>{c.fullName}</td>
                  <td>{c.notes ?? "—"}</td>
                  <td>
                    <button
                      type="button"
                      onClick={() => handleDelete(c.id)}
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
            <DialogTitle>{t("newCount", "Record Inventory Count")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3 py-2">
            <div>
              <label className="mb-1 block text-xs">{t("ingredient", "Ingredient")}</label>
              <select
                value={ingredientId}
                onChange={(e) => setIngredientId(Number(e.target.value))}
                className="w-full rounded-lg border px-3 py-2 text-sm bg-transparent"
              >
                {ingredients.map((ing) => (
                  <option key={ing.id} value={ing.id} className="text-black">
                    {ing.name} ({t("systemQty", "System")}: {ing.quantity})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs">{t("actualQty", "Actual Quantity")}</label>
              <input
                type="number"
                step="any"
                min={0}
                required
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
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
              <button type="submit" disabled={saving || !ingredientId}>
                {saving ? t("loading", "Saving...") : t("create", "Create")}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  );
}
