require('dotenv').config();
const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

if (!OPENAI_API_KEY) {
  console.warn('[warn] OPENAI_API_KEY is not set. Copy .env.example to .env and add your key.');
}

app.use(express.json({ limit: '15mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      description: 'สินค้าแต่ละชนิดที่พบในรูป',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'ชื่อสินค้า เป็นภาษาไทย สั้นและเข้าใจง่าย' },
          count: { type: 'integer', description: 'จำนวนชิ้นของสินค้าชนิดนี้ที่นับได้ในรูป' },
        },
        required: ['name', 'count'],
        additionalProperties: false,
      },
    },
    total_items: { type: 'integer', description: 'จำนวนสินค้ารวมทุกชนิดในรูป (ชิ้น)' },
    note: { type: 'string', description: 'หมายเหตุ เช่น มองไม่ชัด ซ้อนกัน หรือไม่แน่ใจ ถ้าไม่มีให้ส่งสตริงว่าง' },
  },
  required: ['items', 'total_items', 'note'],
  additionalProperties: false,
};

app.post('/api/analyze', async (req, res) => {
  if (!OPENAI_API_KEY) {
    return res.status(500).json({ error: 'ยังไม่ได้ตั้งค่า OPENAI_API_KEY บนเซิร์ฟเวอร์' });
  }

  const { image } = req.body;
  if (!image || typeof image !== 'string' || !image.startsWith('data:image/')) {
    return res.status(400).json({ error: 'ไม่พบรูปภาพที่ถูกต้อง' });
  }

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: OPENAI_MODEL,
        messages: [
          {
            role: 'system',
            content:
              'คุณเป็นผู้ช่วยตรวจนับสินค้าจากรูปภาพสำหรับหน้าร้านและคลังสินค้า ให้ตรวจดูรูปภาพอย่างละเอียดถี่ถ้วน ระบุสินค้าทุกชนิดที่มองเห็นได้ พร้อมนับจำนวนชิ้นของสินค้าแต่ละชนิดให้ถูกต้องที่สุด ตอบชื่อสินค้าเป็นภาษาไทย กระชับ เข้าใจง่าย และตอบกลับเป็น JSON ตาม schema ที่กำหนดเท่านั้น',
          },
          {
            role: 'user',
            content: [
              { type: 'text', text: 'ช่วยนับว่าในรูปนี้มีสินค้าอะไรบ้าง และแต่ละชนิดมีกี่ชิ้น' },
              { type: 'image_url', image_url: { url: image } },
            ],
          },
        ],
        response_format: {
          type: 'json_schema',
          json_schema: {
            name: 'product_count',
            strict: true,
            schema: RESPONSE_SCHEMA,
          },
        },
        max_tokens: 1000,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('OpenAI API error:', response.status, errText);
      return res.status(502).json({ error: 'เรียก OpenAI API ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง' });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      return res.status(502).json({ error: 'ไม่ได้รับผลลัพธ์จาก OpenAI' });
    }

    const parsed = JSON.parse(content);
    return res.json(parsed);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'เกิดข้อผิดพลาดบนเซิร์ฟเวอร์' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
