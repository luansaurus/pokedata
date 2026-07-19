"use client";
import { useState, useEffect } from "react";
import { ArrowUp, ArrowDown } from "lucide-react";

export default function ScrollControls() {
  const [isVisible, setIsVisible] = useState(false);

  // Monitora o scroll para mostrar/esconder o botão de subir
  useEffect(() => {
    const toggleVisibility = () => {
      setIsVisible(window.scrollY > 300);
    };
    window.addEventListener("scroll", toggleVisibility);
    return () => window.removeEventListener("scroll", toggleVisibility);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const scrollToBottom = () => {
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "smooth" });
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3">
      {/* Botão de Subir - Só aparece após scroll */}
      <button
        onClick={scrollToTop}
        className={`p-4 bg-[#00E5FF] border-4 border-gray-950 rounded-2xl shadow-neo transition-all duration-300 hover:bg-cyan-400 active:translate-y-1 ${
          isVisible ? "opacity-100 scale-100" : "opacity-0 scale-0 pointer-events-none"
        }`}
      >
        <ArrowUp size={24} className="text-gray-950" strokeWidth={4} />
      </button>

      {/* Botão de Descer */}
      <button
        onClick={scrollToBottom}
        className="p-4 bg-gray-800 border-4 border-gray-950 rounded-2xl shadow-neo transition-all hover:bg-gray-700 active:translate-y-1"
      >
        <ArrowDown size={24} className="text-white" strokeWidth={4} />
      </button>
    </div>
  );
}