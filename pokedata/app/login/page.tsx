"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import { Loader2, AlertCircle, LogIn, Mail, Lock } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg("");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setIsLoading(false);

    if (error) {
      setErrorMsg("E-mail ou senha incorretos.");
    } else {
      router.push("/dashboard");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950 px-4 animate-fade-in">
      {/* Container Principal */}
      <div className="max-w-sm w-full bg-gray-800 border-4 border-gray-950 rounded-3xl shadow-neo p-8">
        
        <div className="text-center mb-8">
          <h2 className="text-2xl font-black uppercase tracking-widest text-white mb-2">Login</h2>
          <p className="text-gray-400 font-bold text-xs uppercase tracking-widest">Acesse sua Pokédex</p>
        </div>

        {errorMsg && (
          <div className="mb-6 p-4 bg-red-600 border-4 border-gray-950 rounded-xl flex gap-3 text-white text-xs font-black uppercase tracking-widest animate-fade-in">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        
        <form onSubmit={handleLogin} className="space-y-5">
          <div className="relative">
            <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">E-mail</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3.5 text-gray-500" size={18} />
              <input
                type="email"
                required
                className="w-full pl-10 pr-4 py-3 bg-gray-950 border-4 border-gray-950 rounded-2xl text-white font-bold text-sm outline-none focus:border-[#00E5FF] transition-colors shadow-inner"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="relative">
            <div className="flex items-center justify-between mb-2">
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Senha</label>
              <Link href="/forgot-password" className="text-[9px] font-black text-[#00E5FF] uppercase hover:underline">
                Esqueceu a senha?
              </Link>
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-3.5 text-gray-500" size={18} />
              <input
                type="password"
                required
                className="w-full pl-10 pr-4 py-3 bg-gray-950 border-4 border-gray-950 rounded-2xl text-white font-bold text-sm outline-none focus:border-[#00E5FF] transition-colors shadow-inner"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-4 bg-[#00E5FF] border-4 border-gray-950 rounded-2xl text-gray-950 font-black text-sm uppercase tracking-widest hover:bg-cyan-400 transition-all shadow-neo active:translate-y-1 active:shadow-none flex items-center justify-center gap-2"
          >
            {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><LogIn size={18} /> Entrar</>}
          </button>
        </form>

        <p className="mt-8 text-center text-[10px] font-black text-gray-500 uppercase tracking-widest">
          Novo por aqui?{" "}
          <Link href="/register" className="text-white hover:text-[#00E5FF] underline transition-colors">
            Crie sua conta
          </Link>
        </p>
      </div>
    </div>
  );
}