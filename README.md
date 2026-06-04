# StoryVerse AI

เว็บ AI roleplay สร้างจักรวาล ตัวละคร และ NPC แล้วคุยดำเนินเรื่อง (สไตล์ Khui AI)

## รัน
```bash
cd storyverse
npm install
npm run dev
# เปิด http://localhost:3000
```

ตอนนี้ใช้ **Mock model** (ตอบจำลอง) ยังไม่ต้องมี API key

## โครงสร้าง
```
app/
  page.tsx              หน้าแชทหลัก
  layout.tsx, globals.css
  api/chat/route.ts     API streaming (POST)
components/
  Chat.tsx              UI แชท + streaming client
lib/
  data.ts               seed จักรวาล/ตัวละคร/NPC (ภายหลังย้ายไป DB)
  prompt.ts             ประกอบ system prompt จากจักรวาล+ตัวละคร+ความจำ
  llm/adapter.ts        LLM Adapter (สลับโมเดลได้) — มี MockAdapter + โครง ClaudeAdapter
```

## ต่อโมเดลจริง — Gemini (ติดตั้งแล้ว ✓)
1. คัดลอก `.env.example` เป็น `.env.local`
2. ขอ API key ที่ https://aistudio.google.com/apikey แล้วใส่ใน `GEMINI_API_KEY`
3. ค่าเริ่มต้น `LLM_PROVIDER=gemini`, `GEMINI_MODEL=gemini-2.5-pro`
4. `npm run dev` — แชทจะใช้ Gemini จริงทันที

สลับโมเดลอื่นได้ด้วยการเพิ่มคลาสที่ implement `LLMAdapter` (มีโครง ClaudeAdapter คอมเมนต์ไว้)

## หน้าเว็บ
- `/` — รายการจักรวาล + สร้างจักรวาลใหม่
- `/chat?world=ID` — หน้าแชทดำเนินเรื่อง (Gemini)
- `/manage?world=ID` — สร้าง/แก้ไข/ลบ จักรวาลและตัวละคร/NPC

ข้อมูลบันทึกถาวรที่ `data/db.json` (เพาะ seed อัตโนมัติครั้งแรก)

## ถัดไป
- Phase 3: Auth (ผู้ใช้หลายคน) + ย้าย JSON → PostgreSQL
- Phase 5: Memory service (สรุป + pgvector) เพื่อจำเรื่องยาว
- เปิด billing เพื่อใช้ `gemini-2.5-pro` (ตอนนี้ free tier ใช้ `gemini-2.5-flash`)
