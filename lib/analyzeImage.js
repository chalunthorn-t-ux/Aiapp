const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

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

class AnalyzeError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function analyzeImage(image) {
  const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
  if (!OPENAI_API_KEY) {
    throw new AnalyzeError(500, 'ยังไม่ได้ตั้งค่า OPENAI_API_KEY บนเซิร์ฟเวอร์');
  }
  if (!image || typeof image !== 'string' || !image.startsWith('data:image/')) {
    throw new AnalyzeError(400, 'ไม่พบรูปภาพที่ถูกต้อง');
  }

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
    throw new AnalyzeError(502, 'เรียก OpenAI API ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง');
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new AnalyzeError(502, 'ไม่ได้รับผลลัพธ์จาก OpenAI');
  }

  return JSON.parse(content);
}

module.exports = { analyzeImage, AnalyzeError };
