"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

interface World { id: string; name: string; tone: string; lore: string }

export default function Home() {
  const [worlds, setWorlds] = useState<World[]>([]);
  const load = () => fetch("/api/worlds").then(r => r.json()).then(d => setWorlds(d.worlds));
  useEffect(() => { load(); }, []);

  async function create() {
    const name = prompt("ชื่อจักรวาลใหม่:");
    if (!name) return;
    await fetch("/api/worlds", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, tone: "", lore: "" }) });
    load();
  }

  return (
    <div className="page">
      <div className="logo" style={{ fontSize: 30, marginBottom: 4 }}>
        <span className="dot" /><span className="gradtext">StoryVerse AI</span>
      </div>
      <p style={{ color: "var(--muted)", marginBottom: 32, fontSize: 15 }}>
        สร้างจักรวาล เขียนประวัติโลก สวมบทบาทของคุณ แล้วดำเนินเรื่องราวไปกับ AI
      </p>
      <div className="world-grid">
        {worlds.map(w => (
          <Link key={w.id} href={`/chat?world=${w.id}`} className="world-card">
            <div className="wname">{w.name}</div>
            <div className="wtone">{w.tone || "—"}</div>
            <div className="wlore">{(w.lore || "").slice(0, 100)}</div>
          </Link>
        ))}
        <button className="world-new" onClick={create}>+ สร้างจักรวาลใหม่</button>
      </div>
      <p style={{ marginTop: 28 }}>
        <Link href="/manage" style={{ color: "var(--accent2)" }}>จัดการจักรวาล & ตัวละคร →</Link>
      </p>
    </div>
  );
}
