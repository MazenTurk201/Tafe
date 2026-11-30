import type { PurchaseInvoices, PurchaseInvoicesBySupplier, PurchaseInvoicesBySupplierItems, PurchaseInvoicesCreate, Supplier, SupplierCreate } from "@/types/supplier";
import { get, post, del, patch } from "../lib/request";

export const SuppliersApi = {
  GetSuppliers: () => get<Supplier[]>("/Suppliers"),
  GetDeletedSuppliers: () => get<Supplier[]>("/Suppliers/Deleted"),
  CreateSupplier: (data: SupplierCreate) => post<void>("/Suppliers", data),
  DeleteSupplier: (id: number) => del<void>("/Suppliers?id=" + id),
  EditSupplier: (data: Supplier) => patch<void>("/Suppliers", data),
  RestoreSupplier: (id: number) => patch<void>("/Suppliers/Restore?id=" + id),
  GetPurchaseInvoices: () => get<PurchaseInvoices[]>("/Suppliers/PurchaseInvoices"),
  CreatePurchaseInvoice: (data: PurchaseInvoicesCreate) => post<void>("/Suppliers/PurchaseInvoices", data),
  GetPurchaseInvoicesBySupplier: (id: number) => get<PurchaseInvoicesBySupplier[]>("/Suppliers/" + id + "/PurchaseInvoices"),
  GetPurchaseInvoicesBySupplierItems: (id: number, itemId: number) => get<PurchaseInvoicesBySupplierItems[]>("/Suppliers/" + id + "/" + itemId + "/PurchaseInvoices"),
  DeletePurchaseInvoices: (id: number) => del<void>("/Suppliers/PurchaseInvoices/" + id),
  RestorePurchaseInvoice: (id: number) => patch<void>("/Suppliers/Restore/PurchaseInvoices/" + id),
};
