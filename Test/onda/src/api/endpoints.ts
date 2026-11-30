/** مسارات الباك (ASP.NET CafeTables) — نسبية لـ VITE_API_URL */
const T = '/CafeTables';
const R = `${T}/Reservation`;

export const endpoints = {
  // ── Tables ──
  tables: T, // GET list | POST ?Name= | PATCH body | DELETE ?id=
  tablesDeleted: `${T}/Deleted`, // GET
  tableRestore: `${T}/Restore`, // PATCH ?id=

  // ── Reservations ──
  reservationsActive: `${R}/Active`, // GET
  reservationsActiveCount: `${R}/Active/Count`, // GET
  reservationActive: (id: number | string) => `${R}/Active/${id}`, // GET
  reservationAdd: `${R}/AddReservation`, // POST body
  reservationCancel: `${R}/CancelReservation`, // DELETE ?reservationId=
  reservationsCanceled: `${R}/CanceledReservation`, // GET
  reservationRestore: `${R}/RestoreReservation`, // PATCH ?reservationId=
};
