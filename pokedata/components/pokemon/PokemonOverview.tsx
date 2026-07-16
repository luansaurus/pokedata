"use client";

import { useState, useEffect } from "react";
import { 
  ShieldPlus, Sparkles, Gamepad2, Map, Crosshair, 
  Loader2, Info, ChevronDown 
} from "lucide-react";

interface GameInfo {
  id: number;
  api_name: string;
  title: string;
  console: string;
  generation: number;
  version_group: string;
  logo?: string;
}

interface PokemonOverviewProps {
  pokemonData: any;
  dbGames: GameInfo[];
  dbTypes: any[];
  accentColor: string;
}

export default function PokemonOverview({ pokemonData, dbGames, dbTypes, accentColor }: PokemonOverviewProps) {
  // Controle de Seções Colapsáveis (Todas começam abertas por padrão)
  const [sections, setSections] = useState({
    stats: true,
    types: true,
    abilities: true,
    games: true
  });

  const toggleSection = (section: keyof typeof sections) => {
    setSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  // Estados de Interação das Habilidades
  const [activeAbility, setActiveAbility] = useState<string | null>(null);
  const [abilityEffect, setAbilityEffect] = useState<string | null>(null);
  const [loadingAbility, setLoadingAbility] = useState(false);

  const [typeEffectiveness, setTypeEffectiveness] = useState<Record<string, number>>({});

  // Cálculo de Fraquezas, Resistências e Imunidades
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
      } catch (e) {
        console.error("Erro ao calcular tipos", e);
      }
    };
    if (dbTypes.length > 0) calculateEffectiveness();
  }, [pokemonData.types, dbTypes]);

  // Busca da descrição da habilidade sob demanda (Lazy Load)
  const handleAbilityClick = async (abilityObj: any) => {
    if (activeAbility === abilityObj.name) {
      setActiveAbility(null);
      return;
    }
    setActiveAbility(abilityObj.name);
    setLoadingAbility(true);
    try {
      const res = await fetch(abilityObj.url);
      const data = await res.json();
      const effectEntry = data.effect_entries.find((e: any) => e.language.name === "en");
      setAbilityEffect(effectEntry ? effectEntry.short_effect : "Descrição não encontrada.");
    } catch (e) {
      setAbilityEffect("Erro ao carregar a habilidade.");
    } finally {
      setLoadingAbility(false);
    }
  };

  const getStatColor = (val: number) => {
    if (val >= 110) return "bg-green-500";
    if (val >= 80) return "bg-blue-500";
    if (val >= 50) return "bg-yellow-500";
    return "bg-red-500";
  };

  const weaknesses = Object.entries(typeEffectiveness).filter(([_, mult]) => mult > 1);
  const resistances = Object.entries(typeEffectiveness).filter(([_, mult]) => mult < 1 && mult > 0);
  const immunities = Object.entries(typeEffectiveness).filter(([_, mult]) => mult === 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start animate-fade-in">
      
      {/* COLUNA ESQUERDA: STATS E FRAQUEZAS */}
      <div className="flex flex-col gap-6">
        
        {/* CARD: BASE STATS */}
        <div className="bg-gray-800/40 border border-gray-700/50 rounded-2xl overflow-hidden shadow-lg">
          <button 
            onClick={() => toggleSection("stats")} 
            className="w-full p-5 flex items-center justify-between bg-gray-800 hover:bg-gray-700/80 transition-colors"
          >
            <h3 className="text-xl font-bold flex items-center gap-2">
              <ShieldPlus style={{ color: accentColor }} /> Base Stats
            </h3>
            <ChevronDown className={`text-gray-400 transition-transform duration-300 ${sections.stats ? "rotate-180" : ""}`} />
          </button>
          
          {sections.stats && (
            <div className="p-6 border-t border-gray-700/50 space-y-4 bg-gray-800/20">
              {pokemonData.stats.map((s: any) => (
                <div key={s.stat.name} className="flex items-center gap-4">
                  <span className="w-32 text-sm font-bold text-gray-400 uppercase tracking-wider">{s.stat.name.replace("-", " ")}</span>
                  <span className="w-8 text-right font-mono font-bold">{s.base_stat}</span>
                  <div className="flex-1 h-3 bg-gray-900 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${getStatColor(s.base_stat)}`} style={{ width: `${Math.min((s.base_stat / 255) * 100, 100)}%` }} />
                  </div>
                </div>
              ))}
              <div className="flex items-center gap-4 pt-4 border-t border-gray-700/50 mt-4">
                <span className="w-32 text-sm font-black text-white uppercase tracking-wider">Total</span>
                <span className="w-8 text-right font-mono font-black text-lg" style={{ color: accentColor }}>
                  {pokemonData.stats.reduce((acc: number, cur: any) => acc + cur.base_stat, 0)}
                </span>
                <div className="flex-1"></div>
              </div>
            </div>
          )}
        </div>

        {/* CARD: EFETIVIDADE DE TIPOS */}
        <div className="bg-gray-800/40 border border-gray-700/50 rounded-2xl overflow-hidden shadow-lg">
          <button 
            onClick={() => toggleSection("types")} 
            className="w-full p-5 flex items-center justify-between bg-gray-800 hover:bg-gray-700/80 transition-colors"
          >
            <h3 className="text-xl font-bold flex items-center gap-2">
              <Crosshair className="text-red-500" /> Efetividade de Tipos
            </h3>
            <ChevronDown className={`text-gray-400 transition-transform duration-300 ${sections.types ? "rotate-180" : ""}`} />
          </button>
          
          {sections.types && (
            <div className="p-6 border-t border-gray-700/50 space-y-6 bg-gray-800/20">
              {weaknesses.length > 0 && (
                <div>
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 block">Fraquezas (Toma mais dano)</span>
                  <div className="flex flex-wrap gap-2">
                    {weaknesses.map(([tName, mult]) => {
                      const tInfo = dbTypes.find(t => t.name === tName);
                      return (
                        <div key={tName} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold uppercase text-white border border-white/20 shadow-sm" style={{ backgroundColor: tInfo?.color || "#4B5563" }}>
                          {tInfo?.icon && <img src={tInfo.icon} alt={tName} className="w-3.5 h-3.5" />}
                          {tName} <span className="bg-black/40 px-1.5 py-0.5 rounded text-xs">{mult}x</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              {resistances.length > 0 && (
                <div>
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 block">Resistências (Toma menos dano)</span>
                  <div className="flex flex-wrap gap-2">
                    {resistances.map(([tName, mult]) => {
                      const tInfo = dbTypes.find(t => t.name === tName);
                      return (
                        <div key={tName} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold uppercase text-white border border-white/20 opacity-85 shadow-sm" style={{ backgroundColor: tInfo?.color || "#4B5563" }}>
                          {tInfo?.icon && <img src={tInfo.icon} alt={tName} className="w-3.5 h-3.5" />}
                          {tName} <span className="bg-black/40 px-1.5 py-0.5 rounded text-xs">{mult}x</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              {immunities.length > 0 && (
                <div>
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 block">Imunidades (Não toma dano)</span>
                  <div className="flex flex-wrap gap-2">
                    {immunities.map(([tName]) => {
                      const tInfo = dbTypes.find(t => t.name === tName);
                      return (
                        <div key={tName} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold uppercase text-white border border-white/20 grayscale shadow-sm" style={{ backgroundColor: tInfo?.color || "#4B5563" }}>
                          {tInfo?.icon && <img src={tInfo.icon} alt={tName} className="w-3.5 h-3.5" />}
                          {tName} <span className="bg-black/60 px-1.5 py-0.5 rounded text-xs">0x</span>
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

      {/* COLUNA DIREITA: HABILIDADES E JOGOS */}
      <div className="flex flex-col gap-6">
        
        {/* CARD: HABILIDADES */}
        <div className="bg-gray-800/40 border border-gray-700/50 rounded-2xl overflow-hidden shadow-lg">
          <button 
            onClick={() => toggleSection("abilities")} 
            className="w-full p-5 flex items-center justify-between bg-gray-800 hover:bg-gray-700/80 transition-colors"
          >
            <h3 className="text-xl font-bold flex items-center gap-2">
              <Sparkles className="text-yellow-500" /> Habilidades
            </h3>
            <ChevronDown className={`text-gray-400 transition-transform duration-300 ${sections.abilities ? "rotate-180" : ""}`} />
          </button>
          
          {sections.abilities && (
            <div className="p-6 border-t border-gray-700/50 space-y-3 bg-gray-800/20">
              {pokemonData.abilities.map((a: any) => {
                const isActive = activeAbility === a.ability.name;
                return (
                  <div key={a.ability.name} className={`bg-gray-900 border transition-colors rounded-xl overflow-hidden ${isActive ? "border-blue-500" : "border-gray-700 hover:border-gray-500"}`}>
                    <button onClick={() => handleAbilityClick(a.ability)} className="w-full p-4 flex justify-between items-center text-left active:bg-gray-800">
                      <span className="font-bold capitalize text-lg flex items-center gap-2">
                        <Info size={16} className={isActive ? "text-blue-500" : "text-gray-500"} />
                        {a.ability.name.replace("-", " ")}
                      </span>
                      {a.is_hidden && <span className="bg-blue-500/20 text-blue-400 text-xs px-2 py-1 rounded font-bold uppercase tracking-wider">Hidden</span>}
                    </button>
                    {isActive && (
                      <div className="px-4 pb-4 pt-1 bg-gray-800/50 text-sm text-gray-300 border-t border-gray-800 animate-fade-in">
                        {loadingAbility ? <Loader2 size={16} className="animate-spin text-blue-500" /> : <p>{abilityEffect}</p>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* CARD: POKÉDEX POR JOGO (NÃO CLICÁVEL COM LOGO E GRID 3 COLUNAS) */}
        <div className="bg-gray-800/40 border border-gray-700/50 rounded-2xl overflow-hidden shadow-lg">
          <button 
            onClick={() => toggleSection("games")} 
            className="w-full p-5 flex items-center justify-between bg-gray-800 hover:bg-gray-700/80 transition-colors"
          >
            <h3 className="text-xl font-bold flex items-center gap-2">
              <Gamepad2 className="text-purple-500" /> Disponível em
            </h3>
            <ChevronDown className={`text-gray-400 transition-transform duration-300 ${sections.games ? "rotate-180" : ""}`} />
          </button>
          
          {sections.games && (
            <div className="p-6 border-t border-gray-700/50 bg-gray-800/20">
              <div className="flex flex-col gap-4 max-h-[500px] overflow-y-auto custom-scrollbar pr-2">
                {(() => {
                  const presentInGames = new Set<string>();
                  
                  // Mapeamento dos jogos normais
                  pokemonData.game_indices.forEach((g: any) => presentInGames.add(g.version.name));

                  // Mapeamento das novas gerações pelos Moves
                  pokemonData.moves.forEach((m: any) => {
                    m.version_group_details.forEach((vgd: any) => {
                      presentInGames.add(vgd.version_group.name);
                    });
                  });

                  // Agrupador de consoles na ordem decrescente (do mais novo para o mais antigo)
                  const consoleMap: Record<string, GameInfo[]> = { 
                    "Nintendo Switch": [], "Nintendo 3DS": [], "Nintendo DS": [], 
                    "GBA": [], "Game Boy Color": [], "Game Boy": [] 
                  };
                  
                  const sortedDbGames = [...dbGames].sort((a, b) => b.id - a.id);

                  sortedDbGames.forEach(game => {
                    if ((presentInGames.has(game.api_name) || presentInGames.has(game.version_group)) && consoleMap[game.console]) {
                      consoleMap[game.console].push(game);
                    }
                  });

                  let hasGames = false;

                  // Função auxiliar para identificar se é um jogo de DLC
                  const isDlc = (title: string, apiName: string) => {
                    return /disk|mask|dlc|expansion/i.test(title) || /teal-mask|indigo-disk/i.test(apiName);
                  };

                  return (
                    <>
                      {Object.entries(consoleMap).map(([consoleName, games]) => {
                        if (games.length === 0) return null;
                        hasGames = true;
                        return (
                          <div key={consoleName} className="bg-gray-900 border border-gray-700 p-4 rounded-xl animate-fade-in">
                            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-3 flex items-center gap-1.5">
                              <Map size={14} /> {consoleName}
                            </span>
                            
                            {/* Grid compacto de 3 colunas para exibição limpa de logos */}
                            <div className="grid grid-cols-3 gap-3">
                              {games.map(game => (
                                <div 
                                  key={game.api_name} 
                                  className="relative group bg-gray-800 border border-gray-700/60 p-3 rounded-xl flex flex-col items-center gap-2 hover:border-gray-500 transition-all cursor-default select-none overflow-hidden"
                                >
                                  {/* Selo indicador de DLC se o jogo pertencer a uma expansão */}
                                  {isDlc(game.title, game.api_name) && (
                                    <span className="absolute top-1 right-1 bg-yellow-500 text-[8px] font-black text-black px-1 rounded uppercase tracking-wider shadow">
                                      DLC
                                    </span>
                                  )}
                                  
                                  {game.logo ? (
                                    <img 
                                      src={game.logo} 
                                      alt={game.title} 
                                      className="w-10 h-10 object-contain drop-shadow-sm group-hover:scale-110 transition-transform duration-300" 
                                    />
                                  ) : (
                                    <div className="w-10 h-10 bg-gray-950/40 rounded flex items-center justify-center">
                                      <Gamepad2 size={16} className="text-gray-600" />
                                    </div>
                                  )}
                                  
                                  <span className="text-[10px] font-bold text-gray-300 text-center leading-tight">
                                    {game.title}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                      {!hasGames && <span className="text-gray-500 italic text-center">Nenhum registro oficial encontrado.</span>}
                    </>
                  );
                })()}
              </div>
            </div>
          )}
        </div>
      </div>

    </div>
  );
}