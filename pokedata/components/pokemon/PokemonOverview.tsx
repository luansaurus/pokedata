"use client";

import { useState } from "react";
import { ShieldPlus, Sparkles, Loader2 } from "lucide-react";

interface GameInfo { id: number; api_name: string; title: string; console: string; generation: number; version_group: string; logo?: string; }

interface PokemonOverviewProps {
  pokemonData: any;
  dbGames: GameInfo[];
  dbTypes: any[];
  accentColor: string;
  onChangeTab?: (tab: "info" | "moves" | "evolutions" | "encounters", gameApiName?: string) => void;
  onlyStats?: boolean; // Propriedade nova para facilitar a exibição
}

export default function PokemonOverview({ pokemonData, dbGames, dbTypes, accentColor, onChangeTab, onlyStats }: PokemonOverviewProps) {
  const [activeAbility, setActiveAbility] = useState<string | null>(null);
  const [abilityEffect, setAbilityEffect] = useState<string | null>(null);
  const [loadingAbility, setLoadingAbility] = useState(false);

  const handleAbilityClick = async (abilityObj: any) => {
    if (activeAbility === abilityObj.name) { setActiveAbility(null); return; }
    setActiveAbility(abilityObj.name);
    setLoadingAbility(true);
    try {
      const res = await fetch(abilityObj.url);
      const data = await res.json();
      const effectEntry = data.effect_entries.find((e: any) => e.language.name === "en");
      setAbilityEffect(effectEntry ? effectEntry.short_effect : "Descrição não encontrada na API.");
    } catch (e) { 
      setAbilityEffect("Erro de conexão ao buscar descrição."); 
    } finally { 
      setLoadingAbility(false); 
    }
  };

  return (
    <div className="flex flex-col gap-4 animate-fade-in w-full">
      
      {/* 1. STATUS BASE */}
      <div className="bg-transparent">
        <h3 className="text-xs font-black uppercase tracking-widest flex items-center gap-1.5 mb-2 border-b-2 border-gray-950/20 pb-1">
          <ShieldPlus size={14} className="text-gray-950" /> Base Stats
        </h3>
        
        <div className="space-y-1.5 font-mono text-[10px]">
          {pokemonData.stats.map((s: any) => {
            const statName = s.stat.name.replace("special-attack", "Sp. Atk").replace("special-defense", "Sp. Def");
            const barWidth = Math.min((s.base_stat / 255) * 100, 100);
            
            // Lógica de cores baseada nas telas originais
            let barColor = "bg-red-500";
            if (s.base_stat >= 110) barColor = "bg-[#00E5FF]"; // Azul de destaque
            else if (s.base_stat >= 80) barColor = "bg-green-500";
            else if (s.base_stat >= 50) barColor = "bg-yellow-400";

            return (
              <div key={s.stat.name} className="flex items-center gap-2 w-full">
                <span className="w-16 sm:w-20 font-black uppercase tracking-tight text-gray-800">{statName}</span>
                <span className="w-6 font-black text-right">{s.base_stat}</span>
                <div className="flex-1 h-2.5 bg-gray-950/20 rounded-full overflow-hidden border border-gray-950/30">
                  <div className={`h-full rounded-full ${barColor}`} style={{ width: `${barWidth}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. HABILIDADES */}
      {!onlyStats && (
        <div className="bg-transparent mt-2">
          <h3 className="text-xs font-black uppercase tracking-widest flex items-center gap-1.5 mb-2 border-b-2 border-gray-950/20 pb-1">
            <Sparkles size={14} className="text-gray-950" /> Habilidades
          </h3>
          
          <div className="flex flex-col gap-1.5">
            {pokemonData.abilities.map((a: any) => (
              <div key={a.ability.name} className={`border-2 rounded-xl overflow-hidden transition-all ${activeAbility === a.ability.name ? "border-gray-950 bg-gray-900 shadow-neo text-white" : "border-gray-950/40 bg-gray-100 hover:border-gray-950 text-gray-900"}`}>
                <button onClick={() => handleAbilityClick(a.ability)} className="w-full px-3 py-2 flex justify-between items-center text-left">
                  <span className="font-black uppercase text-[10px] tracking-wider">{a.ability.name.replace("-", " ")}</span>
                  {a.is_hidden && <span className="bg-poke-red text-white text-[8px] px-1.5 py-0.5 rounded font-black border border-gray-950">HIDDEN</span>}
                </button>
                
                {activeAbility === a.ability.name && (
                  <div className="px-3 pb-3 pt-1 text-[10px] font-bold text-gray-300 leading-relaxed border-t-2 border-gray-800">
                    {loadingAbility ? <Loader2 size={12} className="animate-spin text-white" /> : <p>{abilityEffect}</p>}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      
    </div>
  );
}