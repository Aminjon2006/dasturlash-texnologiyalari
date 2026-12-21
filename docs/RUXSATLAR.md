# Rollar, ruxsatlar va egalik

Kod **rolni emas, ruxsatni** tekshiradi. Rollar `src/config/roles.js` da oldindan belgilangan,
ularni tahrirlash paneli yo'q. Rol foydalanuvchi **yaratilganda** beriladi va keyin `PATCH` bilan o'zgarmaydi.
Yagona istisno: `LEADER` roli guruhga sardor tayinlanganda avtomatik qo'shiladi va hech bir guruhda sardor bo'lmay qolsa olib tashlanadi.

Foydalanuvchida bir nechta rol bo'lishi mumkin (sinf sardori odatda `["STUDENT", "LEADER"]`). U holda ruxsatlar birlashtiriladi.

## Rollar

| Rol | Kim | `center` |
|---|---|---|
| `SUPER_ADMIN` | Butun tizim egasi, hamma ruxsat (`*`) | `null` |
| `ADMIN` | Markaz administratori | bor |
| `MANAGER` | Guruhlar, o'quvchilarni biriktirish, to'lovlar | bor |
| `RAHBAR` | Markaz rahbari: hisobotlar, hamma narsani ko'radi, o'zgartirmaydi | bor |
| `TEACHER` | Dars, davomat, baho, uyga vazifa | bor |
| `LEADER` | Sinf sardori: o'z guruhida davomat va guruh e'loni | bor |
| `STUDENT` | O'quvchi: o'z davomati, baholari, vazifalari, to'lovlari | bor |
| `PARENT` | Ota-ona: farzandlari haqida hamma narsa | bor |

`ADMIN` va `SUPER_ADMIN` rollarini faqat Super Admin bera oladi.

## Ruxsatlar matritsasi

Jadval `src/config/roles.js` dan avtomatik olingan.

| Ruxsat | SUPER_ADMIN | ADMIN | MANAGER | RAHBAR | TEACHER | LEADER | STUDENT | PARENT |
|---|---|---|---|---|---|---|---|---|
| `announcement.send` | ✓ | ✓ | ✓ |  | ✓ | ✓ |  |  |
| `announcement.view` | ✓ | ✓ | ✓ | ✓ | ✓ |  | ✓ | ✓ |
| `attendance.mark` | ✓ |  |  |  | ✓ | ✓ |  |  |
| `attendance.view_all` | ✓ | ✓ |  | ✓ |  |  |  |  |
| `attendance.view_own` | ✓ |  |  |  |  |  | ✓ |  |
| `audit.view` | ✓ | ✓ |  | ✓ |  |  |  |  |
| `center.view` | ✓ | ✓ |  | ✓ |  |  |  |  |
| `child.view` | ✓ |  |  |  |  |  |  | ✓ |
| `grade.set` | ✓ |  |  |  | ✓ |  |  |  |
| `grade.view_all` | ✓ | ✓ |  | ✓ |  |  |  |  |
| `grade.view_own` | ✓ |  |  |  |  | ✓ | ✓ |  |
| `group.assign_student` | ✓ | ✓ | ✓ |  |  |  |  |  |
| `group.create` | ✓ | ✓ | ✓ |  |  |  |  |  |
| `group.view` | ✓ | ✓ | ✓ | ✓ | ✓ |  | ✓ |  |
| `homework.create` | ✓ |  |  |  | ✓ |  |  |  |
| `homework.view` | ✓ | ✓ |  | ✓ | ✓ |  | ✓ |  |
| `lesson.manage` | ✓ | ✓ |  |  | ✓ |  |  |  |
| `lesson.view` | ✓ | ✓ | ✓ | ✓ | ✓ |  | ✓ |  |
| `payment.manage` | ✓ |  | ✓ |  |  |  |  |  |
| `payment.view_all` | ✓ |  |  | ✓ |  |  |  |  |
| `payment.view_own` | ✓ |  |  |  |  |  | ✓ |  |
| `report.view` | ✓ | ✓ | ✓ | ✓ |  |  |  |  |
| `subject.manage` | ✓ | ✓ |  |  |  |  |  |  |
| `subject.view` | ✓ | ✓ | ✓ | ✓ | ✓ |  |  |  |
| `user.create` | ✓ | ✓ |  |  |  |  |  |  |
| `user.manage` | ✓ | ✓ |  |  |  |  |  |  |
| `user.view` | ✓ | ✓ | ✓ | ✓ |  |  |  |  |
| `center.manage` | ✓ | | | | | | | |

### Ruxsatlar ma'nosi

| Ruxsat | Nima beradi |
|---|---|
| `center.manage` | Markaz yaratish va tahrirlash (faqat Super Admin) |
| `center.view` | O'z markazi ma'lumotini ko'rish |
| `user.create` | Foydalanuvchi yaratish (rol shu yerda beriladi) |
| `user.manage` | Foydalanuvchini tahrirlash, bloklash, parolini tiklash, ro'yxatni ko'rish |
| `user.view` | Foydalanuvchilar ro'yxatini ko'rish |
| `subject.manage` / `subject.view` | Fanlarni boshqarish / ko'rish |
| `group.create` | Guruh yaratish va tahrirlash |
| `group.assign_student` | Guruhga o'quvchi qo'shish va chiqarish |
| `group.view` | Guruhlarni ko'rish (egalik bo'yicha filtrlanadi) |
| `lesson.manage` / `lesson.view` | Dars qo'shish, jadval tuzish, tahrir / ko'rish |
| `attendance.mark` | Davomat qilish |
| `attendance.view_all` / `attendance.view_own` | Markaz davomati / o'z davomati |
| `grade.set` | Baho qo'yish, tahrirlash, o'chirish |
| `grade.view_all` / `grade.view_own` | Markaz baholari / o'z baholari |
| `homework.create` / `homework.view` | Uyga vazifa berish / ko'rish |
| `announcement.send` / `announcement.view` | E'lon yuborish / ko'rish |
| `payment.manage` | To'lov qabul qilish, ro'yxat, qarzdorlar |
| `payment.view_all` / `payment.view_own` | Markaz to'lovlari / o'z to'lovlari |
| `report.view` | Hisobotlar va eksport |
| `child.view` | Farzandlar paneli |
| `audit.view` | Audit logni ko'rish |

> Dastlabki loyihadagi (db/README.md) ro'yxatga quyidagilar qo'shildi, chunki endpointlar ularni talab qildi:
> `center.manage`, `user.view`, `subject.view`, `group.view`, `lesson.view`, `homework.view` (Admin/Rahbar uchun),
> `announcement.view` (xodimlar uchun), `payment.view_all`, `payment.view_own`, `audit.view`.
> Admin'ga `group.assign_student`, `lesson.manage`, `attendance.view_all`, `grade.view_all`, `announcement.send` ham berildi.

## Ikki bosqichli tekshiruv

### 1. Ruxsat (`can`)

```js
// src/routes/grades.js
router.post('/', can('grade.set'), validator..., gradeController.create);
// Bir nechta ruxsat berilsa, BIRI yetarli:
router.get('/', can('grade.view_all', 'grade.set'), gradeController.list);
```

`auth` middleware'i har so'rovga `req.can(permission)` funksiyasini qo'shadi, controller ichida ham ishlatish mumkin.

### 2. Egalik (`services/access.js`)

Ruxsat "bu ishni qila oladimi?" deb so'raydi, egalik esa "**aynan shu yozuv** bilan ishlay oladimi?".

**Markaz.** Har so'rov `req.centerId` bo'yicha filtrlanadi. Boshqa markaz yozuvi **404** qaytaradi (mavjudligi ham oshkor qilinmaydi). Super Admin `?center=<id>` bilan markaz tanlaydi; yaratish amallarida markaz majburiy.

**Asosiy tushunchalar:**

| Funksiya | Kim |
|---|---|
| `isCenterStaff` | `user.manage` yoki `group.create` bor (Admin, Manager, Super Admin): markazidagi hamma guruh bilan ishlaydi |
| `canViewAll` | Xodim yoki `report.view` / `attendance.view_all` / `grade.view_all` bor (shu jumladan Rahbar): hamma narsani ko'radi |
| `teachesGroup` | Guruhning mas'ul o'qituvchisi (`groups.teacher`) yoki shu guruhda kamida bitta darsi bor (`lessons.teacher`) |

**Qoidalar:**

| Amal | Kim qila oladi |
|---|---|
| Guruhni ko'rish | `canViewAll`, guruh o'quvchisi, sardori, guruhda dars beradigan o'qituvchi, o'quvchining ota-onasi |
| Dars qo'shish / jadval | Xodim (istalgan o'qituvchi uchun); o'qituvchi faqat **o'zi uchun** va o'zi dars beradigan guruhga |
| Darsni tahrirlash | Xodim, dars o'qituvchisi, guruhning mas'ul o'qituvchisi. O'qituvchini almashtirish faqat xodim |
| Davomat qilish | Xodim, dars o'qituvchisi, guruh o'qituvchisi, guruh **sardori**. Bekor qilingan darsga mumkin emas |
| Baho qo'yish | Xodim, dars yoki guruh o'qituvchisi (sardor emas). O'quvchi guruhda bo'lishi shart |
| Bahoni tahrirlash / o'chirish | Xodim yoki bahoni **qo'ygan** o'qituvchi |
| Uyga vazifa berish | Xodim yoki guruhda dars beradigan o'qituvchi; tahrir/o'chirish faqat muallif yoki xodim |
| Guruh e'loni | Xodim, guruhda dars beradigan o'qituvchi, guruh sardori |
| Markaz e'loni | Faqat xodim (Admin, Manager) |
| Farzand xulosasi | Faqat shu o'quvchining ota-onasi (`users.children`) |
| Boshqa adminni tahrirlash | Faqat Super Admin |
| O'zini bloklash | Hech kim |

**Ro'yxatlar avtomatik filtrlanadi:** o'qituvchi `/groups`, `/lessons`, `/grades`, `/attendance`, `/homeworks` da faqat o'z guruhlarini ko'radi;
o'quvchi faqat o'zi o'qiydigan guruhlarni; ota-ona farzandlarining guruhlarini.

## Yangi ruxsat qo'shish

1. `src/config/roles.js` da kerakli rollarga ruxsat nomini qo'shing (`modul.amal` formatida).
2. Routerda `can('modul.amal')` bilan himoyalang.
3. Agar amal ma'lum yozuvga tegishli bo'lsa, controller'da `services/access.js` orqali egalikni tekshiring.
4. Shu fayldagi jadvalni yangilang.
