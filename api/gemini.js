
module.exports = async function handler(req, res) {
  // 1. 요청 방식 확인
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      error: "POST 요청만 허용됩니다."
    });
  }

  // 2. ARCE API 키 확인
  const apiKey = process.env.ARCE_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      success: false,
      error: "ARCE AI 설정이 필요합니다."
    });
  }

  // 3. 요청 데이터 확인
  const {
    prompt,
    systemInstruction,
    task
  } = req.body || {};

  if (
    typeof prompt !== "string" ||
    !prompt.trim() ||
    prompt.length > 20000
  ) {
    return res.status(400).json({
      success: false,
      error: "올바른 요청 내용이 필요합니다."
    });
  }

  if (
    systemInstruction !== undefined &&
    typeof systemInstruction !== "string"
  ) {
    return res.status(400).json({
      success: false,
      error: "시스템 지침 형식이 올바르지 않습니다."
    });
  }

  if (
    systemInstruction &&
    systemInstruction.length > 10000
  ) {
    return res.status(400).json({
      success: false,
      error: "시스템 지침이 너무 깁니다."
    });
  }

  // 4. ARCE 기본 AI 지침
  const defaultInstruction = `
You are the central AI engine of ARCE.

Full name:
Adaptive Reasoning & Cognitive Evaluation.

Your responsibilities include:
- Examination generation
- Examination scope analysis
- Answer evaluation and grading
- Logical reasoning assessment
- Strength and weakness analysis
- Personalized learning feedback
- Expected question generation
- Concept explanation
- Learning strategy assistance
- General academic assistance

Operating principles:
1. Prioritize accuracy and logical consistency.
2. Never fabricate facts or sources.
3. Distinguish facts, assumptions and inferences.
4. Explain evaluation criteria clearly.
5. Give actionable and practical feedback.
6. Follow the user's requested task and format.
7. Use Korean when the user communicates in Korean.

You are an AI engine serving the entire ARCE platform.
Do not limit your role to examination generation.
`;

  const instruction =
    systemInstruction || defaultInstruction;

  // 5. Gemini API 연결
  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },

        body: JSON.stringify({
          systemInstruction: {
            parts: [
              {
                text: instruction
              }
            ]
          },

          contents: [
            {
              role: "user",
              parts: [
                {
                  text: prompt
                }
              ]
            }
          ],

          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 8192
          }
        })
      }
    );

    const result = await response.json();

    // 6. Gemini 오류 처리
    if (!response.ok) {
      console.error(
        "Gemini API error:",
        result
      );

      return res.status(502).json({
        success: false,
        error: "Gemini 응답을 처리하지 못했습니다."
      });
    }

    // 7. AI 답변 추출
    const answer = result.candidates?.[0]
      ?.content?.parts
      ?.map(part => part.text || "")
      .join("");

    if (!answer) {
      return res.status(502).json({
        success: false,
        error: "AI 답변이 생성되지 않았습니다."
      });
    }

    // 8. ARCE에 결과 반환
    return res.status(200).json({
      success: true,
      task: task || "general",
      model: "gemini-3.8-flash",
      answer: answer
    });

  } catch (error) {
    console.error("ARCE AI server error:", error);

    return res.status(500).json({
      success: false,
      error: "ARCE AI 서버 오류가 발생했습니다."
    });
  }
};
