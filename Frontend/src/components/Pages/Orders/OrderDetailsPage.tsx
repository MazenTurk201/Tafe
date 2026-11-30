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
import { getApiError } from "@/lib/api-error";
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

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("Cash");
  const [paymentAmount, setPaymentAmount] =
    useState<number | null>(null);
  const [transactionNumber, setTransactionNumber] =
    useState("");
  const [paymentMessage, setPaymentMessage] =
    useState<string | null>(null);
  const [addingPayment, setAddingPayment] =
    useState(false);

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

  const handleAddPayment = async () => {
    if (!order) return;

    try {
      setAddingPayment(true);
      setPaymentMessage(null);

      await ordersApi.addPayment({
        orderId: order.id,
        method: paymentMethod,
        amount: paymentAmount ?? order.total,
        transactionNumber:
          transactionNumber.trim() || undefined,
      });

      setPaymentMessage(
        `Payment of ${(paymentAmount ?? order.total).toFixed(2)} added (${paymentMethod}).`
      );

      setPaymentAmount(null);
      setTransactionNumber("");
      await fetchOrder();
    } catch (error) {
      console.error(error);
      setPaymentMessage(getApiError(error, "Failed to add payment. Make sure you have an active shift."));
    } finally {
      setAddingPayment(false);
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
        <h2 className="mb-4 font-bold">
          {t("addPayment")}
        </h2>

        <div className="flex flex-wrap gap-2">
          {paymentMethods.map((method) => (
            <button
              key={method}
              onClick={() =>
                setPaymentMethod(method)
              }
              className={`
                rounded-xl px-4 py-2 text-sm
                ${
                  paymentMethod === method
                    ? "bg-black text-white dark:bg-white dark:text-black"
                    : "bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700"
                }
              `}
            >
              {t(method)}
            </button>
          ))}
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <label className="block">
            <span className="mb-1 block text-sm text-zinc-500">
              {t("amount")}
            </span>

            <input
              type="number"
              min={0}
              value={paymentAmount ?? order.total}
              onChange={(e) =>
                setPaymentAmount(
                  Math.max(0, Number(e.target.value))
                )
              }
              className="
                w-full rounded-xl border border-zinc-200
                bg-white px-4 py-2 outline-none
                focus:border-black
                dark:border-zinc-800 dark:bg-zinc-900
              "
            />
          </label>

          {paymentMethod !== "Cash" && (
            <label className="block md:col-span-2">
              <span className="mb-1 block text-sm text-zinc-500">
                Transaction Number
              </span>

              <input
                type="text"
                value={transactionNumber}
                onChange={(e) =>
                  setTransactionNumber(e.target.value)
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

        {paymentMessage && (
          <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
            {paymentMessage}
          </p>
        )}

        <button
          onClick={handleAddPayment}
          disabled={addingPayment}
          className="
            mt-4 rounded-xl bg-black px-5 py-2
            text-sm font-semibold text-white
            hover:bg-zinc-800 disabled:opacity-50
            dark:bg-white dark:text-black
          "
        >
          {addingPayment
            ? t("addingPayment")
            : t("addPayment")}
        </button>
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
              title="Discount"
              value={-order.discount}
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