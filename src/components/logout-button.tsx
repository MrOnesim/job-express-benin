"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useState } from "react";

export function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function logout() {
    setLoading(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
    setLoading(false);
  }

  return (
    <button
      onClick={logout}
      disabled={loading}
      title="Se déconnecter"
      aria-label="Se déconnecter"
      className="flex h-9 w-9 items-center justify-center rounded-lg text-stone-500 transition hover:bg-stone-100 hover:text-flame-600"
    >
      <LogOut className="h-4 w-4" />
    </button>
  );
}
