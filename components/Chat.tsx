"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";

interface Msg { role: "user" | "assistant"; content: string }
interface Character { id: string; name: string; role: string; avatar: string; persona: string; speakingStyle: string; goals: string[] }
interface World { id: string; name: string; tone: string }

const GM_AVATAR = "https://i.pravatar.cc/80?img=15";

export default function Chat({ worldId }: { worldId: string }) {
  const [world, setWorld] = useState<World | null>(null);
  const [chars, setChars] = useState<Character[]>([]);
  const [playerId, setPlayerId] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [typing, setTyping] = useState(false);
  const [editing, setEditing] = useState<Character | null>(null);
  const streamRef = useRef<HTMLDivElement>(null);

  const reload = () => fetch(`/api/worlds?id=${worldId}`).then(r => r.json()).then(d => {
    if (!d.world) return;
    setWorld(d.world);
    setChars(d.characters);
    setPlayerId(prev => prev || d.characters.find((c: Character) => c.role === "player")?.id || "");
  });
  useEffect(() => { reload(); }, [worldId]);

  // โหลดประวัติเรื่อง (ความจำที่บันทึกไว้) ตอนเปิดหน้า
  useEffect(() => {
    fetch(`/api/chat?worldId=${worldId}`).then(r => r.json()).then(d => {
      if (d.messages?.length) { setMsgs(d.messages); scroll(); }
    });
  }, [worldId]);

  async function resetStory() {
    if (!confirm("เริ่มเรื่องใหม่และลบความจำทั้งหมดของจักรวาลนี้?")) return;
    await fetch(`/api/chat?worldId=${worldId}`, { method: "DELETE" });
    setMsgs([]);
  }

  const player = chars.find(c => c.id === playerId);
  const players = chars.filter(c => c.role === "player");
  const npcs = chars.filter(c => c.role === "npc");
  const npcByName = (name: string) => npcs.find(n => n.name === name.trim());

  const scroll = () => requestAnimationFrame(() =>
    streamRef.current?.scrollTo({ top: streamRef.current.scrollHeight, behavior: "smooth" }));

  // render บรรยาย + [ชื่อ]: "คำพูด" พร้อมอวตาร NPC
  function render(text: string, streaming = false) {
    const lines = text.split("\n");
    return lines.map((line, i) => {
      // รองรับทั้ง [ชื่อ]: "..."  และ  [ชื่อ] "..."
      const m = line.match(/^\[(.+?)\]:?\s*(.*)$/);
      if (m) {
        const npc = npcByName(m[1]);
        return (
          <span className="dlg" key={i}>
            {npc && <img src={npc.avatar} alt="" />}
            <span className="txt"><b>[{m[1]}]</b> {m[2]}</span>
          </span>
        );
      }
      const isLast = i === lines.length - 1;
      return <span key={i}>{line}{streaming && isLast && <span className="cursor" />}{"\n"}</span>;
    });
  }

  async function send() {
    const text = input.trim();
    if (!text || busy) return;
    setMsgs(m => [...m, { role: "user", content: text }]);
    setInput(""); setBusy(true); setTyping(true); scroll();

    try {
      const res = await fetch("/api/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ worldId, playerId, message: text }),
      });
      if (!res.ok || !res.body) throw new Error("เซิร์ฟเวอร์ตอบกลับผิดพลาด (" + res.status + ")");

      const reader = res.body.getReader(); const dec = new TextDecoder();
      let started = false;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = dec.decode(value);
        if (!chunk) continue;
        if (!started) { started = true; setTyping(false); setMsgs(m => [...m, { role: "assistant", content: "" }]); }
        setMsgs(m => {
          const c = [...m];
          c[c.length - 1] = { role: "assistant", content: c[c.length - 1].content + chunk };
          return c;
        });
        scroll();
      }
      if (!started) {
        setMsgs(m => [...m, { role: "assistant", content: "⚠️ AI ไม่ได้ตอบกลับ — อาจถึงขีดจำกัดโควต้า ลองใหม่อีกครั้ง" }]);
      }
    } catch (e: any) {
      setMsgs(m => [...m, { role: "assistant", content: "⚠️ " + (e?.message || "เชื่อมต่อ AI ไม่สำเร็จ") + " — ลองใหม่อีกครั้ง" }]);
    } finally {
      setTyping(false); setBusy(false); scroll();
    }
  }

  if (!world) return <div style={{ padding: 40 }}>กำลังโหลดจักรวาล...</div>;

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="logo"><span className="dot" /><span className="gradtext">StoryVerse AI</span></div>
        <Link href="/" className="backlink">← จักรวาลทั้งหมด</Link>

        <div className="side-label">บทบาทของคุณ</div>
        {player ? (
          <div className="persona-card">
            <img src={player.avatar} alt="" />
            <div style={{ flex: 1 }}>
              <div className="nm">{player.name}</div>
              <div className="rl">เล่นเป็นตัวนี้</div>
            </div>
            <button className="btn-ghost" style={{ width: "auto", margin: 0, padding: "6px 12px" }}
              onClick={() => setEditing(player)}>แก้ไข</button>
          </div>
        ) : (
          <button className="btn-ghost" onClick={() => setEditing({ id: "", name: "", role: "player", avatar: "", persona: "", speakingStyle: "", goals: [] })}>
            + สร้างบทบาทของคุณ
          </button>
        )}
        {players.length > 1 && (
          <select className="select" style={{ marginTop: 10 }} value={playerId} onChange={e => setPlayerId(e.target.value)}>
            {players.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        )}
        {players.length <= 1 && player && (
          <button className="btn-ghost" onClick={() => setEditing({ id: "", name: "", role: "player", avatar: "", persona: "", speakingStyle: "", goals: [] })}>
            + เพิ่มบทบาทอื่น
          </button>
        )}

        <div className="side-label">ตัวละครในเรื่อง (NPC)</div>
        {npcs.length === 0 && <div className="cast-row"><span className="rl">ยังไม่มี — เพิ่มในหน้าจัดการ</span></div>}
        {npcs.map(c => (
          <div className="cast-row" key={c.id}>
            <img src={c.avatar} alt="" />
            <div><div className="nm">{c.name}</div><div className="rl">{c.persona.slice(0, 24)}</div></div>
          </div>
        ))}
        <Link href={`/manage?world=${world.id}`} className="btn-ghost" style={{ textAlign: "center" }}>
          จัดการโลก & ตัวละคร
        </Link>
      </aside>

      <main className="chat">
        <div className="topbar">
          <img src={GM_AVATAR} alt="" />
          <div>
            <div><span className="nm">{world.name}</span><span className="tag">ผู้เล่าเรื่อง</span></div>
            <div className="meta">{world.tone}</div>
          </div>
          <button className="btn-ghost" style={{ width: "auto", margin: 0, marginLeft: "auto", padding: "7px 14px" }}
            onClick={resetStory} title="เริ่มเรื่องใหม่ + ล้างความจำ">↻ เริ่มใหม่</button>
        </div>

        <div className="stream" ref={streamRef}>
          {msgs.length === 0 && (
            <div className="empty">
              เริ่มเรื่องราวได้เลย ✦<br />
              พิมพ์การกระทำหรือคำพูดของ <b>{player?.name || "ตัวคุณ"}</b><br />
              ผู้เล่าเรื่องจะดำเนินเนื้อเรื่องและสวมบท NPC ทุกตัวให้
            </div>
          )}
          {msgs.map((m, i) => m.role === "user" ? (
            <div className="msg user" key={i}>
              <div className="who">{player?.name || "คุณ"}</div>
              <div className="body">{m.content}</div>
            </div>
          ) : (
            <div className="msg gm" key={i}>
              <div className="who"><img src={GM_AVATAR} alt="" /><span className="nm">{world.name}</span><span className="tag">ผู้เล่าเรื่อง</span></div>
              <div className="body">{render(m.content, busy && i === msgs.length - 1)}</div>
            </div>
          ))}
          {typing && (
            <div className="msg gm">
              <div className="who"><img src={GM_AVATAR} alt="" /><span className="nm">{world.name}</span><span className="tag">ผู้เล่าเรื่อง</span></div>
              <div className="body"><span className="typing"><span></span><span></span><span></span></span></div>
            </div>
          )}
        </div>

        <div className="composer">
          <div className="inbox">
            <textarea rows={1} value={input}
              placeholder={`พิมพ์การกระทำของ ${player?.name || "คุณ"}...`}
              onChange={e => { setInput(e.target.value); e.target.style.height = "auto"; e.target.style.height = Math.min(e.target.scrollHeight, 160) + "px"; }}
              onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} />
            <button className="send" onClick={send} disabled={busy}>➤</button>
          </div>
          <div className="hint">ทุกสิ่งที่ตัวละครพูดเป็นการแต่งเรื่อง · ขับเคลื่อนด้วย Gemini</div>
        </div>
      </main>

      {editing && (
        <PersonaModal worldId={worldId} character={editing}
          onClose={() => setEditing(null)}
          onSaved={(id) => { setEditing(null); setPlayerId(id); reload(); }} />
      )}
    </div>
  );
}

function PersonaModal({ worldId, character, onClose, onSaved }: {
  worldId: string; character: Character; onClose: () => void; onSaved: (id: string) => void;
}) {
  const [c, setC] = useState<Character>(character);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    const body = { ...c, role: "player", worldId, goals: typeof c.goals === "string" ? (c.goals as any).split(",").map((s: string) => s.trim()).filter(Boolean) : c.goals };
    const res = await fetch("/api/characters", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const saved = await res.json();
    onSaved(saved.id);
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h3>{character.id ? "แก้ไขบทบาทของคุณ" : "สร้างบทบาทของคุณ"}</h3>
        <div className="field"><label>ชื่อตัวละคร</label>
          <input className="input" value={c.name} onChange={e => setC({ ...c, name: e.target.value })} placeholder="เช่น องค์ชายลีออน" /></div>
        <div className="field"><label>รูปอวตาร (URL — เว้นว่างได้)</label>
          <input className="input" value={c.avatar} onChange={e => setC({ ...c, avatar: e.target.value })} placeholder="https://..." /></div>
        <div className="field"><label>บุคลิก / ภูมิหลัง</label>
          <textarea className="textarea" value={c.persona} onChange={e => setC({ ...c, persona: e.target.value })} placeholder="นิสัย ภูมิหลัง รูปลักษณ์ ความสามารถ..." /></div>
        <div className="field"><label>วิธีพูด</label>
          <input className="input" value={c.speakingStyle} onChange={e => setC({ ...c, speakingStyle: e.target.value })} placeholder="เช่น สุภาพแบบราชนิกุล" /></div>
        <div className="field"><label>เป้าหมาย (คั่นด้วย ,)</label>
          <input className="input" value={Array.isArray(c.goals) ? c.goals.join(", ") : (c.goals as any)} onChange={e => setC({ ...c, goals: e.target.value as any })} placeholder="ค้นหาความจริง, ปกป้องอาณาจักร" /></div>
        <div className="modal-actions">
          <button className="btn secondary" onClick={onClose}>ยกเลิก</button>
          <button className="btn" onClick={save} disabled={saving || !c.name}>{saving ? "กำลังบันทึก..." : "บันทึก"}</button>
        </div>
      </div>
    </div>
  );
}
