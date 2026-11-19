"use client";
import { useState, useMemo } from "react";
import { Search, X } from "lucide-react";

interface Props {
  boxes: any[];
  onJumpToBox: (index: number) => void;
  onJumpToSlot: (boxIndex: number, slotId: string) => void;
}

type Mode = "pokemon" | "box";

export default function BoxSearch({ boxes, onJumpToBox, onJumpToSlot }: Props) {
  const [mode, setMode] = useState<Mode>("pokemon");
  const [query, setQuery] = useState("");

  const pokemonResults = useMemo(() => {
    if (mode !== "pokemon" || query.trim().length < 2) return [];
    const q = query.trim().toLowerCase();
    const results: {
      boxIndex: number; boxName: string; slotId: string;
      name: string; sprite: string | null; isShiny: boolean;
    }[] = [];
    boxes.forEach((box, boxIndex) => {
      box.user_box_slots?.forEach((slot: any) => {
        if (slot.pokemon?.name?.toLowerCase().includes(q)) {
          results.push({
            boxIndex,
            boxName: box.box_name,
            slotId: slot.id,
            name: slot.pokemon.name,
            sprite: box.is_shiny ? slot.pokemon.sprite_shiny : slot.pokemon.sprite_default,
            isShiny: box.is_shiny,
          });
        }
      });
    });
    return results.slice(0, 20);
  }, [mode, query, boxes]);

  const boxResults = useMemo(() => {
    if (mode !== "box" || query.trim().length === 0) return [];
    const q = query.trim().toLowerCase();
    return boxes
      .map((box, index) => ({ index, name: box.box_name }))
      .filter((b) => b.name.toLowerCase().includes(q))
      .slice(0, 20);
  }, [mode, query, boxes]);

  return (
    <div className="bg-gray-800 border-4 border-gray-950 rounded-3xl p-4 sm:p-5 shadow-neo space-y-4 w-full animate-fade-in">
      
      {/* BOTÕES DE MODO (TOGGLE) */}
      <div className="flex gap-3">
        <button
          onClick={() => { setMode("pokemon"); setQuery(""); }}
          className={`flex-1 py-3 px-2 rounded-xl border-4 border-gray-950 font-black text-[10px] sm:text-xs uppercase tracking-widest transition-all shadow-neo active:translate-y-1 active:shadow-none ${
            mode === "pokemon" ? "bg-[#00E5FF] text-gray-950" : "bg-gray-900 text-gray-500 hover:text-white"
          }`}
        >
          Buscar Pokémon
        </button>
        <button
          onClick={() => { setMode("box"); setQuery(""); }}
          className={`flex-1 py-3 px-2 rounded-xl border-4 border-gray-950 font-black text-[10px] sm:text-xs uppercase tracking-widest transition-all shadow-neo active:translate-y-1 active:shadow-none ${
            mode === "box" ? "bg-[#00E5FF] text-gray-950" : "bg-gray-900 text-gray-500 hover:text-white"
          }`}
        >
          Ir para Box
        </button>
      </div>

      {/* INPUT DE BUSCA */}
      <div className="relative flex items-center">
        <Search size={18} className="absolute left-4 text-gray-500 pointer-events-none" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={mode === "pokemon" ? "NOME DO POKÉMON..." : "NOME DA BOX..."}
          className="w-full bg-gray-950 border-4 border-gray-950 rounded-2xl pl-12 pr-12 py-3.5 text-xs font-black text-white uppercase tracking-wider outline-none focus:border-[#00E5FF] shadow-inner transition-colors placeholder-gray-600"
        />
        {query && (
          <button 
            onClick={() => setQuery("")} 
            className="absolute right-4 text-gray-500 hover:text-[#00E5FF] transition-colors p-1"
          >
            <X size={18} strokeWidth={3} />
          </button>
        )}
      </div>

      {/* RESULTADOS: POKÉMON */}
      {mode === "pokemon" && pokemonResults.length > 0 && (
        <div className="max-h-60 overflow-y-auto space-y-2 custom-scrollbar pr-1">
          {pokemonResults.map((r) => (
            <button
              key={r.slotId}
              onClick={() => { onJumpToSlot(r.boxIndex, r.slotId); setQuery(""); }}
              className="w-full flex items-center gap-4 bg-gray-900 hover:bg-gray-800 border-2 border-transparent hover:border-[#00E5FF] rounded-2xl p-2 text-left transition-all group"
            >
              <div className="w-12 h-12 bg-gray-950 border-2 border-gray-800 rounded-xl flex items-center justify-center shadow-inner group-hover:border-[#00E5FF] transition-colors">
                {r.sprite && <img referrerPolicy="no-referrer"src={r.sprite} alt={r.name} className="w-10 h-10 object-contain rendering-pixelated drop-shadow-md group-hover:scale-110 transition-transform" />}
              </div>
              <div className="flex-1 overflow-hidden">
                <p className="text-xs font-black text-white uppercase tracking-widest truncate">
                  {r.name.replace(/-/g, " ")} {r.isShiny ? "✨" : ""}
                </p>
                <p className="text-[9px] font-bold text-gray-500 uppercase tracking-widest truncate mt-0.5">
                  {r.boxName}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* ESTADO VAZIO: POKÉMON */}
      {mode === "pokemon" && query.trim().length >= 2 && pokemonResults.length === 0 && (
        <div className="text-center py-6 bg-gray-900 border-2 border-dashed border-gray-800 rounded-2xl shadow-inner">
          <p className="text-[10px] font-black uppercase tracking-widest text-gray-600">Nenhum Pokémon encontrado.</p>
        </div>
      )}

      {/* RESULTADOS: BOX */}
      {mode === "box" && boxResults.length > 0 && (
        <div className="max-h-60 overflow-y-auto space-y-2 custom-scrollbar pr-1">
          {boxResults.map((b) => (
            <button
              key={b.index}
              onClick={() => { onJumpToBox(b.index); setQuery(""); }}
              className="w-full text-left bg-gray-900 hover:bg-gray-800 border-2 border-transparent hover:border-[#00E5FF] rounded-xl p-4 text-xs font-black text-white uppercase tracking-widest transition-all group shadow-sm"
            >
              <span className="text-[#00E5FF] mr-2 opacity-0 group-hover:opacity-100 transition-opacity">►</span>
              {b.name}
            </button>
          ))}
        </div>
      )}
      
      {/* ESTADO VAZIO: BOX */}
      {mode === "box" && query.trim().length > 0 && boxResults.length === 0 && (
        <div className="text-center py-6 bg-gray-900 border-2 border-dashed border-gray-800 rounded-2xl shadow-inner">
          <p className="text-[10px] font-black uppercase tracking-widest text-gray-600">Nenhuma box encontrada.</p>
        </div>
      )}

    </div>
  );
}