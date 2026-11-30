export interface OpenShift {
  OpeningCash: number;
}

export interface CloseShift {
  ClosingCash: number;
}

export interface ShiftRecord {
  id: number;
  name: string;
  openedAt: string;
  closedAt: string | null;
  openingCash: number;
  closingCash: number;
  expectedCash: number;
  difference: number;
  isClosed: boolean;
  user?: {
    id: string;
    userName: string;
    fullName?: string;
  };
}
