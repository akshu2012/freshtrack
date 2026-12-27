"use client";

import { useState } from "react";
import { Send, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/ui";

type Message = { role: "user" | "assistant"; text: string };

const suggestions = [
  "Which products will expire this week?",
  "What should I use first?",
  "Which products have expired?",
  "What is my total inventory value?",
  "Which category has the most products?",
];

export default function AssistantPage() {
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", text: "Hi! Ask me anything about your inventory. I use your real product data." },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  async function send(question: string) {
    const q = question.trim();
    if (!q || loading) return;
    setMessages((m) => [...m, { role: "user", text: q }]);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/ai-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMessages((m) => [...m, { role: "assistant", text: json.error || "Something went wrong." }]);
      } else {
        setMessages((m) => [...m, { role: "assistant", text: json.answer }]);
      }
    } catch (err) {
      setMessages((m) => [...m, { role: "assistant", text: err instanceof Error ? err.message : "Request failed." }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div style={{ marginBottom: 22 }}>
        <h1 style={{ margin: 0, fontSize: 28, letterSpacing: "-0.02em" }}>AI Assistant</h1>
        <p className="muted small" style={{ margin: "6px 0 0" }}>
          Ask questions about your inventory. Answers use your real product data.
        </p>
      </div>

      <div className="card" style={{ padding: 18, marginBottom: 14 }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {suggestions.map((s) => (
            <button key={s} type="button" className="btn btn-secondary btn-sm" onClick={() => void send(s)} disabled={loading}>
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="card" style={{ padding: 18, minHeight: 320, display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ flex: 1, display: "grid", gap: 10, maxHeight: 420, overflowY: "auto" }}>
          {messages.map((m, i) => (
            <div
              key={i}
              style={{
                alignSelf: m.role === "user" ? "flex-end" : "flex-start",
                background: m.role === "user" ? "#176B45" : "#f2f5f2",
                color: m.role === "user" ? "#fff" : "#1f2a24",
                padding: "10px 14px",
                borderRadius: 12,
                maxWidth: "80%",
                whiteSpace: "pre-wrap",
              }}
            >
              {m.text}
            </div>
          ))}
          {loading && (
            <div style={{ alignSelf: "flex-start", padding: "10px 14px" }}>
              <Loader2 size={16} className="spin" />
            </div>
          )}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send(input);
          }}
          style={{ display: "flex", gap: 8 }}
        >
          <input
            className="input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your inventory..."
            disabled={loading}
          />
          <Button type="submit" disabled={loading || !input.trim()}>
            <Send size={15} /> Send
          </Button>
        </form>
      </div>

      <p className="tiny muted" style={{ marginTop: 10 }}>
        Requires GEMINI_API_KEY set in server environment (free Google Gemini tier). See .env.example.
      </p>
    </div>
  );
}
