export default async function handler(req, res) {
  // 상태 확인용: 키 설정 여부만 응답 (키 값은 노출하지 않음)
  if (req.method === 'GET') {
    return res.status(200).json({
      success: true,
      configured: Boolean(process.env.ARCE_API_KEY),
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'GET 또는 POST 요청만 허용됩니다.' });
  }

  const { prompt } = req.body || {};
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 4000) {
    return res.status(400).json({ success: false, error: '잘못된 요청입니다.' });
  }

  const apiKey = process.env.ARCE_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
  if (!apiKey) {
    return res.status(500).json({ success: false, error: '서버에 ARCE_API_KEY가 설정되지 않았습니다.' });
  }

  try {
    const upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );

    const data = await upstream.json();
    if (!upstream.ok) {
      return res.status(502).json({
        success: false,
        error: data?.error?.message || 'Gemini 응답 오류',
      });
    }

    const answer = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
    return res.status(200).json({ success: true, answer });
  } catch (err) {
    return res.status(500).json({ success: false, error: '서버 내부 오류: ' + err.message });
  }
}