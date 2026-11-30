export interface Supplier {
  id: number;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
}

export interface SupplierCreate {
  name: string;
  phone?: string;
  email?: string;
  address?: string;
}

export interface PurchaseInvoices {
  id: number,
  invoiceNumber: string,
  supplierId: number,
  supplierName: string,
  total: number,
  createdAt: string,
  items: PurchaseInvoicesBySupplierItems[]
}

export interface PurchaseInvoicesBySupplier {
  id: number,
  invoiceNumber: string,
  total: number,
  createdAt: string,
  supplierId: number,
  supplierName: string,
  items: PurchaseInvoicesBySupplierItems[]
}

export interface PurchaseInvoicesBySupplierItems {
      id: number,
      ingredientId: number,
      ingredientName: string,
      quantity: number,
      unitPrice: number,
      total: number
}


export interface PurchaseInvoiceItemCreate {
  ingredientId: number;
  quantity: number;
  price: number;
}

export interface PurchaseInvoicesCreate {
  supplierId: number;
  items: PurchaseInvoiceItemCreate[];
}