export interface ReservationRecord {
  id: number;
  tableId: number;
  tableName?: string;
  startTime: string;
  endTime: string;
  guests: number;
  notes?: string;
  customerId?: string | null;
  custName?: string | null;
}

export interface CafeTable {
  id: number;
  name: string;
  capacity: number;
  isOccupied: boolean;
  totalOrders?: number[];
  reservations?: ReservationRecord[];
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
