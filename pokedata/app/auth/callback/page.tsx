"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabase";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [status, setStatus] = useState<"confirming" | "success" | "error">("confirming");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    // Ouve as mudanças de autenticação do Supabase.
    // Assim que o link confirmar o login (SIGNED_IN), jogamos para o dashboard.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) {
        setStatus("success");
        setTimeout(() => {
          router.push("/dashboard");
        }, 2000);
      }
    });

    // Timeout de segurança: se em 8 segundos nada acontecer, avisa o usuário.
    const timeout = setTimeout(() => {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session) {
          router.push("/dashboard");
        } else {
          setStatus("error");
          setErrorMsg("Não conseguimos confirmar sua sessão automaticamente. Por favor, tente fazer login.");
        }
      });
    }, 8000);

    return () => {
      subscription.unsubscribe();
      clearTimeout(timeout);
    };
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-900 px-4">
      <div className="max-w-md w-full bg-gray-800 rounded-2xl shadow-2xl p-8 text-center border-t-8 border-yellow-500">
        {status === "confirming" && (
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="w-12 h-12 text-yellow-500 animate-spin" />
            <h2 className="text-2xl font-bold text-white">Validando sua Insígnia...</h2>
            <p className="text-gray-400 text-sm">Estamos confirmando sua conta e preparando sua Pokédex.</p>
          </div>
        )}

        {status === "success" && (
          <div className="flex flex-col items-center gap-4">
            <CheckCircle2 className="w-12 h-12 text-green-500 animate-pulse" />
            <h2 className="text-2xl font-bold text-white">Cadastro Confirmado!</h2>
            <p className="text-gray-400 text-sm">Sua jornada está prestes a começar. Redirecionando...</p>
          </div>
        )}

        {status === "error" && (
          <div className="flex flex-col items-center gap-4">
            <AlertCircle className="w-12 h-12 text-red-500" />
            <h2 className="text-2xl font-bold text-white">Ops, algo deu errado!</h2>
            <p className="text-red-400 text-sm mb-4">{errorMsg}</p>
            <button
              onClick={() => router.push("/login")}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold transition-all"
            >
              Ir para o Login
            </button>
          </div>
        )}
      </div>
    </div>
  );
}