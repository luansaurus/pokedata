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
        
        if (targetVersion && versionMap[targetVersion]) targetVersion = versionMap[targetVersion];

        const cleanName = pokemonName.toLowerCase().replace(/ /g, "-");
        const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${cleanName}`);
        if (!res.ok) throw new Error("API Falhou");
        const pokeJson = await res.json();
        
        const validMovesMap = new Map();
        
        pokeJson.moves.forEach((m: any) => {
          let detail = m.version_group_details.find((v: any) => v.version_group.name === targetVersion);
          if (!detail) detail = m.version_group_details.find((v: any) => v.version_group.name === "scarlet-violet");
          if (!detail && m.version_group_details.length > 0) detail = m.version_group_details[m.version_group_details.length - 1];

          if (detail) {
            validMovesMap.set(m.move.name, { method: detail.move_learn_method.name, level: detail.level_learned_at });
          }
        });

        const { data: allDbMoves, error: dbError } = await supabase.from("move").select(`*, type ( name, color, icon )`);
        if (dbError || !allDbMoves) throw new Error("DB falhou");

        const groups: Record<string, any[]> = {}; 
        
        allDbMoves.forEach(dbMove => {
          const apiName = dbMove.name.toLowerCase().replace(/ /g, "-");
          const learnInfo = validMovesMap.get(apiName);
          
          if (learnInfo) {
            let method = learnInfo.method;
            if (!groups[method]) groups[method] = [];

            groups[method].push({
                id: dbMove.id, name: dbMove.name, effect_short: dbMove.effect_short, effect_full: dbMove.effect_full,
                level: learnInfo.level, power: dbMove.power ?? "--", accuracy: dbMove.accuracy ?? "--",
                pp: dbMove.pp ?? "--", damage_class: dbMove.damage_class ?? "status", type: dbMove.type ?? { name: "normal", color: "#9CA3AF" }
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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8 animate-fade-in">
        {filtered.map((m, idx) => (
          <button 
            key={`${m.name}-${idx}`} 
            onClick={() => onSelect(m)}
            className="rounded-2xl p-4 flex flex-col justify-between border-4 border-gray-950 shadow-neo text-white text-left active:translate-y-1 active:shadow-none hover:brightness-110 transition-all cursor-pointer outline-none relative overflow-hidden group" 
            style={{ backgroundColor: `${m.type.color || "#4B5563"}` }}
          >
            <div className="flex justify-between items-start w-full mb-3 relative z-10">
              <div className="flex items-center gap-2">
                {m.type.icon && (
                  <div className="w-6 h-6 bg-gray-950/40 rounded-full border-2 border-gray-950 shadow-inner flex items-center justify-center p-1 shrink-0">
                    <img src={m.type.icon} alt={m.type.name} className="w-4 h-4 drop-shadow-md" />
                  </div>
                )}
                <span className="font-black text-sm uppercase tracking-wider drop-shadow-md leading-tight">
                  {m.name.replace(/-/g, " ")}
                </span>
              </div>
              {showLevel && <span className="text-[10px] font-pixel text-white bg-gray-950/40 border-2 border-gray-950 px-2 py-1 rounded-xl shadow-inner whitespace-nowrap">Lv. {String(m.level).padStart(2, '0')}</span>}
            </div>
            
            <div className="mb-4">
              <p className="text-xs font-bold text-white/90 leading-relaxed line-clamp-3 bg-gray-950/20 p-2 rounded-lg border border-gray-950/30">
                {m.effect_short || m.effect_full || "Sem descrição disponível."}
              </p>
            </div>
            
            <div className="grid grid-cols-4 gap-1.5 bg-gray-950/40 border-2 border-gray-950 p-2 rounded-xl text-center items-center shadow-inner w-full relative z-10 mt-auto">
              <div className="flex flex-col items-center">
                <span className="text-white/70 text-[8px] font-black uppercase mb-1">Poder</span>
                <span className="font-pixel text-[10px] text-white">{m.power}</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-white/70 text-[8px] font-black uppercase mb-1">Prec.</span>
                <span className="font-pixel text-[10px] text-white">{m.accuracy === "--" ? "--" : `${m.accuracy}%`}</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-white/70 text-[8px] font-black uppercase mb-1">PP</span>
                <span className="font-pixel text-[10px] text-white">{m.pp}</span>
              </div>
              <div className="flex justify-center">
                <span className={`text-[8px] uppercase font-black tracking-wider px-2 py-1 rounded-lg border-2 border-gray-950 shadow-neo ${m.damage_class === "physical" ? "bg-red-500 text-white" : m.damage_class === "special" ? "bg-[#00E5FF] text-gray-950" : "bg-gray-400 text-gray-950"}`}>
                  {m.damage_class === "physical" ? "FÍS" : m.damage_class === "special" ? "ESP" : "STA"}
                </span>
              </div>
            </div>
          </button>
        ))}
      </div>
    );
  };

  const hasVisibleMoves = Object.values(groupedMoves).some(moves => filterMoves(moves).length > 0);

  return (
    <div translate="no" className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-gray-800 border-4 border-gray-950 w-full max-w-5xl h-[95vh] sm:h-[90vh] rounded-3xl flex flex-col shadow-[8px_8px_0px_0px_rgba(0,0,0,0.8)] overflow-hidden">
        
        {/* Header Fixo Neo-Brutalista */}
        <div className="flex flex-col gap-4 p-5 border-b-4 border-gray-950 bg-gray-900 shrink-0 relative z-10">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-white uppercase tracking-widest flex items-center gap-2 drop-shadow-sm">
                <Swords className="text-poke-blue" /> Golpes de {pokemonName.replace(/-/g, " ")}
              </h2>
              <p className="text-xs font-bold text-gray-400 uppercase mt-1">Formato: {selectedFormat.replace(/-/g, " ")}</p>
            </div>
            <button onClick={onClose} className="p-2 bg-poke-red border-2 border-gray-950 shadow-neo text-white hover:bg-red-600 rounded-xl transition-all active:translate-y-0.5 active:shadow-none shrink-0">
              <X size={24} />
            </button>
          </div>
          
          <div className="flex flex-col md:flex-row gap-3 w-full">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-3.5 text-gray-400" size={18} />
              <input 
                type="text" placeholder="Buscar golpe pelo nome..."
                className="w-full pl-12 pr-4 py-3 bg-gray-950 border-2 border-gray-700 rounded-xl text-white font-bold focus:outline-none focus:border-poke-blue transition-colors text-sm"
                value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            
            <div className="relative w-full md:w-48 shrink-0">
              <Filter className="absolute left-3 top-3.5 text-gray-400" size={16} />
              <select 
                className="w-full pl-10 pr-4 py-3 bg-gray-950 border-2 border-gray-700 rounded-xl text-white font-black uppercase text-[10px] tracking-wider focus:outline-none focus:border-poke-blue transition-colors appearance-none cursor-pointer"
                value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="">Todas Categorias</option>
                {DAMAGE_CLASSES.map(dc => <option key={dc.value} value={dc.value}>{dc.label}</option>)}
              </select>
            </div>

            <div className="relative w-full md:w-48 shrink-0">
              <Filter className="absolute left-3 top-3.5 text-gray-400" size={16} />
              <select 
                className="w-full pl-10 pr-4 py-3 bg-gray-950 border-2 border-gray-700 rounded-xl text-white font-black uppercase text-[10px] tracking-wider focus:outline-none focus:border-poke-blue transition-colors appearance-none cursor-pointer"
                value={selectedType} onChange={(e) => setSelectedType(e.target.value)}
              >
                <option value="">Todos Tipos</option>
                {POKEMON_TYPES.map(type => <option key={type} value={type}>{type}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Corpo da Lista (Textura Papel Opcional, aqui deixei escuro para o modal) */}
        <div className="flex-1 overflow-y-auto p-5 custom-scrollbar bg-gray-800">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-full gap-4">
              <Loader2 className="animate-spin text-poke-red w-16 h-16" />
              <p className="text-gray-300 font-black uppercase tracking-widest animate-pulse">Acessando TM Machine...</p>
            </div>
          ) : error ? (
             <div className="flex flex-col items-center justify-center h-full gap-4 text-center">
               <AlertCircle className="text-poke-red w-20 h-20" />
               <p className="text-white font-black uppercase tracking-widest text-xl">Erro de Leitura de Disco.</p>
             </div>
          ) : !hasVisibleMoves ? (
             <div className="flex flex-col items-center justify-center h-40 bg-gray-900 border-4 border-gray-950 border-dashed rounded-3xl mx-auto max-w-md mt-10 p-6">
               <Search className="w-12 h-12 mb-4 text-gray-600" />
               <p className="font-black uppercase tracking-widest text-gray-500 text-center">Nenhum golpe encontrado.</p>
               {(searchQuery || selectedType || selectedCategory) && (
                 <button 
                   onClick={() => { setSearchQuery(""); setSelectedType(""); setSelectedCategory(""); }}
                   className="mt-4 bg-poke-blue text-gray-950 px-4 py-2 rounded-lg font-black uppercase text-[10px] tracking-wider border-2 border-gray-950 shadow-neo active:translate-y-0.5 active:shadow-none"
                 >
                   Limpar Filtros
                 </button>
               )}
             </div>
          ) : (
            Object.entries(groupedMoves).map(([method, moves]) => {
              if (filterMoves(moves).length === 0) return null;
              return (
                <div key={method} className="mb-10">
                  <h4 className="text-lg md:text-xl font-black uppercase tracking-widest mb-4 flex items-center gap-2 border-b-4 border-gray-950/40 pb-2 text-white">
                    <Swords size={20} className="text-poke-yellow" /> Método: {method.replace(/-/g, " ")}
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