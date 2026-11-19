// src/app/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { supabase } from "../lib/supabase";
import LandingPage from "../components/LandingPage";

export default function Home() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();

      if (session) {
        // Logado: vai direto para o painel
        router.replace("/dashboard");
      } else {
        // Visitante: mostra a landing (a Pokédex e os guias não exigem login)
        setChecking(false);
      }
    };

    checkUser();
  }, [router]);

  if (checking) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
      </div>
    );
  }

  return <LandingPage />;
}
