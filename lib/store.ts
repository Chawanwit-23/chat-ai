import fs from "fs";
import path from "path";
import { World, Character, worlds as seedWorlds, characters as seedChars } from "./data";

export interface Msg { role: "user" | "assistant"; content: string }
export interface Session { messages: Msg[]; summary: string }

interface DB {
  worlds: Record<string, World>;
  characters: Record<string, Character>;
  sessions: Record<string, Session>; // keyed by worldId (เรื่องต่อเนื่อง 1 ต่อจักรวาล)
}

function seed(): DB {
  return { worlds: { ...seedWorlds }, characters: { ...seedChars }, sessions: {} };
}

/* ===========================================================
   Storage backend:
   - บน Vercel/Production: ใช้ Upstash Redis (ตั้ง env UPSTASH_REDIS_REST_URL/TOKEN)
   - บนเครื่อง (local): เก็บเป็นไฟล์ data/db.json
   =========================================================== */
const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
const useRedis = !!(REDIS_URL && REDIS_TOKEN);
const REDIS_KEY = "storyverse:db";
const DB_PATH = path.join(process.cwd(), "data", "db.json");

// ---- Upstash REST helpers (ไม่ต้องลง SDK ก็ได้ ใช้ REST ตรงๆ) ----
async function redisGet(): Promise<DB | null> {
  const res = await fetch(`${REDIS_URL}/get/${REDIS_KEY}`, {
    headers: { Authorization: `Bearer ${REDIS_TOKEN}` },
    cache: "no-store",
  });
  if (!res.ok) return null;
  const json = await res.json();
  if (json.result == null) return null;
  try {
    let parsed = JSON.parse(json.result);
    if (typeof parsed === "string") parsed = JSON.parse(parsed); // กันค่าที่ encode ซ้อน
    return parsed as DB;
  } catch { return null; }
}
async function redisSet(db: DB): Promise<void> {
  // Upstash REST: POST {url}/set/{key} โดยส่ง "ค่า" เป็น raw body
  await fetch(`${REDIS_URL}/set/${REDIS_KEY}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${REDIS_TOKEN}` },
    body: JSON.stringify(db), // เก็บ DB เป็นสตริง JSON ดิบ
  });
}

async function loadDB(): Promise<DB> {
  if (useRedis) {
    const db = await redisGet();
    if (db) { if (!db.sessions) db.sessions = {}; return db; }
    const fresh = seed();
    await redisSet(fresh);
    return fresh;
  }
  // local file
  try {
    const db = JSON.parse(fs.readFileSync(DB_PATH, "utf8")) as DB;
    if (!db.sessions) db.sessions = {};
    return db;
  } catch {
    const fresh = seed();
    await saveDB(fresh);
    return fresh;
  }
}

async function saveDB(db: DB): Promise<void> {
  if (useRedis) { await redisSet(db); return; }
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf8");
}

const uid = () => Math.random().toString(36).slice(2, 9);

// ---- Worlds ----
export async function listWorlds(): Promise<World[]> {
  return Object.values((await loadDB()).worlds);
}
export async function getWorld(id: string): Promise<World | undefined> {
  return (await loadDB()).worlds[id];
}
export async function upsertWorld(w: Partial<World>): Promise<World> {
  const db = await loadDB();
  const id = w.id || uid();
  const world: World = {
    id, name: w.name || "จักรวาลใหม่", tone: w.tone || "",
    lore: w.lore || "", history: w.history ?? db.worlds[id]?.history ?? "",
    characterIds: w.characterIds || db.worlds[id]?.characterIds || [],
  };
  db.worlds[id] = world; await saveDB(db); return world;
}
export async function deleteWorld(id: string): Promise<void> {
  const db = await loadDB(); delete db.worlds[id]; await saveDB(db);
}

// ---- Characters ----
export async function getCharacter(id: string): Promise<Character | undefined> {
  return (await loadDB()).characters[id];
}
function normGoals(g: unknown): string[] {
  if (Array.isArray(g)) return g.map(String).map(s => s.trim()).filter(Boolean);
  if (typeof g === "string") return g.split(",").map(s => s.trim()).filter(Boolean);
  return [];
}
export async function upsertCharacter(c: Partial<Character>, worldId?: string): Promise<Character> {
  const db = await loadDB();
  const id = c.id || uid();
  const ch: Character = {
    id, name: c.name || "ตัวละครใหม่", role: c.role || "npc",
    avatar: c.avatar || `https://i.pravatar.cc/80?u=${id}`,
    persona: c.persona || "", speakingStyle: c.speakingStyle || "",
    goals: normGoals(c.goals),
  };
  db.characters[id] = ch;
  if (worldId && db.worlds[worldId] && !db.worlds[worldId].characterIds.includes(id))
    db.worlds[worldId].characterIds.push(id);
  await saveDB(db); return ch;
}
export async function deleteCharacter(id: string): Promise<void> {
  const db = await loadDB();
  delete db.characters[id];
  for (const w of Object.values(db.worlds))
    w.characterIds = w.characterIds.filter((x) => x !== id);
  await saveDB(db);
}

// ---- Sessions / Memory ----
export async function getSession(worldId: string): Promise<Session> {
  return (await loadDB()).sessions[worldId] || { messages: [], summary: "" };
}
export async function saveSession(worldId: string, session: Session): Promise<void> {
  const db = await loadDB();
  db.sessions[worldId] = session;
  await saveDB(db);
}
export async function clearSession(worldId: string): Promise<void> {
  const db = await loadDB();
  delete db.sessions[worldId];
  await saveDB(db);
}
