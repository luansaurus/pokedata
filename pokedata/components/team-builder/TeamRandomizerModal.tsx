"use client";

import { useState, useEffect } from "react";
import { X, Dices, Loader2, AlertTriangle, Check, Zap, Filter } from "lucide-react";
import { supabase } from "../../lib/supabase";

interface TeamRandomizerModalProps {
  selectedFormat: string;
  currentTeam: any[];
  onClose: () => void;
  onApply: (newTeam: any[]) => void;
}

export default function TeamRandomizerModal({ selectedFormat, currentTeam, onClose, onApply }: TeamRandomizerModalProps) {
  const [types, setTypes] = useState<any[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);
  
  const [filters, setFilters] = useState({
    type_id: null as number | null,
    includeLegendaries: false,
    noDuplicateEvolutionLine: true,
    onlyFullyEvolved: true, // <-- NOVO FILTRO ATIVADO POR PADRÃO
  });

  useEffect(() => {
    const fetchTypes = async () => {
      const { data } = await supabase.from("type").select("id, name, icon, color");
      if (data) setTypes(data);
    };
    fetchTypes();
  }, []);

const CHAMPIONS_API_NAME = "champions";

const handleRandomize = async () => {
  const hasPokemon = currentTeam.some((m: any) => m !== null);
  if (hasPokemon && !confirmOverwrite) {
    setConfirmOverwrite(true);
    return;
  }

  setIsGenerating(true);

  try {
    let filtered: any[] = [];

    if (selectedFormat === CHAMPIONS_API_NAME) {
      const { data: overrides } = await supabase
        .from("champions_roster_overrides")
        .select("pokemon_id, status");
      const overrideMap = new Map((overrides ?? []).map((o: any) => [o.pokemon_id, o.status]));

      const { data: rosterPokes } = await supabase
        .from("pokemon")
        .select("id, name, sprite_default, sprite_shiny, is_legendary, is_mythical, has_mega, has_gmax, base_hp, base_atk, base_def, base_spa, base_spd, base_spe, base_species_id")
        .is("base_species_id", null)
        .contains("games", ["champions"]);

      filtered = (rosterPokes ?? []).filter((p: any) => {
        const status = overrideMap.get(p.id);
        return status !== "removed" && status !== "banned";
      });

      const addedIds = (overrides ?? []).filter((o: any) => o.status === "added").map((o: any) => o.pokemon_id);
      const alreadyIncluded = new Set(filtered.map((p: any) => p.id));
      const missingIds = addedIds.filter((id: number) => !alreadyIncluded.has(id));
      if (missingIds.length > 0) {
        const { data: extra } = await supabase
          .from("pokemon")
          .select("id, name, sprite_default, sprite_shiny, is_legendary, is_mythical, has_mega, has_gmax, base_hp, base_atk, base_def, base_spa, base_spd, base_spe, base_species_id")
          .in("id", missingIds);
        if (extra) filtered = [...filtered, ...extra];
      }

      if (filters.type_id) {
        const { data: typeIds } = await supabase.from("pokemon_type").select("pokemon_id").eq("type_id", filters.type_id);
        const pIds = new Set((typeIds ?? []).map((t: any) => t.pokemon_id));
        filtered = filtered.filter((p: any) => pIds.has(p.id));
      }
    } else {
      // 1. Busca os Pokémon válidos para a Dex selecionada
      const { data: gameData } = await supabase.from("games").select("version_group").eq("api_name", selectedFormat).maybeSingle();
      if (!gameData) throw new Error("Formato inválido.");

      const { data: dexEntries } = await supabase.from("game_pokedexes").select("id").eq("version_group_name", gameData.version_group);
      if (!dexEntries || dexEntries.length === 0) throw new Error("Pokédex não encontrada.");

      const dexIds = dexEntries.map(d => d.id);

      let query = supabase
        .from("game_pokedex_pokemon")
        .select(`
          pokemon:pokemon_id (
            id, name, sprite_default, sprite_shiny, is_legendary, is_mythical,
            has_mega, has_gmax, base_hp, base_atk, base_def, base_spa, base_spd, base_spe,
            base_species_id
          )
        `)
        .in("pokedex_id", dexIds);

      if (filters.type_id) {
        const { data: typeIds } = await supabase.from("pokemon_type").select("pokemon_id").eq("type_id", filters.type_id);
        const pIds = typeIds?.map(t => t.pokemon_id) || [];
        query = query.in("pokemon_id", pIds);
      }

      const { data: dexPokemon, error } = await query;
      if (error) throw error;

      filtered = dexPokemon?.map((item: any) => item.pokemon).filter((p) => p !== null) || [];
    }

    // Filtro de Lendários (comum aos dois caminhos)
    if (!filters.includeLegendaries) {
      filtered = filtered.filter((p) => !p.is_legendary && !p.is_mythical);
    }

    const shuffled = filtered.sort(() => 0.5 - Math.random());

    let finalSelection: any[] = [];
    const seenSpecies = new Set();
    let currentIndex = 0;

    const speciesCache = new Map();
    const chainCache = new Map();

    const checkIsFullyEvolved = async (speciesId: number) => {
      try {
        let speciesData = speciesCache.get(speciesId);
        if (!speciesData) {
          const res = await fetch(`https://pokeapi.co/api/v2/pokemon-species/${speciesId}/`);
          if (!res.ok) return true;
          speciesData = await res.json();
          speciesCache.set(speciesId, speciesData);
        }

        const chainUrl = speciesData.evolution_chain.url;
        let chainData = chainCache.get(chainUrl);
        if (!chainData) {
          const res = await fetch(chainUrl);
          if (!res.ok) return true;
          chainData = await res.json();
          chainCache.set(chainUrl, chainData);
        }

        let isLeaf = false;
        const checkLeaf = (node: any) => {
          if (node.species.name === speciesData.name) {
            if (!node.evolves_to || node.evolves_to.length === 0) {
              isLeaf = true;
            }
          } else if (node.evolves_to && node.evolves_to.length > 0) {
            node.evolves_to.forEach((n: any) => checkLeaf(n));
          }
        };

        checkLeaf(chainData.chain);
        return isLeaf;
      } catch (e) {
        return true;
      }
    };

    while (finalSelection.length < 6 && currentIndex < shuffled.length) {
      const needed = 6 - finalSelection.length;
      const batchSize = filters.onlyFullyEvolved ? needed * 3 : needed;
      const batch = shuffled.slice(currentIndex, currentIndex + batchSize);
      currentIndex += batchSize;

      if (batch.length === 0) break;

      const results = await Promise.all(batch.map(async (p) => {
        const speciesId = p.base_species_id || p.id;

        if (filters.noDuplicateEvolutionLine && seenSpecies.has(speciesId)) return null;

        if (filters.onlyFullyEvolved) {
          const isLeaf = await checkIsFullyEvolved(speciesId);
          if (!isLeaf) return null;
        }

        return p;
      }));

      for (const p of results) {
        if (p && finalSelection.length < 6) {
          const speciesId = p.base_species_id || p.id;
          if (filters.noDuplicateEvolutionLine && seenSpecies.has(speciesId)) continue;

          finalSelection.push(p);
          seenSpecies.add(speciesId);
        }
      }
    }

    if (finalSelection.length === 0) {
      alert("Nenhum Pokémon encontrado com estes filtros.");
      setIsGenerating(false);
      return;
    }

    const finalTeam = Array(6).fill(null);
    finalSelection.forEach((p: any, index: number) => {
      finalTeam[index] = {
        pokemon_id: p.id, name: p.name, sprite_default: p.sprite_default, sprite_shiny: p.sprite_shiny,
        has_mega: p.has_mega, has_gmax: p.has_gmax, base_hp: p.base_hp, base_atk: p.base_atk,
        base_def: p.base_def, base_spa: p.base_spa, base_spd: p.base_spd, base_spe: p.base_spe,
        is_shiny: false, moves: [null, null, null, null], ability: null, nature: "Hardy",
        level: 50, evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }, ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 }
      };
    });

    onApply(finalTeam);
    onClose();
  } catch (err: any) {
    console.error(err);
  } finally {
    setIsGenerating(false);
  }
};

  return (
    <div className="fixed inset-0 z-[100] bg-gray-950/90 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-gray-800 border-4 border-gray-950 w-full max-w-2xl rounded-3xl shadow-neo p-6 md:p-8 animate-fade-in">
        
        {confirmOverwrite ? (
          <div className="text-center py-10 animate-fade-in">
            <div className="bg-yellow-500 border-4 border-gray-950 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 shadow-neo">
                <AlertTriangle size={40} className="text-gray-950" />
            </div>
            <h3 className="text-2xl font-black uppercase tracking-widest text-white mb-2">Substituir time atual?</h3>
            <p className="text-gray-400 font-bold mb-8">Todos os Pokémon do time atual serão removidos permanentemente.</p>
            <div className="flex gap-4 justify-center">
                <button onClick={() => setConfirmOverwrite(false)} className="px-8 py-3 bg-gray-900 border-4 border-gray-950 text-white font-black uppercase tracking-wider rounded-xl hover:bg-gray-700 transition-all shadow-neo active:translate-y-1 active:shadow-none">Cancelar</button>
                <button onClick={handleRandomize} className="px-8 py-3 bg-red-600 border-4 border-gray-950 text-white font-black uppercase tracking-wider rounded-xl hover:bg-red-500 transition-all shadow-neo active:translate-y-1 active:shadow-none">Sim, Substituir</button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex justify-between items-center mb-8 pb-4 border-b-4 border-gray-950/20">
              <h2 className="text-2xl font-black uppercase tracking-widest text-white flex items-center gap-3">
                <Dices className="text-[#00E5FF]" size={28} /> Randomizador
              </h2>
              <button onClick={onClose} className="p-2 bg-gray-950 border-2 border-gray-800 rounded-xl hover:bg-red-600 hover:border-gray-950 transition-colors">
                <X size={20} strokeWidth={3} />
              </button>
            </div>

            <div className="space-y-6">
                <div>
                    <label className="flex items-center gap-2 font-black text-xs uppercase text-gray-400 mb-3 tracking-widest">
                        <Filter size={14} /> Filtro por Tipo
                    </label>
                    <div className="grid grid-cols-6 sm:grid-cols-9 gap-2">
                        {types.map(t => (
                            <button key={t.id} onClick={() => setFilters({...filters, type_id: filters.type_id === t.id ? null : t.id})} 
                                className={`p-2 rounded-lg border-4 transition-all ${filters.type_id === t.id ? "border-[#00E5FF] bg-gray-900 shadow-neo" : "border-gray-950 bg-gray-900"} active:translate-y-0.5`}>
                                <img referrerPolicy="no-referrer"src={t.icon} className="w-5 h-5 mx-auto" />
                            </button>
                        ))}
                    </div>
                </div>

                <div className="bg-gray-950 border-4 border-gray-900 rounded-2xl p-5 grid grid-cols-1 gap-5 shadow-inner">
                    
                    {/* NOVO FILTRO DE ESTÁGIO FINAL */}
                    <label className="flex items-center gap-4 text-white font-black text-xs sm:text-sm uppercase tracking-widest cursor-pointer hover:text-[#00E5FF] transition-colors">
                        <input type="checkbox" checked={filters.onlyFullyEvolved} onChange={e => setFilters({...filters, onlyFullyEvolved: e.target.checked})} className="accent-[#00E5FF] w-6 h-6 border-2 border-gray-950 cursor-pointer" />
                        Apenas Estágio Final <span className="text-[9px] text-gray-500 font-bold ml-auto">(Sem Pré-Evoluções)</span>
                    </label>
                    
                    <label className="flex items-center gap-4 text-white font-black text-xs sm:text-sm uppercase tracking-widest cursor-pointer hover:text-[#00E5FF] transition-colors">
                        <input type="checkbox" checked={filters.noDuplicateEvolutionLine} onChange={e => setFilters({...filters, noDuplicateEvolutionLine: e.target.checked})} className="accent-[#00E5FF] w-6 h-6 border-2 border-gray-950 cursor-pointer" />
                        Não repetir linha evolutiva
                    </label>

                    <label className="flex items-center gap-4 text-white font-black text-xs sm:text-sm uppercase tracking-widest cursor-pointer hover:text-[#00E5FF] transition-colors">
                        <input type="checkbox" checked={filters.includeLegendaries} onChange={e => setFilters({...filters, includeLegendaries: e.target.checked})} className="accent-[#00E5FF] w-6 h-6 border-2 border-gray-950 cursor-pointer" />
                        Incluir Lendários e Míticos
                    </label>

                </div>
            </div>

            <button 
                onClick={handleRandomize} 
                disabled={isGenerating} 
                className="w-full mt-8 bg-[#00E5FF] border-4 border-gray-950 py-4 rounded-2xl font-black text-gray-950 uppercase tracking-widest text-sm hover:bg-cyan-400 transition-all shadow-neo active:translate-y-1 active:shadow-none disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isGenerating ? <><Loader2 className="animate-spin" size={20} /> Sorteando...</> : <><Zap size={18} /> Gerar Time Aleatório</>}
            </button>
          </>
        )}
      </div>
    </div>
  );
}