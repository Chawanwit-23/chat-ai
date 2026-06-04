import { LLMAdapter } from "./llm/adapter";
import { Session, Msg } from "./store";

// เก็บข้อความล่าสุดแบบเต็มเท่านี้ ส่วนเก่ากว่านี้จะถูกสรุปลง summary
export const RECENT_WINDOW = 16;
// เริ่มสรุปเมื่อจำนวนข้อความเกินค่านี้
export const SUMMARIZE_AT = 24;

// ข้อความที่ส่งให้โมเดลจริง = หน้าต่างล่าสุด
export function recentMessages(session: Session): Msg[] {
  return session.messages.slice(-RECENT_WINDOW);
}

// สรุปเหตุการณ์เก่าให้กลายเป็นความจำระยะยาว (เรียกเมื่อเรื่องยาว)
export async function maybeSummarize(
  adapter: LLMAdapter,
  session: Session
): Promise<Session> {
  if (session.messages.length <= SUMMARIZE_AT) return session;

  // ส่วนที่จะถูกพับเก็บเป็นความจำ = ทุกอย่างยกเว้นหน้าต่างล่าสุด
  const toFold = session.messages.slice(0, session.messages.length - RECENT_WINDOW);
  if (toFold.length === 0) return session;

  const transcript = toFold
    .map((m) => `${m.role === "user" ? "ผู้เล่น" : "เรื่อง"}: ${m.content}`)
    .join("\n");

  const system =
    "คุณคือผู้ช่วยสรุปเนื้อเรื่องนิยายโต้ตอบ เพื่อใช้เป็นความจำระยะยาวของ AI ผู้เล่าเรื่อง";
  const prompt =
    `นี่คือความจำเดิม (ถ้ามี):\n${session.summary || "(ยังไม่มี)"}\n\n` +
    `และนี่คือเหตุการณ์ใหม่ที่ต้องผนวกเข้าไป:\n${transcript}\n\n` +
    `จงเขียน "ความจำสะสม" ฉบับใหม่ที่กระชับแต่ครบถ้วน เป็นภาษาไทย ครอบคลุม: ` +
    `ตัวละครและความสัมพันธ์, เหตุการณ์สำคัญตามลำดับ, สิ่งที่ผู้เล่นตัดสินใจ/ทำไปแล้ว, ` +
    `ความลับ/ปมที่เปิดเผยหรือค้างอยู่, อารมณ์และสถานะปัจจุบันของฉาก. ` +
    `เขียนเป็นย่อหน้าหรือหัวข้อสั้นๆ ไม่เกิน ~250 คำ ห้ามแต่งเติมสิ่งที่ไม่ได้เกิดขึ้น`;

  try {
    const newSummary = await adapter.complete(system, prompt);
    return {
      summary: newSummary.trim(),
      messages: session.messages.slice(-RECENT_WINDOW), // ตัดเก่าออก
    };
  } catch {
    return session; // ถ้าสรุปพลาด คงของเดิมไว้ ไม่ทำเรื่องพัง
  }
}
