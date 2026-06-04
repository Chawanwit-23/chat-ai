"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

interface World { id: string; name: string; tone: string; lore: string; history?: string; characterIds: string[] }
interface Character { id: string; name: string; role: string; avatar: string; persona: string; speakingStyle: string; goals: string[] }

const box: React.CSSProperties = { background: "var(--panel)", border: "1px solid var(--line)", borderRadius: 12, padding: 16, marginBottom: 14 };
const inp: React.CSSProperties = { width: "100%", background: "var(--panel2)", border: "1px solid var(--line)", borderRadius: 8, padding: "8px 10px", color: "var(--text)", marginBottom: 8, fontSize: 14 };
const btn: React.CSSProperties = { background: "linear-gradient(135deg,var(--accent),var(--accent2))", border: "none", color: "#fff", padding: "8px 16px", borderRadius: 8, cursor: "pointer" };

export default function Manage({ initialWorld }: { initialWorld?: string }) {
  const [worlds, setWorlds] = useState<World[]>([]);
  const [worldId, setWorldId] = useState(initialWorld || "");
  const [chars, setChars] = useState<Character[]>([]);
  const [world, setWorld] = useState<World | null>(null);
  const [edit, setEdit] = useState<Partial<Character>>({ role: "npc" });

  const loadWorlds = () => fetch("/api/worlds").then(r => r.json()).then(d => {
    setWorlds(d.worlds);
    if (!worldId && d.worlds[0]) setWorldId(d.worlds[0].id);
  });
  const loadWorld = (id: string) => fetch(`/api/worlds?id=${id}`).then(r => r.json()).then(d => {
    setWorld(d.world); setChars(d.characters);
  });
  useEffect(() => { loadWorlds(); }, []);
  useEffect(() => { if (worldId) loadWorld(worldId); }, [worldId]);

  async function saveWorld() {
    if (!world) return;
    await fetch("/api/worlds", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(world) });
    loadWorlds(); alert("บันทึกจักรวาลแล้ว");
  }
  async function saveChar() {
    const body = { ...edit, worldId, goals: typeof edit.goals === "string" ? (edit.goals as any).split(",").map((s: string) => s.trim()) : edit.goals };
    await fetch("/api/characters", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setEdit({ role: "npc" }); loadWorld(worldId);
  }
  async function delChar(id: string) {
    if (!confirm("ลบตัวละครนี้?")) return;
    await fetch(`/api/characters?id=${id}`, { method: "DELETE" }); loadWorld(worldId);
  }

  return (
    <div className="page" style={{ maxWidth: 760 }}>
      <Link href="/" className="backlink">← หน้าแรก</Link>
      <h2 style={{ margin: "12px 0 20px" }}>จัดการจักรวาล & ตัวละคร</h2>

      <select value={worldId} onChange={e => setWorldId(e.target.value)} style={inp}>
        {worlds.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
      </select>

      {world && (
        <div style={box}>
          <b>ข้อมูลจักรวาล</b>
          <input style={inp} value={world.name} onChange={e => setWorld({ ...world, name: e.target.value })} placeholder="ชื่อจักรวาล" />
          <input style={inp} value={world.tone} onChange={e => setWorld({ ...world, tone: e.target.value })} placeholder="โทนเรื่อง (เช่น แฟนตาซีราชสำนัก)" />
          <textarea style={{ ...inp, minHeight: 60 }} value={world.lore} onChange={e => setWorld({ ...world, lore: e.target.value })} placeholder="ฉากหลัง / บทนำสั้น" />
          <textarea style={{ ...inp, minHeight: 130 }} value={world.history || ""} onChange={e => setWorld({ ...world, history: e.target.value })} placeholder="ประวัติความเป็นมาของโลก (ยาวได้ — ยุคสมัย ตำนาน เหตุการณ์สำคัญ การเมือง ฯลฯ ใช้เป็นบริบทให้ AI)" />
          <button style={btn} onClick={saveWorld}>บันทึกจักรวาล</button>
        </div>
      )}

      <div style={box}>
        <b>ตัวละคร & NPC ในจักรวาลนี้</b>
        {chars.map(c => (
          <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
            <img src={c.avatar} style={{ width: 34, height: 34, borderRadius: "50%" }} alt="" />
            <div style={{ flex: 1 }}><b>{c.name}</b> <span style={{ color: "var(--muted)", fontSize: 12 }}>· {c.role}</span></div>
            <button onClick={() => setEdit({ ...c, goals: c.goals as any })} style={{ ...btn, background: "var(--panel2)" }}>แก้ไข</button>
            <button onClick={() => delChar(c.id)} style={{ ...btn, background: "#5a2a2a" }}>ลบ</button>
          </div>
        ))}
      </div>

      <div style={box}>
        <b>{edit.id ? "แก้ไขตัวละคร" : "เพิ่มตัวละคร / NPC ใหม่"}</b>
        <input style={inp} value={edit.name || ""} onChange={e => setEdit({ ...edit, name: e.target.value })} placeholder="ชื่อ" />
        <select style={inp} value={edit.role} onChange={e => setEdit({ ...edit, role: e.target.value as any })}>
          <option value="npc">NPC (AI ควบคุม)</option>
          <option value="player">ตัวละครผู้เล่น</option>
          <option value="world">ผู้เล่าเรื่อง / โลก</option>
        </select>
        <input style={inp} value={edit.avatar || ""} onChange={e => setEdit({ ...edit, avatar: e.target.value })} placeholder="URL รูปอวตาร (เว้นว่างได้)" />
        <textarea style={{ ...inp, minHeight: 60 }} value={edit.persona || ""} onChange={e => setEdit({ ...edit, persona: e.target.value })} placeholder="บุคลิก / นิสัย / ภูมิหลัง" />
        <input style={inp} value={edit.speakingStyle || ""} onChange={e => setEdit({ ...edit, speakingStyle: e.target.value })} placeholder="วิธีพูด (เช่น สุภาพ ลงท้าย 'พะยะค่ะ')" />
        <input style={inp} value={(edit.goals as any) || ""} onChange={e => setEdit({ ...edit, goals: e.target.value as any })} placeholder="เป้าหมาย (คั่นด้วย ,)" />
        <button style={btn} onClick={saveChar}>{edit.id ? "บันทึกการแก้ไข" : "เพิ่มตัวละคร"}</button>
        {edit.id && <button style={{ ...btn, background: "var(--panel2)", marginLeft: 8 }} onClick={() => setEdit({ role: "npc" })}>ยกเลิก</button>}
      </div>
    </div>
  );
}
