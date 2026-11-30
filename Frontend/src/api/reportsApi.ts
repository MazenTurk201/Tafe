import { get } from "../lib/request";

export interface TopProduct {
  productId: number;
  name: string;
  totalQuantity: number;
}

export const reportsApi = {
  getTopProducts: (limit = 5) =>
    get<TopProduct[]>(`/Reports/TopProducts/${limit}`),

  getSalesRange: (fromDate: string, toDate: string) =>
    get<unknown>(`/Reports/Sales/${encodeURIComponent(fromDate)}/${encodeURIComponent(toDate)}`),

  getSalesByDate: (theDate: string) =>
    get<unknown>(`/Reports/SalesByDate/${encodeURIComponent(theDate)}`),
};
