"use client";

import { useState, useEffect } from "react";
import { Search, X, Loader2 } from "lucide-react";
import { supabase } from "../../lib/supabase";

interface PokemonSelectorModalProps {
  onClose: () => void;
  onSelect: (pokemon: any) => void;
  selectedFormat: string;
}

const CHAMPIONS_API_NAME = "champions";

export default function PokemonSelectorModal({ onClose, onSelect, selectedFormat }: PokemonSelectorModalProps) {
  const [pokemonList, setPokemonList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const [dexTabs, setDexTabs] = useState<{ id: string, name: string, api_id: number }[]>([]);
  const [activeDexId, setActiveDexId] = useState<string | null>(null);

  const [currentVersionGroup, setCurrentVersionGroup] = useState<string | null>(null);
  const [mechanics, setMechanics] = useState({ mega: false, gmax: false });

  const isChampions = selectedFormat === CHAMPIONS_API_NAME;

  useEffect(() => {
    const initDexes = async () => {
      setLoading(true);

      if (isChampions) {
        // Champions não tem pokedex regional — a lista vem de outra fonte (ver segundo useEffect)
        setDexTabs([]);
        setActiveDexId(null);
        setCurrentVersionGroup(CHAMPIONS_API_NAME);
        const { data: gameData } = await supabase
          .from("games")
          .select("supports_mega, supports_gmax")
          .eq("api_name", CHAMPIONS_API_NAME)
          .maybeSingle();
        setMechanics({ mega: gameData?.supports_mega || false, gmax: gameData?.supports_gmax || false });
        return;
      }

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
      } else {
        setLoading(false);
      }
    };

    initDexes();
  }, [selectedFormat]);

  useEffect(() => {
    const fetchChampionsRoster = async () => {
      setLoading(true);

      const { data: overrides } = await supabase
        .from("champions_roster_overrides")
        .select("pokemon_id, status");

      const overrideMap = new Map((overrides ?? []).map((o: any) => [o.pokemon_id, o.status]));

      const { data: rosterPokes } = await supabase
        .from("pokemon")
        .select("id, name, sprite_default, has_mega, has_gmax")
        .is("base_species_id", null)
        .contains("games", ["champions"]);

      let list = (rosterPokes ?? []).filter((p: any) => {
        const status = overrideMap.get(p.id);
        return status !== "removed" && status !== "banned";
      });

      // Inclui quem foi adicionado manualmente via override mas ainda não reflete em pokemon.games
      const addedIds = (overrides ?? [])
        .filter((o: any) => o.status === "added")
        .map((o: any) => o.pokemon_id);
      const alreadyIncluded = new Set(list.map((p: any) => p.id));
      const missingIds = addedIds.filter((id: number) => !alreadyIncluded.has(id));

      if (missingIds.length > 0) {
        const { data: extra } = await supabase
          .from("pokemon")
          .select("id, name, sprite_default, has_mega, has_gmax")
          .in("id", missingIds);
        if (extra) list = [...list, ...extra];
      }

      list.sort((a: any, b: any) => a.name.localeCompare(b.name));
      setPokemonList(list.map((p: any) => ({ ...p, regional_dex_number: null })));
      setLoading(false);
    };

    const fetchPokemonWithTimeline = async () => {
      if (!activeDexId || !currentVersionGroup) return;
      setLoading(true);

      const { data: mechanicsTimeline } = await supabase
        .from("pokemon_version_mechanics")
        .select("pokemon_id, has_mega, has_gmax")
        .eq("version_group_name", currentVersionGroup);

      const timelineMap = new Map();
      mechanicsTimeline?.forEach(m => {
        timelineMap.set(m.pokemon_id, { mega: m.has_mega, gmax: m.has_gmax });
      });

      const { data: results } = await supabase
        .from("game_pokedex_pokemon")
        .select("entry_number, pokemon:pokemon_id(id, name, sprite_default)")
        .eq("pokedex_id", activeDexId)
        .order("entry_number", { ascending: true });

      if (results) {
        const list = results.map((item: any) => {
          const gameRule = timelineMap.get(item.pokemon.id) || { mega: false, gmax: false };
          return {
            ...item.pokemon,
            regional_dex_number: item.entry_number,
            has_mega: gameRule.mega,
            has_gmax: gameRule.gmax
          };
        });
        setPokemonList(list);
      }
      setLoading(false);
    };

    if (isChampions) {
      fetchChampionsRoster();
    } else {
      fetchPokemonWithTimeline();
    }
  }, [activeDexId, currentVersionGroup, selectedFormat]);

  const filteredList = pokemonList.filter((p) => {
    if (searchQuery.length > 0) {
      return p.name.toLowerCase().includes(searchQuery.toLowerCase().replace(" ", "-"));
    }
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 bg-gray-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-gray-800 border-4 border-gray-950 w-full max-w-4xl h-[85vh] rounded-3xl flex flex-col shadow-neo overflow-hidden">

        <div className="flex justify-between items-start p-6 border-b-4 border-gray-950 bg-gray-900">
          <div>
            <h2 className="text-2xl md:text-3xl font-black uppercase tracking-widest text-white">Escolher Pokémon</h2>
            <span className="text-[10px] font-black uppercase tracking-widest text-[#00E5FF] bg-gray-950 border-2 border-gray-800 px-3 py-1.5 rounded-lg shadow-inner mt-2 inline-block">
              Base de Dados: {selectedFormat.replace(/-/g, " ")}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-2 bg-red-600 border-2 border-gray-950 text-white hover:bg-red-500 rounded-xl transition-all shadow-neo active:translate-y-1 active:shadow-none"
          >
            <X size={24} strokeWidth={3} />
          </button>
        </div>

        <div className="p-5 border-b-4 border-gray-950 bg-gray-800 flex flex-col gap-4">
          <div className="relative">
            <Search className="absolute left-4 top-3.5 text-gray-500" size={20} strokeWidth={3} />
            <input
              type="text"
              placeholder="PESQUISAR POKÉMON..."
              className="w-full pl-12 pr-4 py-3 bg-gray-950 border-4 border-gray-950 rounded-2xl font-black uppercase tracking-wider text-white focus:outline-none focus:border-[#00E5FF] shadow-inner transition-colors"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {dexTabs.length > 1 && (
            <div className="flex gap-3 overflow-x-auto custom-scrollbar pb-3 pt-1 px-1">
              {dexTabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveDexId(tab.id)}
                  className={`px-5 py-2.5 rounded-xl font-black text-[10px] sm:text-xs uppercase tracking-widest whitespace-nowrap transition-all border-2 active:translate-y-1 active:shadow-none ${
                    activeDexId === tab.id
                      ? "bg-[#00E5FF] text-gray-950 border-gray-950 shadow-sm"
                      : "bg-gray-900 text-gray-400 border-gray-950 shadow-neo hover:bg-gray-800 hover:text-white"
                  }`}
                >
                  {tab.name ? tab.name.replace(/-/g, " ") : `Pokédex ${tab.api_id}`}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-5 custom-scrollbar bg-gray-900 shadow-inner">
          {loading ? (
            <div className="flex flex-col justify-center items-center h-full gap-4">
              <Loader2 className="animate-spin text-[#00E5FF]" size={48} strokeWidth={3} />
              <span className="font-black text-[10px] uppercase tracking-widest text-gray-500">Acessando PC do Bill...</span>
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-4">
              {filteredList.map(p => (
                <button
                  key={p.id}
                  onClick={() => onSelect(p)}
                  className="relative bg-gray-300 border-4 border-gray-950 p-3 rounded-2xl flex flex-col items-center justify-center transition-all group shadow-neo hover:-translate-y-1 hover:bg-white active:translate-y-1 active:shadow-none outline-none"
                >
                  <div className="absolute -top-3 -left-3 flex gap-1 z-10">
                    {p.has_mega && mechanics.mega && (
                      <div className="bg-gray-950 border-2 border-purple-500 rounded-full p-1 shadow-sm">
                        <img
                          src="https://archives.bulbagarden.net/media/upload/c/cd/Mega_Evolution_key_stone_icon.png"
                          alt="Mega"
                          className="w-3.5 h-3.5 rendering-pixelated"
                          title="Pode Mega Evoluir"
                        />
                      </div>
                    )}
                    {p.has_gmax && mechanics.gmax && (
                      <div className="bg-gray-950 border-2 border-red-500 rounded-full p-1 shadow-sm">
                        <img
                          src="https://images-wixmp-ed30a86b8c4ca887773594c2.wixmp.com/f/e8ddc4da-23dd-4502-b65b-378c9cfe5efa/dffv4gc-26ecc0c6-34dd-49ec-a93a-7360dd5a95fc.png/v1/fill/w_1280,h_1280/gigantamax_icon_by_jormxdos_dffv4gc-fullview.png?token=eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1cm46YXBwOjdlMGQxODg5ODIyNjQzNzNhNWYwZDQxNWVhMGQyNmUwIiwiaXNzIjoidXJuOmFwcDo3ZTBkMTg4OTgyMjY0MzczYTVmMGQ0MTVlYTBkMjZlMCIsIm9iaiI6W1t7ImhlaWdodCI6Ijw9MTI4MCIsInBhdGgiOiIvZi9lOGRkYzRkYS0yM2RkLTQ1MDItYjY1Yi0zNzhjOWNmZTVlZmEvZGZmdjRnYy0yNmVjYzBjNi0zNGRkLTQ5ZWMtYTkzYS03MzYwZGQ1YTk1ZmMucG5nIiwid2lkdGgiOiI8PTEyODAifV1dLCJhdWQiOlsidXJuOnNlcnZpY2U6aW1hZ2Uub3BlcmF0aW9ucyJdfQ.upz_uLqCRF7S-DJzDuL5PH6jled4GkiHebFWE0-fMSM"
                          alt="GMax"
                          className="w-3.5 h-3.5 rendering-pixelated"
                          title="Possui Forma Gigantamax"
                        />
                      </div>
                    )}
                  </div>

                  {p.regional_dex_number !== null && (
                    <span className="absolute -top-3 -right-3 text-[9px] font-pixel text-gray-950 bg-[#00E5FF] border-2 border-gray-950 px-1.5 py-0.5 rounded shadow-neo">
                      #{String(p.regional_dex_number).padStart(3, '0')}
                    </span>
                  )}

                  <div className="w-14 h-14 bg-gray-400 border-2 border-gray-950 rounded-full flex items-center justify-center shadow-inner group-hover:bg-gray-200 transition-colors mt-1">
                    <img
                      src={p.sprite_default}
                      alt={p.name}
                      className="w-12 h-12 object-contain drop-shadow-md group-hover:scale-110 transition-transform rendering-pixelated"
                      loading="lazy"
                    />
                  </div>

                  <span className="text-[9px] font-black uppercase tracking-wider text-white bg-gray-950 px-2 py-1 rounded border-2 border-gray-800 mt-3 truncate w-full text-center group-hover:border-[#00E5FF] transition-colors">
                    {p.name.replace(/-/g, " ")}
                  </span>
                </button>
              ))}

              {filteredList.length === 0 && (
                <div className="col-span-full py-10 flex flex-col items-center justify-center opacity-50">
                  <Search size={48} strokeWidth={2} className="text-gray-600 mb-4" />
                  <p className="font-black uppercase tracking-widest text-sm text-gray-500">Nenhum Pokémon encontrado.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}