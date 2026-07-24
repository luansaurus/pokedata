"use client";
import { useState } from "react";
import Header from "../../components/Header";
import Abilities from "../../components/geral/Abilities";
import Moves from "../../components/geral/Moves";
import Items from "../../components/geral/Items";
import { Backpack, Sparkle, Swords } from "lucide-react";

export default function GeralPage() {
  const [activeTab, setActiveTab] = useState<'moves' | 'abilities' | 'items'>('moves');

  const TABS = [
    { id: 'moves', label: 'Golpes', icon: Swords, activeClass: "bg-[#00E5FF] text-gray-950" },
    { id: 'abilities', label: 'Habilidades', icon: Sparkle, activeClass: "bg-purple-500 text-white" },
    { id: 'items', label: 'Itens', icon: Backpack, activeClass: "bg-orange-500 text-white" }
  ] as const;

  return (
    <div className="min-h-screen bg-gray-900 text-white font-sans pb-20">
      <Header />
      <main className="max-w-6xl mx-auto p-4 md:p-8 animate-fade-in">
        <h1 className="text-3xl md:text-4xl font-black uppercase tracking-widest mb-8">Informações gerais</h1>
        
        {/* ABAS COM SUPORTE A ÍCONE E DESIGN NEO-BRUTALISTA */}
        <div className="flex flex-wrap bg-gray-950 p-2 border-4 border-gray-950 shadow-inner gap-2 w-full rounded-2xl mb-8">
          {TABS.map((tab) => {
            // 1. Extraímos o ícone para uma variável Capitalizada para o React entender como componente
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button 
                key={tab.id} 
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 min-w-[120px] flex items-center justify-center gap-2 px-3 py-4 rounded-xl font-black text-[10px] sm:text-xs uppercase tracking-widest transition-all border-2 border-gray-950 ${
                  isActive 
                    ? `${tab.activeClass} shadow-[3px_3px_0px_0px_#000] -translate-x-[2px] -translate-y-[2px]` 
                    : "bg-gray-900 text-gray-400 hover:text-white hover:bg-gray-800 border-transparent"
                } active:translate-x-[1px] active:translate-y-[1px] active:shadow-none`}
              >
                <Icon size={16} strokeWidth={isActive ? 3 : 2} className="shrink-0" />
                <span className="whitespace-nowrap">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <section className="bg-gray-800 border-4 border-gray-950 rounded-3xl p-6 shadow-neo">
          {activeTab === 'moves' && <Moves />}
          {activeTab === 'abilities' && <Abilities />}
          {activeTab === 'items' && <Items />}
        </section>
      </main>
    </div>
  );
}