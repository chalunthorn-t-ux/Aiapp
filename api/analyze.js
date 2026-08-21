const { analyzeImage, AnalyzeError } = require('../lib/analyzeImage');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const result = await analyzeImage(req.body && req.body.image);
    res.status(200).json(result);
  } catch (err) {
    if (err instanceof AnalyzeError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    console.error(err);
    res.status(500).json({ error: 'เกิดข้อผิดพลาดบนเซิร์ฟเวอร์' });
  }
};
