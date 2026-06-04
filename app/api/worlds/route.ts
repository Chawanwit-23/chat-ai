import { NextRequest } from "next/server";
import { listWorlds, getWorld, upsertWorld, deleteWorld, getCharacter } from "@/lib/store";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  if (id) {
    const w = await getWorld(id);
    if (!w) return Response.json({ error: "not found" }, { status: 404 });
    const chars = (await Promise.all(w.characterIds.map((cid) => getCharacter(cid)))).filter(Boolean);
    return Response.json({ world: w, characters: chars });
  }
  return Response.json({ worlds: await listWorlds() });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  return Response.json(await upsertWorld(body));
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  if (id) await deleteWorld(id);
  return Response.json({ ok: true });
}
