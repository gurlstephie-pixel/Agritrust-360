// Agritrust 360/src/hooks/useCropAnalysis.js
import { supabase } from '../lib/supabase.js'

/**
 * Convert a File object to base64 string.
 */
export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader    = new FileReader()
    reader.onload  = () => resolve(reader.result.split(',')[1])
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

/**
 * Upload a single image file to Supabase storage.
 */
export async function uploadImage(file, bucket = 'crops') {
  try {
    if (!supabase) {
      return { url: URL.createObjectURL(file), error: null }
    }

    const ext  = file.name.split('.').pop()
    const path = `${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`

    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(path, file, { upsert: true, contentType: file.type })

    if (uploadError) {
      console.error('[uploadImage] Error:', uploadError)
      return { url: null, error: uploadError.message }
    }

    const { data } = supabase.storage.from(bucket).getPublicUrl(path)
    return { url: data.publicUrl, error: null }
  } catch (err) {
    console.error('[uploadImage] Unexpected:', err)
    return { url: null, error: err.message }
  }
}

/**
 * Upload multiple image files at once.
 */
export async function uploadMultipleImages(files, bucket = 'crops') {
  const results = await Promise.all(
    Array.from(files).map(f => uploadImage(f, bucket))
  )
  return {
    urls:   results.filter(r => r.url).map(r => r.url),
    errors: results.filter(r => r.error).map(r => r.error),
  }
}

/**
 * Simple JSON repair function to fix common issues like trailing commas.
 */
function repairJson(jsonStr) {
  try {
    // Remove trailing commas
    jsonStr = jsonStr.replace(/,\s*([}\]])/g, '$1');
    // Fix unquoted keys (basic heuristic)
    jsonStr = jsonStr.replace(/([a-zA-Z0-9_]+)\s*:/g, '"$1":');
    // Fix single quotes to double
    jsonStr = jsonStr.replace(/'/g, '"');
    return JSON.parse(jsonStr);
  } catch (e) {
    return null;
  }
}

/**
 * Analyze crop quality using Google Gemini API.
 *
 * ✅ FREE tier still applies (quota ~1,000 req/day for flash models)
 * ✅ Supports vision (image input)
 * Get your free API key at: https://aistudio.google.com
 * Add to .env.local: VITE_GEMINI_API_KEY=AIzaSyXXXXXX
 */
export async function analyzeCropQuality(imageSource, cropName = 'crop') {
  try {
    const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY

    if (!GEMINI_API_KEY) {
      return {
        result: null,
        error: 'Gemini API key missing. Add VITE_GEMINI_API_KEY to your .env.local file.',
      }
    }

    let base64, mimeType

    if (imageSource instanceof File) {
      base64    = await fileToBase64(imageSource)
      mimeType  = imageSource.type || 'image/jpeg'
    } else if (typeof imageSource === 'string') {
      const response = await fetch(imageSource)
      if (!response.ok) throw new Error(`Image fetch failed: ${response.status}`)
      const blob = await response.blob()
      base64     = await new Promise((resolve, reject) => {
        const reader    = new FileReader()
        reader.onload  = () => resolve(reader.result.split(',')[1])
        reader.onerror = reject
        reader.readAsDataURL(blob)
      })
      mimeType = blob.type || 'image/jpeg'
    } else {
      throw new Error('Provide a File object or URL string')
    }

    // Updated to current stable model (Feb 2026) — fast + vision support
    const GEMINI_MODEL = 'gemini-2.5-flash';  
    // Alternative (more accurate but slower): const GEMINI_MODEL = 'gemini-2.5-pro';

    const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`

    const response = await fetch(GEMINI_URL, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [
            {
              inline_data: {
                mime_type: mimeType,
                data:      base64,
              },
            },
            {
              text: `You are an expert agricultural quality inspector in India. Analyze this image of ${cropName} and provide a detailed quality assessment. Be critical and unbiased: if there are signs of rot, disease, damage, discoloration, pests, mold, or spoilage, score low accordingly. Detect both good and bad quality equally based on visual evidence.

You MUST respond with ONLY a raw JSON object. No markdown. No backticks. No explanation. No text before or after. Start your response with { and end with }. Example formats (use one based on quality):

Good quality example:
{
  "overallScore": 85,
  "grade": "Grade A",
  "breakdown": {
    "appearance": 90,
    "color": 88,
    "size": 82,
    "freshness": 85,
    "defects": 95  // High score means few/minor defects
  },
  "summary": "Brief 1-2 sentence summary of quality",
  "issues": ["minor blemish if any"],
  "recommendations": ["Store in cool dry place"]
}

Bad quality example:
{
  "overallScore": 20,
  "grade": "Grade C",
  "breakdown": {
    "appearance": 15,
    "color": 25,
    "size": 30,
    "freshness": 10,
    "defects": 20  // Low score means many/severe defects
  },
  "summary": "The crop shows severe rot and damage, making it unsuitable for consumption.",
  "issues": ["Rotting", "Discoloration", "Pest damage"],
  "recommendations": ["Discard immediately", "Check for contamination in batch"]
}

Rules:
- Score each metric 0-100 based strictly on what is visible in the image. High score = good quality for that aspect (e.g., for defects, high = few defects, low = many defects).
- Use ONLY these grades: "Grade A+", "Grade A", "Grade B", "Grade C", "Premium Export", or "Standard"
- If the image does not show a crop or food item, return overallScore: 0 and explain in summary`,
            },
          ],
        }],
        generationConfig: {
          temperature:      0.1,
          maxOutputTokens:  1000,
          responseMimeType: 'application/json',
        },
      }),
    })

    if (!response.ok) {
      const errBody = await response.json().catch(() => ({}))
      const message = errBody?.error?.message || `API error ${response.status}`
      console.error('[analyzeCropQuality] Gemini error:', message)
      throw new Error(message)
    }

    const data = await response.json()
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || ''

    if (!text) throw new Error('Empty response from Gemini')

    let result = null

    // Parsing strategies (same as before, robust)
    try { result = JSON.parse(text) } catch (_) {}

    if (!result) {
      try {
        const s = text.indexOf('{'), e = text.lastIndexOf('}')
        if (s !== -1 && e > s) result = JSON.parse(text.slice(s, e + 1))
      } catch (_) {}
    }

    if (!result) {
      try {
        const stripped = text.replace(/```json/gi,'').replace(/```/gi,'').trim()
        const s = stripped.indexOf('{'), e = stripped.lastIndexOf('}')
        if (s !== -1 && e > s) result = JSON.parse(stripped.slice(s, e + 1))
      } catch (_) {}
    }

    if (!result) {
      result = repairJson(text);
    }

    if (!result) {
      try {
        const s = text.indexOf('{'), e = text.lastIndexOf('}')
        if (s !== -1 && e > s) {
          const jsonStr = text.slice(s, e + 1);
          result = repairJson(jsonStr);
        }
      } catch (_) {}
    }

    if (!result) {
      console.log('[analyzeCropQuality] Raw Gemini response (debug):', text);
      throw new Error('Could not parse JSON response — check browser console for raw output');
    }

    return { result, error: null }
  } catch (err) {
    console.error('[analyzeCropQuality] Error:', err.message)
    return {
      result: null,
      error: err.message.includes('API key')
        ? 'Invalid API key. Check your VITE_GEMINI_API_KEY in .env.local'
        : 'Could not analyze image: ' + err.message,
    }
  }
}