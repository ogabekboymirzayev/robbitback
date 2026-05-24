# Robbit API Guide

> Base URL: `http://localhost:3000`  
> Swagger UI: `http://localhost:3000/api/docs`  
> Barcha so'rovlar `Content-Type: application/json`  
> Himoyalangan endpointlar uchun: `Authorization: Bearer <token>`

---

## O'rnatish va ishga tushirish

```bash
# 1. O'rnatish
npm install

# 2. .env faylini to'ldiring
cp .env.example .env

# 3. DB migrate
npx prisma db push

# 4. Seed (super admin + demo ma'lumotlar)
npm run seed

# 5. Server ishga tushirish
npm run start:dev
```

---

## Axios konfiguratsiya

```javascript
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:3000',
  headers: { 'Content-Type': 'application/json' },
});

// Token qo'shish interceptor
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
```

---

## 1. AUTH

### Ro'yxatdan o'tish
```javascript
// POST /auth/register
const response = await api.post('/auth/register', {
  firstName: 'Amirxon',
  lastName: 'Murodov',
  email: 'user@robbit.uz',
  password: 'Password@123',
});
// Response: { user: {...}, access_token: "eyJ..." }
const { access_token } = response.data;
localStorage.setItem('token', access_token);
```

### Tizimga kirish
```javascript
// POST /auth/login
const response = await api.post('/auth/login', {
  email: 'user@robbit.uz',
  password: 'Password@123',
});
// Response: { user: {...}, access_token: "eyJ..." }
```

---

## 2. COURSES

### Barcha kurslar (pagination + filter)
```javascript
// GET /courses?page=1&limit=10&categoryId=1&search=Scratch
const response = await api.get('/courses', {
  params: { page: 1, limit: 10, categoryId: 1, search: 'Scratch' },
});
// Response: { data: [...], total: 50, page: 1, limit: 10, totalPages: 5 }
```

### Bitta kurs
```javascript
// GET /courses/:id
const response = await api.get('/courses/1');
// Response: { id, title, lessons: [...], reviews: [...], ... }
```

### Kategoriyalar
```javascript
// GET /courses/categories
const response = await api.get('/courses/categories');
// Response: [{ id, name, _count: { courses: 5 } }]
```

### Kurs yaratish (mentor/admin)
```javascript
// POST /courses  [Bearer required, role: mentor | super_admin]
const response = await api.post('/courses', {
  title: 'Python dasturlash',
  description: 'Boshlang\'ich Python kursi',
  price: 0,
  categoryId: 2,
});
```

### Kursni yangilash (mentor/admin)
```javascript
// PATCH /courses/:id  [Bearer required]
const response = await api.patch('/courses/1', {
  title: 'Python dasturlash (yangilangan)',
  price: 50000,
});
```

### Nashr etish / Nashrdan chiqarish (super_admin)
```javascript
// PATCH /courses/:id/publish   [Bearer required, role: super_admin]
await api.patch('/courses/1/publish');

// PATCH /courses/:id/unpublish
await api.patch('/courses/1/unpublish');
```

### Kursni o'chirish (mentor/admin)
```javascript
// DELETE /courses/:id  [Bearer required]
await api.delete('/courses/1');
```

### Sharh qoldirish (auth)
```javascript
// POST /courses/:id/reviews  [Bearer required]
const response = await api.post('/courses/1/reviews', {
  rating: 9.5,
  comment: 'Juda yaxshi kurs, tavsiya qilaman!',
});
```

### Kategoriya yaratish (super_admin)
```javascript
// POST /courses/categories  [Bearer required, role: super_admin]
const response = await api.post('/courses/categories', {
  name: 'Robototexnika',
});
```

---

## 3. LESSONS

### Kurs darslari
```javascript
// GET /lessons/course/:courseId
const response = await api.get('/lessons/course/1');
// Response: [{ id, title, videoUrl, order, duration, ... }]
```

### Bitta dars
```javascript
// GET /lessons/:id
const response = await api.get('/lessons/1');
```

### Video stream (Range header bilan)
```javascript
// GET /lessons/:id/stream  [Bearer required]
// HTML5 video uchun:
const videoUrl = `http://localhost:3000/lessons/1/stream`;
// <video src={videoUrl} controls /> — brauzer Range headerini o'zi yuboradi

// Yoki manual Range so'rov:
const response = await api.get('/lessons/1/stream', {
  headers: {
    Authorization: `Bearer ${token}`,
    Range: 'bytes=0-1048575', // 1MB chunk
  },
  responseType: 'blob',
});
```

### Yangi dars yaratish (mentor/admin)
```javascript
// POST /lessons  [Bearer required, role: mentor | super_admin]
const response = await api.post('/lessons', {
  title: '1-dars: Kirish',
  description: 'Scratch bilan tanishamiz',
  courseId: 1,
  order: 1,
});
```

### Video yuklash (mentor/admin)
```javascript
// POST /lessons/:id/video  [Bearer required, multipart/form-data]
const formData = new FormData();
formData.append('video', videoFile); // File object

const response = await api.post('/lessons/1/video', formData, {
  headers: { 'Content-Type': 'multipart/form-data' },
  onUploadProgress: (e) => {
    const percent = Math.round((e.loaded * 100) / e.total);
    console.log(`Yuklash: ${percent}%`);
  },
});
```

### Darsni ko'rilgan deb belgilash (auth)
```javascript
// POST /lessons/:id/progress  [Bearer required]
await api.post('/lessons/1/progress');
// Response: { id, userId, lessonId, watched: true, watchedAt: "..." }
```

### Kurs progressi (auth)
```javascript
// GET /lessons/course/:courseId/progress  [Bearer required]
const response = await api.get('/lessons/course/1/progress');
// Response: { total: 12, watched: 8, percentage: 67 }
```

### Darsni yangilash (mentor/admin)
```javascript
// PATCH /lessons/:id  [Bearer required]
await api.patch('/lessons/1', { title: 'Yangi nom', order: 2 });
```

### Darsni o'chirish (mentor/admin)
```javascript
// DELETE /lessons/:id  [Bearer required]
await api.delete('/lessons/1');
```

---

## 4. TESTS

### Kurs testlari ro'yxati
```javascript
// GET /tests/course/:courseId
const response = await api.get('/tests/course/1');
// Response: [{ id, title, _count: { questions: 10 } }]
```

### Test savollarini olish (javovsiz)
```javascript
// GET /tests/:id
const response = await api.get('/tests/1');
// Response: { id, title, questions: [{ id, text, type, options, order }] }
// correctAnswer QAYTMAYDI - faqat topshirish paytida tekshiriladi
```

### Testni topshirish — avtomatik baholash + AI tahlil
```javascript
// POST /tests/:id/submit  [Bearer required]
const response = await api.post('/tests/1/submit', {
  answers: [
    { questionId: 1, answer: "Ma'lumotlarni saqlash", timeTaken: 3 },
    { questionId: 2, answer: "Python kodi misoli...", timeTaken: 45 },
    { questionId: 3, answer: "Ikki xil", timeTaken: 12 },
  ],
  timeTaken: 312, // umumiy vaqt (sekund)
});
// Response:
// {
//   attemptId: 5,
//   score: 9,
//   total: 12,
//   percentage: 75.0,
//   combo: 5,
//   aiAnalysis: "Natijangiz ancha qoniqarli...",
//   answers: [{ questionId, isCorrect, aiScore, ... }]
// }
```

### Test urinishi tafsilotlari (auth)
```javascript
// GET /tests/attempts/:attemptId  [Bearer required]
const response = await api.get('/tests/attempts/5');
```

### Test yaratish (mentor/admin)
```javascript
// POST /tests  [Bearer required, role: mentor | super_admin]
const response = await api.post('/tests', {
  title: "O'zgaruvchilar testi",
  courseId: 1,
  lessonId: 3,
  questions: [
    {
      text: "O'zgaruvchi nima vazifani bajaradi?",
      type: 'multiple_choice',
      options: ["Ma'lumot saqlash", "Dastur ishlatish", "Xotira tozalash", "Kod yozish"],
      correctAnswer: "Ma'lumot saqlash",
      order: 1,
    },
    {
      text: 'Python va C da o\'zgaruvchilarni farqini tushuntiring',
      type: 'open_ended',
      order: 2,
    },
  ],
});
```

### To'g'ri javoblar bilan test (admin/mentor)
```javascript
// GET /tests/:id/with-answers  [Bearer required, role: mentor | super_admin]
const response = await api.get('/tests/1/with-answers');
```

---

## 5. AI

### GPT-4o bilan avtomatik test yaratish (mentor/admin)
```javascript
// POST /ai/generate-test  [Bearer required, role: mentor | super_admin]
const response = await api.post('/ai/generate-test', {
  topic: "Python o'zgaruvchilar",
  courseId: 1,
  count: 10,
  type: 'mixed', // 'multiple_choice' | 'open_ended' | 'mixed'
});
// Response: { id, title, questions: [...] } — DB ga saqlanadi
```

### Matnli javobni AI baholash (0.0 - 10.0)
```javascript
// POST /ai/evaluate/text  [Bearer required]
const response = await api.post('/ai/evaluate/text', {
  question: "Python va C da o'zgaruvchilarning farqini tushuntiring",
  answer: "Python da type e'lon qilinmaydi, C da e'lon qilinadi",
});
// Response: { score: 7.5, feedback: "Asosiy farq to'g'ri aytilgan, lekin..." }
```

### Kod javobni AI baholash (0.0 - 10.0)
```javascript
// POST /ai/evaluate/code  [Bearer required]
const response = await api.post('/ai/evaluate/code', {
  question: 'Fibonacci ketma-ketligini yozing',
  code: 'def fib(n): return n if n<=1 else fib(n-1)+fib(n-2)',
  language: 'python',
});
// Response: { score: 8.0, feedback: "Rekursiv yondashuv to'g'ri..." }
```

### Rasm asosida AI baholash (0.0 - 10.0)
```javascript
// POST /ai/evaluate/image  [Bearer required, multipart/form-data]
const formData = new FormData();
formData.append('image', imageFile);
formData.append('question', 'Quyidagi sxemani izohlang');

const response = await api.post('/ai/evaluate/image', formData, {
  headers: { 'Content-Type': 'multipart/form-data' },
});
// Response: { score: 6.5, feedback: "Sxema asosiy elementlarni o'z ichiga olgan..." }
```

---

## 6. PROFILE

### Mening profilim
```javascript
// GET /profile/me  [Bearer required]
const response = await api.get('/profile/me');
// Response: { id, firstName, lastName, email, age, avatar, role, _count: {...} }
```

### Profilni yangilash
```javascript
// PATCH /profile/me  [Bearer required]
await api.patch('/profile/me', {
  firstName: 'Amirxon',
  age: 25,
  phone: '+998 99 906 33 10',
  branch: 'Chimboy',
  gender: 'male',
});
```

### Parolni o'zgartirish
```javascript
// PATCH /profile/me/password  [Bearer required]
await api.patch('/profile/me/password', {
  oldPassword: 'OldPass@123',
  newPassword: 'NewPass@456',
});
```

### Avatar yuklash
```javascript
// POST /profile/me/avatar  [Bearer required, multipart/form-data]
const formData = new FormData();
formData.append('avatar', imageFile); // max 5MB, JPG/PNG

await api.post('/profile/me/avatar', formData, {
  headers: { 'Content-Type': 'multipart/form-data' },
});
// Response: { id, avatar: "uploads/avatars/uuid.jpg" }
// URL: http://localhost:3000/uploads/avatars/uuid.jpg
```

### Avatarni o'chirish
```javascript
// DELETE /profile/me/avatar  [Bearer required]
await api.delete('/profile/me/avatar');
```

### Test tarixi
```javascript
// GET /profile/me/test-history?page=1&limit=10  [Bearer required]
const response = await api.get('/profile/me/test-history', {
  params: { page: 1, limit: 10 },
});
// Response: { data: [{ id, percentage, completedAt, test: { title, course } }], total, ... }
```

### Sertifikatlar
```javascript
// GET /profile/me/certificates  [Bearer required]
const response = await api.get('/profile/me/certificates');
```

### Barcha foydalanuvchilar (super_admin)
```javascript
// GET /profile/users?page=1&limit=20&search=Amirxon  [Bearer required, role: super_admin]
const response = await api.get('/profile/users', {
  params: { page: 1, limit: 20, search: 'Amirxon' },
});
```

### Foydalanuvchi rolini o'zgartirish (super_admin)
```javascript
// PATCH /profile/users/:id/role  [Bearer required, role: super_admin]
await api.patch('/profile/users/5/role', {
  role: 'mentor', // 'student' | 'mentor' | 'super_admin'
});
```

---

## Rollar va ruxsatlar jadvali

| Endpoint                        | student | mentor | super_admin |
|---------------------------------|---------|--------|-------------|
| GET /courses                    | ✅      | ✅     | ✅          |
| POST /courses                   | ❌      | ✅     | ✅          |
| PATCH /courses/:id/publish      | ❌      | ❌     | ✅          |
| POST /lessons                   | ❌      | ✅     | ✅          |
| POST /lessons/:id/video         | ❌      | ✅     | ✅          |
| GET /lessons/:id/stream         | ✅      | ✅     | ✅          |
| POST /tests/:id/submit          | ✅      | ✅     | ✅          |
| POST /tests                     | ❌      | ✅     | ✅          |
| POST /ai/generate-test          | ❌      | ✅     | ✅          |
| POST /ai/evaluate/*             | ✅      | ✅     | ✅          |
| GET /profile/me                 | ✅      | ✅     | ✅          |
| GET /profile/users              | ❌      | ❌     | ✅          |
| PATCH /profile/users/:id/role   | ❌      | ❌     | ✅          |

---

## Xato kodlari

| Kod | Ma'no                                      |
|-----|---------------------------------------------|
| 400 | So'rov noto'g'ri (validation xatosi)        |
| 401 | Token yo'q yoki yaroqsiz                    |
| 403 | Ruxsat yo'q (rol yetarli emas)              |
| 404 | Resurs topilmadi                            |
| 409 | Conflict (email allaqachon mavjud va h.k.)  |
| 500 | Server xatosi (AI xatosi va h.k.)           |

---

## Statik fayllar

```
Avatar URL    : http://localhost:3000/uploads/avatars/<filename>
Video URL     : http://localhost:3000/uploads/videos/<filename>
Video Stream  : http://localhost:3000/lessons/:id/stream  (Auth + Range header)
```
