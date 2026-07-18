"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import { Loader2, Swords, Search, AlertCircle, X, Filter } from "lucide-react";

interface MoveSelectorModalProps {
  pokemonName: string;
  selectedFormat: string;
  onClose: () => void;
  onSelect: (move: any) => void;
}

const POKEMON_TYPES = [
  "normal", "fire", "water", "electric", "grass", "ice",
  "fighting", "poison", "ground", "flying", "psychic", "bug",
  "rock", "ghost", "dragon", "dark", "steel", "fairy"
];

const DAMAGE_CLASSES = [
  { value: "physical", label: "Físico" },
  { value: "special", label: "Especial" },
  { value: "status", label: "Status" }
];

export default function MoveSelectorModal({ pokemonName, selectedFormat, onClose, onSelect }: MoveSelectorModalProps) {
  const [loading, setLoading] = useState(true);
  const [groupedMoves, setGroupedMoves] = useState<Record<string, any[]>>({ "level-up": [], "machine": [], "egg": [], "tutor": [] });
  const [error, setError] = useState(false);

  // Estados de Filtro
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");

  useEffect(() => {
    let isMounted = true;
    
    const fetchValidMoves = async () => {
      setLoading(true);
      setError(false);
      try {
        const { data: gameData } = await supabase.from("games").select("version_group").eq("api_name", selectedFormat).maybeSingle();
        
        let targetVersion = gameData?.version_group;
        const versionMap: Record<string, string> = {
            "legends-za": "champions",
            "legends-arceus": "legends-arceus",
            "scarlet-violet": "scarlet-violet"
        };
        
        if (targetVersion && versionMap[targetVersion]) {
            targetVersion = versionMap[targetVersion];
        }

        const cleanName = pokemonName.toLowerCase().replace(/ /g, "-");
        const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${cleanName}`);
        if (!res.ok) throw new Error("API Falhou");
        const pokeJson = await res.json();
        
        const validMovesMap = new Map();
        
        pokeJson.moves.forEach((m: any) => {
          let detail = m.version_group_details.find((v: any) => v.version_group.name === targetVersion);

          if (!detail) {
            detail = m.version_group_details.find((v: any) => v.version_group.name === "scarlet-violet");
          }

          if (!detail && m.version_group_details.length > 0) {
            detail = m.version_group_details[m.version_group_details.length - 1];
          }

          if (detail) {
            validMovesMap.set(m.move.name, { 
              method: detail.move_learn_method.name, 
              level: detail.level_learned_at 
            });
          }
        });

        const { data: allDbMoves, error: dbError } = await supabase
            .from("move")
            .select(`*, type ( name, color, icon )`);

        if (dbError || !allDbMoves) throw new Error("DB falhou");

        const groups: Record<string, any[]> = {}; 
        
        allDbMoves.forEach(dbMove => {
          const apiName = dbMove.name.toLowerCase().replace(/ /g, "-");
          const learnInfo = validMovesMap.get(apiName);
          
          if (learnInfo) {
            let method = learnInfo.method;
            if (!groups[method]) groups[method] = [];

            groups[method].push({
                id: dbMove.id,
                name: dbMove.name,
                effect_short: dbMove.effect_short,
                effect_full: dbMove.effect_full,
                level: learnInfo.level,
                power: dbMove.power ?? "--",
                accuracy: dbMove.accuracy ?? "--",
                pp: dbMove.pp ?? "--",
                damage_class: dbMove.damage_class ?? "status",
                type: dbMove.type ?? { name: "normal", color: "#9CA3AF" }
            });
          }
        });

        if (isMounted) setGroupedMoves(groups);
      } catch (err) {
        console.error(err);
        setError(true);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchValidMoves();
    return () => { isMounted = false; };
  }, [pokemonName, selectedFormat]);

  // Função de filtragem combinada (Nome AND Tipo AND Categoria)
  const filterMoves = (moves: any[]) => {
    return moves.filter(m => {
      const matchName = !searchQuery || m.name.toLowerCase().includes(searchQuery.toLowerCase().replace(" ", "-"));
      const matchType = !selectedType || m.type.name.toLowerCase() === selectedType.toLowerCase();
      const matchCategory = !selectedCategory || m.damage_class.toLowerCase() === selectedCategory.toLowerCase();
      
      return matchName && matchType && matchCategory;
    });
  };

  const renderMoveGrid = (moves: any[], showLevel = false) => {
    const filtered = filterMoves(moves);
    if (filtered.length === 0) return null;

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-8 animate-fade-in">
        {filtered.map((m, idx) => (
          <button 
            key={`${m.name}-${idx}`} 
            onClick={() => onSelect(m)}
            className="rounded-xl p-3 flex flex-col justify-between border border-white/10 shadow-lg text-white text-left hover:scale-[1.02] hover:ring-2 hover:ring-white/50 transition-all cursor-pointer outline-none relative overflow-hidden group" 
            style={{ backgroundColor: `${m.type.color || "#4B5563"}dd` }}
          >
            <div className="flex justify-between items-start w-full mb-2 relative z-10">
              <div className="flex items-center gap-2">
                {m.type.icon && <div className="w-5 h-5 bg-black/30 rounded-full flex items-center justify-center p-1"><img src={m.type.icon} alt={m.type.name} className="w-3.5 h-3.5 drop-shadow-md" /></div>}
                <span className="font-black text-[13px] leading-tight capitalize tracking-tight drop-shadow-md break-words line-clamp-2">
                  {m.name.replace(/-/g, " ")}
                </span>
              </div>
              {showLevel && <span className="text-[11px] font-black bg-black/40 px-1.5 py-0.5 rounded shadow-inner whitespace-nowrap">Lv. {m.level}</span>}
            </div>
            
            <div>
              <p className="text-[13px] text-white/90 italic leading-tight mb-3 line-clamp-3">
                {m.effect_full || m.effect_short || "Sem descrição disponível."}
              </p>
            </div>
            
            <div className="grid grid-cols-4 gap-1 bg-black/30 p-2 rounded-lg text-center font-bold items-center shadow-inner w-full relative z-10 mt-auto">
              <div><span className="text-white/60 text-[9px] uppercase block mb-0.5">Poder</span><span className="text-xs">{m.power}</span></div>
              <div><span className="text-white/60 text-[9px] uppercase block mb-0.5">Prec.</span><span className="text-xs">{m.accuracy === "--" ? "--" : `${m.accuracy}%`}</span></div>
              <div><span className="text-white/60 text-[9px] uppercase block mb-0.5">PP</span><span className="text-xs">{m.pp}</span></div>
              <div className="flex justify-center">
                <span className={`text-[9px] uppercase font-black tracking-wider px-1.5 py-0.5 rounded shadow ${m.damage_class === "physical" ? "bg-red-500 text-white" : m.damage_class === "special" ? "bg-blue-500 text-white" : "bg-gray-500 text-white"}`}>
                  {m.damage_class === "physical" ? "Físico" : m.damage_class === "special" ? "Esp." : "Status"}
                </span>
              </div>
            </div>
          </button>
        ))}
      </div>
    );
  };

  // Verifica se há algum golpe sendo renderizado após os filtros para mostrar a mensagem de "Nenhum resultado"
  const hasVisibleMoves = Object.values(groupedMoves).some(moves => filterMoves(moves).length > 0);

  return (
    <div translate="no" className="fixed inset-0 z-[60] bg-black/90 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 animate-fade-in">
      <div className="bg-gray-900 border border-gray-700 w-full max-w-5xl h-[95vh] sm:h-[90vh] rounded-2xl sm:rounded-3xl flex flex-col shadow-2xl overflow-hidden">
        
        {/* Header Fixo com Filtros */}
        <div className="flex flex-col gap-4 p-4 sm:p-6 border-b border-gray-800 bg-gray-800/50 shrink-0">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-white capitalize flex items-center gap-2">
                <Swords className="text-blue-500" /> Golpes de {pokemonName.replace(/-/g, " ")}
              </h2>
              <p className="text-xs sm:text-sm text-gray-400 capitalize mt-1">Formato: {selectedFormat.replace(/-/g, " ")}</p>
            </div>
            <button onClick={onClose} className="p-2 bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white rounded-full transition-colors shrink-0">
              <X size={24} />
            </button>
          </div>
          
          {/* Barra de Pesquisa e Filtros */}
          <div className="flex flex-col md:flex-row gap-3 w-full">
            {/* Input Nome */}
            <div className="relative flex-1">
              <Search className="absolute left-4 top-3 text-gray-500" size={18} />
              <input 
                type="text"
                placeholder="Buscar golpe pelo nome..."
                className="w-full pl-12 pr-4 py-2.5 bg-gray-950 border border-gray-700 rounded-xl text-white focus:outline-none focus:border-blue-500 shadow-inner text-sm"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            
            {/* Select Categoria */}
            <div className="relative w-full md:w-48 shrink-0">
              <Filter className="absolute left-3 top-3 text-gray-500" size={16} />
              <select 
                className="w-full pl-10 pr-4 py-2.5 bg-gray-950 border border-gray-700 rounded-xl text-white focus:outline-none focus:border-blue-500 shadow-inner text-sm appearance-none cursor-pointer"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="">Todas as Categorias</option>
                {DAMAGE_CLASSES.map(dc => (
                  <option key={dc.value} value={dc.value}>{dc.label}</option>
                ))}
              </select>
            </div>

            {/* Select Tipo */}
            <div className="relative w-full md:w-48 shrink-0">
              <Filter className="absolute left-3 top-3 text-gray-500" size={16} />
              <select 
                className="w-full pl-10 pr-4 py-2.5 bg-gray-950 border border-gray-700 rounded-xl text-white focus:outline-none focus:border-blue-500 shadow-inner text-sm appearance-none cursor-pointer capitalize"
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
              >
                <option value="">Todos os Tipos</option>
                {POKEMON_TYPES.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Corpo da Lista */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 custom-scrollbar bg-gray-900/30">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-full gap-4">
              <Loader2 className="animate-spin text-blue-500 w-12 h-12" />
              <p className="text-gray-400 font-bold animate-pulse">Consultando biblioteca de golpes...</p>
            </div>
          ) : error ? (
             <div className="flex flex-col items-center justify-center h-full gap-4 text-center">
               <AlertCircle className="text-red-500 w-16 h-16" />
               <p className="text-white font-bold text-lg">Erro ao carregar os golpes.</p>
             </div>
          ) : !hasVisibleMoves ? (
             <div className="flex flex-col items-center justify-center h-40 text-gray-500">
               <Search className="w-10 h-10 mb-2 opacity-50" />
               <p className="italic text-sm">Nenhum golpe encontrado com estes filtros.</p>
               {(searchQuery || selectedType || selectedCategory) && (
                 <button 
                   onClick={() => { setSearchQuery(""); setSelectedType(""); setSelectedCategory(""); }}
                   className="mt-3 text-blue-400 hover:text-blue-300 text-xs font-bold underline"
                 >
                   Limpar Filtros
                 </button>
               )}
             </div>
          ) : (
            Object.entries(groupedMoves).map(([method, moves]) => {
              // Verifica se este grupo tem algum golpe após os filtros para decidir se exibe o título do grupo
              if (filterMoves(moves).length === 0) return null;
              return (
                <div key={method} className="mb-8">
                  <h4 className="text-base sm:text-lg font-black mb-4 flex items-center gap-2 border-b border-gray-800 pb-2 text-gray-300 capitalize">
                    <Swords size={18} className="text-blue-500" /> {method.replace(/-/g, " ")}
                  </h4>
                  {renderMoveGrid(moves, method === "level-up")}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}