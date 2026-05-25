# Robbit API — To'liq Qo'llanma

> **Base URL:** `http://localhost:3000`  
> **Swagger UI:** `http://localhost:3000/api/docs`  
> **Content-Type:** `application/json`  
> **Token:** Himoyalangan endpointlarda `Authorization: Bearer <accessToken>`

---

## Rollar

| Rol | Imkoniyatlar |
|-----|-------------|
| `STUDENT` | Ro'yxatdan o'tganda avtomatik beriladi. Kurslarni ko'rish, testlarni topshirish, profil |
| `MENTOR` | Kurs, dars yaratish va tahrirlash |
| `SUPER_ADMIN` | Hamma narsa + foydalanuvchi boshqaruvi, filiallar |

---

## 1. Auth

### Ro'yxatdan o'tish
```
POST /auth/register
```
```json
{
  "username": "amirxon",
  "email": "amir@test.com",
  "password": "Test@123"
}
```
**Javob:** `accessToken`, `refreshToken`, foydalanuvchi ma'lumotlari

---

### Kirish
```
POST /auth/login
```
```json
{
  "username": "amirxon",
  "password": "Test@123"
}
```
**Javob:** `accessToken` (3 soat), `refreshToken` (7 kun)

> ⚠️ Rate limit: 15 daqiqada 10 ta so'rov

---

### Tokenni yangilash
```
POST /auth/refresh
Authorization: Bearer <refreshToken>
```

---

### Chiqish
```
POST /auth/logout
Authorization: Bearer <accessToken>
```

---

### Mening ma'lumotlarim
```
GET /auth/me
Authorization: Bearer <accessToken>
```

---

## 2. Profil

Barcha profil endpointlari uchun `Authorization: Bearer <accessToken>` kerak.

### Profilni ko'rish
```
GET /profile/me
```

---

### Profilni yangilash
```
PATCH /profile/me
```
```json
{
  "firstName": "Amirxon",
  "lastName": "Murodov",
  "age": 20,
  "phone": "+998991234567",
  "gender": "male"
}
```

---

### Parolni o'zgartirish
```
PATCH /profile/me/password
```
```json
{
  "oldPassword": "Test@123",
  "newPassword": "NewPass@456"
}
```

---

### Avatar yuklash
```
POST /profile/me/avatar
Content-Type: multipart/form-data
```
| Maydon | Tur | Izoh |
|--------|-----|------|
| `avatar` | fayl | JPG/PNG, max 5MB |

---

### Avatarni o'chirish
```
DELETE /profile/me/avatar
```

---

### Test tarixi
```
GET /profile/me/test-history?page=1&limit=10
```

---

### Sertifikatlar
```
GET /profile/me/certificates
```

---

## 3. Kurslar

### Barcha nashr etilgan kurslarni ko'rish (ochiq)
```
GET /courses?page=1&limit=10&search=Scratch&categoryId=1
```

---

### Bitta kursni ko'rish (ochiq)
```
GET /courses/:id
```

---

### Kategoriyalar ro'yxati (ochiq)
```
GET /courses/categories
```

---

### Yangi kategoriya yaratish `[SUPER_ADMIN]`
```
POST /courses/categories
Authorization: Bearer <accessToken>
```
```json
{
  "name": "Dasturlash"
}
```

---

### Yangi kurs yaratish `[SUPER_ADMIN, MENTOR]`
```
POST /courses
Authorization: Bearer <accessToken>
```
```json
{
  "title": "Scratch dasturlash",
  "description": "Bolalar uchun vizual dasturlash",
  "price": 0,
  "categoryId": 1
}
```

---

### Kursni yangilash `[SUPER_ADMIN, MENTOR]`
```
PATCH /courses/:id
Authorization: Bearer <accessToken>
```
```json
{
  "title": "Yangi nom",
  "price": 50000
}
```

---

### Kursni nashr etish `[SUPER_ADMIN]`
```
PATCH /courses/:id/publish
Authorization: Bearer <accessToken>
```

---

### Kursni nashrdan chiqarish `[SUPER_ADMIN]`
```
PATCH /courses/:id/unpublish
Authorization: Bearer <accessToken>
```

---

### Kursni o'chirish `[SUPER_ADMIN, MENTOR]`
```
DELETE /courses/:id
Authorization: Bearer <accessToken>
```

---

### Kursga baho berish `[Auth]`
```
POST /courses/:id/reviews
Authorization: Bearer <accessToken>
```
```json
{
  "rating": 4.5,
  "comment": "Juda yaxshi kurs!"
}
```

---

### Kurs sharhlarini ko'rish (ochiq)
```
GET /courses/:id/reviews
```

---

### Barcha kurslar (nashr etilmaganlar ham) `[SUPER_ADMIN, MENTOR]`
```
GET /courses/admin/all?page=1&limit=10&search=Scratch
Authorization: Bearer <accessToken>
```

---

## 4. Darslar

### Kursning barcha darslari (ochiq)
```
GET /lessons/course/:courseId
```

---

### Bitta darsni ko'rish (ochiq)
```
GET /lessons/:id
```

---

### Yangi dars yaratish `[SUPER_ADMIN, MENTOR]`
```
POST /lessons
Authorization: Bearer <accessToken>
```
```json
{
  "title": "1-dars: Kirish",
  "description": "Scratch muhiti bilan tanishuv",
  "courseId": 1,
  "order": 1
}
```

---

### Darsga video yuklash `[SUPER_ADMIN, MENTOR]`
```
POST /lessons/:id/video
Content-Type: multipart/form-data
Authorization: Bearer <accessToken>
```
| Maydon | Tur | Izoh |
|--------|-----|------|
| `video` | fayl | MP4 va boshqa video formatlar, max 500MB |

---

### Videoni stream ko'rish `[Auth]`
```
GET /lessons/:id/stream
Authorization: Bearer <accessToken>
```
> Range header qo'llab-quvvatlanadi (video player avtomatik ishlatadi)

---

### Darsni yangilash `[SUPER_ADMIN, MENTOR]`
```
PATCH /lessons/:id
Authorization: Bearer <accessToken>
```
```json
{
  "title": "Yangilangan nom",
  "order": 2
}
```

---

### Darsni o'chirish `[SUPER_ADMIN, MENTOR]`
```
DELETE /lessons/:id
Authorization: Bearer <accessToken>
```

---

### Darsni ko'rilgan deb belgilash `[Auth]`
```
POST /lessons/:id/progress
Authorization: Bearer <accessToken>
```

---

### Kurs progressini ko'rish `[Auth]`
```
GET /lessons/course/:courseId/progress
Authorization: Bearer <accessToken>
```
**Javob:**
```json
{
  "total": 10,
  "watched": 4,
  "percentage": 40
}
```

---

## 5. Testlar

### Kurs testlari ro'yxati (ochiq)
```
GET /tests/course/:courseId
```

---

### Test savollarini olish (to'g'ri javobsiz, ochiq)
```
GET /tests/:id
```

---

### Test savollarini to'g'ri javoblar bilan olish `[SUPER_ADMIN, MENTOR]`
```
GET /tests/:id/with-answers
Authorization: Bearer <accessToken>
```

---

### Yangi test yaratish `[SUPER_ADMIN, MENTOR]`
```
POST /tests
Authorization: Bearer <accessToken>
```
```json
{
  "title": "O'zgaruvchilar testi",
  "courseId": 1,
  "lessonId": 2,
  "questions": [
    {
      "text": "O'zgaruvchi nima vazifani bajaradi?",
      "type": "multiple_choice",
      "options": ["Ma'lumot saqlash", "Dastur ishlatish", "Xotira tozalash", "Chiqish"],
      "correctAnswer": "Ma'lumot saqlash",
      "order": 1
    },
    {
      "text": "Python da list nima?",
      "type": "open_ended",
      "order": 2
    }
  ]
}
```
> `type` qiymatlari: `multiple_choice`, `open_ended`, `code`  
> `lessonId` ixtiyoriy — kurs darajasida test bo'lsa qoldiriladi

---

### Testni topshirish `[Auth]`
```
POST /tests/:id/submit
Authorization: Bearer <accessToken>
```
```json
{
  "answers": [
    {
      "questionId": 1,
      "answer": "Ma'lumot saqlash",
      "timeTaken": 8
    },
    {
      "questionId": 2,
      "answer": "List — bir nechta elementni saqlash uchun ishlatiladigan ma'lumot turi",
      "timeTaken": 15
    }
  ],
  "timeTaken": 312
}
```
**Javob:** ball, foiz, AI tahlili, combo

---

### Test urinishi tafsilotlari `[Auth]`
```
GET /tests/attempts/:attemptId
Authorization: Bearer <accessToken>
```

---

## 6. AI

### AI bilan avtomatik test yaratish `[SUPER_ADMIN, MENTOR]`
```
POST /ai/generate-test
Authorization: Bearer <accessToken>
```
```json
{
  "topic": "Python o'zgaruvchilar",
  "courseId": 1,
  "count": 10,
  "type": "mixed"
}
```
> `type` qiymatlari: `multiple_choice`, `open_ended`, `mixed`

---

### Matnli javobni AI baholash `[Auth]`
```
POST /ai/evaluate/text
Authorization: Bearer <accessToken>
```
```json
{
  "question": "Python va C da o'zgaruvchilarning farqini tushuntiring",
  "answer": "Python da tip e'lon qilinmaydi, C da qilinadi"
}
```
**Javob:** `score` (0.0–10.0)

---

### Kod javobni AI baholash `[Auth]`
```
POST /ai/evaluate/code
Authorization: Bearer <accessToken>
```
```json
{
  "question": "Fibonacci ketma-ketligini yozing",
  "code": "def fib(n): return n if n<=1 else fib(n-1)+fib(n-2)",
  "language": "python"
}
```
**Javob:** `score` (0.0–10.0)

---

### Rasm asosida AI baholash `[Auth]`
```
POST /ai/evaluate/image
Content-Type: multipart/form-data
Authorization: Bearer <accessToken>
```
| Maydon | Tur | Izoh |
|--------|-----|------|
| `image` | fayl | JPG/PNG, max 10MB |
| `question` | matn | Savol matni |

---

## 7. Admin

Barcha admin endpointlari uchun `Authorization: Bearer <accessToken>` kerak.

### Foydalanuvchilar ro'yxati `[SUPER_ADMIN, MENTOR]`
```
GET /admin/users?page=1&limit=20&role=STUDENT&search=amir&branchId=uuid
```

---

### Bitta foydalanuvchini ko'rish `[SUPER_ADMIN, MENTOR]`
```
GET /admin/users/:id
```

---

### Foydalanuvchini faollashtirish/bloklash `[SUPER_ADMIN]`
```
PATCH /admin/users/:id/toggle-active
```

---

### Foydalanuvchi parolini tiklash `[SUPER_ADMIN]`
```
PATCH /admin/users/:id/reset-password
```
```json
{
  "newPassword": "NewPass@456"
}
```

---

### Foydalanuvchi rolini o'zgartirish `[SUPER_ADMIN]`
```
PATCH /admin/users/:id/role
```
```json
{
  "role": "MENTOR"
}
```
> `role` qiymatlari: `STUDENT`, `MENTOR`, `SUPER_ADMIN`

---

### Statistika `[SUPER_ADMIN]`
```
GET /admin/stats
```

---

### Filiallar ro'yxati `[SUPER_ADMIN, MENTOR]`
```
GET /admin/branches
```

---

### Bitta filialni ko'rish `[SUPER_ADMIN, MENTOR]`
```
GET /admin/branches/:id
```

---

### Yangi filial yaratish `[SUPER_ADMIN]`
```
POST /admin/branches
```
```json
{
  "name": "Nukus filiali",
  "address": "Nukus sh., Berdaq ko'chasi 5"
}
```

---

### Filialni yangilash `[SUPER_ADMIN]`
```
PATCH /admin/branches/:id
```
```json
{
  "name": "Yangi nom",
  "address": "Yangi manzil"
}
```

---

### Filialni o'chirish `[SUPER_ADMIN]`
```
DELETE /admin/branches/:id
```
> ⚠️ Filialni faqat unga foydalanuvchi biriktirilmagan bo'lsa o'chirish mumkin

---

## Kurs yaratishdan testgacha — to'liq jarayon

```
1. Kategoriya yaratish:
   POST /courses/categories  { "name": "Dasturlash" }

2. Kurs yaratish:
   POST /courses  { "title": "...", "categoryId": 1 }

3. Dars yaratish:
   POST /lessons  { "title": "...", "courseId": 1, "order": 1 }

4. Videoni yuklash:
   POST /lessons/:id/video  (multipart, video fayl)

5. Test yaratish (qo'lda):
   POST /tests  { "title": "...", "courseId": 1, "questions": [...] }

   — yoki AI bilan —

   POST /ai/generate-test  { "topic": "...", "courseId": 1, "count": 10 }

6. Kursni nashr etish:
   PATCH /courses/:id/publish
```
