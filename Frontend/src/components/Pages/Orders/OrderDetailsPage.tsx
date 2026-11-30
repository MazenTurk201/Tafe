import { useEffect, useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";

import type {
  Order,
  OrderStatus,
  PaymentMethod,
} from "@/types/order";

import { ordersApi } from "@/api/ordersApi";
import { customersApi } from "@/api/customersApi";
import { getApiError } from "@/lib/api-error";
import { getPointsSettings } from "@/lib/pointsSettings";
import type { CustomerProfile } from "@/types/customer";
import StatusBadge from "@/components/Sections/Orders/StatusBadge";
import AddItemDialog from "@/components/Widgets/AddItemDialog";
import type { Product } from "@/types/product";
import { useTranslation } from "react-i18next";

const statuses: OrderStatus[] = [
  "Pending",
  "Preparing",
  "Ready",
  "Delivered",
  "Completed",
  "Cancelled",
];

const paymentMethods: PaymentMethod[] = [
  "Cash",
  "Visa",
  "MasterCard",
  "InstaPay",
  "VodafoneCash",
  "Wallet",
  "GiftCard",
];



export default function OrderDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [order, setOrder] = useState<Order | null>(
    null
  );

  interface PendingPaymentRow {
    method: PaymentMethod;
    amount: number | null;
    transactionNumber: string;
  }

  const [paymentRows, setPaymentRows] = useState<PendingPaymentRow[]>([
    { method: "Cash", amount: null, transactionNumber: "" },
  ]);
  const [paymentMessage, setPaymentMessage] =
    useState<string | null>(null);
  const [addingPayment, setAddingPayment] =
    useState(false);

  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [pointsToPay, setPointsToPay] = useState(0);
  const pointsSettings = getPointsSettings();

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;

    let ignore = false;

    (async () => {
      try {
        const data = await ordersApi.getById(
          Number(id)
        );

        if (!ignore) {
          setOrder(data);
          if (data.customerId) {
            customersApi
              .getById(data.customerId)
              .then((c) => !ignore && setCustomer(c))
              .catch(() => {});
          }
        }
      } catch (error) {
        console.error(error);
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    })();

    return () => {
      ignore = true;
    };
  }, [id]);

  const changeStatus = async (
    status: OrderStatus
  ) => {
    if (!order) return;

    try {
      const updated =
        await ordersApi.updateStatus({
          id: order.id,
          status,
        });

      setOrder(updated);
    } catch (error) {
      console.error(error);
      alert("Failed to change order status");
    }
  };

  const deleteItem = async (itemId: number) => {
    if (!confirm("Delete this item?")) return;

    try {
      const updated =
        await ordersApi.deleteItem(itemId);

      setOrder(updated);
    } catch (error) {
      console.error(error);
      alert("Failed to delete item");
    }
  };

  const deleteOrder = async () => {
    if (!order) return;

    if (
      !confirm(
        `Delete order #${order.orderNumber}?`
      )
    ) {
      return;
    }

    try {
      await ordersApi.deleteOrder(order.id);

      navigate("/orders");
    } catch (error) {
      console.error(error);
      alert("Failed to delete order");
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center">
        {t("loading")}
      </div>
    );
  }

  if (!order) {
    return (
      <div className="py-20 text-center">
        {t("orderNotFound")}
      </div>
    );
  }

  const fetchOrder = async () => {
    const data = await ordersApi.getById(order.id);
    setOrder(data);
    if (data.customerId) {
      customersApi.getById(data.customerId).then(setCustomer).catch(() => {});
    }
  };

  const handleAddItem = async (
  product: Product,
  notes: string
) => {
  await ordersApi.addItem(order.id, {
    productId: product.id,
    quantity: 1,
    discount: 0,
    notes: notes,
  });

  // Refresh
  await fetchOrder();
};

  const paidTotal = (order.payments ?? []).reduce(
    (sum, p) => sum + p.amount,
    0
  );
  const remainingAmount = Math.max(0, order.total - paidTotal);

  const updatePaymentRow = (
    idx: number,
    patch: Partial<(typeof paymentRows)[number]>
  ) => {
    setPaymentRows((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, ...patch } : row))
    );
  };

  const addPaymentRow = () => {
    setPaymentRows((prev) => [
      ...prev,
      { method: "Visa", amount: 0, transactionNumber: "" },
    ]);
  };

  const removePaymentRow = (idx: number) => {
    setPaymentRows((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleAddPayment = async () => {
    if (!order) return;

    const toSubmit = paymentRows
      .map((r, idx) => ({
        method: r.method,
        amount:
          r.amount ?? (idx === 0 ? remainingAmount : 0),
        transactionNumber: r.transactionNumber.trim() || undefined,
      }))
      .filter((r) => r.amount > 0);

    if (toSubmit.length === 0) {
      setPaymentMessage("Enter a payment amount greater than 0.");
      return;
    }

    try {
      setAddingPayment(true);
      setPaymentMessage(null);

      for (const p of toSubmit) {
        await ordersApi.addPayment({
          orderId: order.id,
          method: p.method,
          amount: p.amount,
          transactionNumber: p.transactionNumber,
        });
      }

      setPaymentMessage(
        `Added ${toSubmit.length} payment(s) totaling ${toSubmit
          .reduce((s, p) => s + p.amount, 0)
          .toFixed(2)}.`
      );

      setPaymentRows([
        { method: "Cash", amount: null, transactionNumber: "" },
      ]);
      await fetchOrder();
    } catch (error) {
      console.error(error);
      setPaymentMessage(
        getApiError(
          error,
          "Failed to add payment. Make sure you have an active shift."
        )
      );
    } finally {
      setAddingPayment(false);
    }
  };

  const handlePayWithPoints = async () => {
    if (!order || !customer || pointsToPay <= 0 || pointsToPay > customer.points) return;
    const dollarValue = Number((pointsToPay / pointsSettings.pointsPerCurrency).toFixed(2));
    if (dollarValue <= 0) return;

    try {
      setAddingPayment(true);
      setPaymentMessage(null);
      await customersApi.deductPoints(
        customer.userName,
        pointsToPay,
        `Payment for order #${order.orderNumber}`
      );
      await ordersApi.addPayment({
        orderId: order.id,
        method: "Wallet",
        amount: dollarValue,
        transactionNumber: `POINTS:${pointsToPay}`,
      });
      setPaymentMessage(
        `Paid $${dollarValue.toFixed(2)} using ${pointsToPay} points.`
      );
      setPointsToPay(0);
      await fetchOrder();
    } catch (error) {
      console.error(error);
      setPaymentMessage(getApiError(error, "Failed to pay with points."));
    } finally {
      setAddingPayment(false);
    }
  };

  const handleRemovePayment = async (paymentId: number) => {
    if (!order || !confirm("Remove this payment?")) return;
    try {
      await ordersApi.removePayment(order.id, paymentId);
      await fetchOrder();
    } catch (error) {
      console.error(error);
      setPaymentMessage(getApiError(error, "Failed to remove payment."));
    }
  };

  return (
    <main className="w-full px-5 py-8">
      {/* Header */}

      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <Link
            to="/orders"
            className="text-sm text-zinc-500 hover:text-black"
          >
            {"<-"}
          </Link>

          <div className="mt-3 flex items-center gap-3">
            <h1 className="text-3xl font-bold">
              #{order.orderNumber}
            </h1>

            <StatusBadge status={order.status} />
          </div>
        </div>

        <button
          onClick={deleteOrder}
          className="
            rounded-xl bg-red-500 px-4 py-2
            text-sm font-semibold text-white
            hover:bg-red-600
          "
        >
          {t("deleteOrder")}
        </button>
      </div>

      {/* Info */}

      <div className="mb-6 grid gap-4 md:grid-cols-4">
        <Info
          title="Type"
          value={order.orderType}
        />

        <Info
          title="Table"
          value={order.tableName ?? "—"}
        />

        <Info
          title="Customer"
          value={
            order.customerName ?? "Walk-in"
          }
        />

        <Info
          title="Cashier"
          value={
            order.cashierName ?? "—"
          }
        />
      </div>

      {/* Status */}

      <section
        className="
          mb-6 rounded-2xl border
          border-zinc-200 bg-white p-5
          dark:border-zinc-800 dark:bg-zinc-900
        "
      >
        <h2 className="mb-4 font-bold">
          {t("changeStatus")}
        </h2>

        <div className="flex flex-wrap gap-2">
          {statuses.map((status) => (
            <button
              key={status}
              disabled={order.status === status}
              onClick={() =>
                changeStatus(status)
              }
              className={`
                rounded-xl px-4 py-2 text-sm
                ${
                  order.status === status
                    ? "bg-zinc-200 text-zinc-400 dark:bg-zinc-800"
                    : "bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700"
                }
              `}
            >
              {t(status)}
            </button>
          ))}
        </div>
      </section>

      {/* Payment */}

      <section
        className="
          mb-6 rounded-2xl border
          border-zinc-200 bg-white p-5
          dark:border-zinc-800 dark:bg-zinc-900
        "
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold">
            {t("payments", "Payments")}
          </h2>
          <div className="flex gap-4 text-sm">
            <span className="text-emerald-600 font-semibold">
              {t("paid", "Paid")}: {paidTotal.toFixed(2)}
            </span>
            <span className="text-amber-600 font-semibold">
              {t("remaining", "Remaining")}: {remainingAmount.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Existing Payments List */}
        {(order.payments?.length ?? 0) > 0 ? (
          <div className="mb-5 divide-y divide-zinc-100 rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {order.payments!.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
              >
                <div className="flex items-center gap-3">
                  <span className="rounded-lg bg-zinc-100 px-2.5 py-1 font-semibold dark:bg-zinc-800">
                    {t(p.method, p.method)}
                  </span>
                  {p.transactionNumber && (
                    <span className="font-mono text-xs text-zinc-500">
                      #{p.transactionNumber}
                    </span>
                  )}
                  {p.createdAt && (
                    <span className="text-xs text-zinc-400">
                      {new Date(p.createdAt).toLocaleString()}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold">{p.amount.toFixed(2)}</span>
                  <button
                    type="button"
                    onClick={() => handleRemovePayment(p.id)}
                    className="rounded-lg px-2.5 py-1 text-xs text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"
                  >
                    {t("delete", "Delete")}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="mb-5 text-sm text-zinc-400">
            {t("noPaymentsYet", "No payments recorded yet.")}
          </p>
        )}

        {/* Pay with Customer Points */}
        {customer && customer.points > 0 && remainingAmount > 0 && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm dark:border-amber-900/50 dark:bg-amber-950/30">
            <div>
              <p className="font-semibold">
                ⭐ {t("payWithPoints", "Pay with Points")} ({customer.points} pts = $
                {(customer.points / pointsSettings.pointsPerCurrency).toFixed(2)})
              </p>
              <p className="text-xs text-zinc-500">
                {pointsSettings.pointsPerCurrency} pts = $1
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                max={customer.points}
                value={pointsToPay}
                onChange={(e) =>
                  setPointsToPay(
                    Math.min(customer.points, Math.max(0, Number(e.target.value)))
                  )
                }
                placeholder="Points"
                className="w-24 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-900"
              />
              <button
                type="button"
                onClick={() => {
                  const maxPts = Math.min(
                    customer.points,
                    Math.ceil(remainingAmount * pointsSettings.pointsPerCurrency)
                  );
                  setPointsToPay(maxPts);
                }}
                className="rounded-lg border border-amber-400 px-2.5 py-1.5 text-xs font-semibold"
              >
                Max
              </button>
              <button
                type="button"
                disabled={addingPayment || pointsToPay <= 0}
                onClick={handlePayWithPoints}
                className="rounded-lg bg-[#B5573A] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
              >
                {t("redeem", "Redeem")} (-$
                {(pointsToPay / pointsSettings.pointsPerCurrency).toFixed(2)})
              </button>
            </div>
          </div>
        )}

        {/* Add One or Multiple Payments */}
        <div className="space-y-4">
          {paymentRows.map((row, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800"
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase text-zinc-500">
                  {t("addPayment")} #{idx + 1}
                </span>
                {paymentRows.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removePaymentRow(idx)}
                    className="text-xs text-red-500 hover:underline"
                  >
                    {t("delete", "Remove")}
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {paymentMethods.map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => updatePaymentRow(idx, { method })}
                    className={`
                      rounded-xl px-3 py-1.5 text-xs font-medium
                      ${
                        row.method === method
                          ? "bg-black text-white dark:bg-white dark:text-black"
                          : "bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700"
                      }
                    `}
                  >
                    {t(method)}
                  </button>
                ))}
              </div>

              <div className="mt-3 grid gap-4 md:grid-cols-3">
                <label className="block">
                  <span className="mb-1 block text-xs text-zinc-500">
                    {t("amount")}
                  </span>

                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={row.amount ?? (idx === 0 ? remainingAmount : 0)}
                    onChange={(e) =>
                      updatePaymentRow(idx, {
                        amount: Math.max(0, Number(e.target.value)),
                      })
                    }
                    className="
                      w-full rounded-xl border border-zinc-200
                      bg-white px-4 py-2 outline-none
                      focus:border-black
                      dark:border-zinc-800 dark:bg-zinc-900
                    "
                  />
                </label>

                {row.method !== "Cash" && (
                  <label className="block md:col-span-2">
                    <span className="mb-1 block text-xs text-zinc-500">
                      Transaction Number
                    </span>

                    <input
                      type="text"
                      value={row.transactionNumber}
                      onChange={(e) =>
                        updatePaymentRow(idx, {
                          transactionNumber: e.target.value,
                        })
                      }
                      placeholder="Ex: 1234-5678"
                      className="
                        w-full rounded-xl border border-zinc-200
                        bg-white px-4 py-2 outline-none
                        focus:border-black
                        dark:border-zinc-800 dark:bg-zinc-900
                      "
                    />
                  </label>
                )}
              </div>
            </div>
          ))}
        </div>

        {paymentMessage && (
          <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
            {paymentMessage}
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={addPaymentRow}
            className="rounded-xl border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            + {t("addPaymentMethod", "Add Another Payment Method")}
          </button>

          <button
            onClick={handleAddPayment}
            disabled={addingPayment}
            className="
              rounded-xl bg-black px-5 py-2
              text-sm font-semibold text-white
              hover:bg-zinc-800 disabled:opacity-50
              dark:bg-white dark:text-black
            "
          >
            {addingPayment
              ? t("addingPayment")
              : t("addPayment")}
          </button>
        </div>
      </section>

      {/* Items */}

      <section
        className="
          overflow-hidden rounded-2xl border
          border-zinc-200 bg-white
          dark:border-zinc-800 dark:bg-zinc-900
        "
      >
        <div className="flex items-center justify-between border-b border-zinc-200 p-5 dark:border-zinc-800">
          <h2 className="font-bold">
            {t("orderItems")}
          </h2>
          {/* <button className="" onClick={() =>
                  addItem(3007, {productId:2, discount:0, quantity: 1, notes: "Added Item"})}>Add Item</button> */}
          <AddItemDialog onConfirm={handleAddItem}/>
        </div>

        <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {order.items.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-4 p-5"
            >
              <div className="flex-1">
                <p className="font-semibold">
                  {item.productName ??
                    `Product #${item.productId}`}
                </p>

                {item.notes && (
                  <p className="mt-1 text-xs text-zinc-500">
                    {item.notes}
                  </p>
                )}
              </div>

              <div className="text-center">
                <p className="text-xs text-zinc-500">
                  {t("qty")}
                </p>

                <p className="font-semibold">
                  {item.quantity}
                </p>
              </div>

              <div className="text-right">
                <p className="text-xs text-zinc-500">
                  {t("total")}
                </p>

                <p className="font-bold">
                  {item.total.toFixed(2)}
                </p>
              </div>

              <button
                onClick={() =>
                  deleteItem(item.id)
                }
                className="
                  rounded-lg px-3 py-2
                  text-red-500 hover:bg-red-50
                  dark:hover:bg-red-500/10
                "
              >
                {t("delete")}
              </button>
            </div>
          ))}
        </div>

        {/* Totals */}

        <div className="border-t border-zinc-200 p-5 dark:border-zinc-800">
          <div className="ml-auto max-w-sm space-y-2">
            <Total
              title="Subtotal"
              value={order.subTotal}
            />

            <Total
              title={`Discount (${order.subTotal > 0 ? Math.round((order.discount / order.subTotal) * 100) : 0}%)`}
              value={order.discount}
            />

            <Total
              title="Tax"
              value={order.tax}
            />

            <Total
              title="Service"
              value={order.service}
            />

            <div className="mt-3 flex justify-between border-t pt-3 text-lg font-bold dark:border-zinc-700">
              <span>{t("total")}</span>

              <span>
                {order.total.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

function Info({
  title,
  value,
}: {
  title: string;
  value: string;
}) {
  const { t } = useTranslation();
  return (
    <div
      className="
        rounded-2xl border border-zinc-200
        bg-white p-4
        dark:border-zinc-800 dark:bg-zinc-900
      "
    >
      <p className="text-xs text-zinc-500">
        {t(title.toLowerCase())}
      </p>

      <p className="mt-1 font-semibold">
        {title === "Type" ? t(value.toLowerCase()) : value}
      </p>
    </div>
  );
}

function Total({
  title,
  value,
}: {
  title: string;
  value: number;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex justify-between text-sm">
      <span className="text-zinc-500">
        {t(title.toLowerCase())}
      </span>

      <span>
        {value.toFixed(2)}
      </span>
    </div>
  );
}