"use client";
import { useEffect, useState } from "react";
import { X, Loader2, BookOpen, BarChart3, ExternalLink } from "lucide-react";
import { supabase } from "../../lib/supabase"; 

interface PokemonModalProps {
  pokemonId: number;
  pokemonName: string;
  spriteUrl: string;
  gameApiName: string;
  onClose: () => void;
}

export default function PokemonModal({ pokemonId, pokemonName, spriteUrl, gameApiName, onClose }: PokemonModalProps) {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<{ name: string; value: number }[]>([]);
  const [moves, setMoves] = useState<{ level: number; name: string }[]>([]);
  
  // Estado para controlar a "Mini Tela" da Pokédex completa
  const [isPokedexOpen, setIsPokedexOpen] = useState(false);

  // Efeito para bloquear o scroll do fundo da tela enquanto o Modal estiver aberto
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "auto";
    };
  }, []);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);

      try {
        const { data: pokeData, error: pokeError } = await supabase
          .from("pokemon")
          .select("base_hp, base_atk, base_def, base_spa, base_spd, base_spe")
          .eq("id", pokemonId)
          .single();

        if (!pokeError && pokeData) {
          setStats([
            { name: "hp", value: pokeData.base_hp || 0 },
            { name: "attack", value: pokeData.base_atk || 0 },
            { name: "defense", value: pokeData.base_def || 0 },
            { name: "special-attack", value: pokeData.base_spa || 0 },
            { name: "special-defense", value: pokeData.base_spd || 0 },
            { name: "speed", value: pokeData.base_spe || 0 },
          ]);
        }

        const { data: gameRow } = await supabase
          .from("games")
          .select("version_group")
          .eq("api_name", gameApiName)
          .maybeSingle();

        const vgName = gameRow?.version_group || gameApiName;

        const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${pokemonId}`);
        if (res.ok) {
          const apiData = await res.json();
          
          const learnedMoves = apiData.moves.reduce((acc: any[], moveObj: any) => {
            const details = moveObj.version_group_details.find(
              (d: any) => d.version_group.name === vgName && d.move_learn_method.name === 'level-up'
            );
            if (details) {
              acc.push({ name: moveObj.move.name, level: details.level_learned_at });
            }
            return acc;
          }, []);

          learnedMoves.sort((a: any, b: any) => a.level - b.level);
          const uniqueMoves = learnedMoves.filter((v: any, i: number, a: any[]) => a.findIndex(t => t.name === v.name) === i);
          setMoves(uniqueMoves);
        }
      } catch (e) {
        console.error("Erro ao buscar detalhes do pokemon:", e);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [pokemonId, gameApiName]);

  const getStatColor = (statName: string) => {
    if (statName === "hp") return "bg-red-400";
    if (statName === "attack") return "bg-orange-400";
    if (statName === "defense") return "bg-yellow-400";
    if (statName === "special-attack") return "bg-blue-400";
    if (statName === "special-defense") return "bg-green-400";
    if (statName === "speed") return "bg-pink-400";
    return "bg-gray-400";
  };

  const getStatLabel = (statName: string) => {
    if (statName === "hp") return "HP";
    if (statName === "special-attack") return "Sp.Atk";
    if (statName === "special-defense") return "Sp.Def";
    if (statName === "attack") return "Atk";
    if (statName === "defense") return "Def";
    if (statName === "speed") return "Spd";
    return statName.toUpperCase();
  };

  return (
    <>
      <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
        <div className="absolute inset-0 bg-gray-950/80 backdrop-blur-sm" onClick={onClose}></div>
        
        <div className="relative w-full max-w-md bg-gray-900 border-4 border-gray-950 rounded-3xl p-6 shadow-neo animate-slide-down flex flex-col max-h-[85vh]">
          
          {/* HEADER */}
          <div className="flex justify-between items-start mb-6 border-b-4 border-gray-950 pb-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-gray-800 border-2 border-gray-950 rounded-xl overflow-hidden shadow-inner flex items-center justify-center shrink-0">
                <img referrerPolicy="no-referrer"src={spriteUrl} alt={pokemonName} className="w-14 h-14 object-contain rendering-pixelated" />
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 block leading-tight">Pokédex Data</span>
                <h2 className="text-xl sm:text-2xl font-black uppercase tracking-widest text-white truncate w-40 sm:w-56 leading-none mt-1">
                  {pokemonName.replace(/-/g, ' ')}
                </h2>
                
                {/* BOTÃO LINK PARA POKÉDEX MOVIDO PARA CÁ */}
                <button 
                  onClick={() => setIsPokedexOpen(true)}
                  className="mt-2 flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-[#00E5FF] hover:text-white transition-colors w-fit bg-[#00E5FF]/10 px-2 py-1 rounded-md border border-[#00E5FF]/30"
                >
                  <BookOpen size={12} /> Ver Pokédex Completa <ExternalLink size={10} strokeWidth={3} />
                </button>
              </div>
            </div>
            <button onClick={onClose} className="p-2 bg-gray-800 border-2 border-gray-950 rounded-xl text-gray-400 hover:text-white active:scale-95 transition-all shrink-0">
              <X size={20} strokeWidth={3} />
            </button>
          </div>

          <div className="overflow-y-auto custom-scrollbar pr-2 space-y-6">
            {loading ? (
              <div className="flex justify-center py-10"><Loader2 className="animate-spin text-[#00E5FF] w-10 h-10" /></div>
            ) : (
              <>
                {/* STATS BASE */}
                <section>
                  <h3 className="flex items-center gap-2 font-black uppercase tracking-widest text-emerald-400 mb-4 text-xs">
                    <BarChart3 size={16} strokeWidth={3} /> Base Stats
                  </h3>
                  
                  {stats.length === 0 ? (
                    <p className="text-[10px] font-bold text-gray-500 uppercase">Status indisponíveis no banco.</p>
                  ) : (
                    <div className="space-y-2.5 bg-gray-950 border-2 border-gray-900 rounded-2xl p-4 shadow-inner">
                      {stats.map((s, i) => {
                        const statName = s.name;
                        const statValue = s.value;
                        const percentage = Math.min(100, Math.max(0, (statValue / 255) * 100));

                        return (
                          <div key={i} className="flex items-center gap-3 text-[10px] font-black uppercase tracking-wider">
                            <span className="w-12 text-gray-400 text-right">{getStatLabel(statName)}</span>
                            <span className="w-8 text-white text-right">{statValue}</span>
                            <div className="flex-1 bg-gray-900 h-2.5 rounded-full overflow-hidden border border-gray-800">
                              <div 
                                className={`h-full ${getStatColor(statName)}`} 
                                style={{ width: `${percentage}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* MOVES DA POKEAPI */}
                <section>
                  <h3 className="flex items-center gap-2 font-black uppercase tracking-widest text-[#00E5FF] mb-4 text-xs">
                    <BookOpen size={16} strokeWidth={3} /> Learnset <span className="text-gray-500 ml-1">({gameApiName.replace(/-/g, ' ')})</span>
                  </h3>
                  
                  {moves.length === 0 ? (
                    <p className="text-[10px] font-bold text-gray-500 uppercase">Nenhum ataque por level-up encontrado para esta versão.</p>
                  ) : (
                    <div className="space-y-2">
                      {moves.map((m, i) => (
                        <div key={i} className="flex items-center justify-between bg-gray-800 border-2 border-gray-950 rounded-xl p-3 shadow-inner hover:border-gray-700 transition-colors">
                          <span className="font-black uppercase text-xs text-white truncate w-32 sm:w-48">
                            {m.name.replace(/-/g, ' ')}
                          </span>
                          
                          <div className="flex gap-2">
                            <span className="text-[9px] font-bold uppercase tracking-widest text-gray-400 bg-gray-950 px-2 py-1 rounded border border-gray-800">
                              Level-Up
                            </span>
                            {m.level > 0 ? (
                              <span className="text-[9px] font-pixel text-[#00E5FF] bg-[#00E5FF]/10 px-2 py-1 rounded border border-[#00E5FF]/30 w-12 text-center shadow-sm">
                                Lv. {m.level}
                              </span>
                            ) : (
                              <span className="text-[9px] font-pixel text-gray-400 bg-gray-900 px-2 py-1 rounded border border-gray-800 w-12 text-center">
                                Base
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </>
            )}
          </div>
        </div>
      </div>

      {/* MINI TELA: IFRAME COM A POKÉDEX COMPLETA */}
      {isPokedexOpen && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center p-2 sm:p-6">
          <div className="absolute inset-0 bg-gray-950/90 backdrop-blur-md" onClick={() => setIsPokedexOpen(false)}></div>
          
          <div className="relative w-full h-full max-w-6xl bg-gray-900 border-4 border-gray-950 rounded-3xl overflow-hidden shadow-neo flex flex-col animate-slide-up">
            {/* Header da Mini Tela */}
            <div className="flex justify-between items-center p-3 sm:p-4 bg-gray-800 border-b-4 border-gray-950 shrink-0">
              <div className="flex items-center gap-2 text-[#00E5FF]">
                <BookOpen size={20} strokeWidth={3} />
                <span className="font-black uppercase tracking-widest text-xs sm:text-sm">Arquivo Pokédex: {pokemonName.replace(/-/g, ' ')}</span>
              </div>
              <button 
                onClick={() => setIsPokedexOpen(false)} 
                className="p-2 bg-gray-950 border-2 border-gray-800 rounded-xl text-gray-400 hover:bg-poke-red hover:text-white hover:border-red-900 active:scale-95 transition-all"
                title="Fechar Mini Tela"
              >
                <X size={18} strokeWidth={3} />
              </button>
            </div>
            
            {/* O Iframe injeta a página da Pokedex sem você sair da aba atual */}
            <div className="flex-1 w-full bg-poke-darker relative">
              <div className="absolute inset-0 flex items-center justify-center -z-10">
                <Loader2 className="w-10 h-10 text-[#00E5FF] animate-spin" />
              </div>
              <iframe
                src={`/pokedata/${pokemonName.toLowerCase().replace(/\s+/g, "-")}?hideHeader=true&game=${gameApiName}`}
                className="w-full h-full border-none z-10 bg-transparent"
                title={`Pokédex Data - ${pokemonName}`}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}