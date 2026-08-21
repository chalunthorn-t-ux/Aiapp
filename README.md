# นับสินค้าอัตโนมัติ (AI Product Counter)

เว็บแอปสำหรับมือถือ: ถ่ายรูปสินค้า แล้วให้ OpenAI Vision ช่วยนับว่ามีสินค้าอะไรบ้างและกี่ชิ้น
บันทึกประวัติการถ่ายแต่ละครั้งไว้ใน localStorage ของเบราว์เซอร์

## เริ่มต้นใช้งาน

1. ติดตั้งแพ็กเกจ

   ```bash
   npm install
   ```

2. ตั้งค่า API key

   ```bash
   cp .env.example .env
   ```

   แล้วแก้ไข `.env` ใส่ `OPENAI_API_KEY` ของคุณ (API key จะถูกใช้งานที่ฝั่งเซิร์ฟเวอร์เท่านั้น ไม่ถูกส่งไปยังเบราว์เซอร์)

3. รันเซิร์ฟเวอร์

   ```bash
   npm start
   ```

4. เปิดที่ `http://localhost:3000` บนคอมพิวเตอร์เพื่อทดสอบ

## ทดสอบบนมือถือจริง (ในวง LAN เดียวกัน)

1. หา IP ของคอมพิวเตอร์ที่รันเซิร์ฟเวอร์ (เช่น `192.168.1.20`)
2. ให้มือถือเชื่อม Wi-Fi วงเดียวกับคอมพิวเตอร์
3. เปิดเบราว์เซอร์บนมือถือไปที่ `http://<IP คอมพิวเตอร์>:3000`
4. แตะปุ่มถ่ายรูปเพื่อเปิดกล้อง ระบบจะย่อรูปให้เล็กลงก่อนส่งวิเคราะห์เพื่อความเร็วและประหยัดค่าใช้จ่าย API

## Deploy บน Vercel

โปรเจกต์นี้รองรับ Vercel แบบ zero-config อยู่แล้ว (ไม่ต้องมี `vercel.json`):

1. Push โค้ดขึ้น GitHub แล้วนำ repo ไป Import ที่ [vercel.com/new](https://vercel.com/new)
2. ที่หน้า Project Settings → **Environment Variables** ใส่:
   - `OPENAI_API_KEY` = API key ของคุณ
   - `OPENAI_MODEL` = `gpt-4o-mini` (ถ้าไม่ตั้งจะใช้ค่านี้เป็นค่าเริ่มต้นอยู่แล้ว)
3. Deploy — Vercel จะสร้าง serverless function จากไฟล์ใน `api/analyze.js` โดยอัตโนมัติ และ serve เนื้อหาในโฟลเดอร์ `public/` เป็นหน้าเว็บหลัก
4. ถ้าเจอ "Cannot GET /" แปลว่า deploy ก่อนหน้านี้ไม่มีโฟลเดอร์ `api/` หรือยังไม่ได้ตั้งค่า Environment Variables — redeploy อีกครั้งหลังตั้งค่าแล้ว

## โครงสร้างโปรเจกต์

- `server.js` — Express server สำหรับรันในเครื่อง (`npm start`) endpoint `/api/analyze` เรียก OpenAI Vision
- `api/analyze.js` — เวอร์ชัน serverless function ของ endpoint เดียวกัน สำหรับ deploy บน Vercel
- `lib/analyzeImage.js` — โค้ดเรียก OpenAI Vision ที่ใช้ร่วมกันทั้งสองเวอร์ชันข้างบน
- `public/` — หน้าเว็บแอป (HTML/CSS/JS ล้วน ไม่มี build step)
- `.env` — เก็บ `OPENAI_API_KEY`, `OPENAI_MODEL`, `PORT` สำหรับรันในเครื่อง (ไม่ถูก commit ขึ้น git)

## หมายเหตุ

- ประวัติการถ่ายรูปเก็บใน `localStorage` ของเบราว์เซอร์นั้น ๆ เท่านั้น (ไม่ sync ข้ามอุปกรณ์ ไม่ขึ้นเซิร์ฟเวอร์)
- ล้างประวัติทั้งหมด หรือลบรายการเดียวได้จากหน้า "ประวัติ"
