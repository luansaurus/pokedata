"use client";

import { useState, useEffect } from "react";
import { ShieldPlus, Sparkles, Gamepad2, Map, Crosshair, Loader2, Info, ChevronDown } from "lucide-react";

interface GameInfo { id: number; api_name: string; title: string; console: string; generation: number; version_group: string; logo?: string; }

interface PokemonOverviewProps {
  pokemonData: any;
  dbGames: GameInfo[];
  dbTypes: any[];
  accentColor: string;
  onChangeTab: (tab: "info" | "moves" | "evolutions" | "encounters", gameApiName?: string) => void;
}

export default function PokemonOverview({ pokemonData, dbGames, dbTypes, accentColor, onChangeTab }: PokemonOverviewProps) {
  const [sections, setSections] = useState({ stats: true, types: true, abilities: true, games: true });
  const [activeAbility, setActiveAbility] = useState<string | null>(null);
  const [abilityEffect, setAbilityEffect] = useState<string | null>(null);
  const [loadingAbility, setLoadingAbility] = useState(false);
  const [typeEffectiveness, setTypeEffectiveness] = useState<Record<string, number>>({});

  const toggleSection = (section: keyof typeof sections) => {
    setSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  useEffect(() => {
    const calculateEffectiveness = async () => {
      const chart: Record<string, number> = {};
      dbTypes.forEach(t => chart[t.name] = 1);
      try {
        for (const pt of pokemonData.types) {
          const res = await fetch(pt.type.url);
          const typeData = await res.json();
          const damage = typeData.damage_relations;
          damage.double_damage_from.forEach((t: any) => { if (chart[t.name] !== undefined) chart[t.name] *= 2; });
          damage.half_damage_from.forEach((t: any) => { if (chart[t.name] !== undefined) chart[t.name] *= 0.5; });
          damage.no_damage_from.forEach((t: any) => { if (chart[t.name] !== undefined) chart[t.name] *= 0; });
        }
        setTypeEffectiveness(chart);
      } catch (e) { console.error(e); }
    };
    if (dbTypes.length > 0) calculateEffectiveness();
  }, [pokemonData.types, dbTypes]);

  const handleAbilityClick = async (abilityObj: any) => {
    if (activeAbility === abilityObj.name) { setActiveAbility(null); return; }
    setActiveAbility(abilityObj.name);
    setLoadingAbility(true);
    try {
      const res = await fetch(abilityObj.url);
      const data = await res.json();
      const effectEntry = data.effect_entries.find((e: any) => e.language.name === "en");
      setAbilityEffect(effectEntry ? effectEntry.short_effect : "Descrição não encontrada.");
    } catch (e) { setAbilityEffect("Erro ao carregar."); } finally { setLoadingAbility(false); }
  };

  const weaknesses = Object.entries(typeEffectiveness).filter(([_, mult]) => mult > 1);
  const resistances = Object.entries(typeEffectiveness).filter(([_, mult]) => mult < 1 && mult > 0);
  const immunities = Object.entries(typeEffectiveness).filter(([_, mult]) => mult === 0);

  const isDlc = (title: string, apiName: string) => /disk|mask|dlc|expansion|armor|tundra/i.test(title) || /teal-mask|indigo-disk/i.test(apiName);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start animate-fade-in">
      <div className="flex flex-col gap-6">
        {/* BASE STATS */}
        <div className="bg-gray-800/40 border border-gray-700/50 rounded-2xl overflow-hidden shadow-lg">
          <button onClick={() => toggleSection("stats")} className="w-full p-5 flex items-center justify-between bg-gray-800 hover:bg-gray-700/80 transition-colors">
            <h3 className="text-xl font-bold flex items-center gap-2"><ShieldPlus style={{ color: accentColor }} /> Base Stats</h3>
            <ChevronDown className={`text-gray-400 transition-transform duration-300 ${sections.stats ? "rotate-180" : ""}`} />
          </button>
          {sections.stats && (
            <div className="p-6 border-t border-gray-700/50 space-y-4 bg-gray-800/20 font-mono">
              {pokemonData.stats.map((s: any) => (
                <div key={s.stat.name} className="flex items-center gap-4">
                  <span className="w-32 text-sm font-bold text-gray-400 uppercase font-sans">{s.stat.name.replace("-", " ")}</span>
                  <span className="w-8 text-right font-bold">{s.base_stat}</span>
                  <div className="flex-1 h-3 bg-gray-900 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${s.base_stat >= 110 ? "bg-green-500" : s.base_stat >= 80 ? "bg-blue-500" : s.base_stat >= 50 ? "bg-yellow-500" : "bg-red-500"}`} style={{ width: `${(s.base_stat / 255) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* TYPE EFFECTIVENESS */}
        <div className="bg-gray-800/40 border border-gray-700/50 rounded-2xl overflow-hidden shadow-lg">
          <button onClick={() => toggleSection("types")} className="w-full p-5 flex items-center justify-between bg-gray-800 hover:bg-gray-700/80 transition-colors">
            <h3 className="text-xl font-bold flex items-center gap-2"><Crosshair className="text-red-500" /> Efetividade de Tipos</h3>
            <ChevronDown className={`text-gray-400 transition-transform duration-300 ${sections.types ? "rotate-180" : ""}`} />
          </button>
          {sections.types && (
            <div className="p-6 border-t border-gray-700/50 space-y-6 bg-gray-800/20">
              {weaknesses.length > 0 && (
                <div>
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 block">Fraquezas</span>
                  <div className="flex flex-wrap gap-2">
                    {weaknesses.map(([tName, mult]) => {
                      const tInfo = dbTypes.find(t => t.name === tName);
                      return (
                        <div key={tName} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold uppercase text-white border border-white/20" style={{ backgroundColor: tInfo?.color || "#4B5563" }}>
                          {tInfo?.icon && <img src={tInfo.icon} alt={tName} className="w-3.5 h-3.5" />} {tName} <span className="bg-black/40 px-1.5 py-0.5 rounded text-xs">{mult}x</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-6">
        {/* ABILITIES */}
        <div className="bg-gray-800/40 border border-gray-700/50 rounded-2xl overflow-hidden shadow-lg">
          <button onClick={() => toggleSection("abilities")} className="w-full p-5 flex items-center justify-between bg-gray-800 hover:bg-gray-700/80 transition-colors">
            <h3 className="text-xl font-bold flex items-center gap-2"><Sparkles className="text-yellow-500" /> Habilidades</h3>
            <ChevronDown className={`text-gray-400 transition-transform duration-300 ${sections.abilities ? "rotate-180" : ""}`} />
          </button>
          {sections.abilities && (
            <div className="p-6 border-t border-gray-700/50 space-y-3 bg-gray-800/20">
              {pokemonData.abilities.map((a: any) => (
                <div key={a.ability.name} className={`bg-gray-900 border rounded-xl overflow-hidden ${activeAbility === a.ability.name ? "border-blue-500" : "border-gray-700"}`}>
                  <button onClick={() => handleAbilityClick(a.ability)} className="w-full p-4 flex justify-between items-center text-left capitalize font-bold">
                    <span>{a.ability.name.replace("-", " ")}</span>
                    {a.is_hidden && <span className="bg-blue-500/20 text-blue-400 text-xs px-2 py-1 rounded">Hidden</span>}
                  </button>
                  {activeAbility === a.ability.name && (
                    <div className="px-4 pb-4 text-sm text-gray-300">
                      {loadingAbility ? <Loader2 size={16} className="animate-spin text-blue-500" /> : <p>{abilityEffect}</p>}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* DISPONÍVEL EM (BOTÕES INTEGRADOS) */}
        <div className="bg-gray-800/40 border border-gray-700/50 rounded-2xl overflow-hidden shadow-lg">
          <button onClick={() => toggleSection("games")} className="w-full p-5 flex items-center justify-between bg-gray-800 hover:bg-gray-700/80 transition-colors">
            <h3 className="text-xl font-bold flex items-center gap-2"><Gamepad2 className="text-purple-500" /> Disponível em</h3>
            <ChevronDown className={`text-gray-400 transition-transform duration-300 ${sections.games ? "rotate-180" : ""}`} />
          </button>
          {sections.games && (
            <div className="p-6 border-t border-gray-700/50 bg-gray-800/20">
              <div className="flex flex-col gap-4 max-h-[500px] overflow-y-auto custom-scrollbar pr-2">
                {(() => {
                  const presentInGames = new Set<string>();
                  pokemonData.game_indices.forEach((g: any) => presentInGames.add(g.version.name));
                  pokemonData.moves.forEach((m: any) => m.version_group_details.forEach((vgd: any) => presentInGames.add(vgd.version_group.name)));

                  const consoleMap: Record<string, GameInfo[]> = { "Nintendo Switch": [], "Nintendo 3DS": [], "Nintendo DS": [], "GBA": [] };
                  [...dbGames].sort((a, b) => b.id - a.id).forEach(game => {
                    if ((presentInGames.has(game.api_name) || presentInGames.has(game.version_group)) && consoleMap[game.console]) {
                      consoleMap[game.console].push(game);
                    }
                  });

                  return Object.entries(consoleMap).map(([consoleName, games]) => {
                    if (games.length === 0) return null;
                    return (
                      <div key={consoleName} className="bg-gray-900 border border-gray-700 p-4 rounded-xl">
                        <span className="text-xs font-bold text-gray-400 uppercase mb-3 flex items-center gap-1.5"><Map size={14} /> {consoleName}</span>
                        <div className="grid grid-cols-3 gap-3">
                          {games.map(game => (
                            <button 
                              key={game.api_name} 
                              onClick={() => onChangeTab("encounters", game.api_name)}
                              className="relative bg-gray-800 border border-gray-700/60 p-3 rounded-xl flex flex-col items-center gap-2 hover:border-blue-500 hover:bg-gray-700/60 transition-all overflow-hidden text-center"
                            >
                              {isDlc(game.title, game.api_name) && <span className="absolute top-1 right-1 bg-yellow-500 text-[8px] font-black text-black px-1 rounded">DLC</span>}
                              {game.logo ? <img src={game.logo} alt={game.title} className="w-10 h-10 object-contain" /> : <Gamepad2 size={16} className="text-gray-500" />}
                              <span className="text-[10px] font-bold text-gray-300 leading-tight">{game.title}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}