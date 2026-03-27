// src/lib/geminiService.js
// OpenRouter AI Service (Text + Vision)

import { supabase } from './supabase.js'

const API_KEY = import.meta.env.VITE_OPENROUTER_API_KEY
const BASE_URL = "https://openrouter.ai/api/v1/chat/completions"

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
        model: "openai/gpt-4o-mini",
        messages,
        max_tokens: 800
      })
    })

    const raw = await response.text()
    let data = null
    try {
      data = raw ? JSON.parse(raw) : null
    } catch {
      data = null
    }

    if (!response.ok) {
      console.error("OpenRouter Error:", data || raw)
      throw new Error(
        data?.error?.message ||
        `OpenRouter request failed (${response.status})`
      )
    }

    return data.choices?.[0]?.message?.content || "No response"

  } catch (error) {
    console.error("AI Error:", error)
    throw error
  }
}

/* =====================================================
   IMAGE QUALITY GRADING
===================================================== */

export async function gradeProduceImage(imageData) {
  const normalizedImageUrl = imageData?.startsWith?.("data:image/")
    ? imageData
    : `data:image/jpeg;base64,${imageData}`

  const messages = [
    {
      role: "user",
      content: [
        {
          type: "text",
          text: `
You are a STRICT agricultural quality inspector.

Analyze the crop image carefully.

Check for:
- Mold
- Rot
- Fungus
- Black spots
- Damage

Scoring guidance (be evidence-based, don't guess):
- 85-100: Fresh, clean, uniform color, no visible defects.
- 70-84: Minor cosmetic issues only (tiny spots/scars), still good quality.
- 50-69: Noticeable defects or uneven ripeness; sell quickly.
- 0-49: Clear spoilage/rot/mold/fungus OR severe damage.

Important:
- Only claim mold/fungus/rot if it is clearly visible.
- If the photo is blurry/low light, reduce confidence instead of over-penalizing the score.

Return ONLY JSON.

{
 "score": number (0-100),
 "freshness": "Low | Medium | High",
 "shelf_life": "Short | Moderate | Long",
 "defects": "Description or None"
}
`
        },
        {
          type: "image_url",
          image_url: {
            url: normalizedImageUrl
          }
        }
      ]
    }
  ]

  const result = await callAI(messages)

  let cleaned = result.trim()

  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/```json/g, "")
    cleaned = cleaned.replace(/```/g, "").trim()
  }

  try {
    return JSON.parse(cleaned)
  } catch {
    console.warn("Invalid JSON from AI:", cleaned)
    throw new Error("AI returned invalid JSON")
  }
}

/* =====================================================
   PRICE PREDICTION
===================================================== */

export async function predictCropPrice(crop, quantity = 100, location = 'India', month = '') {
  const cropName = String(crop || '').trim()
  const loc = String(location || 'India').trim()
  const qty = Number(quantity || 0) || 0
  const m = String(month || '').trim()

  if (!cropName) {
    throw new Error('Crop name is required')
  }

  const prompt = `
You are an agricultural market analyst for India.

Task: Estimate realistic wholesale/mandi market price for the crop.
Crop: ${cropName}
Quantity (kg): ${qty || 100}
Location: ${loc}
Month: ${m || 'current month'}

Return ONLY valid JSON with this exact shape:
{
  "minPrice": number,              // INR per kg, > 0
  "recommendedPrice": number,      // INR per kg, between minPrice and maxPrice
  "maxPrice": number,              // INR per kg, >= minPrice
  "marketTrend": "Rising|Stable|Falling",
  "confidence": "High|Medium|Low",
  "reasoning": "string (1-2 sentences)",
  "tips": ["string", "string"]
}

Rules:
- Keep numbers plausible for India (avoid extreme/unrealistic values).
- recommendedPrice must be within [minPrice, maxPrice].
- If location is unknown, base it on India-wide averages and set confidence to Low.
`

  const raw = await callAI([{ role: "user", content: prompt }])
  let cleaned = String(raw || '').trim()
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/```json/gi, "").replace(/```/g, "").trim()
  }

  const fallback = () => ({
    minPrice: 0,
    recommendedPrice: 0,
    maxPrice: 0,
    marketTrend: 'Stable',
    confidence: 'Low',
    reasoning: 'Unable to generate a reliable estimate. Please try again with a specific location.',
    tips: ['Add a specific district/state for better accuracy.'],
  })

  try {
    const parsed = JSON.parse(cleaned)
    const minPrice = Math.max(0, Number(parsed.minPrice || 0))
    const maxPrice = Math.max(minPrice, Number(parsed.maxPrice || 0))
    let recommendedPrice = Number(parsed.recommendedPrice || 0)
    if (!Number.isFinite(recommendedPrice) || recommendedPrice <= 0) {
      recommendedPrice = minPrice && maxPrice ? (minPrice + maxPrice) / 2 : 0
    }
    recommendedPrice = Math.min(maxPrice || recommendedPrice, Math.max(minPrice, recommendedPrice))

    return {
      minPrice: Number(minPrice.toFixed(2)),
      recommendedPrice: Number(recommendedPrice.toFixed(2)),
      maxPrice: Number(maxPrice.toFixed(2)),
      marketTrend: ['Rising', 'Stable', 'Falling'].includes(parsed.marketTrend) ? parsed.marketTrend : 'Stable',
      confidence: ['High', 'Medium', 'Low'].includes(parsed.confidence) ? parsed.confidence : 'Low',
      reasoning: String(parsed.reasoning || '').trim() || 'Based on recent seasonal supply/demand patterns.',
      tips: Array.isArray(parsed.tips) ? parsed.tips.slice(0, 4).map(t => String(t)) : [],
    }
  } catch {
    return fallback()
  }
}

/* =====================================================
   DEMAND FORECAST
===================================================== */

export async function forecastDemand(input, location = "India") {
  const listings = Array.isArray(input) ? input : null
  const summary = listings
    ? listings
      .slice(0, 20)
      .map((l, i) => `${i + 1}. ${l.crop || l.crop_name || "Unknown crop"} | qty=${l.quantity_kg || l.quantity || 0} | bids=${l.bid_count || l.bidCount || 0} | status=${l.status || "unknown"} | location=${l.location || "NA"}`)
      .join("\n")
    : null

  const prompt = listings
    ? `You are an agri market analyst.
Analyze this listing snapshot and return ONLY valid JSON with this exact shape:
{
  "overallHealth": "Bullish|Neutral|Bearish",
  "weeklyForecast": "string",
  "topOpportunity": "string",
  "alerts": ["string"],
  "hotCrops": [
    { "name": "string", "demand": "High|Medium|Low", "trend": "Rising|Stable|Falling", "insight": "string" }
  ]
}

Listing snapshot:
${summary}`
    : `Forecast demand for ${String(input || "mixed crops")} in ${location}.
Return ONLY valid JSON with keys:
overallHealth, weeklyForecast, topOpportunity, alerts (array), hotCrops (array).`

  const raw = await callAI([{ role: "user", content: prompt }])
  let cleaned = String(raw || "").trim()
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/```json/gi, "").replace(/```/g, "").trim()
  }

  try {
    const parsed = JSON.parse(cleaned)
    return {
      overallHealth: parsed.overallHealth || "Neutral",
      weeklyForecast: parsed.weeklyForecast || "Stable demand expected.",
      topOpportunity: parsed.topOpportunity || "Monitor regional demand and timing.",
      alerts: Array.isArray(parsed.alerts) ? parsed.alerts : [],
      hotCrops: Array.isArray(parsed.hotCrops) ? parsed.hotCrops : [],
    }
  } catch {
    return {
      overallHealth: "Neutral",
      weeklyForecast: typeof raw === "string" ? raw.slice(0, 180) : "Stable demand expected.",
      topOpportunity: "Use recent bids and inventory turnover for pricing decisions.",
      alerts: [],
      hotCrops: [],
    }
  }
}

/* =====================================================
   BID RECOMMENDATION
===================================================== */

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
- Recommended bid
- Profit margin
- Risk level
- Reasoning
`
    }
  ])
}

/* =====================================================
   AGRIBOT CHAT
===================================================== */

export async function agriChat(messages, role = "farmer", userId = null) {

  // Best-effort "live context" so the bot can answer from realtime app state.
  // If RLS blocks reads, we silently fall back to no context.
  let live = ''

  try {
    if (supabase && userId) {
      const [txResp, listResp] = await Promise.all([
        supabase
          .from('transactions')
          .select('id,crop,escrow_status,status,total_amount,amount,created_at')
          .or(`trader_id.eq.${userId},farmer_id.eq.${userId},logistics_id.eq.${userId}`)
          .order('created_at', { ascending: false })
          .limit(20),
        supabase
          .from('listings')
          .select('id,crop,location,quantity_kg,price_per_kg,current_bid,bid_count,status,created_at,farmer_name')
          .order('created_at', { ascending: false })
          .limit(20),
      ])

      const txns = txResp?.data || []
      const listings = listResp?.data || []

      if (txns.length || listings.length) {
        const txSummary = txns
          .slice(0, 12)
          .map(t => {
            const crop = t.crop || 'Produce'
            const st = t.escrow_status || t.status || 'pending'
            const amt = t.total_amount ?? t.amount ?? 0
            const dt = t.created_at ? new Date(t.created_at).toISOString().slice(0, 10) : 'NA'
            return `${crop} | ${st} | amount=${amt} | date=${dt}`
          })
          .join('\\n')

        const listSummary = listings
          .slice(0, 12)
          .map(l => {
            const crop = l.crop || 'Produce'
            const bids = l.bid_count ?? 0
            const cur = l.current_bid ?? l.price_per_kg ?? 0
            const st = l.status || 'active'
            const dt = l.created_at ? new Date(l.created_at).toISOString().slice(0, 10) : 'NA'
            return `${crop} | bids=${bids} | current=${cur} | status=${st} | date=${dt}`
          })
          .join('\\n')

        live =
`\\nLIVE APP SNAPSHOT (from Supabase; may be incomplete due to permissions/RLS):
Recent transactions:
${txSummary || '(none)'}

Recent listings:
${listSummary || '(none)'}
`
      }
    }
  } catch {
    live = ''
  }

  const systemPrompt = `
You are AgriBot, AI assistant for AgriTrust360.

User role: ${role}

Help with:
• crop prices
• farming advice
• bidding strategies
• platform help

Reply in simple Hindi or English.
Keep answers under 120 words.
If the user asks about payments/orders/bids, use the LIVE APP SNAPSHOT if present and cite the exact status you see there. If you do not see the requested crop/date in the snapshot, say you cannot find it in the user's current data.
${live}
`

  const formatted = [
    { role: "system", content: systemPrompt },
    ...messages
  ]

  return await callAI(formatted)
}
