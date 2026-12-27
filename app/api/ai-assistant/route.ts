import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 500 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "You need to sign in." }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const question = typeof body?.question === "string" ? body.question.trim() : "";
  if (!question) {
    return NextResponse.json({ error: "Ask a question." }, { status: 400 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "AI assistant is not configured. Set GEMINI_API_KEY in the server environment (free Google Gemini API key) to enable it.",
      },
      { status: 503 }
    );
  }

  // Fetch the signed-in user's products (RLS applies).
  const { data: products, error: productsError } = await supabase
    .from("products")
    .select("product_name,quantity,unit,purchase_price,currency,expiry_date,category_id,storage_location,brand")
    .order("product_name", { ascending: true });

  if (productsError) {
    return NextResponse.json({ error: productsError.message }, { status: 500 });
  }

  const today = new Date().toISOString().slice(0, 10);
  const summary = (products ?? []).map((p: { product_name: string; quantity: number; unit: string; purchase_price: number; currency: string; expiry_date: string | null; brand: string | null; storage_location: string | null }) => ({
    name: p.product_name,
    qty: p.quantity,
    unit: p.unit,
    price: p.purchase_price,
    currency: p.currency,
    expiry: p.expiry_date,
    brand: p.brand,
    location: p.storage_location,
  }));

  const systemPrompt = `You are FreshTrack's inventory assistant. Answer using only the user's real inventory data below. Be concise and helpful. Today is ${today}. Currency default LKR. If asked about products not in inventory, say so. Never invent data. Inventory JSON: ${JSON.stringify(summary)}`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: `${systemPrompt}\n\nUser question: ${question}` }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 512 },
        }),
      }
    );
    if (!res.ok) {
      const text = await res.text();
      return NextResponse.json({ error: `AI provider error: ${res.status} ${text.slice(0, 200)}` }, { status: 502 });
    }
    const json = await res.json();
    const answer =
      json?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text).join("") ||
      "I could not generate an answer.";
    return NextResponse.json({ answer });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "AI request failed." }, { status: 502 });
  }
}
