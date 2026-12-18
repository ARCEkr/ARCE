
module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "POST 요청만 허용됩니다."
    });
  }

  const apiKey = process.env.ARCE_GEMINI_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: "ARCE AI 설정을 확인해 주세요."
    });
  }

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
      error: "요청 내용이 올바르지 않습니다."
    });
  }

  const systemText =
    typeof systemInstruction === "string"
      ? systemInstruction.slice(0, 10000)
      : "You are the AI engine of ARCE (Adaptive Reasoning & Cognitive Evaluation). Provide accurate, logical, structured and useful responses. Distinguish facts from assumptions.";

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
            parts: [{ text: systemText }]
          },
          contents: [
            {
              role: "user",
              parts: [{ text: prompt }]
            }
          ]
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      console.error("Gemini API error:", result);

      return res.status(502).json({
        error: "AI 응답을 가져오지 못했습니다."
      });
    }

    const answer = result.candidates?.[0]
      ?.content?.parts
      ?.map(part => part.text || "")
      .join("");

    if (!answer) {
      return res.status(502).json({
        error: "AI 응답이 비어 있습니다."
      });
    }

    return res.status(200).json({
      success: true,
      task: task || "general",
      answer
    });

  } catch (error) {
    console.error("ARCE AI error:", error);

    return res.status(500).json({
      error: "ARCE AI 서버 오류가 발생했습니다."
    });
  }
};
