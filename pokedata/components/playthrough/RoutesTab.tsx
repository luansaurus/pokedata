"use client";
import { useState } from "react";
import { MapPin, CheckCircle2, Circle, ArrowUpDown, ChevronDown, ChevronUp, Search, Backpack, PackageOpen } from "lucide-react";
import { RouteGroup, SortMode, sortRoutes } from "../../lib/playthrough";
import PokemonSearchModal from "./PokemonSearchModal";

const SORT_LABELS: Record<SortMode, string> = {
  progression: "Ordem de Progressão",
  type: "Por Tipo (Rotas/Cidades)",
  alphabetical: "Ordem Alfabética",
};

interface Props {
  routes: RouteGroup[];
  gameApiName: string;
  caughtMap: Record<number, { slotId: string; caught: boolean }>;
  collectedItems: Record<number, boolean>;
  onTogglePoke: (pokemonId: number) => void;
  onToggleItem: (itemId: number) => void;
  onOpenPokemon: (pokemonId: number, name: string, sprite: string) => void;
}

export default function RoutesTab({ routes, gameApiName, caughtMap, collectedItems, onTogglePoke, onToggleItem, onOpenPokemon }: Props) {
  const [sortMode, setSortMode] = useState<SortMode>("progression");
  const [expandedRoute, setExpandedRoute] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  const sortedRoutes = sortRoutes(routes, sortMode);

  const handleJumpToRoute = (locationName: string) => {
    setExpandedRoute(locationName);
    setTimeout(() => {
      document.getElementById(`route-${locationName}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);
  };

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col sm:flex-row gap-3 justify-between mb-4">
        <button
          onClick={() => setSearchOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-gray-800 border-2 border-gray-950 rounded-xl text-gray-300 font-black text-[10px] uppercase tracking-wider hover:text-white hover:border-[#00E5FF] transition-all"
        >
          <Search size={14} /> Buscar Pokémon nas Rotas
        </button>

        <div className="relative">
          <select
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as SortMode)}
            className="pl-9 pr-4 py-2.5 bg-gray-950 border-2 border-gray-700 rounded-xl text-white font-black uppercase text-[10px] tracking-wider outline-none appearance-none cursor-pointer w-full"
          >
            {Object.entries(SORT_LABELS).map(([mode, label]) => (
              <option key={mode} value={mode}>{label}</option>
            ))}
          </select>
          <ArrowUpDown size={14} className="absolute left-3 top-3 text-gray-500 pointer-events-none" />
        </div>
      </div>

      {sortedRoutes.length === 0 ? (
        <div className="text-center py-16 bg-gray-800 border-4 border-gray-950 border-dashed rounded-3xl">
          <MapPin className="w-14 h-14 text-gray-600 mx-auto mb-4" />
          <p className="text-gray-400 font-black uppercase tracking-widest">Nenhuma rota sincronizada ainda pra esse jogo.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {sortedRoutes.map((route) => {
            const isOpen = expandedRoute === route.location_name;
            
            const uniquePokemon = route.encounters.filter(
              (enc, index, self) => index === self.findIndex((t) => t.pokemon_id === enc.pokemon_id)
            );
            
            const caughtCount = uniquePokemon.filter((e) => caughtMap[e.pokemon_id]?.caught).length;
            const collectedCount = (route.items || []).filter((i) => collectedItems[i.item_id]).length;
            
            const isCompleted = caughtCount === uniquePokemon.length && uniquePokemon.length > 0;

            return (
              <div
                id={`route-${route.location_name}`}
                key={route.location_name}
                className={`bg-gray-800 border-4 ${isCompleted ? "border-emerald-500/50" : "border-gray-950"} rounded-2xl shadow-neo overflow-hidden transition-colors duration-300 scroll-mt-6`}
              >
                <button
                  onClick={() => setExpandedRoute(isOpen ? null : route.location_name)}
                  className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-700/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <MapPin size={18} className={isCompleted ? "text-emerald-400" : "text-[#00E5FF]"} />
                    <div className="flex flex-col items-start gap-1">
                      <div className="flex items-center gap-2 flex-wrap text-left">
                        <span className={`font-black uppercase tracking-wide text-sm sm:text-base ${isCompleted ? "text-emerald-400" : "text-white"}`}>
                          {route.location_display_name}
                        </span>
                        {isCompleted && (
                          <span className="text-[9px] font-black uppercase tracking-widest bg-emerald-400 text-gray-950 px-2 py-0.5 rounded border-2 border-emerald-600 shadow-sm">
                            Finalizada
                          </span>
                        )}
                      </div>
                      <span className="hidden sm:inline-block text-[9px] font-bold uppercase text-gray-500 bg-gray-950 border border-gray-800 px-2 py-0.5 rounded mt-0.5">
                        {route.location_type}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex flex-col items-end">
                       <span className={`text-[10px] font-black ${isCompleted ? "text-emerald-400" : "text-gray-400"}`}>
                         Pkm: {caughtCount}/{uniquePokemon.length}
                       </span>
                       {route.items && route.items.length > 0 && (
                         <span className="text-[9px] font-black text-orange-400">
                           Itens: {collectedCount}/{route.items.length}
                         </span>
                       )}
                    </div>
                    {isOpen ? <ChevronUp size={20} className="text-gray-500" /> : <ChevronDown size={20} className="text-gray-500" />}
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t-4 border-gray-950 divide-y-2 divide-gray-900 bg-gray-900">
                    
                    {uniquePokemon.map((enc) => {
                      const caught = caughtMap[enc.pokemon_id]?.caught ?? false;
                      const encounterData = enc as any; 
                      const hasSlot = !!caughtMap[enc.pokemon_id];

                      return (
                        <div key={enc.pokemon_id} className={`w-full flex items-center gap-3 px-5 py-3 transition-colors text-left hover:bg-gray-800/80 cursor-pointer ${!hasSlot && !caught ? "opacity-70" : ""}`}>
                          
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
                              <div className="flex items-center gap-2 mt-1 flex-wrap">
                                <span className="text-[8px] text-gray-400 font-bold uppercase tracking-widest bg-gray-950 px-1.5 py-0.5 rounded border border-gray-800 truncate">
                                  {enc.method.replace(/-/g, " ")}
                                </span>
                                {enc.min_level && (
                                  <span className="text-[8px] font-pixel text-gray-400 bg-gray-950 border border-gray-800 px-1.5 py-0.5 rounded">
                                    Lv. {enc.min_level}{enc.max_level && enc.max_level !== enc.min_level ? `-${enc.max_level}` : ""}
                                  </span>
                                )}
                                {encounterData.chance && (
                                  <span className="text-[8px] font-black uppercase tracking-widest text-[#00E5FF] bg-[#00E5FF]/10 border border-[#00E5FF]/30 px-1.5 py-0.5 rounded">
                                    {encounterData.chance}% Chance
                                  </span>
                                )}
                              </div>
                            </div>
                          </button>
                        </div>
                      );
                    })}

                    {route.items && route.items.length > 0 && (
                      <div className="border-t-4 border-gray-950 bg-gray-900/50 p-5">
                         <h4 className="flex items-center gap-2 font-black uppercase tracking-widest text-orange-400 text-[10px] mb-3">
                           <Backpack size={14} /> Itens da Rota
                         </h4>
                         <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                           {route.items.map((item) => {
                              const isCollected = collectedItems[item.item_id] ?? false;
                              return (
                                <button
                                  key={item.item_id}
                                  onClick={() => onToggleItem(item.item_id)}
                                  className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-all text-left ${
                                    isCollected ? "bg-gray-800/80 border-orange-500/50" : "bg-gray-950 border-gray-800 hover:border-gray-600"
                                  }`}
                                >
                                  <div className="shrink-0">
                                    {isCollected ? <CheckCircle2 size={16} className="text-orange-400" strokeWidth={3} /> : <Circle size={16} className="text-gray-600" strokeWidth={2.5} />}
                                  </div>
                                  <div className={`w-8 h-8 bg-gray-900 border border-gray-800 rounded-lg flex items-center justify-center shrink-0 shadow-inner ${!isCollected && "grayscale opacity-60"}`}>
                                    {item.sprite ? (
                                      <img referrerPolicy="no-referrer"src={item.sprite} alt={item.name} className="w-6 h-6 object-contain rendering-pixelated" />
                                    ) : <PackageOpen size={14} className="text-gray-700" />}
                                  </div>
                                  <div className="flex flex-col flex-1 min-w-0">
                                    <span className={`text-[10px] font-black uppercase truncate ${isCollected ? "text-orange-400" : "text-white"}`}>
                                      {item.name.replace(/-/g, " ")}
                                    </span>
                                    {item.method && (
                                      <span className="text-[8px] font-bold text-gray-500 uppercase mt-0.5 truncate">
                                        {item.method}
                                      </span>
                                    )}
                                  </div>
                                </button>
                              );
                           })}
                         </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {searchOpen && (
        <PokemonSearchModal gameApiName={gameApiName} onClose={() => setSearchOpen(false)} onJumpToRoute={handleJumpToRoute} />
      )}
    </div>
  );
}