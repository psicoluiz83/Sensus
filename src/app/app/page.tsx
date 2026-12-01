"use client";

import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { INICIO } from "./Guarda";

export default function InicioApp() {
  const { perfil } = useAuth();
  useEffect(() => {
    if (perfil) window.location.replace(INICIO[perfil.role]);
  }, [perfil]);
  return <main className="py-24 text-center text-muted">Abrindo…</main>;
}
