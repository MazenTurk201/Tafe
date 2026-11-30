import { get, post } from "../lib/request";

export interface AttendanceRecord {
  id: number;
  employee: {
    userId: string;
    userName: string;
    fullName: string;
  };
  date: string;
  checkIn: string;
  checkOut: string | null;
  hours: number;
  isOpen: boolean;
  notes?: string;
}

export interface AttendanceSummary {
  employeeId: string;
  userName: string;
  fullName: string;
  days: number;
  totalHours: number;
  openAttendance: number;
}

export const attendanceApi = {
  checkIn: () => post<void>("/Attendance/CheckIn"),
  checkOut: () => post<void>("/Attendance/CheckOut"),
  getMy: (From?: string, To?: string) =>
    get<AttendanceRecord[]>("/Attendance/My", { From, To }),
  getAll: (From?: string, To?: string, EmployeeId?: string) =>
    get<AttendanceRecord[]>("/Attendance/All", { From, To, EmployeeId }),
  getSummary: (From?: string, To?: string) =>
    get<AttendanceSummary[]>("/Attendance/Summary", { From, To }),
  getToday: () => get<AttendanceRecord[]>("/Attendance/Today"),
};
