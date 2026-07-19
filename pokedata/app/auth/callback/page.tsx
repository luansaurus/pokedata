"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabase";
import { Loader2, CheckCircle2, AlertCircle, Zap } from "lucide-react";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [status, setStatus] = useState<"confirming" | "success" | "error">("confirming");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) {
        setStatus("success");
        setTimeout(() => router.push("/dashboard"), 2000);
      }
    });

    const timeout = setTimeout(() => {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session) {
          router.push("/dashboard");
        } else {
          setStatus("error");
          setErrorMsg("Não conseguimos confirmar sua sessão automaticamente.");
        }
      });
    }, 8000);

    return () => {
      subscription.unsubscribe();
      clearTimeout(timeout);
    };
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950 px-4 animate-fade-in">
      {/* Container Neo-Brutalista */}
      <div className="max-w-sm w-full bg-gray-800 border-4 border-gray-950 rounded-3xl shadow-neo p-8 text-center">
        
        {status === "confirming" && (
          <div className="flex flex-col items-center gap-6">
            <div className="w-20 h-20 bg-gray-950 border-4 border-gray-900 rounded-full flex items-center justify-center shadow-inner">
              <Loader2 className="w-10 h-10 text-[#00E5FF] animate-spin" strokeWidth={3} />
            </div>
            <div>
              <h2 className="text-xl font-black uppercase tracking-widest text-white mb-2">Validando Insígnia</h2>
              <p className="text-gray-400 font-bold text-xs uppercase tracking-widest">Aguarde enquanto autenticamos seu perfil...</p>
            </div>
          </div>
        )}

        {status === "success" && (
          <div className="flex flex-col items-center gap-6">
            <div className="w-20 h-20 bg-emerald-500 border-4 border-gray-950 rounded-full flex items-center justify-center shadow-neo">
              <CheckCircle2 className="w-10 h-10 text-gray-950" strokeWidth={3} />
            </div>
            <div>
              <h2 className="text-xl font-black uppercase tracking-widest text-white mb-2">Cadastro Confirmado!</h2>
              <p className="text-gray-400 font-bold text-xs uppercase tracking-widest">Sua jornada está prestes a começar.</p>
            </div>
          </div>
        )}

        {status === "error" && (
          <div className="flex flex-col items-center gap-6">
            <div className="w-20 h-20 bg-red-600 border-4 border-gray-950 rounded-full flex items-center justify-center shadow-neo">
              <AlertCircle className="w-10 h-10 text-white" strokeWidth={3} />
            </div>
            <div>
              <h2 className="text-xl font-black uppercase tracking-widest text-white mb-2">Ops! Falha na rede</h2>
              <p className="text-red-400 font-bold text-xs uppercase tracking-widest mb-6">{errorMsg}</p>
              <button
                onClick={() => router.push("/login")}
                className="w-full py-4 bg-gray-950 border-4 border-gray-950 rounded-2xl font-black text-white uppercase tracking-widest hover:bg-gray-700 transition-all shadow-neo active:translate-y-1 active:shadow-none"
              >
                Voltar ao Login
              </button>
            </div>
          </div>
        )}
      </div>
      
      {/* Decoração de fundo sutil */}
      <Zap className="fixed top-10 right-10 text-gray-900 w-32 h-32" />
    </div>
  );
}