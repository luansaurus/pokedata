"use client";
import { useMemo, useState } from "react";
import { ArrowRightLeft, CheckCircle2, Circle, ChevronDown, ChevronUp } from "lucide-react";
import { VersionExclusive } from "../../lib/playthrough";

interface Props {
  exclusives: VersionExclusive[];
  caughtMap: Record<number, { slotId: string; caught: boolean }>;
  onTogglePoke: (pokemonId: number) => void;
  onOpenPokemon: (pokemonId: number, name: string, sprite: string) => void;
}

export default function ExclusivesTab({ exclusives, caughtMap, onTogglePoke, onOpenPokemon }: Props) {
  const [expandedGame, setExpandedGame] = useState<string | null>(null);

  const groupedExclusives = useMemo(() => {
    const groups: Record<string, VersionExclusive[]> = {};
    exclusives.forEach((e) => {
      if (!groups[e.exclusive_to]) groups[e.exclusive_to] = [];
      groups[e.exclusive_to].push(e);
    });
    return Object.entries(groups).sort((a, b) => a[0].localeCompare(b[0]));
  }, [exclusives]);

  if (groupedExclusives.length === 0) {
    return (
      <div className="text-center py-16 px-6 bg-gray-800 border-4 border-gray-950 border-dashed rounded-3xl">
        <ArrowRightLeft className="w-14 h-14 text-gray-600 mx-auto mb-4" />
        <p className="text-gray-400 font-black uppercase tracking-widest mb-3">Nenhum Pokémon exclusivo detectado.</p>
        <div className="bg-gray-950 border-2 border-gray-900 rounded-xl p-4 text-left max-w-md mx-auto shadow-inner">
          <p className="text-xs text-gray-500 font-bold mb-2">Para o sistema cruzar os dados, garanta que:</p>
          <ul className="text-[10px] text-gray-400 list-disc list-inside space-y-1.5">
             <li>As rotas da <b>versão oposta</b> deste jogo já estejam devidamente populadas na tabela <span className="text-white font-mono bg-gray-800 px-1 rounded">game_route_encounters</span>.</li>
             <li>O jogo esteja vinculado à sua <span className="text-white font-mono bg-gray-800 px-1 rounded">game_pokedexes</span> correspondente.</li>
             <li>Os Pokémon possuam a coluna <span className="text-white font-mono bg-gray-800 px-1 rounded">base_species_id</span> preenchida para juntar a família evolutiva.</li>
          </ul>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {groupedExclusives.map(([gameTitle, pokes]) => {
        const isOpen = expandedGame === gameTitle;
        const caughtCount = pokes.filter((p) => caughtMap[p.pokemon_id]?.caught).length;
        const isCompleted = caughtCount === pokes.length && pokes.length > 0;

        return (
          <div key={gameTitle} className={`bg-gray-800 border-4 ${isCompleted ? "border-emerald-500/50" : "border-gray-950"} rounded-2xl shadow-neo overflow-hidden transition-colors duration-300`}>
            <button
              onClick={() => setExpandedGame(isOpen ? null : gameTitle)}
              className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-700/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <ArrowRightLeft size={18} className={isCompleted ? "text-emerald-400" : "text-[#00E5FF]"} />
                <div className="flex flex-col items-start gap-1">
                  <div className="flex items-center gap-2 flex-wrap text-left">
                    <span className={`font-black uppercase tracking-wide text-sm sm:text-base ${isCompleted ? "text-emerald-400" : "text-white"}`}>
                      Exclusivos de {gameTitle}
                    </span>
                    {isCompleted && (
                      <span className="text-[9px] font-black uppercase tracking-widest bg-emerald-400 text-gray-950 px-2 py-0.5 rounded border-2 border-emerald-600 shadow-sm animate-fade-in">
                        Completado via Trocas
                      </span>
                    )}
                  </div>
                  <span className="hidden sm:inline-block text-[9px] font-bold uppercase text-gray-500 bg-gray-950 border border-gray-800 px-2 py-0.5 rounded mt-0.5">
                    Requer Trade / Troca
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className={`text-[10px] font-black ${isCompleted ? "text-emerald-400" : "text-gray-400"}`}>
                  Obtidos: {caughtCount}/{pokes.length}
                </span>
                {isOpen ? <ChevronUp size={20} className="text-gray-500" /> : <ChevronDown size={20} className="text-gray-500" />}
              </div>
            </button>

            {isOpen && (
              <div className="border-t-4 border-gray-950 bg-gray-900 grid grid-cols-1 md:grid-cols-2 divide-y-2 md:divide-y-0 md:gap-px md:bg-gray-950">
                {pokes.map((enc) => {
                  const caught = caughtMap[enc.pokemon_id]?.caught ?? false;
                  const hasSlot = !!caughtMap[enc.pokemon_id];

                  return (
                    <div key={enc.pokemon_id} className={`w-full flex items-center gap-3 px-5 py-3 transition-colors text-left bg-gray-900 hover:bg-gray-800/80 cursor-pointer ${!hasSlot && !caught ? "opacity-70" : ""}`}>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          onTogglePoke(enc.pokemon_id);
                        }} 
                        className="shrink-0 p-1 hover:scale-110 transition-transform relative z-20"
                      >
                        {caught ? <CheckCircle2 size={24} className="text-emerald-400" strokeWidth={3} /> : <Circle size={24} className="text-gray-600" strokeWidth={2.5} />}
                      </button>

                      <button 
                        onClick={() => onOpenPokemon(enc.pokemon_id, enc.name, enc.sprite_default)}
                        className="flex flex-1 items-center gap-3 cursor-pointer text-left overflow-hidden group relative"
                      >
                        <div className="w-10 h-10 bg-gray-950 rounded-xl border border-gray-800 flex items-center justify-center shrink-0 shadow-inner group-hover:border-[#00E5FF] transition-colors relative">
                          <img referrerPolicy="no-referrer"src={enc.sprite_default} alt={enc.name} className={`w-8 h-8 object-contain rendering-pixelated ${!caught && "grayscale opacity-70"}`} />
                          {!hasSlot && !caught && (
                            <div className="absolute -top-1 -right-1 w-3 h-3 bg-poke-yellow border-2 border-gray-950 rounded-full" title="Pokémon Extra / Post-Game"></div>
                          )}
                        </div>
                        <div className="flex flex-col flex-1 min-w-0">
                          <span className="text-xs font-black uppercase text-white truncate group-hover:text-[#00E5FF] transition-colors">{enc.name.replace(/-/g, " ")}</span>
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}