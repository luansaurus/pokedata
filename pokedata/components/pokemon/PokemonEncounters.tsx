"use client";

import { useEffect, useState, useMemo } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Loader2, MapPin, AlertCircle, Gamepad2, Layers, Pickaxe, Footprints, RefreshCcw } from "lucide-react";
import { supabase } from "../../lib/supabase";


interface GameInfo { 
  id: number; 
  api_name: string; 
  title: string; 
  console: string; 
  generation: number; 
  version_group: string; 
  logo?: string; 
}

interface EncounterDetail {
  place: string;
  method: string;
  level: string;
  chance: string;
}

interface EncounterData {
  places: EncounterDetail[];
  isDlc: boolean;
  title: string;
  console: string;
  isWild: boolean;
  id: number;
}

// Dicionário para traduzir os métodos mais comuns da PokéAPI
const translateMethod = (methodName: string) => {
  const methods: Record<string, string> = {
    "walk": "Grama Alta / Caverna",
    "surf": "Surfando na Água",
    "old-rod": "Vara Velha",
    "good-rod": "Vara Boa",
    "super-rod": "Vara Super",
    "wanderer": "Visível no Mapa (Wanderer)",
    "gift": "Presente de NPC",
    "squirt-bottle": "Uso de Item",
    "headbutt": "Cabeçada em Árvore",
    "rock-smash": "Quebrando Pedras",
    "dark-grass": "Grama Escura"
  };
  return methods[methodName] || methodName.replace(/-/g, " ");
};

export default function PokemonEncounters({ pokemonData, encountersUrl, dbGames, accentColor }: { pokemonData: any, encountersUrl: string, dbGames: GameInfo[], accentColor?: string }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const selectedGameParam = searchParams.get("game");
  
  const [encounters, setEncounters] = useState<Record<string, EncounterData>>({});
  const [loading, setLoading] = useState(true);
  const [evolvesFrom, setEvolvesFrom] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<string>("all");

  useEffect(() => {
    if (selectedGameParam) setActiveFilter(selectedGameParam);
  }, [selectedGameParam]);

useEffect(() => {
    const fetchEncounters = async () => {
      try {
        setLoading(true);

        const speciesRes = await fetch(pokemonData.species.url);
        const speciesData = await speciesRes.json();
        setEvolvesFrom(speciesData.evolves_from_species?.name || null);

        // 1. Busca encontros da API
        const res = await fetch(encountersUrl);
        const wildData = await res.json();

        // 2. Busca estrutura de Pokédex do banco
        const { data: dexEntries } = await supabase
          .from("game_pokedex_pokemon")
          .select("game_pokedexes (version_group_name, name)")
          .eq("pokemon_id", pokemonData.id);

        const grouped: Record<string, EncounterData> = {};

        // A. Primeiro, preenche com dados REAIS de captura da API
        wildData.forEach((location: any) => {
          location.version_details.forEach((v: any) => {
            const apiName = v.version.name;
            const dbGame = dbGames.find(g => g.api_name === apiName);
            
            if (dbGame) {
              if (!grouped[dbGame.api_name]) {
                const isDlc = /disk|mask|dlc|expansion|armor|tundra|blueberry|kitakami/i.test(dbGame.version_group);
                grouped[dbGame.api_name] = { 
                  title: dbGame.title, console: dbGame.console, isDlc, isWild: true, id: dbGame.id, places: [] 
                };
              }
              const bestDetail = v.encounter_details[0];
              grouped[dbGame.api_name].places.push({
                place: location.location_area.name.replace(/-/g, " "),
                method: bestDetail.method.name,
                level: `${bestDetail.min_level}-${bestDetail.max_level}`,
                chance: `${bestDetail.chance}%`
              });
            }
          });
        });

        // B. Segundo: Garante que todos os jogos que ele existe na Pokedex do seu Banco estejam na lista
        dexEntries?.forEach((entry: any) => {
          const game = dbGames.find(g => g.version_group === entry.game_pokedexes.version_group_name);
          if (game && !grouped[game.api_name]) {
            grouped[game.api_name] = { 
              title: game.title, 
              console: game.console, 
              isDlc: /disk|mask|dlc|expansion|armor|tundra|blueberry|kitakami/i.test(game.version_group), 
              isWild: false, 
              id: game.id,
              places: [] // Array vazio força o card de "exclusivo/trade"
            };
          }
        });
        
        setEncounters(grouped);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchEncounters();
  }, [pokemonData, dbGames, encountersUrl]);


  const handleClearFilter = () => {
    setActiveFilter("all");
    router.push(`?tab=encounters`, { scroll: false });
  };

  const entriesToDisplay = useMemo(() => {
    return Object.values(encounters).sort((a, b) => {
      const gameA = dbGames.find(g => g.id === a.id);
      const gameB = dbGames.find(g => g.id === b.id);
      
      const genA = gameA?.generation || 0;
      const genB = gameB?.generation || 0;
      
      // ORDENAÇÃO: Geração maior primeiro, se forem iguais, ID maior primeiro
      if (genB !== genA) return genB - genA;
      return (b.id || 0) - (a.id || 0);
    });
  }, [encounters, dbGames]);

  if (loading) return <div className="flex justify-center py-10"><Loader2 className="animate-spin text-poke-red w-12 h-12" /></div>;
  
  if (Object.keys(encounters).length === 0) return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center bg-gray-800 border-4 border-gray-950 border-dashed rounded-3xl shadow-neo max-w-xl mx-auto mt-6">
      <AlertCircle className="w-16 h-16 text-gray-500 mb-4 opacity-50" />
      <h3 className="text-2xl font-black uppercase tracking-widest text-white mb-2">Habitat Desconhecido</h3>
      <p className="text-gray-400 text-sm font-bold max-w-md">Este Pokémon ainda não foi indexado nas versões mapeadas ou é exclusivo de eventos de distribuição.</p>
    </div>
  );

  return (
    <div className="animate-fade-in space-y-8">
      
      {/* Filtro Estilo Cartucho */}
      {Object.keys(encounters).length > 1 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gray-800 p-5 rounded-2xl border-4 border-gray-950 shadow-neo">
          <div>
            <h3 className="text-lg font-black uppercase tracking-widest text-white drop-shadow-sm flex items-center gap-2">
              <MapPin size={20} className="text-poke-red" /> Rotas & Habitats
            </h3>
            <p className="text-xs text-gray-400 font-bold">Presente no banco de dados de {Object.keys(encounters).length} jogos.</p>
          </div>
          
          <div className="flex gap-2">
            <select 
              className="px-4 py-3 bg-gray-950 border-2 border-gray-700 hover:border-gray-500 transition-colors rounded-xl text-white font-black uppercase text-[10px] tracking-wider shadow-inner outline-none appearance-none cursor-pointer w-full sm:w-auto" 
              style={{ borderBottomColor: accentColor, borderBottomWidth: '4px' }} 
              value={activeFilter} 
              onChange={(e) => {
                setActiveFilter(e.target.value);
                router.push(`?tab=encounters${e.target.value !== "all" ? `&game=${e.target.value}` : ''}`, { scroll: false });
              }}
            >
              <option value="all">TODAS AS VERSÕES</option>
              {Object.entries(encounters).map(([apiName, info]) => (
                <option key={apiName} value={apiName}>
                  {info.isDlc ? "DLC: " : ""}{info.title}
                </option>
              ))}
            </select>
            
            {activeFilter !== "all" && (
              <button 
                onClick={handleClearFilter} 
                className="px-4 py-3 bg-gray-900 border-2 border-gray-950 shadow-neo rounded-xl text-gray-400 hover:text-white hover:bg-gray-800 transition-all font-black uppercase text-[10px] tracking-wider active:translate-y-0.5 active:shadow-none"
              >
                Limpar
              </button>
            )}
          </div>
        </div>
      )}

      {/* Grid de Jogos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {entriesToDisplay.map((info) => (
          <div key={info.title} className="bg-gray-200 border-4 border-gray-950 p-5 rounded-2xl shadow-neo transition-transform hover:-translate-y-1 flex flex-col relative overflow-hidden group">
            
            <div className="flex justify-between items-start mb-4 border-b-4 border-gray-950/20 pb-3">
              <div>
                <h4 className="font-black text-xl uppercase tracking-widest flex items-center gap-2 text-gray-950">
                  <Gamepad2 size={20} className="text-gray-700" /> {info.title}
                </h4>
                <span className="text-[10px] uppercase font-bold tracking-widest text-gray-600 mt-1 block">
                  {info.console}
                </span>
              </div>

              {info.isDlc && (
                <span className="bg-poke-yellow text-gray-950 border-2 border-gray-950 px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest flex items-center gap-1 shadow-inner">
                  <Layers size={12} /> DLC
                </span>
              )}
            </div>
            
            <div className="flex-1">
              {info.places.length > 0 ? (
                <ul className="space-y-3 max-h-64 overflow-y-auto custom-scrollbar pr-2">
                  {info.places.map((p, idx) => (
                    <li key={idx} className="bg-white p-3 rounded-xl border-2 border-gray-950 shadow-inner group-hover:bg-gray-50 transition-colors">
                      <div className="flex justify-between items-start gap-2 mb-2">
                        <span className="text-sm font-black capitalize flex items-start gap-2 text-gray-950 leading-tight">
                          <MapPin size={16} className="text-poke-red shrink-0 mt-0.5" /> 
                          {p.place}
                        </span>
                        <span className="text-[10px] font-pixel bg-gray-950 text-[#00E5FF] px-2 py-1 rounded-lg shrink-0 shadow-inner border border-gray-700">
                          {p.chance}
                        </span>
                      </div>
                      <div className="flex justify-between items-center pl-6">
                        <span className="capitalize font-bold text-[11px] text-gray-600 flex items-center gap-1.5 uppercase tracking-wider">
                          <Footprints size={12} className="text-gray-400" /> {translateMethod(p.method)}
                        </span>
                        <span className="font-pixel text-[10px] bg-gray-300 border-2 border-gray-950 px-2 py-0.5 rounded-lg text-gray-950 shadow-neo">
                          Lv. {p.level}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="p-4 bg-gray-900 rounded-xl border-2 border-gray-950 shadow-inner text-sm flex flex-col h-full justify-center">
                  <p className="flex items-center gap-2 mb-2 font-black uppercase tracking-widest text-white text-[11px]">
                    {evolvesFrom ? (
                      <><RefreshCcw size={16} className="text-[#00E5FF]" /> Evolução Necessária</>
                    ) : (
                      <><Pickaxe size={16} className="text-poke-yellow" /> Exclusivo / Alternativo</>
                    )}
                  </p>
                  <p className="pl-6 text-gray-400 text-xs leading-relaxed font-bold">
                    {evolvesFrom 
                      ? `Não é possível encontrar ${pokemonData.name.replace(/-/g, " ")} na natureza neste jogo. Capture e evolua um ${evolvesFrom.replace(/-/g, " ")}.` 
                      : `Não encontrado na natureza. Pode ser exclusivo da outra versão do jogo, obtido via Troca, Ovos, Fósseis ou Presente de NPCs.`}
                  </p>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}