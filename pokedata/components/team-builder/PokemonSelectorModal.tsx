"use client";

import { useState, useEffect } from "react";
import { Search, X, Loader2 } from "lucide-react";
import { supabase } from "../../lib/supabase";

interface PokemonSelectorModalProps {
  onClose: () => void;
  onSelect: (pokemon: any) => void;
  selectedFormat: string;
}

export default function PokemonSelectorModal({ onClose, onSelect, selectedFormat }: PokemonSelectorModalProps) {
  const [pokemonList, setPokemonList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  
  const [dexTabs, setDexTabs] = useState<{ id: string, name: string, api_id: number }[]>([]);
  const [activeDexId, setActiveDexId] = useState<string | null>(null);

  // Estados de controle de contexto de regras do jogo
  const [currentVersionGroup, setCurrentVersionGroup] = useState<string | null>(null);
  const [mechanics, setMechanics] = useState({ mega: false, gmax: false });

  // 1. Carrega as Pokédexes e as regras globais de mecânicas do Jogo
  useEffect(() => {
    const initDexes = async () => {
      setLoading(true);
      const { data: gameData, error: gameError } = await supabase
        .from("games")
        .select("version_group, supports_mega, supports_gmax")
        .eq("api_name", selectedFormat)
        .maybeSingle();

      if (gameError || !gameData?.version_group) {
        console.error("Versão não encontrada.");
        setLoading(false);
        return;
      }

      setCurrentVersionGroup(gameData.version_group);
      setMechanics({
        mega: gameData.supports_mega || false,
        gmax: gameData.supports_gmax || false
      });

      const { data: dexEntries } = await supabase
        .from("game_pokedexes")
        .select("id, name, pokedex_api_id")
        .eq("version_group_name", gameData.version_group)
        .order("pokedex_api_id", { ascending: true });

      if (dexEntries && dexEntries.length > 0) {
        setDexTabs(dexEntries.map(d => ({ id: d.id, name: d.name, api_id: d.pokedex_api_id })));
        setActiveDexId(dexEntries[0].id);
      }
      setLoading(false);
    };

    initDexes();
  }, [selectedFormat]);

  // 2. Carrega os Pokémon cruzando com a linha do tempo de mecânicas da versão
  useEffect(() => {
    const fetchPokemonWithTimeline = async () => {
      if (!activeDexId || !currentVersionGroup) return;
      setLoading(true);

      // A. Busca a tabela de mecânicas específica deste version_group para montar um mapa de consulta rápida
      const { data: mechanicsTimeline } = await supabase
        .from("pokemon_version_mechanics")
        .select("pokemon_id, has_mega, has_gmax")
        .eq("version_group_name", currentVersionGroup);

      const timelineMap = new Map();
      mechanicsTimeline?.forEach(m => {
        timelineMap.set(m.pokemon_id, { mega: m.has_mega, gmax: m.has_gmax });
      });

      // B. Busca os Pokémon da aba da Pokédex selecionada
      const { data: results } = await supabase
        .from("game_pokedex_pokemon")
        .select("entry_number, pokemon:pokemon_id(id, name, sprite_default)")
        .eq("pokedex_id", activeDexId)
        .order("entry_number", { ascending: true });

      if (results) {
        const list = results.map((item: any) => {
          // Obtém a regra temporal para este Pokémon específico neste jogo
          const gameRule = timelineMap.get(item.pokemon.id) || { mega: false, gmax: false };
          
          return {
            ...item.pokemon,
            regional_dex_number: item.entry_number,
            // Sobrescreve as flags baseado estritamente se ela já existia nessa versão
            has_mega: gameRule.mega, 
            has_gmax: gameRule.gmax
          };
        });
        setPokemonList(list);
      }
      setLoading(false);
    };

    fetchPokemonWithTimeline();
  }, [activeDexId, currentVersionGroup]);

  const filteredList = pokemonList.filter((p) => {
    if (searchQuery.length > 0) {
      return p.name.toLowerCase().includes(searchQuery.toLowerCase().replace(" ", "-"));
    }
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-gray-900 border border-gray-700 w-full max-w-3xl h-[85vh] rounded-3xl flex flex-col shadow-2xl overflow-hidden">
        
        {/* HEADER */}
        <div className="flex justify-between items-center p-6 border-b border-gray-800 bg-gray-800/50">
          <div>
            <h2 className="text-2xl font-bold text-white">Escolher Pokémon</h2>
            <p className="text-sm text-gray-400 capitalize">Pokédex de {selectedFormat.replace(/-/g, " ")}</p>
          </div>
          <button onClick={onClose} className="p-2 bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white rounded-full transition-colors">
            <X size={24} />
          </button>
        </div>

        {/* BARRA DE PESQUISA & ABAS */}
        <div className="p-4 border-b border-gray-800 bg-gray-900/50 flex flex-col gap-4">
          <div className="relative">
            <Search className="absolute left-4 top-3.5 text-gray-500" size={20} />
            <input 
              type="text"
              placeholder="Filtrar por nome..."
              className="w-full pl-12 pr-4 py-3 bg-gray-950 border border-gray-700 rounded-xl text-white focus:outline-none focus:border-blue-500 shadow-inner"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {dexTabs.length > 1 && (
            <div className="flex gap-2 overflow-x-auto custom-scrollbar pb-2">
              {dexTabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveDexId(tab.id)}
                  className={`px-4 py-2 rounded-lg font-bold text-sm whitespace-nowrap transition-colors ${
                    activeDexId === tab.id 
                      ? "bg-blue-600 text-white shadow-md" 
                      : "bg-gray-800 text-gray-400 hover:bg-gray-700 border border-gray-700"
                  }`}
                >
                  {tab.name ? tab.name.replace(/-/g, " ").toUpperCase() : `Pokédex ${tab.api_id}`}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* LISTA DE POKÉMON */}
        <div className="flex-1 overflow-y-auto p-4 custom-scrollbar bg-gray-900/30">
          {loading ? (
            <div className="flex justify-center items-center h-full">
              <Loader2 className="animate-spin text-blue-500" size={32} />
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
              {filteredList.map(p => (
                <button
                  key={p.id}
                  onClick={() => onSelect(p)}
                  className="relative bg-gray-800 p-3 rounded-xl flex flex-col items-center hover:border-blue-500 border border-transparent transition-all group hover:bg-gray-700 shadow-sm"
                >
                  {/* COMPILADOR SELETIVO DE ACORDO COM A REFEITA LINHA DO TEMPO */}
                  <div className="absolute top-2 left-2 flex gap-1 items-center z-10">
                    {p.has_mega && mechanics.mega && (
                      <img 
                        src="https://archives.bulbagarden.net/media/upload/c/cd/Mega_Evolution_key_stone_icon.png" 
                        alt="Mega" 
                        className="w-5 h-5 drop-shadow-md" 
                        title="Pode Mega Evoluir nesta versão"
                      />
                    )}
                    {p.has_gmax && mechanics.gmax && (
                      <img 
                        src="https://images-wixmp-ed30a86b8c4ca887773594c2.wixmp.com/f/e8ddc4da-23dd-4502-b65b-378c9cfe5efa/dffv4gc-26ecc0c6-34dd-49ec-a93a-7360dd5a95fc.png/v1/fill/w_894,h_894/gigantamax_icon_by_jormxdos_dffv4gc-pre.png?token=eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1cm46YXBwOjdlMGQxODg5ODIyNjQzNzNhNWYwZDQxNWVhMGQyNmUwIiwiaXNzIjoidXJuOmFwcDo3ZTBkMTg4OTgyMjY0MzczYTVmMGQ0MTVlYTBkMjZlMCIsIm9iaiI6W1t7ImhlaWdodCI6Ijw9MTI4MCIsInBhdGgiOiIvZi9lOGRkYzRkYS0yM2RkLTQ1MDItYjY1Yi0zNzhjOWNmZTVlZmEvZGZmdjRnYy0yNmVjYzBjNi0zNGRkLTQ5ZWMtYTkzYS03MzYwZGQ1YTk1ZmMucG5nIiwid2lkdGgiOiI8PTEyODAifV1dLCJhdWQiOlsidXJuOnNlcnZpY2U6aW1hZ2Uub3BlcmF0aW9ucyJdfQ.upz_uLqCRF7S-DJzDuL5PH6jled4GkiHebFWE0-fMSM" 
                        alt="GMax" 
                        className="w-5 h-5 drop-shadow-md" 
                        title="Possui Forma Gigantamax nesta versão"
                      />
                    )}
                  </div>

                  {/* NÚMERO REGIONAL */}
                  <span className="absolute top-2 right-2 text-[10px] font-mono text-gray-500 font-bold group-hover:text-blue-400 transition-colors">
                    #{String(p.regional_dex_number || p.id).padStart(3, '0')}
                  </span>

                  <img 
                    src={p.sprite_default} 
                    alt={p.name} 
                    className="w-16 h-16 object-contain drop-shadow-md group-hover:scale-110 transition-transform rendering-pixelated mt-2" 
                    loading="lazy" 
                  />
                  
                  <span className="text-xs font-bold text-gray-300 capitalize mt-2 truncate w-full text-center group-hover:text-white transition-colors">
                    {p.name.replace(/-/g, " ")}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}