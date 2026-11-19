"use client";
import { useState, useMemo } from "react";
import { Backpack, PackageOpen, CheckCircle2, Circle, ChevronDown, ChevronUp, Search } from "lucide-react";

interface GameItem { id: number; name: string; sprite: string | null; effect: string | null; category: string | null; }

interface Props {
  items: GameItem[];
  collectedItems: Record<number, boolean>;
  onToggleItem: (itemId: number) => void;
}

export default function ItemsTab({ items, collectedItems, onToggleItem }: Props) {
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const filteredItems = useMemo(() => {
    if (search.trim().length < 2) return items;
    const q = search.toLowerCase();
    return items.filter((i) => i.name.toLowerCase().includes(q));
  }, [items, search]);

  const groupedItems = useMemo(() => {
    const groups: Record<string, GameItem[]> = {};
    filteredItems.forEach((item) => {
      const cat = item.category || "Outros";
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(item);
    });
    return Object.entries(groups).sort((a, b) => a[0].localeCompare(b[0]));
  }, [filteredItems]);

  const overallProgress = useMemo(() => {
    const total = items.length;
    const collected = items.filter((i) => collectedItems[i.id]).length;
    return { total, collected, percent: total > 0 ? Math.round((collected / total) * 100) : 0 };
  }, [items, collectedItems]);

  return (
    <div className="animate-fade-in space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-gray-800 border-4 border-gray-950 rounded-2xl p-4 shadow-neo">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-3 text-gray-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar item..."
            className="w-full pl-9 pr-3 py-2.5 bg-gray-950 border-2 border-gray-700 rounded-xl text-white font-bold text-xs outline-none focus:border-orange-400"
          />
        </div>
        <div className="text-[10px] font-black uppercase text-gray-400 whitespace-nowrap">
          {overallProgress.collected}/{overallProgress.total} coletados ({overallProgress.percent}%)
        </div>
      </div>

      {groupedItems.length === 0 ? (
        <div className="text-center py-20 bg-gray-800 border-4 border-gray-950 border-dashed rounded-3xl flex flex-col items-center">
          <PackageOpen className="w-16 h-16 text-gray-600 mb-4 opacity-50" />
          <p className="text-gray-500 font-black uppercase tracking-widest text-sm">Nenhum item encontrado.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedItems.map(([categoryName, catItems]) => {
            const isOpen = expandedCategory === categoryName;
            const collectedCount = catItems.filter((i) => collectedItems[i.id]).length;
            const isCompleted = collectedCount === catItems.length && catItems.length > 0;

            return (
              <div key={categoryName} className={`bg-gray-800 border-4 ${isCompleted ? "border-orange-500/50" : "border-gray-950"} rounded-2xl shadow-neo overflow-hidden transition-colors duration-300`}>
                <button
                  onClick={() => setExpandedCategory(isOpen ? null : categoryName)}
                  className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-700/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Backpack size={18} className={isCompleted ? "text-orange-400" : "text-gray-400"} />
                    <span className={`font-black uppercase tracking-wide text-sm sm:text-base ${isCompleted ? "text-orange-400" : "text-white"}`}>
                      {categoryName.replace(/-/g, " ")}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-[10px] font-black ${isCompleted ? "text-orange-400" : "text-gray-400"}`}>
                      {collectedCount}/{catItems.length}
                    </span>
                    {isOpen ? <ChevronUp size={20} className="text-gray-500" /> : <ChevronDown size={20} className="text-gray-500" />}
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t-4 border-gray-950 bg-gray-900 p-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {catItems.map((item) => {
                        const isCollected = collectedItems[item.id] ?? false;
                        return (
                          <button
                            key={item.id}
                            onClick={() => onToggleItem(item.id)}
                            className={`flex items-start gap-3 p-3 rounded-xl border-2 transition-all text-left ${
                              isCollected ? "bg-gray-800/80 border-orange-500/50" : "bg-gray-950 border-gray-800 hover:border-gray-600"
                            }`}
                          >
                            <div className="mt-1 shrink-0">
                              {isCollected ? <CheckCircle2 size={18} className="text-orange-400" strokeWidth={3} /> : <Circle size={18} className="text-gray-600" strokeWidth={2.5} />}
                            </div>
                            <div className={`w-10 h-10 bg-gray-900 border border-gray-800 rounded-lg flex items-center justify-center shrink-0 shadow-inner ${!isCollected && "grayscale opacity-60"}`}>
                              {item.sprite ? (
                                <img referrerPolicy="no-referrer"src={item.sprite} alt={item.name} className="w-8 h-8 object-contain rendering-pixelated" />
                              ) : (
                                <PackageOpen size={16} className="text-gray-700" />
                              )}
                            </div>
                            <div className="flex flex-col flex-1 min-w-0">
                              <span className={`text-[11px] font-black uppercase truncate ${isCollected ? "text-orange-400" : "text-white"}`}>
                                {item.name.replace(/-/g, " ")}
                              </span>
                              <span className="text-[9px] font-bold text-gray-500 leading-tight mt-1 line-clamp-2" title={item.effect || ""}>
                                {item.effect || "Sem descrição disponível."}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}