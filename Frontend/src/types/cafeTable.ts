export interface TableReservationSummary {
  start: string;
  end: string;
  note?: string;
}

export interface CafeTable {
  id: number;
  name: string;
  capacity: number;
  isOccupied: boolean;
  totalOrders?: number[];
  reservations?: TableReservationSummary[];
}

export interface CafeTableUpdateDTO {
  id: number;
  name: string;
  capacity: number;
  isOccupied: boolean;
}

export interface ReservationCreateDTO {
  tableId: number;
  startTime: string;
  endTime: string;
  notes?: string;
  customerId?: string | null;
  guests: number;
}

export interface CanceledReservation {
  id: number;
  startTime: string;
  endTime: string;
  notes?: string;
  tableId: number;
  customerId?: string;
  custName?: string;
  guests: number;
}
