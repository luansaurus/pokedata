"use client";

import Link from "next/link";
import { UserPlus, LogIn, X, Lock } from "lucide-react";

interface AuthPromptModalProps {
  open: boolean;
  title?: string;
  message?: string;
  onClose: () => void;
}

export default function AuthPromptModal({
  open,
  title = "Crie sua conta para salvar",
  message = "Você pode explorar e testar tudo livremente, mas precisa de uma conta gratuita para guardar seu progresso na nuvem.",
  onClose,
}: AuthPromptModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[130] bg-gray-950/80 flex items-center justify-center p-4 animate-fade-in backdrop-blur-sm">
      <div className="bg-gray-800 border-4 border-gray-950 p-8 rounded-3xl max-w-md w-full text-center shadow-neo relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 bg-gray-900 border-2 border-gray-950 rounded-xl text-gray-400 hover:text-white transition-colors"
          title="Fechar"
        >
          <X size={18} strokeWidth={3} />
        </button>

        <div className="bg-[#00E5FF] border-4 border-gray-950 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
          <Lock className="w-9 h-9 text-gray-950" strokeWidth={3} />
        </div>

        <h3 className="text-2xl font-black uppercase tracking-widest text-white mb-3">
          {title}
        </h3>
        <p className="text-gray-400 text-sm mb-8 font-bold leading-relaxed">
          {message}
        </p>

        <div className="flex flex-col gap-3">
          <Link
            href="/register"
            className="w-full py-3.5 bg-[#00E5FF] hover:bg-cyan-400 border-4 border-gray-950 text-gray-950 font-black uppercase tracking-wider text-xs rounded-xl transition-all shadow-neo active:translate-y-1 active:shadow-none flex items-center justify-center gap-2"
          >
            <UserPlus size={18} strokeWidth={3} /> Criar Conta Gratuita
          </Link>

          <Link
            href="/login"
            className="w-full py-3.5 bg-gray-900 hover:bg-gray-700 border-4 border-gray-950 text-white font-black uppercase tracking-wider text-xs rounded-xl transition-all shadow-neo active:translate-y-1 active:shadow-none flex items-center justify-center gap-2"
          >
            <LogIn size={18} strokeWidth={3} className="text-[#00E5FF]" /> Já tenho conta
          </Link>

          <button
            onClick={onClose}
            className="mt-1 text-[11px] font-black uppercase tracking-widest text-gray-500 hover:text-gray-300 transition-colors"
          >
            Continuar apenas explorando
          </button>
        </div>
      </div>
    </div>
  );
}