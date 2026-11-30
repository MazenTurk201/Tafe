# Onda — Reservations (React + TypeScript + Vite)

لوحة حجوزات مطعم: خريطة ترابيزات بالطوابق، تايم لاين لليوم، كاليندر، قايمة الحجوزات/الانتظار، وتوزيع أحجام المجموعات.

## تشغيل

```bash
npm install
cp .env.example .env     # (على ويندوز: copy .env.example .env)
npm run dev
```

بيشتغل افتراضيًا بـ **داتا تجريبية** (`VITE_USE_MOCK=true`) من غير أي باك.

## ربط الباك (ASP.NET — CafeTables)

الـ API layer متظبط على الـ Swagger بتاعك. شغّل بـ:

```bash
cp .env.example .env     # عدّل VITE_API_URL و VITE_DEFAULT_CUSTOMER_ID
npm run dev
```

| الـ UI | الـ endpoint |
|---|---|
| ترابيزات | `GET /api/CafeTables` |
| حجوزات (بتتفلتر باليوم في الفرونت) | `GET /api/CafeTables/Reservation/Active` |
| حجز جديد | `POST /api/CafeTables/Reservation/AddReservation` |
| إلغاء | `DELETE .../CancelReservation?reservationId=` |
| تعديل حجز | إلغاء + إضافة (الباك مفيهوش تعديل)، ولو فشل بيرجّع القديم بـ `RestoreReservation` |

دوال إضافية جاهزة في `tablesApi`: `create / update / remove / listDeleted / restore`.

**لازم تظبط في الباك:**
1. **CORS**: `app.UseCors(...)` يسمح بـ `http://localhost:5173` (أو استخدم proxy في `vite.config.ts`).
2. **الوقت**: لو الباك بيخزّن DateTime من غير UTC حط `VITE_SEND_LOCAL_TIME=true`.
3. **customerId**: لازم id عميل موجود عندك في `VITE_DEFAULT_CUSTOMER_ID`.

**قيود الباك الحالي:** مفيش طوابق، إحداثيات ترابيزات، اسم/تليفون ضيف، ولا waiting list. الترابيزات بتترتب في شبكة تلقائيًا (`adapters.ts`).

## هيكل الملفات

```
src/
├─ types/index.ts        ← أنواع الـ UI (Domain) — ثابتة
├─ api/
│  ├─ dto.ts             ← شكل الباك (عدّله)
│  ├─ adapters.ts        ← DTO ↔ Domain (عدّله)
│  ├─ endpoints.ts       ← المسارات (عدّله)
│  ├─ client.ts          ← fetch wrapper + JWT + ApiError + unwrap
│  ├─ config.ts          ← قراءة .env
│  ├─ floors.ts / tables.ts / reservations.ts   ← الـ calls
│  └─ mock.ts            ← داتا تجريبية (تتشال لما تخلّص)
├─ hooks/                ← useApi / useFloors / useTables / useReservations
├─ components/           ← Header, Timeline, FloorTabs, FloorMap, TableNode, ReservationPanel, ...
└─ utils/                ← time + حساب لون الترابيزة
```

## الـ endpoints المتوقعة

| الغرض | Method | المسار |
|---|---|---|
| الطوابق | GET | `/floors` |
| ترابيزات طابق | GET | `/tables?floor_id=` |
| حجوزات يوم | GET | `/reservations?date=YYYY-MM-DD` |
| حجز واحد | GET | `/reservations/:id` |
| إنشاء | POST | `/reservations` |
| تعديل | PATCH | `/reservations/:id` |
| تغيير الحالة (إلغاء..) | PATCH | `/reservations/:id/status` |
| حذف | DELETE | `/reservations/:id` |

## ملاحظات

- **لون الترابيزة** بيتحسب من الحجوزات في الوقت المختار (`src/utils/tableStatus.ts`):
  `seated` → أزرق (Occupied) ، `confirmed` → برتقالي (Reserved) ، فاضية → أخضر ، `is_active=false` → رمادي (In service).
  لو الباك بيرجّع الحالة جاهزة، بدّل الدالة دي.
- **التوكن**: لو فيه JWT خزّنه بـ `setToken(token)` من `src/api`، وبيتبعت تلقائي في `Authorization: Bearer`.
  لو الباك بيستخدم cookies فك `credentials: 'include'` في `client.ts`.
- **401**: بيتبعت event اسمه `onda:unauthorized` على `window` — اسمع له وحوّل لصفحة اللوجين.
- **CORS**: ممكن تستخدم الـ proxy الجاهز (متعلّق) في `vite.config.ts`.
- إحداثيات الترابيزات (`pos_x`, `pos_y`) على كانفس 880×540.
