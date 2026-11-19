"use client";
import { useState, useEffect } from "react";
import { Search, X, Loader2, MapPin, ArrowRightLeft, Info } from "lucide-react";
import { searchPokemonInGame, SearchResult } from "../../lib/playthrough";

interface Props {
  gameApiName: string;
  onClose: () => void;
  onJumpToRoute: (locationName: string) => void;
}

export default function PokemonSearchModal({ gameApiName, onClose, onJumpToRoute }: Props) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (query.trim().length < 3) { setResults([]); return; }
    const timer = setTimeout(async () => {
      setLoading(true);
      const data = await searchPokemonInGame(gameApiName, query);
      setResults(data);
      setLoading(false);
    }, 300);
    return () => clearTimeout(timer);
  }, [query, gameApiName]);

  return (
    <div className="fixed inset-0 z-[100] bg-gray-950/85 backdrop-blur-sm flex items-start justify-center p-4 pt-16 sm:pt-24">
      <div className="bg-gray-900 border-4 border-gray-950 w-full max-w-xl rounded-3xl shadow-neo overflow-hidden flex flex-col max-h-[75vh]">
        <div className="p-5 border-b-4 border-gray-950 bg-gray-800 flex items-center gap-3">
          <Search size={20} className="text-[#00E5FF] shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar pokémon (mín. 3 letras)..."
            className="flex-1 bg-transparent text-white font-black uppercase tracking-wide outline-none placeholder-gray-600"
          />
          <button onClick={onClose} className="p-2 bg-gray-950 border-2 border-gray-800 rounded-xl text-gray-400 hover:text-white shrink-0">
            <X size={18} strokeWidth={3} />
          </button>
        </div>

        <div className="overflow-y-auto custom-scrollbar flex-1">
          {loading ? (
            <div className="flex justify-center py-10"><Loader2 className="animate-spin text-[#00E5FF]" size={28} /></div>
          ) : results.length === 0 && query.trim().length >= 3 ? (
            <p className="text-center text-gray-500 text-xs font-black uppercase py-10">Nenhum pokémon encontrado na Pokédex desta geração.</p>
          ) : (
            results.map((r) => (
              <div key={r.pokemon_id} className="border-b-2 border-gray-800 p-4">
                <div className="flex items-center gap-3 mb-2">
                  <img referrerPolicy="no-referrer"src={r.sprite_default} alt={r.name} className="w-10 h-10 object-contain rendering-pixelated" />
                  <span className="font-black uppercase text-white text-sm">{r.name.replace(/-/g, " ")}</span>
                </div>

                {r.locations.length > 0 ? (
                  <div className="flex flex-wrap gap-2 pl-1">
                    {r.locations.map((loc, i) => (
                      <button
                        key={i}
                        onClick={() => { onJumpToRoute(loc.location_name); onClose(); }}
                        className="flex items-center gap-1.5 bg-gray-800 hover:bg-gray-700 border-2 border-gray-950 rounded-lg px-2.5 py-1.5 transition-colors"
                      >
                        <MapPin size={11} className="text-[#00E5FF]" />
                        <span className="text-[9px] font-black uppercase text-white">{loc.location_display_name}</span>
                        <span className="text-[8px] text-gray-500 uppercase">{loc.method.replace(/-/g, " ")}</span>
                      </button>
                    ))}
                  </div>
                ) : r.exclusiveToGame ? (
                  // MOSTRA A TAG DE EXCLUSIVO
                  <div className="flex items-center gap-2 bg-[#00E5FF]/10 border-2 border-[#00E5FF]/30 rounded-lg px-3 py-2 ml-1">
                    <ArrowRightLeft size={13} className="text-[#00E5FF] shrink-0" />
                    <span className="text-[10px] font-bold text-gray-300">
                      Exclusivo de <span className="text-[#00E5FF] font-black">{r.exclusiveToGame}</span>. Requer troca.
                    </span>
                  </div>
                ) : (
                  // MOSTRA QUE NÃO TEM ROTA NATURAL
                  <div className="flex items-center gap-2 bg-gray-800 border-2 border-gray-700 rounded-lg px-3 py-2 ml-1">
                    <Info size={13} className="text-gray-500 shrink-0" />
                    <span className="text-[10px] font-bold text-gray-400">
                      Sem rota natural (Pode ser evolução, ganho por NPC ou fóssil).
                    </span>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}