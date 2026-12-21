# CodeStart API

Asosiy manzil: `http://localhost:3000/api`

- Barcha so'rovlar va javoblar **JSON**.
- `/auth/login` va `/health` dan tashqari hamma joyda sarlavha kerak: `Authorization: Bearer <token>`
- Ro'yxatlar sahifalanadi: `?page=1&limit=20` (limit max 100). Javobda `meta: { page, limit, total }`.
- Sanalar `YYYY-MM-DD` yoki ISO formatda. `from` / `to` filtrlari kunni to'liq qamraydi.
- Super Admin istalgan endpointga `?center=<id>` qo'shib markaz tanlaydi (yaratishda `center` body da ham bo'lishi mumkin).

Javob formati, status kodlari va ruxsatlar: [README.md](../README.md#javob-formati), [RUXSATLAR.md](RUXSATLAR.md).

## Mundarija

1. [Auth](#1-auth)
2. [Markazlar](#2-markazlar)
3. [Foydalanuvchilar](#3-foydalanuvchilar)
4. [Fanlar](#4-fanlar)
5. [Guruhlar](#5-guruhlar)
6. [Darslar](#6-darslar)
7. [Davomat](#7-davomat)
8. [Baholar](#8-baholar)
9. [Uyga vazifalar](#9-uyga-vazifalar)
10. [E'lonlar](#10-elonlar)
11. [Bildirishnomalar](#11-bildirishnomalar)
12. [To'lovlar](#12-tolovlar)
13. [Hisobotlar](#13-hisobotlar)
14. [Ota-ona paneli](#14-ota-ona-paneli)
15. [Audit log](#15-audit-log)

### Qisqa jadval

| Metod | Manzil | Ruxsat |
|---|---|---|
| GET | `/health` | hamma |
| POST | `/auth/login` | hamma |
| GET | `/auth/me` | tizimga kirgan |
| POST | `/auth/logout` | tizimga kirgan |
| PATCH | `/auth/password` | tizimga kirgan |
| GET | `/centers`, `/centers/:id` | `center.view` |
| POST, PATCH | `/centers`, `/centers/:id` | `center.manage` (Super Admin) |
| GET | `/users`, `/users/:id` | `user.manage` yoki `user.view` |
| POST | `/users` | `user.create` |
| PATCH | `/users/:id` | `user.manage` |
| POST | `/users/:id/reset-password` | `user.manage` |
| GET | `/subjects`, `/subjects/:id` | `subject.view` yoki `subject.manage` |
| POST, PATCH | `/subjects`, `/subjects/:id` | `subject.manage` |
| GET | `/groups`, `/groups/:id` | `group.view` yoki `group.create` (+ egalik) |
| POST, PATCH | `/groups`, `/groups/:id` | `group.create` |
| POST | `/groups/:id/students` | `group.assign_student` |
| DELETE | `/groups/:id/students/:studentId` | `group.assign_student` |
| GET | `/lessons`, `/lessons/:id` | `lesson.view` yoki `lesson.manage` (+ egalik) |
| POST | `/lessons`, `/lessons/generate` | `lesson.manage` (+ egalik) |
| PATCH | `/lessons/:id` | `lesson.manage` (+ egalik) |
| GET | `/lessons/:id/attendance` | `lesson.view` / `attendance.mark` (+ egalik) |
| POST | `/lessons/:id/attendance` | `attendance.mark` (+ egalik) |
| GET | `/attendance/me` | `attendance.view_own` |
| GET | `/attendance` | `attendance.view_all` yoki `attendance.mark` |
| GET | `/grades/me` | `grade.view_own` |
| GET | `/grades` | `grade.view_all` yoki `grade.set` |
| POST | `/grades`, `/grades/bulk` | `grade.set` (+ egalik) |
| PATCH, DELETE | `/grades/:id` | `grade.set` (+ egalik) |
| GET | `/homeworks`, `/homeworks/:id` | `homework.view` yoki `homework.create` |
| POST, PATCH, DELETE | `/homeworks`, `/homeworks/:id` | `homework.create` (+ egalik) |
| GET | `/announcements`, `/announcements/:id` | `announcement.view` yoki `announcement.send` |
| POST | `/announcements` | `announcement.send` (+ egalik) |
| GET | `/notifications` | tizimga kirgan |
| PATCH | `/notifications/:id/read`, `/notifications/read-all` | tizimga kirgan |
| GET | `/payments`, `/payments/debtors` | `payment.manage` yoki `payment.view_all` |
| POST | `/payments` | `payment.manage` |
| GET | `/payments/me` | `payment.view_own` |
| GET | `/reports/attendance`, `/reports/grades`, `/reports/rating` | `report.view` |
| GET | `/reports/export` | `report.view` |
| GET | `/children`, `/children/:id/summary` | `child.view` (+ egalik) |
| GET | `/audit-logs` | `audit.view` |

---

## 1. Auth

### POST `/auth/login`

Email yoki telefon raqam bilan kirish.

```json
{ "login": "teacher@demo.uz", "password": "123456" }
```

Javob `200`:

```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOi...",
    "user": {
      "_id": "6760...",
      "firstName": "Olim",
      "lastName": "Ustozov",
      "fullName": "Olim Ustozov",
      "email": "teacher@demo.uz",
      "roles": ["TEACHER"],
      "center": "675f...",
      "permissions": ["subject.view", "group.view", "lesson.manage", "attendance.mark", "grade.set", "..."]
    }
  }
}
```

Xatolar: `401` login yoki parol noto'g'ri, `403` hisob bloklangan.

### GET `/auth/me`

Joriy foydalanuvchi: markaz, fanlar, farzandlar (populate qilingan) va `permissions`.

### PATCH `/auth/password`

```json
{ "currentPassword": "123456", "newPassword": "yangiParol1" }
```

### POST `/auth/logout`

JWT holatsiz, shuning uchun server faqat `200` qaytaradi. Klient tokenni `localStorage` dan o'chiradi.

---

## 2. Markazlar

| | |
|---|---|
| `GET /centers` | Super Admin: hamma markazlar. Qolganlar: faqat o'z markazi |
| `GET /centers/:id` | Bitta markaz |
| `POST /centers` | Faqat Super Admin |
| `PATCH /centers/:id` | Faqat Super Admin |

```json
{ "name": "CodeStart Chilonzor", "address": "Toshkent", "phone": "+998901234567", "logo": "https://...", "isActive": true }
```

---

## 3. Foydalanuvchilar

### GET `/users`

Filtrlar: `role`, `search` (ism, familiya, telefon, email), `group` (shu guruh o'quvchilari), `subject` (shu fan o'qituvchilari), `active=true|false`, `page`, `limit`.

```
GET /users?role=STUDENT&group=6760...&search=ali
```

### GET `/users/:id`

Foydalanuvchi + `subjects`, `parents`, `children` (populate) + `groups` (o'qiydigan yoki mas'ul bo'lgan guruhlari).

### POST `/users`

Rol **faqat shu yerda** beriladi. Email yoki telefondan biri majburiy.

```json
{
  "firstName": "Ali",
  "lastName": "Valiyev",
  "phone": "+998901112233",
  "email": "ali@mail.uz",
  "password": "123456",
  "roles": ["STUDENT"],
  "parents": ["<PARENT id>"]
}
```

| Maydon | Izoh |
|---|---|
| `roles` | `SUPER_ADMIN, ADMIN, MANAGER, RAHBAR, TEACHER, LEADER, STUDENT, PARENT`. `ADMIN`/`SUPER_ADMIN` ni faqat Super Admin beradi |
| `subjects` | O'qituvchi fanlari (shu markaz fanlari) |
| `parents` | O'quvchi uchun: `PARENT` rolidagi foydalanuvchilar |
| `children` | Ota-ona uchun: `STUDENT` rolidagi foydalanuvchilar |

Ota-ona ↔ farzand bog'lanishi ikki tomonda avtomatik yoziladi. Markaz yaratuvchining markazidan olinadi (Super Admin `center` beradi).

### PATCH `/users/:id`

O'zgartirish mumkin: `firstName, lastName, phone, email, subjects, parents, children, isActive`.
`roles` yuborilsa `400`. Bloklash: `{ "isActive": false }` (o'zini bloklab bo'lmaydi).

### POST `/users/:id/reset-password`

```json
{ "password": "yangi123" }
```

---

## 4. Fanlar

| | |
|---|---|
| `GET /subjects?active=true&search=mat` | Markaz fanlari |
| `GET /subjects/:id` | Fan + unga biriktirilgan o'qituvchilar (`teachers`) |
| `POST /subjects` | `{ "name": "Fizika", "description": "..." }` |
| `PATCH /subjects/:id` | `name, description, isActive` |

Bir markazda bir xil nomli fan bo'lmaydi (`409`). O'qituvchiga fan biriktirish: `PATCH /users/:id { "subjects": [...] }`.

---

## 5. Guruhlar

### GET `/groups`

Filtrlar: `status`, `teacher`, `subject`. Har guruhda `studentCount`.
Egalik bo'yicha filtrlanadi: o'qituvchi o'z guruhlarini, o'quvchi o'zi o'qiydigan guruhlarni ko'radi.

### GET `/groups/:id`

Guruh + `teacher`, `leader`, `subjects`, `students` (populate). Ruxsati yo'q bo'lsa `403`.

### POST `/groups`

```json
{
  "name": "Matematika A1",
  "subjects": ["<subject id>"],
  "teacher": "<TEACHER id>",
  "students": ["<STUDENT id>", "..."],
  "leader": "<students ichidan biri>",
  "days": ["mon", "wed", "fri"],
  "startTime": "14:00",
  "endTime": "15:30",
  "room": "101",
  "startDate": "2026-12-01",
  "monthlyFee": 300000
}
```

- `days`: `mon, tue, wed, thu, fri, sat, sun`
- `status`: `active` (standart), `finished`, `archived`
- `leader` guruh o'quvchisi bo'lishi shart. Unga `LEADER` roli avtomatik qo'shiladi.

### PATCH `/groups/:id`

Yuqoridagi maydonlarning istalganini yuboring. Sardor almashsa, eski sardordan `LEADER` roli (boshqa guruhda sardor bo'lmasa) olinadi.

### POST `/groups/:id/students`

```json
{ "students": ["<id>", "<id>"] }
```

### DELETE `/groups/:id/students/:studentId`

O'quvchi sardor bo'lsa, sardorlik ham olinadi.

---

## 6. Darslar

### GET `/lessons`

Filtrlar: `group, subject, teacher, status, from, to, page, limit` (standart limit 50).

```
GET /lessons?group=6760...&from=2026-12-01&to=2026-12-31
```

### POST `/lessons`

```json
{ "group": "<id>", "subject": "<id>", "date": "2026-12-22", "topic": "Kasrlar", "teacher": "<faqat xodim uchun>" }
```

- Fan guruh fanlari ro'yxatida bo'lishi kerak.
- O'qituvchi faqat o'zi uchun va o'zi dars beradigan guruhga qo'sha oladi.
- Xodim `teacher` bermasa, guruhning mas'ul o'qituvchisi olinadi.
- `startTime`/`endTime` berilmasa, guruhdan olinadi.

### POST `/lessons/generate`

Guruhning `days` bo'yicha jadval tuzadi. Shu sanadagi shu fan darsi bor bo'lsa takrorlanmaydi. Ko'pi bilan 6 oy.

```json
{ "group": "<id>", "subject": "<id>", "from": "2027-01-01", "to": "2027-01-31" }
```

Javob: `{ "created": 13, "lessons": [...] }`

### PATCH `/lessons/:id`

`date, startTime, endTime, status (planned/done/cancelled), topic`. `teacher` ni faqat xodim almashtiradi.

---

## 7. Davomat

### POST `/lessons/:id/attendance`

Davomat qilish yoki tahrirlash (bir o'quvchiga bitta yozuv, qayta yuborilsa yangilanadi).

```json
{
  "records": [
    { "student": "<id>", "status": "present" },
    { "student": "<id>", "status": "absent", "note": "Kasal" },
    { "student": "<id>", "status": "late" }
  ]
}
```

- `status`: `present` (keldi), `absent` (kelmadi), `late` (kechikdi), `excused` (sababli)
- Kim: dars o'qituvchisi, guruh o'qituvchisi, guruh sardori yoki xodim.
- `absent`/`late` bo'lsa o'quvchi va ota-onasiga bildirishnoma ketadi.
- Holat o'zgarsa `auditlogs` ga `attendance.edit` yoziladi.
- Dars `planned` bo'lsa `done` ga o'tadi. `cancelled` darsga davomat qilinmaydi.

### GET `/lessons/:id/attendance`

Javobda `roster` bilan birga `canMark` (davomat qila oladimi) va `canGrade` (baho qo'ya oladimi, darsni tahrirlay oladimi) keladi.

Guruh ro'yxati va har o'quvchi holati:

```json
{ "lesson": { }, "roster": [{ "student": { "_id": "...", "firstName": "Ali" }, "status": "present", "note": null, "markedAt": "..." }] }
```

O'quvchi faqat o'z qatorini, ota-ona farzandinikini ko'radi.

### GET `/attendance/me`

Filtrlar: `group, from, to`.

```json
{
  "summary": { "total": 12, "present": 9, "late": 1, "absent": 1, "excused": 1, "percent": 90.9 },
  "records": [ ]
}
```

### GET `/attendance`

Xodim, rahbar va o'qituvchi uchun. Filtrlar: `group, student, status, from, to, page, limit`. O'qituvchi faqat o'z guruhlari yozuvlarini ko'radi.

---

## 8. Baholar

### POST `/grades`

Baho turi bo'yicha kerakli maydonlar:

| `type` | Kerak | `group` va `subject` qayerdan |
|---|---|---|
| `lesson` | `lesson` | darsdan |
| `homework` | `homework`, (`subject` agar vazifa darsga bog'lanmagan bo'lsa) | vazifadan |
| `exam` | `group`, `subject` | body dan |

```json
{ "student": "<id>", "type": "lesson", "lesson": "<id>", "score": 5, "maxScore": 5, "comment": "Zo'r" }
```

- `maxScore` standart 5. `score` > `maxScore` bo'lsa `400`.
- O'quvchi guruhda bo'lishi shart. Sardor baho qo'ya olmaydi.
- O'quvchi va ota-onasiga bildirishnoma ketadi.

### POST `/grades/bulk`

Bir dars yoki imtihon uchun butun guruhga:

```json
{
  "type": "exam",
  "group": "<id>",
  "subject": "<id>",
  "maxScore": 100,
  "grades": [{ "student": "<id>", "score": 86 }, { "student": "<id>", "score": 72, "comment": "..." }]
}
```

### PATCH `/grades/:id`

`score, maxScore, comment`. Faqat bahoni qo'ygan o'qituvchi yoki xodim. `auditlogs` ga `grade.edit` (oldingi va yangi qiymat) yoziladi.

### DELETE `/grades/:id`

Xuddi shu egalik qoidasi, `grade.delete` audit yoziladi.

### GET `/grades`

Filtrlar: `group, student, subject, lesson, type, from, to, page, limit`.

### GET `/grades/me`

```json
{
  "overall": { "count": 14, "avgPercent": 82.5, "avg5": 4.1 },
  "bySubject": [{ "subject": { "_id": "...", "name": "Matematika" }, "count": 8, "avgPercent": 85, "avg5": 4.3 }],
  "grades": [ ]
}
```

---

## 9. Uyga vazifalar

Faqat matn (fayl yuklash yo'q).

| | |
|---|---|
| `GET /homeworks?group=&lesson=&upcoming=true` | Ko'ra oladigan guruhlar vazifalari |
| `GET /homeworks/:id` | Bitta vazifa |
| `POST /homeworks` | `{ "group": "<id>", "lesson": "<id, ixtiyoriy>", "title": "Kasrlar 1-20", "description": "...", "dueDate": "2027-01-05" }` |
| `PATCH /homeworks/:id` | `title, description, dueDate` (muallif yoki xodim) |
| `DELETE /homeworks/:id` | Muallif yoki xodim |

Yangi vazifa guruh o'quvchilariga bildirishnoma bo'lib boradi.

---

## 10. E'lonlar

### GET `/announcements`

Markaz e'lonlari + foydalanuvchi guruhlari e'lonlari. Filtrlar: `group`, `scope=center` (faqat markaz e'lonlari).

### POST `/announcements`

```json
{ "title": "Ertaga imtihon", "body": "Tayyorlaning", "group": "<id>" }
```

- `group` berilsa: guruh o'quvchilari, ota-onalari va mas'ul o'qituvchiga. Yuboruvchi: xodim, guruhda dars beradigan o'qituvchi yoki sardor.
- `group` berilmasa: butun markazga. Faqat Admin yoki Manager.

### GET `/announcements/:id`

---

## 11. Bildirishnomalar

| | |
|---|---|
| `GET /notifications?unread=true` | O'z bildirishnomalari; `meta.unread` o'qilmaganlar soni |
| `PATCH /notifications/:id/read` | O'qilgan deb belgilash |
| `PATCH /notifications/read-all` | Hammasini o'qilgan deb belgilash, javob `{ "updated": 5 }` |

`type`: `absence`, `grade`, `announcement`, `payment`. `link` frontend uchun manzil (masalan `/lessons/<id>`).

---

## 12. To'lovlar

### POST `/payments`

```json
{ "student": "<id>", "group": "<id>", "amount": 150000, "month": "2026-12", "method": "cash" }
```

`status` avtomatik: shu oy shu guruh uchun jami ≥ `monthlyFee` bo'lsa `paid`, aks holda `partial`.
Javobda qo'shimcha `totalPaid` va `debt`. O'quvchi va ota-onasiga bildirishnoma ketadi.

### GET `/payments`

Filtrlar: `student, group, month, method, from, to, page, limit`. `meta.totalAmount` — filtr bo'yicha jami summa.

### GET `/payments/debtors?month=2026-12&group=`

```json
{
  "data": [{ "student": { "firstName": "Jasur" }, "group": { "name": "Matematika A1" }, "month": "2026-12", "fee": 300000, "paid": 100000, "debt": 200000 }],
  "meta": { "month": "2026-12", "count": 6, "totalDebt": 1450000 }
}
```

`month` berilmasa joriy oy.

### GET `/payments/me?month=`

O'quvchining to'lovlari va har guruh bo'yicha oy balansi.

---

## 13. Hisobotlar

Hammasi markaz bo'yicha. Umumiy filtrlar: `group, from, to`.

| | Qo'shimcha filtr | Javob |
|---|---|---|
| `GET /reports/attendance` | | `students` (har o'quvchi davomati va foizi), `groups` (guruhlar bo'yicha) |
| `GET /reports/grades` | `subject, type` | `students` (o'rtacha baho), `subjects` (fanlar bo'yicha) |
| `GET /reports/rating` | `subject` | O'rin, o'rtacha baho, davomat foizi |

```json
// GET /reports/rating?group=...
[{ "rank": 1, "studentId": "...", "student": "Dilnoza Rahimova", "count": 7, "avgPercent": 88.6, "avg5": 4.4, "attendancePercent": 100 }]
```

### GET `/reports/export`

| Parametr | Qiymat |
|---|---|
| `type` | `attendance`, `grades`, `rating`, `debtors` |
| `format` | `xlsx` (standart) yoki `csv` |
| boshqa | `group, from, to, subject, month` (turiga qarab) |

Fayl yuklab olinadi (`Content-Disposition: attachment`). Frontendda:

```js
const res = await fetch('/api/reports/export?type=grades', { headers: { Authorization: `Bearer ${token}` } });
const blob = await res.blob();
const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'baholar.xlsx' });
a.click();
```

---

## 14. Ota-ona paneli

### GET `/children`

Ota-onaning farzandlari ro'yxati.

### GET `/children/:id/summary`

Faqat o'z farzandi (aks holda `403`).

```json
{
  "child": { "firstName": "Ali", "lastName": "Valiyev" },
  "groups": [{ "name": "Matematika A1", "days": ["mon","wed","fri"], "teacher": { }, "subjects": [ ] }],
  "attendance": { "summary": { "percent": 87.5 }, "recent": [ ] },
  "grades": { "bySubject": [ ], "recent": [ ] },
  "homeworks": [ ],
  "payments": { "month": "2026-12", "balances": [{ "group": { }, "fee": 300000, "paid": 300000, "debt": 0 }] }
}
```

---

## 15. Audit log

### GET `/audit-logs`

Filtrlar: `action` (masalan `grade.edit`), `entity` (`Grade`, `Attendance`, `User`, ...), `entityId`, `user`, `from`, `to`, `page`, `limit`.

```json
{
  "action": "grade.edit",
  "entity": "Grade",
  "entityId": "...",
  "user": { "firstName": "Olim", "lastName": "Ustozov" },
  "before": { "score": 4 },
  "after": { "score": 5 },
  "ip": "::1",
  "createdAt": "2026-12-21T13:45:00.000Z"
}
```
