# Ma'lumotlar bazasi

12 ta MongoDB kolleksiyasi. Modellar: `src/models/`. Diagramma: [CodeStart ma'lumotlar bazasi](https://claude.ai/artifact/PBKh6yKcAtYdpFE64Q1UWy)

```
centers ─┬─< users ─┬─< notifications
         │          └─< auditlogs
         ├─< subjects ─< lessons, grades
         ├─< groups ─┬─< lessons ─┬─< attendances
         │           │            └─< grades
         │           ├─< homeworks ─< grades
         │           └─< payments
         └─< announcements
```

| Kolleksiya | Model | Maydonlar |
|---|---|---|
| **centers** | `Center` | `name, address, phone, logo, isActive, createdAt` |
| **subjects** | `Subject` | `center, name, description, isActive, createdAt` |
| **users** | `User` | `center (SUPER_ADMIN uchun null), firstName, lastName, phone, email, passwordHash, roles: [enum], subjects: [→ subjects], parents: [→ users], children: [→ users], isActive, lastLogin, createdAt` |
| **groups** | `Group` | `center, name, subjects: [→ subjects], teacher, leader, students: [→ users], days: [mon..sun], startTime, endTime ("HH:MM"), room, startDate, endDate, monthlyFee, status (active/finished/archived)` |
| **lessons** | `Lesson` | `group, subject, teacher, center, date, startTime, endTime, status (planned/done/cancelled), topic, createdBy` |
| **attendances** | `Attendance` | `lesson, group, student, status (present/absent/late/excused), note, markedBy, markedAt` |
| **homeworks** | `Homework` | `group, lesson?, title, description, dueDate, createdBy, createdAt` |
| **grades** | `Grade` | `student, group, subject, lesson?, homework?, type (lesson/homework/exam), score, maxScore (standart 5), comment, gradedBy, createdAt` |
| **payments** | `Payment` | `student, group, center, amount, month ("2026-12"), method (cash/card), status (paid/partial), receivedBy, paidAt` |
| **announcements** | `Announcement` | `center, group? (null = butun markaz), title, body, author, createdAt` |
| **notifications** | `Notification` | `user, type (absence/grade/announcement/payment), message, isRead, link, createdAt` |
| **auditlogs** | `AuditLog` | `user, center, action ("grade.edit"), entity, entityId, before, after, ip, createdAt` |

> Dastlabki loyihadan farqi: `auditlogs` ga `center` maydoni qo'shildi, shunda Admin faqat o'z markazi loglarini ko'radi.

## Indekslar

| Kolleksiya | Indeks |
|---|---|
| users | `email` unique (sparse), `phone`, `{center, roles}` |
| subjects | `{center, name}` unique |
| groups | `center`, `students`, `teacher` |
| lessons | `{group, subject, date}`, `{teacher, date}` |
| attendances | `{lesson, student}` unique, `{student, markedAt}`, `group` |
| homeworks | `{group, dueDate}` |
| grades | `{student, subject}`, `{student, group}`, `{group, subject}` |
| payments | `{student, month}`, `{center, month}` |
| announcements | `{center, group, createdAt}` |
| notifications | `{user, isRead}` |
| auditlogs | `{center, createdAt}`, `{entity, entityId}` |

Indekslar `npm run seed` vaqtida `syncIndexes()` bilan yaratiladi.

## Hisob-kitob qoidalari

- **O'rtacha baho va davomat foizi saqlanmaydi**, har safar aggregation bilan hisoblanadi (`src/services/stats.js`).
- **Davomat foizi** = (keldi + kechikdi) / (jami − sababli) × 100. Sababli dars hisobga kirmaydi.
- **O'rtacha baho** foizda: o'rtacha(score / maxScore × 100). Qo'shimcha `avg5` = foiz / 100 × 5. Shunda 5 ballik va 100 ballik baholar birga hisoblanadi.
- `grades.subject` darsdan (yoki imtihonda body dan) olinadi, shuning uchun fan bo'yicha hisobot bitta so'rov bilan chiqadi.
- `groups.teacher` guruhning mas'ul o'qituvchisi, darsni o'tgan o'qituvchi `lessons.teacher`.
- **To'lov holati** avtomatik: shu oy, shu guruh bo'yicha jami to'langan ≥ `monthlyFee` bo'lsa `paid`, aks holda `partial`.
- **Qarz** = `monthlyFee` − shu oy to'langan (faqat `active` va `monthlyFee > 0` guruhlar).
- Ota-ona ↔ farzand bog'lanishi ikki tomonda (`parents` va `children`) avtomatik bir xil saqlanadi.
