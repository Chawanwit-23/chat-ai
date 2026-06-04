// In-memory seed data. Phase 2 จะย้ายไป PostgreSQL
export type Role = "player" | "npc" | "world";
export interface Character {
  id: string;
  name: string;
  role: Role;
  avatar: string;
  persona: string;        // บุคลิก/นิสัย
  speakingStyle: string;  // วิธีพูด
  goals: string[];
}
export interface World {
  id: string;
  name: string;
  tone: string;
  lore: string;        // ฉากหลัง/บทนำสั้น
  history?: string;    // ประวัติความเป็นมาของโลก (ยาว)
  characterIds: string[];
}

export const characters: Record<string, Character> = {
  world1: {
    id: "world1", name: "โลกที่แสนมีธรรมดา", role: "world",
    avatar: "https://i.pravatar.cc/80?img=15",
    persona: "ผู้เล่าเรื่อง/เกมมาสเตอร์ บรรยายฉากและควบคุมโลกอย่างเป็นกลาง",
    speakingStyle: "บรรยายเชิงวรรณกรรม แทรกบทพูดของ NPC ในเครื่องหมายคำพูด",
    goals: ["ขับเคลื่อนเรื่องราวให้น่าติดตาม"],
  },
  seb: {
    id: "seb", name: "เซบาสเตียน", role: "npc",
    avatar: "https://i.pravatar.cc/80?img=13",
    persona: "คนรับใช้ผู้ภักดีต่อองค์ชาย สุภาพ ซ่อนความลับเรื่องชาติกำเนิดของตน",
    speakingStyle: "เป็นทางการ นอบน้อม ลงท้ายด้วย 'พะยะค่ะ'",
    goals: ["ปกป้ององค์ชายลีออน", "ปิดบังอดีตของตน"],
  },
  shadow: {
    id: "shadow", name: "นางพญาเงา", role: "npc",
    avatar: "https://i.pravatar.cc/80?img=32",
    persona: "ศัตรูลึกลับผู้ควบคุมเงามืด เย็นชา มีเสน่ห์อันตราย",
    speakingStyle: "นุ่มนวลแต่แฝงภัย พูดเป็นปริศนา",
    goals: ["ล้มราชวงศ์แห่งแสง"],
  },
  leon: {
    id: "leon", name: "องค์ชายลีออน", role: "player",
    avatar: "https://i.pravatar.cc/80?img=12",
    persona: "รัชทายาทแห่งราชวงศ์แห่งแสง หนุ่มรูปงาม เฉลียวฉลาด แบกความคาดหวังของอาณาจักร",
    speakingStyle: "สุภาพแบบราชนิกุล แต่บางครั้งกบฏในใจ",
    goals: ["ค้นหาความจริงเบื้องหลังราชวงศ์"],
  },
};

export const worlds: Record<string, World> = {
  w1: {
    id: "w1", name: "ราชวงศ์แห่งแสง",
    tone: "แฟนตาซีราชสำนัก ดราม่า การเมือง",
    lore: "อาณาจักรโบราณที่ปกครองด้วยราชวงศ์แห่งแสง องค์ชายลีออนเป็นรัชทายาท ท่ามกลางภัยจากเงามืดที่คืบคลานเข้ามา",
    history: "เมื่อพันปีก่อน ปฐมกษัตริย์ผู้ถือคบเพลิงศักดิ์สิทธิ์ได้ก่อตั้งราชวงศ์แห่งแสงเพื่อขับไล่ยุคมืด นับแต่นั้นแสงสว่างได้คุ้มครองอาณาจักร แต่คำสาปของนางพญาเงาที่ถูกผนึกไว้กำลังอ่อนกำลังลง...",
    characterIds: ["world1", "seb", "shadow", "leon"],
  },
};
