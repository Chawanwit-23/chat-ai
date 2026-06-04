import { NextRequest } from "next/server";
import { getWorld, getCharacter, getSession, saveSession, clearSession } from "@/lib/store";
import { buildSystemPrompt } from "@/lib/prompt";
import { getAdapter } from "@/lib/llm/adapter";
import { recentMessages, maybeSummarize } from "@/lib/memory";

export const runtime = "nodejs";

// โหลดประวัติเรื่อง (แสดงตอนเปิดหน้า)
export async function GET(req: NextRequest) {
  const worldId = req.nextUrl.searchParams.get("worldId") || "";
  const s = await getSession(worldId);
  return Response.json({ messages: s.messages, hasSummary: !!s.summary });
}

// รีเซ็ตเรื่อง (ลบความจำทั้งหมด)
export async function DELETE(req: NextRequest) {
  const worldId = req.nextUrl.searchParams.get("worldId") || "";
  await clearSession(worldId);
  return Response.json({ ok: true });
}

export async function POST(req: NextRequest) {
  const { worldId, playerId, message } = (await req.json()) as {
    worldId: string; playerId?: string; message: string;
  };

  const world = await getWorld(worldId);
  if (!world) return new Response(JSON.stringify({ error: "ไม่พบจักรวาล" }), { status: 404 });

  const player = playerId ? await getCharacter(playerId) : undefined;
  const castRaw = await Promise.all(world.characterIds.map((cid) => getCharacter(cid)));
  const cast = castRaw.filter((c): c is NonNullable<typeof c> => !!c && c.role === "npc");

  // โหลด session + ผนวกข้อความผู้เล่น (ชั่วคราว — บันทึกจริงเมื่อสำเร็จเท่านั้น)
  const session = await getSession(worldId);
  session.messages.push({ role: "user", content: message });

  // system prompt = จักรวาล + cast + ผู้เล่น + "ความจำสะสม"
  const system = buildSystemPrompt(world, cast, player, session.summary);
  const adapter = getAdapter();
  const context = recentMessages(session); // ส่งเฉพาะหน้าต่างล่าสุด (เก่ากว่านั้นอยู่ใน summary)

  const encoder = new TextEncoder();
  let full = "";
  const streamBody = new ReadableStream({
    async start(controller) {
      try {
        for await (const token of adapter.stream(system, context)) {
          full += token;
          controller.enqueue(encoder.encode(token));
        }
        // บันทึกคำตอบ + สรุปความจำ ให้เสร็จ "ก่อน" ปิดสตรีม
        session.messages.push({ role: "assistant", content: full });
        const updated = await maybeSummarize(adapter, session);
        await saveSession(worldId, updated);
      } catch (err: any) {
        const msg = String(err?.message || err);
        const is429 = msg.includes("429") || msg.toLowerCase().includes("quota");
        const friendly = is429
          ? "\n\n⚠️ โมเดล AI ถูกจำกัดอัตรา (429) ชั่วคราว — โมเดลฟรีมีคิวจำกัด ลองกดส่งใหม่อีกครั้งใน 1-2 นาที " +
            "หากเจอบ่อย แนะนำเติมเครดิต OpenRouter $10 (ปลดล็อก 1000 ครั้ง/วัน) หรือสลับโมเดล/ผู้ให้บริการใน .env.local"
          : "\n\n⚠️ เกิดข้อผิดพลาดในการเชื่อมต่อ AI: " + msg.slice(0, 160);
        // ถ้ายังไม่มีเนื้อหาเลย ส่งข้อความ error ให้ผู้ใช้เห็น
        controller.enqueue(encoder.encode((full ? "" : "") + friendly));
        // ไม่บันทึก session ที่ล้มเหลว (เอา user message ออก) เพื่อให้ลองใหม่ได้สะอาด
      } finally {
        controller.close();
      }
    },
  });

  return new Response(streamBody, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-cache" },
  });
}
