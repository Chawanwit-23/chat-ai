"use client";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import Manage from "@/components/Manage";

function Inner() {
  const sp = useSearchParams();
  return <Manage initialWorld={sp.get("world") || undefined} />;
}

export default function ManagePage() {
  return (
    <Suspense fallback={<div style={{ padding: 40 }}>กำลังโหลด...</div>}>
      <Inner />
    </Suspense>
  );
}
