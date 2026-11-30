export const config = {
  /** عنوان الباك (من .env) — مع /api */
  baseUrl: (import.meta.env.VITE_API_URL as string | undefined) ?? 'https://localhost:7000/api',
  /** الافتراضي mock. حط VITE_USE_MOCK=false عشان تكلم الباك بجد */
  useMock: import.meta.env.VITE_USE_MOCK !== 'false',
  /** اسم المفتاح اللي بيتخزن فيه الـ JWT في localStorage */
  tokenKey: 'onda_token',
  /** لو الباك بيلف الرد في { data: ... } حط 'data' (ASP.NET عادةً بيرجّع مباشرة فسيبه فاضي) */
  unwrapKey: (import.meta.env.VITE_API_UNWRAP_KEY as string | undefined) ?? '',
  authScheme: 'Bearer',
  /** AddReservation محتاج customerId (string) — لحد ما يبقى فيه لوجين بنستخدم ده */
  defaultCustomerId: (import.meta.env.VITE_DEFAULT_CUSTOMER_ID as string | undefined) ?? '',
  /**
   * true  = يبعت الوقت محلي بدون Z (2026-11-26T20:00:00)  ← لو الباك بيخزّن DateTime من غير UTC
   * false = يبعت UTC بـ Z (زي مثال الـ Swagger)
   */
  sendLocalTime: import.meta.env.VITE_SEND_LOCAL_TIME === 'true',
};
