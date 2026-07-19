"use client";
import { useState } from "react";
import Header from "../../components/Header";
import Abilities from "../../components/geral/Abilities";
import Moves from "../../components/geral/Moves";
import Items from "../../components/geral/Items";

export default function GeralPage() {
  const [activeTab, setActiveTab] = useState<'moves' | 'abilities' | 'items'>('moves');

  return (
    <div className="min-h-screen bg-gray-900 text-white font-sans pb-20">
      <Header />
      <main className="max-w-6xl mx-auto p-4 md:p-8 animate-fade-in">
        <h1 className="text-3xl md:text-4xl font-black uppercase tracking-widest mb-8">Informações gerais</h1>
        
        <div className="grid grid-cols-3 gap-2 mb-8 p-2 bg-gray-800 border-4 border-gray-950 rounded-2xl shadow-neo">
          {[
            { id: 'moves', label: 'Golpes' },
            { id: 'abilities', label: 'Habilidades' },
            { id: 'items', label: 'Itens' }
          ].map((tab) => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id as any)}
              className={`py-4 font-black text-[10px] sm:text-xs uppercase tracking-widest rounded-xl transition-all ${
                activeTab === tab.id ? "bg-[#00E5FF] text-gray-950 shadow-neo" : "text-gray-400 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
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