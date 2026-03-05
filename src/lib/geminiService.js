// src/lib/geminiService.js
// OpenRouter AI Service (Vision + Text)

const API_KEY = import.meta.env.VITE_OPENROUTER_API_KEY;
const BASE_URL = "https://openrouter.ai/api/v1/chat/completions";

/* =====================================================
   GENERIC AI REQUEST
===================================================== */

async function callAI(messages) {
  try {
    const response = await fetch(BASE_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${API_KEY}`,
        "HTTP-Referer": window.location.origin,
        "X-Title": "AgriTrust360"
      },
      body: JSON.stringify({
        model: "openai/gpt-4o-mini", // ✅ Valid OpenRouter model
        messages: messages,
        max_tokens: 800
      })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("OpenRouter API Error:", data);
      throw new Error(data?.error?.message || "AI request failed");
    }

    return data.choices[0].message.content;

  } catch (error) {
    console.error("AI Error:", error);
    throw error;
  }
}

/* =====================================================
   IMAGE QUALITY GRADING (VISION FIXED + JSON SAFE)
===================================================== */

export async function gradeProduceImage(base64Image) {

  const messages = [
    {
      role: "user",
      content: [
        {
          type: "text",
          text: `
You are a STRICT agricultural quality inspector.

Carefully analyze this crop image.

Look for:
- Mold
- Rot
- Fungal growth
- Black spots
- White patches
- Damage
- Contamination

IMPORTANT RULE:
If ANY mold, fungal growth, or decay is visible,
the score MUST be below 50.

Do NOT assume freshness.
Be strict and realistic.

Return ONLY valid JSON.
Do NOT wrap in markdown.
Do NOT use backticks.

{
  "score": number (0-100),
  "freshness": "Low | Medium | High",
  "shelf_life": "Short | Moderate | Long",
  "defects": "Clear description or None"
}
`
        },
        {
          type: "image_url",
          image_url: `data:image/jpeg;base64,${base64Image}`
        }
      ]
    }
  ];

  const result = await callAI(messages);

  // ✅ CLEAN RESPONSE (removes ```json blocks if AI adds them)
  let cleaned = result.trim();

  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/```json/g, "");
    cleaned = cleaned.replace(/```/g, "");
    cleaned = cleaned.trim();
  }

  try {
    return JSON.parse(cleaned);
  } catch (err) {
    console.warn("AI returned invalid JSON:", cleaned);
    throw new Error("AI returned invalid format");
  }
}

/* =====================================================
   TEXT FEATURES (UNCHANGED)
===================================================== */

export async function predictCropPrice(crop, location) {
  return await callAI([
    {
      role: "user",
      content: `
Predict the price trend for ${crop} in ${location}.
Include:
- Expected price range
- Demand trend
- Best selling time
- Short reasoning
`
    }
  ]);
}

export async function forecastDemand(crop, location) {
  return await callAI([
    {
      role: "user",
      content: `
Provide demand forecast for ${crop} in ${location}.
Include:
- Current demand level
- 1 month trend
- Risk factors
- Recommendation
`
    }
  ]);
}

export async function recommendBid(crop, currentPrice, quantity, location) {
  return await callAI([
    {
      role: "user",
      content: `
Crop: ${crop}
Current Price: ₹${currentPrice}
Quantity: ${quantity}
Location: ${location}

Suggest:
- Recommended bid price
- Profit margin estimate
- Risk level
- Short reasoning
`
    }
  ]);
}

export async function agriChat(message) {
  return await callAI([
    {
      role: "user",
      content: `
You are AgriTrust360 AI.

User question:
${message}

Provide practical agricultural advice.
`
    }
  ]);
}