# CodeStart — Backend

O'quv markazlari uchun **baholash va davomat** platformasining server qismi.
O'qituvchi darsda davomat qiladi va baho qo'yadi, o'quvchi va ota-ona natijani ko'radi,
rahbariyat hisobotlarni kuzatadi.

> Universitet kurs loyihasi. Jamoa: **Aminjon** va **Nurmuhammad**.

| Hujjat | Nima bor |
|---|---|
| [README.md](README.md) | O'rnatish, tuzilma, umumiy tushuncha (shu fayl) |
| [docs/API.md](docs/API.md) | Barcha endpointlar, so'rov va javob namunalari |
| [docs/RUXSATLAR.md](docs/RUXSATLAR.md) | Rollar, ruxsatlar matritsasi, egalik qoidalari |
| [docs/MALUMOTLAR_BAZASI.md](docs/MALUMOTLAR_BAZASI.md) | 12 ta kolleksiya, indekslar, hisob-kitob qoidalari |

---

## Texnologiyalar

- **Node.js 20+**, **Express 5**
- **MongoDB 7+** va **Mongoose 9**
- **JWT** (`jsonwebtoken`) + **bcryptjs** (parol xeshi)
- `express-validator` (kiruvchi ma'lumotni tekshirish), `exceljs` (Excel eksport), `cors`, `morgan`, `dotenv`
- Dev: `nodemon`

> `bcrypt` o'rniga `bcryptjs` olingan: u sof JavaScript, Windows'da kompilyatsiya talab qilmaydi. API bir xil.

---

## Tez boshlash

```bash
cd backend
npm install
cp .env.example .env          # JWT_SECRET ni albatta o'zgartiring
npm run seed -- --fresh       # Super Admin + demo markaz
npm run dev                   # http://localhost:3000
```

Tekshirish (server ishlab turganda, boshqa terminalda):

```bash
npm run smoke                 # 61 ta avtomatik tekshiruv
```

`npm run smoke` demo ma'lumotlarni o'zgartiradi, shuning uchun qayta ishga tushirishdan oldin `npm run seed -- --fresh` qiling.

### MongoDB yo'q bo'lsa

- **MongoDB Atlas** (bepul): klaster oching, ulanish satrini `MONGO_URI` ga qo'ying.
- **Docker**: `docker run -d -p 27017:27017 --name mongo mongo:7`

### npm skriptlari

| Skript | Vazifasi |
|---|---|
| `npm start` | Serverni ishga tushirish |
| `npm run dev` | O'zgarishda avtomatik qayta yuklanadi (nodemon) |
| `npm run seed` | Super Admin va demo markazni yaratadi (bor bo'lsa tegmaydi) |
| `npm run seed -- --fresh` | Bazani tozalab, qaytadan to'ldiradi |
| `npm run smoke` | API ni boshdan oxirigacha tekshiradi |

---

## Demo foydalanuvchilar

`npm run seed` dan keyin. Hamma demo parollar: **123456**

| Rol | Login |
|---|---|
| SUPER_ADMIN | `.env` dagi `SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD` |
| ADMIN | `admin@demo.uz` |
| MANAGER | `manager@demo.uz` |
| RAHBAR | `rahbar@demo.uz` |
| TEACHER | `teacher@demo.uz` (Matematika A1), `teacher2@demo.uz` (Ingliz tili B1) |
| STUDENT + LEADER | `student2@demo.uz` (Matematika A1 sardori) |
| STUDENT | `student@demo.uz` (ikkala guruhda) |
| PARENT | `parent@demo.uz` (`student@demo.uz` ning otasi) |

Demo markazda: 3 fan, 2 guruh, 8 o'quvchi, har guruhda 6 ta o'tgan dars (davomat va baholar bilan), uyga vazifalar, joriy oy to'lovlari va bitta e'lon bor.

---

## Muhit o'zgaruvchilari (.env)

| O'zgaruvchi | Misol | Izoh |
|---|---|---|
| `PORT` | `3000` | Server porti |
| `MONGO_URI` | `mongodb://localhost:27017/codestart` | MongoDB ulanishi |
| `JWT_SECRET` | `uzun_tasodifiy_satr` | Token imzosi. Uzun va maxfiy bo'lsin |
| `JWT_EXPIRES_IN` | `7d` | Token muddati |
| `CORS_ORIGIN` | `*` yoki `http://localhost:5500` | Frontend manzili |
| `SUPER_ADMIN_EMAIL` | `admin@codestart.uz` | Seed yaratadigan Super Admin |
| `SUPER_ADMIN_PASSWORD` | `ozgartiring` | Uning paroli |

`.env` GitHub'ga yuklanmaydi (`.gitignore` da), faqat `.env.example` yuklanadi.

---

## Papka tuzilmasi

```
backend/
├── server.js                 # Kirish nuqtasi: .env, DB ulanish, listen
├── src/
│   ├── app.js                # Express: cors, json, /api, static public/, xatolar
│   ├── config/
│   │   ├── db.js             # MongoDB ulanishi
│   │   └── roles.js          # Rol -> ruxsatlar xaritasi (yagona manba)
│   ├── models/               # 12 ta Mongoose modeli + index.js
│   ├── middleware/
│   │   ├── auth.js           # JWT -> req.user, req.can()
│   │   ├── can.js            # can('grade.set') ruxsat tekshiruvi
│   │   ├── center.js         # req.centerId, markaz bo'yicha filtr
│   │   ├── validate.js       # express-validator natijasi
│   │   └── error.js          # 404 va yagona xato formati
│   ├── services/
│   │   ├── access.js         # Egalik tekshiruvlari (kim qaysi yozuv bilan ishlay oladi)
│   │   ├── stats.js          # Davomat foizi, o'rtacha baho (aggregation)
│   │   ├── reports.js        # Hisobotlar va reyting
│   │   ├── payments.js       # Oylik qarzdorlik hisobi
│   │   ├── notify.js         # Bildirishnoma yuborish
│   │   └── audit.js          # auditlogs ga yozish
│   ├── controllers/          # Har modul uchun bitta controller
│   ├── routes/               # Har modul uchun bitta router + index.js
│   └── utils/                # ApiError, javob formati, so'rov yordamchilari
├── scripts/
│   ├── seed.js               # Super Admin va demo ma'lumotlar
│   └── smoke.js              # API tekshiruvi
├── public/                   # Frontend: index.html, css/, js/ (pastda batafsil)
├── docs/                     # API.md, RUXSATLAR.md, MALUMOTLAR_BAZASI.md
├── .env.example
└── package.json
```

### So'rov qanday o'tadi

```
so'rov -> auth (JWT) -> center (markaz filtri) -> can('ruxsat') -> validator -> controller
                                                                             └─ services/access.js (egalik)
```

1. `auth` tokenni tekshiradi, foydalanuvchini yuklaydi, bloklangan bo'lsa 403 qaytaradi.
2. `center` har so'rovga `req.centerId` qo'yadi. Oddiy foydalanuvchi faqat o'z markazini ko'radi; Super Admin `?center=` bilan tanlaydi.
3. `can(...)` ruxsatni tekshiradi (rolni emas!).
4. Controller ichida `services/access.js` aynan shu yozuvga egalikni tekshiradi: o'qituvchi faqat o'z darsiga baho qo'yadi, ota-ona faqat o'z farzandini ko'radi.

Batafsil: [docs/RUXSATLAR.md](docs/RUXSATLAR.md)

---

## Modullar

| Modul | Endpoint | Qisqacha |
|---|---|---|
| Auth | `/api/auth` | Kirish (email yoki telefon), `me`, parolni o'zgartirish |
| Markazlar | `/api/centers` | Super Admin markaz yaratadi, qolganlar o'zinikini ko'radi |
| Foydalanuvchilar | `/api/users` | Yaratish (rol shu yerda beriladi), tahrir, bloklash, parol tiklash, ota-ona bog'lash |
| Fanlar | `/api/subjects` | Markaz fanlari; o'qituvchiga fan `users.subjects` orqali |
| Guruhlar | `/api/groups` | Guruh, o'quvchilar, mas'ul o'qituvchi, sardor (LEADER roli avtomatik) |
| Darslar | `/api/lessons` | Dars qo'shish, jadval generatsiyasi, holat va mavzu |
| Davomat | `/api/lessons/:id/attendance`, `/api/attendance` | Belgilash, tahrir (audit), o'z davomati va foizi |
| Baholar | `/api/grades` | Dars / uyga vazifa / imtihon bahosi, ommaviy kiritish, tahrir (audit) |
| Uyga vazifa | `/api/homeworks` | Faqat matn |
| E'lonlar | `/api/announcements` | Markaz yoki guruh bo'yicha |
| Bildirishnomalar | `/api/notifications` | Shaxsiy, o'qilgan deb belgilash |
| To'lovlar | `/api/payments` | Oylik to'lov, qisman to'lov, qarzdorlar |
| Hisobotlar | `/api/reports` | Davomat, baholar, reyting, Excel/CSV |
| Ota-ona paneli | `/api/children` | Farzand davomati, baholari, vazifalari, to'lovi |
| Audit log | `/api/audit-logs` | Kim, qachon, nimani o'zgartirgan |

**Hozircha yo'q:** darsga material (video, fayl) yuklash.

### Avtomatik bildirishnomalar

| Hodisa | Kimga |
|---|---|
| O'quvchi darsga kelmadi yoki kechikdi | O'quvchi va ota-onasi |
| Yangi baho yoki baho o'zgardi | O'quvchi va ota-onasi |
| Yangi uyga vazifa | Guruh o'quvchilari |
| Guruh e'loni | Guruh o'quvchilari, ularning ota-onalari, mas'ul o'qituvchi |
| Markaz e'loni | Markazdagi hamma faol foydalanuvchi |
| To'lov qabul qilindi | O'quvchi va ota-onasi |

### Audit log ga yoziladiganlar

`grade.edit`, `grade.delete`, `attendance.edit` (holat o'zgarsa), `lesson.edit`, `payment.create`,
`user.create`, `user.edit`, `user.block`, `user.reset_password`, `group.add_students`, `group.remove_student`.

---

## Javob formati

```json
{ "success": true, "data": { }, "meta": { "page": 1, "limit": 20, "total": 57 } }
{ "success": false, "message": "Ruxsat yo'q" }
{ "success": false, "message": "Ism kerak", "details": [{ "field": "firstName", "message": "Ism kerak" }] }
```

| Status | Qachon |
|---|---|
| 200 / 201 | Muvaffaqiyatli / yaratildi |
| 400 | Ma'lumot noto'g'ri (validatsiya, noto'g'ri id) |
| 401 | Token yo'q, yaroqsiz yoki login/parol xato |
| 403 | Ruxsat yo'q, yozuv sizniki emas yoki hisob bloklangan |
| 404 | Topilmadi (boshqa markaz yozuvi ham 404 qaytaradi) |
| 409 | Takroriy qiymat (masalan email band) |

---

## Ishlab chiqish qoidalari

- `main` himoyalangan; har vazifa alohida branch: `feature/attendance`, `fix/login`.
- Commit: `feat: davomat belgilash`, `fix: baho tahriri`.
- Pull request orqali birlashtiriladi, ikkinchi a'zo ko'rib chiqadi.
- Har yangi endpoint: `can(...)` bilan himoyalanadi, markaz bo'yicha filtrlanadi, kerak bo'lsa `services/access.js` orqali egalik tekshiriladi.
- Baho yoki davomat o'zgarsa `services/audit.js` orqali `auditlogs` ga yoziladi.
- Yangi ruxsat qo'shish: `src/config/roles.js` ga yozing va [docs/RUXSATLAR.md](docs/RUXSATLAR.md) jadvalini yangilang.

### Frontend

Frontend `public/` papkasida: sof HTML, CSS va JavaScript (ES modullar). Build bosqichi va tashqi
kutubxona yo'q, shu server orqali beriladi: `npm run dev` dan keyin `http://localhost:3000/` ni oching.

```
public/
├── index.html            # Yagona sahifa (SPA), mavzuni erta o'rnatadi
├── css/app.css           # Barcha uslublar, yorug' va tungi mavzu (CSS o'zgaruvchilari)
└── js/
    ├── app.js            # Kirish sahifasi, menyu, yuqori panel, hash-router, bildirishnomalar
    ├── api.js            # fetch o'rami: token, can(...), Super Admin uchun ?center=, fayl yuklash
    ├── ui.js             # html`...` (avtomatik escape), modal, forma, jadval, toast, formatlash
    └── pages/            # Har modul uchun sahifa
        ├── dashboard.js      # Bosh sahifa (ruxsatga qarab vidjetlar)
        ├── lessons.js        # Dars jadvali, dars sahifasi: davomat + baholar
        ├── groups.js         # Guruhlar, o'quvchilar, sardor, imtihon bahosi
        ├── journal.js        # Davomat va baholar jurnali
        ├── my.js             # O'quvchi: davomatim, baholarim, to'lovlarim
        ├── children.js       # Ota-ona paneli
        ├── homeworks.js, announcements.js, payments.js, reports.js, users.js
        └── admin.js          # Fanlar, markazlar, audit log, profil
```

- **Menyu va tugmalar ruxsatga qaraydi**, rolga emas: `can('grade.set')`. Yo'llar ro'yxati `js/app.js` dagi `ROUTES` da.
- **Yo'llar** hash orqali: `#/lessons`, `#/lessons/<id>`, `#/groups/<id>`, `#/children/<id>`.
- **XSS himoyasi**: foydalanuvchi kiritgan matn faqat `` html`...` `` shabloni orqali chiqariladi, u har qiymatni escape qiladi.
- **Super Admin** yuqori paneldan markaz tanlaydi; tanlov har so'rovga `?center=` bo'lib qo'shiladi.
- Yangi sahifa qo'shish: `js/pages/` da `export default async function (view, params)` yozing va `ROUTES` ga qo'shing.

Token `localStorage` da saqlanadi va har so'rovga qo'shiladi (soddalashtirilgan ko'rinishi):

```js
// public/js/api.js
const API = '/api';
export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(API + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${localStorage.getItem('token')}`
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const json = await res.json();
  if (res.status === 401) location.href = '/index.html';
  if (!json.success) throw new Error(json.message);
  return json;
}
```

Login'dan keyin `data.user.permissions` keladi. Menyuni shu ro'yxat bo'yicha ko'rsating (rolga qarab emas).
