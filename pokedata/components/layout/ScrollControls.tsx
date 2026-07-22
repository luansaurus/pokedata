"use client";
import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { ArrowUp, ArrowDown } from "lucide-react";

export default function ScrollControls() {
  const pathname = usePathname();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const toggleVisibility = () => setIsVisible(window.scrollY > 300);
    window.addEventListener("scroll", toggleVisibility);
    return () => window.removeEventListener("scroll", toggleVisibility);
  }, []);

  // Na tela de boxes do Home Organizer, os botões ficam em cima dos slots
  // de pokémon e atrapalham o toque — melhor não renderizar ali.
  if (pathname?.startsWith("/home-organizer")) return null;

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });
  const scrollToBottom = () =>
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "smooth" });

  return (
    <div className="fixed bottom-24 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col gap-2 sm:gap-3">
      <button
        onClick={scrollToTop}
        className={`p-3 sm:p-4 bg-[#00E5FF] border-4 border-gray-950 rounded-2xl shadow-neo transition-all duration-300 hover:bg-cyan-400 active:translate-y-1 ${
          isVisible ? "opacity-100 scale-100" : "opacity-0 scale-0 pointer-events-none"
        }`}
      >
        <ArrowUp className="w-5 h-5 sm:w-6 sm:h-6 text-gray-950" strokeWidth={4} />
      </button>
      <button
        onClick={scrollToBottom}
        className="p-3 sm:p-4 bg-gray-800 border-4 border-gray-950 rounded-2xl shadow-neo transition-all hover:bg-gray-700 active:translate-y-1"
      >
        <ArrowDown className="w-5 h-5 sm:w-6 sm:h-6 text-white" strokeWidth={4} />
      </button>
    </div>
  );
}