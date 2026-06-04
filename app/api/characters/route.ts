import { NextRequest } from "next/server";
import { upsertCharacter, deleteCharacter } from "@/lib/store";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const { worldId, ...c } = await req.json();
  return Response.json(await upsertCharacter(c, worldId));
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  if (id) await deleteCharacter(id);
  return Response.json({ ok: true });
}
