import { ChatMsg } from "../prompt";

// อินเทอร์เฟซกลาง — สลับโมเดลได้ด้วยการเปลี่ยน adapter เดียว
export interface LLMAdapter {
  name: string;
  // คืน async generator ของ token (รองรับ streaming)
  stream(system: string, messages: ChatMsg[]): AsyncGenerator<string>;
  // ตอบครั้งเดียวไม่สตรีม (ใช้สรุปความจำ ฯลฯ)
  complete(system: string, prompt: string): Promise<string>;
}

// ---- Mock adapter (Phase 3): ยังไม่ต่อโมเดลจริง ----
export class MockAdapter implements LLMAdapter {
  name = "mock";
  async *stream(system: string, messages: ChatMsg[]): AsyncGenerator<string> {
    const last = messages[messages.length - 1]?.content ?? "";
    const reply =
      `*จากคำสั่ง "${last}" —* แสงในฉากเปลี่ยนไปเล็กน้อยเมื่อเรื่องราวดำเนินต่อ ` +
      `ตัวละครตอบสนองต่อการกระทำของคุณอย่างเป็นธรรมชาติ\n\n` +
      `[เซบาสเตียน]: "ตามพระประสงค์พะยะค่ะ ข้าจะคอยรับใช้อยู่เบื้องหลังเสมอ"\n\n` +
      `เขาก้มคำนับอย่างนอบน้อม รอคอยคำสั่งต่อไปจากองค์ชาย`;
    for (const chunk of reply.match(/[\s\S]{1,8}/g) ?? []) {
      await new Promise((r) => setTimeout(r, 25));
      yield chunk;
    }
  }
  async complete(system: string, prompt: string): Promise<string> {
    return `(mock summary) ${prompt.slice(0, 120)}`;
  }
}

// ---- Gemini adapter (Google) ----
import { GoogleGenerativeAI } from "@google/generative-ai";

export class GeminiAdapter implements LLMAdapter {
  name = "gemini";
  private client = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  // ผู้ใช้มี Gemini Pro — ใช้รุ่น pro เป็นค่าเริ่มต้น ปรับได้ผ่าน env
  private modelName = process.env.GEMINI_MODEL || "gemini-2.5-pro";

  async *stream(system: string, messages: ChatMsg[]): AsyncGenerator<string> {
    const model = this.client.getGenerativeModel({
      model: this.modelName,
      systemInstruction: system, // Gemini ใช้ systemInstruction แทน system role
      generationConfig: {
        temperature: 0.95,  // สร้างสรรค์/หลากหลายเหมาะกับ roleplay
        topP: 0.95,
        maxOutputTokens: 2048,  // ตอบยาวขึ้น บรรยายละเอียดขึ้น
      },
    });
    // map: assistant -> "model", user -> "user"
    const contents = messages.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));
    const result = await model.generateContentStream({ contents });
    for await (const chunk of result.stream) {
      const t = chunk.text();
      if (t) yield t;
    }
  }
  async complete(system: string, prompt: string): Promise<string> {
    const model = this.client.getGenerativeModel({
      model: this.modelName, systemInstruction: system,
      generationConfig: { temperature: 0.3, maxOutputTokens: 800 },
    });
    const r = await model.generateContent(prompt);
    return r.response.text();
  }
}

// ---- OpenRouter adapter (OpenAI-compatible) — เข้าถึง DeepSeek ฯลฯ ----
export class OpenRouterAdapter implements LLMAdapter {
  name = "openrouter";
  private key = process.env.OPENROUTER_API_KEY!;
  private model = process.env.OPENROUTER_MODEL || "qwen/qwen3-next-80b-a3b-instruct:free";
  private url = "https://openrouter.ai/api/v1/chat/completions";
  private headers() {
    return {
      "Authorization": `Bearer ${this.key}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "http://localhost:3000",
      "X-Title": "StoryVerse AI",
    };
  }
  private toMessages(system: string, messages: ChatMsg[]) {
    return [{ role: "system", content: system },
      ...messages.map((m) => ({ role: m.role, content: m.content }))];
  }

  async *stream(system: string, messages: ChatMsg[]): AsyncGenerator<string> {
    const res = await fetch(this.url, {
      method: "POST", headers: this.headers(),
      body: JSON.stringify({
        model: this.model, stream: true, temperature: 0.95, max_tokens: 2048,
        messages: this.toMessages(system, messages),
      }),
    });
    if (!res.ok || !res.body) throw new Error(`OpenRouter ${res.status}: ${await res.text()}`);
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      const lines = buf.split("\n");
      buf = lines.pop() || "";
      for (const line of lines) {
        const t = line.trim();
        if (!t.startsWith("data:")) continue;
        const data = t.slice(5).trim();
        if (data === "[DONE]") return;
        try {
          const json = JSON.parse(data);
          const tok = json.choices?.[0]?.delta?.content;
          if (tok) yield tok;
        } catch { /* ข้าม keep-alive / partial */ }
      }
    }
  }

  async complete(system: string, prompt: string): Promise<string> {
    const res = await fetch(this.url, {
      method: "POST", headers: this.headers(),
      body: JSON.stringify({
        model: this.model, temperature: 0.3, max_tokens: 800,
        messages: [{ role: "system", content: system }, { role: "user", content: prompt }],
      }),
    });
    if (!res.ok) throw new Error(`OpenRouter ${res.status}`);
    const json = await res.json();
    return json.choices?.[0]?.message?.content || "";
  }
}

/*
// ---- ตัวอย่าง ClaudeAdapter — เปิดใช้เมื่อต้องการ ----
import Anthropic from "@anthropic-ai/sdk";
export class ClaudeAdapter implements LLMAdapter {
  name = "claude";
  private client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });
  async *stream(system: string, messages: ChatMsg[]) {
    const s = await this.client.messages.stream({
      model: "claude-sonnet-4-6", max_tokens: 1024, system,
      messages: messages.map(m => ({ role: m.role, content: m.content })),
    });
    for await (const ev of s)
      if (ev.type === "content_block_delta" && ev.delta.type === "text_delta")
        yield ev.delta.text;
  }
}
*/

export function getAdapter(): LLMAdapter {
  switch (process.env.LLM_PROVIDER) {
    case "openrouter": return new OpenRouterAdapter();
    case "gemini": return new GeminiAdapter();
    // case "claude": return new ClaudeAdapter();
    default: return new MockAdapter();
  }
}
