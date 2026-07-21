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
    // troque o wrapper externo:
    <div className="bg-gray-800 border-4 border-gray-950 rounded-2xl p-3 sm:p-4 shadow-neo space-y-3 w-full">
    <div className="flex gap-2">
    <button
        onClick={() => { setMode("pokemon"); setQuery(""); }}
        className={`flex-1 py-2.5 px-2 rounded-xl border-4 border-gray-950 font-bold text-[10px] sm:text-xs uppercase tracking-wide transition-all ${mode === "pokemon" ? "bg-emerald-500 text-gray-950" : "bg-gray-900 text-gray-400"}`}
    >
        Buscar Pokémon
    </button>
    <button
        onClick={() => { setMode("box"); setQuery(""); }}
        className={`flex-1 py-2.5 px-2 rounded-xl border-4 border-gray-950 font-bold text-[10px] sm:text-xs uppercase tracking-wide transition-all ${mode === "box" ? "bg-emerald-500 text-gray-950" : "bg-gray-900 text-gray-400"}`}
    >
        Ir para Box
    </button>
    </div>
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={mode === "pokemon" ? "Nome do pokémon..." : "Nome da box..."}
          className="w-full bg-gray-900 border-2 border-gray-700 rounded-xl pl-9 pr-9 py-2 text-sm text-white"
        />
        {query && (
          <button onClick={() => setQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white">
            <X size={16} />
          </button>
        )}
      </div>

      {mode === "pokemon" && pokemonResults.length > 0 && (
        <div className="max-h-56 overflow-y-auto space-y-1">
          {pokemonResults.map((r) => (
            <button
              key={r.slotId}
              onClick={() => { onJumpToSlot(r.boxIndex, r.slotId); setQuery(""); }}
              className="w-full flex items-center gap-3 bg-gray-900 hover:bg-gray-700 rounded-xl p-2 text-left transition-all"
            >
              {r.sprite && <img src={r.sprite} alt={r.name} className="w-8 h-8 object-contain" />}
              <div>
                <p className="text-sm font-bold text-white capitalize">{r.name}{r.isShiny ? " ✨" : ""}</p>
                <p className="text-[10px] text-gray-400 uppercase">{r.boxName}</p>
              </div>
            </button>
          ))}
        </div>
      )}

      {mode === "pokemon" && query.trim().length >= 2 && pokemonResults.length === 0 && (
        <p className="text-xs text-gray-500 text-center py-2">Nenhum pokémon encontrado.</p>
      )}

      {mode === "box" && boxResults.length > 0 && (
        <div className="max-h-56 overflow-y-auto space-y-1">
          {boxResults.map((b) => (
            <button
              key={b.index}
              onClick={() => { onJumpToBox(b.index); setQuery(""); }}
              className="w-full text-left bg-gray-900 hover:bg-gray-700 rounded-xl p-2 text-sm font-bold text-white uppercase tracking-wide transition-all"
            >
              {b.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}