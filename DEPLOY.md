# Deploy StoryVerse AI ขึ้น Vercel

แอปนี้เป็น Next.js เต็มรูปแบบ deploy บน Vercel ได้ตรงๆ มีจุดเดียวที่ต้องเตรียม: **ที่เก็บข้อมูล**
เพราะ Vercel เป็น serverless เขียนไฟล์ถาวรไม่ได้ จึงต้องใช้ **Upstash Redis** (ฟรี) แทนไฟล์ db.json

---

## ขั้นที่ 1 — สร้าง Upstash Redis (ฟรี)

1. สมัคร/ล็อกอินที่ https://upstash.com
2. กด **Create Database** → เลือก Redis → ตั้งชื่อ → เลือก region ใกล้ๆ (เช่น Singapore) → Create
3. ในหน้า database เลื่อนหา **REST API** แล้วคัดลอก 2 ค่า:
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`

## ขั้นที่ 2 — push โค้ดขึ้น GitHub

```bash
cd storyverse
git init
git add .
git commit -m "StoryVerse AI"
# สร้าง repo บน github แล้ว:
git remote add origin https://github.com/<user>/<repo>.git
git push -u origin main
```
> `.gitignore` กันไม่ให้ key (.env.local) และ data/db.json หลุดขึ้น repo แล้ว

## ขั้นที่ 3 — Import เข้า Vercel

1. ไปที่ https://vercel.com → **Add New → Project** → เลือก repo ที่เพิ่ง push
2. Framework จะถูกตรวจเป็น **Next.js** อัตโนมัติ (ไม่ต้องตั้ง build command เอง)
3. ก่อนกด Deploy ใส่ **Environment Variables** ให้ครบ:

| Key | Value |
|---|---|
| `LLM_PROVIDER` | `gemini` (หรือ `openrouter`) |
| `GEMINI_API_KEY` | key จาก Google AI Studio |
| `GEMINI_MODEL` | `gemini-2.5-flash-lite` |
| `OPENROUTER_API_KEY` | (ถ้าใช้ openrouter) |
| `OPENROUTER_MODEL` | `qwen/qwen3-next-80b-a3b-instruct:free` |
| `UPSTASH_REDIS_REST_URL` | จาก Upstash |
| `UPSTASH_REDIS_REST_TOKEN` | จาก Upstash |

4. กด **Deploy** รอสักครู่ → ได้ URL `https://<project>.vercel.app`

## หมายเหตุ
- ถ้า **ไม่ใส่** ค่า Upstash → แอปจะพยายามเขียนไฟล์และจะ error บน Vercel ดังนั้นบน Vercel ต้องใส่เสมอ
- ตอนรันในเครื่อง (`npm run dev`) ไม่ต้องใส่ Upstash ก็ได้ จะเก็บเป็นไฟล์ให้อัตโนมัติ
- เปลี่ยนโมเดล/ผู้ให้บริการภายหลัง: แก้ Environment Variables ใน Vercel แล้ว Redeploy (ไม่ต้องแก้โค้ด)
- ระวังเรื่องโควต้าโมเดลฟรี (Gemini/OpenRouter) — ถ้าใช้หนักแนะนำเปิด billing/เติมเครดิต
