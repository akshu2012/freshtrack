import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "AI scanning is not configured. Set GEMINI_API_KEY (free Google Gemini key) in the server environment." },
      { status: 503 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const image = typeof body?.image === "string" ? body.image : "";
  if (!image) {
    return NextResponse.json({ error: "No image provided." }, { status: 400 });
  }

  // Strip data URL prefix if present.
  const base64 = image.includes(",") ? image.split(",")[1] : image;
  const mimeType = image.startsWith("data:") ? image.slice(5, image.indexOf(";")) : "image/jpeg";

  const prompt = `You are a product label reader. Look at the image and extract: product_name, brand, category (one of: Dairy, Bakery, Produce, Beverages, Snacks, Frozen, Meat, Pantry, Personal Care, Household, Other), expiry_date (ISO YYYY-MM-DD if a clear EXP/EXPIRY/BEST BEFORE/USE BY date is visible, else null), and notes. Return ONLY a JSON object with these keys. If unsure, use null. Do not guess dates.`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                { text: prompt },
                { inlineData: { mimeType, data: base64 } },
              ],
            },
          ],
          generationConfig: { temperature: 0.2, maxOutputTokens: 256 },
        }),
      }
    );
    if (!res.ok) {
      const text = await res.text();
      return NextResponse.json({ error: `AI provider error: ${res.status} ${text.slice(0, 200)}` }, { status: 502 });
    }
    const json = await res.json();
    const raw =
      json?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text).join("") || "";
    // Extract JSON from response.
    const match = raw.match(/\{[\s\S]*\}/);
    let parsed: Record<string, unknown> = {};
    if (match) {
      try { parsed = JSON.parse(match[0]); } catch { parsed = {}; }
    }
    return NextResponse.json({
      product_name: typeof parsed.product_name === "string" ? parsed.product_name : "",
      brand: typeof parsed.brand === "string" ? parsed.brand : null,
      category: typeof parsed.category === "string" ? parsed.category : null,
      expiry_date: typeof parsed.expiry_date === "string" ? parsed.expiry_date : null,
      notes: typeof parsed.notes === "string" ? parsed.notes : null,
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "AI request failed." }, { status: 502 });
  }
}
