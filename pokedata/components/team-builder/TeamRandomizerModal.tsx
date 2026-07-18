"use client";
import { useState, useEffect } from "react";
import { X, Dices, Loader2, AlertTriangle, Check } from "lucide-react";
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
    excludeLegendaries: true,
  });

  // Carrega os tipos do banco para o Grid visual
  useEffect(() => {
    const fetchTypes = async () => {
      const { data } = await supabase.from("type").select("id, name, icon, color");
      if (data) setTypes(data);
    };
    fetchTypes();
  }, []);

  const handleRandomize = async () => {
    // Verifica se já existem Pokémon no time atual antes de prosseguir
    const hasPokemon = currentTeam.some((m: any) => m !== null);
    if (hasPokemon && !confirmOverwrite) {
      setConfirmOverwrite(true);
      return;
    }

    setIsGenerating(true);

    try {
      // 1. Busca o 'version_group' baseado no formato selecionado
      const { data: gameData } = await supabase
        .from("games")
        .select("version_group")
        .eq("api_name", selectedFormat)
        .maybeSingle();

      if (!gameData) {
        console.error("Versão de jogo não encontrada.");
        setIsGenerating(false);
        return;
      }

      // 2. Busca todas as Pokédexes deste grupo de versão
      const { data: dexEntries } = await supabase
        .from("game_pokedexes")
        .select("id")
        .eq("version_group_name", gameData.version_group);

      if (!dexEntries || dexEntries.length === 0) {
        console.warn("Nenhuma pokédex mapeada para este jogo.");
        setIsGenerating(false);
        return;
      }
      const dexIds = dexEntries.map(d => d.id);

      // 3. Se houver filtro de tipo, mapeia os IDs permitidos de forma limpa
      let validPokemonIds: number[] | null = null;
      if (filters.type_id) {
        const { data: typeData } = await supabase
          .from("pokemon_type")
          .select("pokemon_id")
          .eq("type_id", filters.type_id);
        
        validPokemonIds = typeData ? typeData.map(t => t.pokemon_id) : [];
      }

      // 4. Puxa os Pokémon que existem na Pokédex regional com todos os stats necessários
      const { data: dexPokemon, error } = await supabase
        .from("game_pokedex_pokemon")
        .select(`
          pokemon:pokemon_id (
            id, name, sprite_default, sprite_shiny, is_legendary,
            has_mega, has_gmax,
            base_hp, base_atk, base_def, base_spa, base_spd, base_spe
          )
        `)
        .in("pokedex_id", dexIds);

      if (error) throw error;

      // 5. Transforma e filtra os dados no Client-side para segurança absoluta contra Joins nulos
      let filtered = dexPokemon
        ?.map((item: any) => item.pokemon)
        .filter((p) => p !== null) || [];

      // Remove duplicatas caso o Pokémon apareça em mais de uma Pokédex do mesmo jogo
      const uniqueMap = new Map();
      filtered.forEach(p => uniqueMap.set(p.id, p));
      filtered = Array.from(uniqueMap.values());

      // Aplica o filtro de Tipo
      if (filters.type_id && validPokemonIds) {
        filtered = filtered.filter((p) => validPokemonIds!.includes(p.id));
      }

      // Aplica o filtro de Lendários
      if (filters.excludeLegendaries) {
        filtered = filtered.filter((p) => !p.is_legendary);
      }

      if (filtered.length === 0) {
        alert("Nenhum Pokémon encontrado com estes filtros para o jogo selecionado.");
        setIsGenerating(false);
        return;
      }

      // 6. Embaralha os resultados e seleciona até 6
      const shuffled = filtered.sort(() => 0.5 - Math.random());
      const selectedPokemon = shuffled.slice(0, 6);

      // CRUCIAL: Mantém sempre a estrutura fixa de 6 slots (preenchendo com null se faltar)
      // Isso impede que os campos do TimeBuilder sumam ou encolham
      const finalTeam = Array(6).fill(null);
      selectedPokemon.forEach((p: any, index: number) => {
        finalTeam[index] = {
          pokemon_id: p.id,
          name: p.name,
          sprite_default: p.sprite_default,
          sprite_shiny: p.sprite_shiny,
          has_mega: p.has_mega,
          has_gmax: p.has_gmax,
          base_hp: p.base_hp,
          base_atk: p.base_atk,
          base_def: p.base_def,
          base_spa: p.base_spa,
          base_spd: p.base_spd,
          base_spe: p.base_spe,
          is_shiny: false,
          moves: [null, null, null, null],
          ability: null,
          nature: "Hardy",
          item: null,
          tera_type: null,
          level: 50,
          evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
          ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 }
        };
      });

      onApply(finalTeam);
      onClose();
    } catch (err: any) {
      console.error("Erro ao randomizar:", err.message || err);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-gray-900 border border-gray-700 w-full max-w-2xl rounded-3xl p-6 shadow-2xl">
        {confirmOverwrite ? (
          <div className="text-center py-10">
            <AlertTriangle size={48} className="text-yellow-500 mx-auto mb-4" />
            <h3 className="text-white text-xl font-bold mb-2">Substituir time atual?</h3>
            <p className="text-gray-400 mb-6">Esta ação removerá todos os Pokémon configurados no seu painel atual.</p>
            <div className="flex gap-3 justify-center">
              <button onClick={() => setConfirmOverwrite(false)} className="px-6 py-2 bg-gray-800 text-white rounded-lg font-bold hover:bg-gray-700 transition-colors">
                Cancelar
              </button>
              <button onClick={handleRandomize} className="px-6 py-2 bg-red-600 text-white rounded-lg font-bold hover:bg-red-500 transition-colors shadow-lg">
                Sim, substituir
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-black text-white flex items-center gap-3">
                <Dices className="text-emerald-500" /> Randomizador de Desafios
              </h2>
              <button onClick={onClose} className="text-gray-400 hover:text-white p-1 bg-gray-800 rounded-full transition-colors">
                <X size={20} />
              </button>
            </div>

            <div className="space-y-6">
              {/* Seletor de Tipo em Grid Organizado */}
              <div>
                <label className="block text-sm font-bold text-gray-400 mb-3">Filtrar por Tipo</label>
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-3 p-3 bg-gray-950/50 rounded-2xl border border-gray-800 max-h-[220px] overflow-y-auto custom-scrollbar">
                  {types.map(t => {
                    const isSelected = filters.type_id === t.id;
                    return (
                      <button 
                        key={t.id}
                        type="button"
                        onClick={() => setFilters({
                          ...filters, 
                          type_id: isSelected ? null : t.id // Clique duplo limpa o filtro
                        })}
                        className={`group flex flex-col items-center justify-center p-2.5 rounded-xl border transition-all duration-200 
                          ${isSelected 
                            ? "border-emerald-400 ring-2 ring-emerald-500/50 text-white font-black scale-95 shadow-inner" 
                            : "border-gray-800 bg-gray-800 text-gray-400 hover:border-gray-600 hover:bg-gray-700"
                          }`}
                        style={{ backgroundColor: isSelected ? t.color : undefined }}
                        title={t.name}
                      >
                        <img 
                          src={t.icon} 
                          alt={t.name} 
                          className="w-7 h-7 object-contain drop-shadow-md group-hover:scale-110 transition-transform" 
                        />
                        <span className={`text-[9px] font-bold mt-1.5 uppercase tracking-wider ${isSelected ? "text-white" : "text-gray-400"}`}>
                          {t.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Filtros de Regras Especiais */}
              <div className="bg-gray-950/30 border border-gray-800 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex items-center gap-3 text-gray-300 cursor-pointer select-none group">
                  <input 
                    type="checkbox" 
                    checked={filters.excludeLegendaries} 
                    onChange={e => setFilters({...filters, excludeLegendaries: e.target.checked})} 
                    className="rounded bg-gray-800 border-gray-700 text-emerald-500 w-5 h-5 focus:ring-0 focus:ring-offset-0 cursor-pointer" 
                  />
                  <span className="text-sm font-medium group-hover:text-white transition-colors">Excluir Lendários e Míticos</span>
                </label>
              </div>
            </div>

            {/* Botão de Ação Principal */}
            <button 
              onClick={handleRandomize} 
              disabled={isGenerating}
              className="w-full mt-8 bg-emerald-600 py-4 rounded-xl font-black text-white hover:bg-emerald-500 disabled:bg-emerald-800 disabled:cursor-not-allowed transition-all shadow-lg flex items-center justify-center gap-2 text-lg uppercase tracking-wide"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="animate-spin" size={22} />
                  Sorteando Equipe...
                </>
              ) : (
                <>
                  Gerar Time Aleatório 
                  <Check size={20} />
                </>
              )}
            </button>
          </>
        )}
      </div>
    </div>
  );
}