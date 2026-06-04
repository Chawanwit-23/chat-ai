"use client";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import Chat from "@/components/Chat";

function ChatInner() {
  const sp = useSearchParams();
  const world = sp.get("world") || "w1";
  return <Chat worldId={world} />;
}

export default function ChatPage() {
  return (
    <Suspense fallback={<div style={{ padding: 40 }}>กำลังโหลด...</div>}>
      <ChatInner />
    </Suspense>
  );
}
