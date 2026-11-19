"use client";
import { useState, useEffect, useCallback } from "react";
import { supabase } from "../../lib/supabase";
import { Loader2, Search, Package, Filter } from "lucide-react";

// Dicionário de Agrupamento das Categorias da PokéAPI
const CATEGORY_GROUPS: Record<string, string[]> = {
  "Pokébolas": ["standard-balls", "special-balls", "apricorn-balls"],
  "Cura & Restauração": ["healing", "status-cures", "revival"],
  "Vitaminas & Mints": ["vitamins", "stat-boosts", "mints", "effort-drop"],
  "Held Items (Batalha)": ["held-items", "choice", "type-enhancement", "jewels", "effort-training", "bad-held-items"],
  "Held Items (Mega Stones)": ["mega-stones"],
  "Held Items (Z-Crystals)": ["z-crystals"],
  "Evolução": ["evolution"],
  "Berries (Frutas)": ["baking-only", "medicine", "type-protection", "in-a-pinch", "picky-healing", "other"],
  "Máquinas (TMs/HMs)": ["all-machines"],
  "Key Items": ["event-items", "gameplay", "plot-advancement", "dex-completion", "mega-bracelets"],
  "Tesouros & Diversos": ["loot", "collectibles", "mulch", "flutes", "apricorn-box", "data-cards", "plates",  "catch-multiplier", "training", "memories", "miracle-shooter"],
  "Candy": ["species-candies"]
};

// Função auxiliar para descobrir a qual grupo um item pertence na hora de renderizar a tag
const getGroupForCategory = (rawCategory: string) => {
  if (!rawCategory) return null;
  for (const [groupName, rawList] of Object.entries(CATEGORY_GROUPS)) {
    if (rawList.includes(rawCategory)) return groupName;
  }
  return rawCategory.replace(/-/g, " "); 
};

export default function Items() {
  const [data, setData] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const pageSize = 50;

  const fetchData = useCallback(async (pageNum: number, reset = false) => {
    setLoading(true);
    const sanitizedSearch = search.trim().replace(/\s+/g, '%');
    
    let query = supabase
      .from("item")
      .select("*")
      .range(pageNum * pageSize, (pageNum + 1) * pageSize - 1)
      .order("name", { ascending: true });

    if (search) {
      query = query.ilike("name", `%${sanitizedSearch}%`);
    }

    if (selectedCategory !== "all") {
      const apiCategoriesToFetch = CATEGORY_GROUPS[selectedCategory];
      if (apiCategoriesToFetch) {
        query = query.in("category", apiCategoriesToFetch);
      }
    }

    const { data: results } = await query;

    if (results) {
      setData(prev => reset ? results : [...prev, ...results]);
      setHasMore(results.length === pageSize);
    }
    setLoading(false);
  }, [search, selectedCategory]);

  useEffect(() => {
    setPage(0);
    fetchData(0, true);
  }, [fetchData]);

  return (
    <div className="space-y-6">
      
      {/* BARRA DE PESQUISA E FILTROS */}
      <div className="flex flex-col md:flex-row gap-4">
        {/* INPUT DE BUSCA */}
        <div className="relative flex-1">
          <Search className="absolute left-4 top-4 text-gray-500" size={20} />
          <input 
            type="text" 
            placeholder="PESQUISAR ITEM..." 
            className="w-full p-4 pl-12 bg-gray-950 border-4 border-gray-950 rounded-2xl font-black text-white outline-none focus:border-[#00E5FF] shadow-inner transition-colors" 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* SELECTOR DE CATEGORIA AGRUPADA */}
        <div className="relative min-w-[220px]">
          <div className="absolute left-4 top-4 text-gray-500 pointer-events-none">
            <Filter size={20} />
          </div>
          <select 
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full p-4 pl-12 pr-8 bg-gray-950 border-4 border-gray-950 rounded-2xl font-black text-white text-xs uppercase tracking-wider outline-none focus:border-[#00E5FF] shadow-inner transition-colors cursor-pointer appearance-none"
          >
            <option value="all">TODAS AS CATEGORIAS</option>
            {Object.keys(CATEGORY_GROUPS).map((groupName) => (
              <option key={groupName} value={groupName}>
                {groupName.toUpperCase()}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* GRID DE ITENS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {data.map((item) => {
          const displayCategory = getGroupForCategory(item.category);
          
          return (
            <div 
              key={item.id} 
              className="bg-gray-900 border-4 border-gray-950 p-4 rounded-2xl shadow-neo transition-transform hover:-translate-y-1 hover:border-[#00E5FF] flex items-start gap-4"
            >
              {/* Ícone do Item */}
              <div className="w-14 h-14 bg-gray-950 border-4 border-gray-800 rounded-xl flex items-center justify-center shrink-0 shadow-inner relative">
                {item.sprite ? (
                  <img referrerPolicy="no-referrer"src={item.sprite} alt={item.name} className="w-8 h-8 object-contain rendering-pixelated" />
                ) : (
                  <Package className="text-gray-600" size={24} />
                )}
              </div>

              {/* Informações */}
              <div className="flex-1 min-w-0">
                {/* Alterado para items-start e retirado o truncate do h3 */}
                <div className="flex items-start justify-between mb-1.5 gap-2">
                  <h3 className="font-black text-white uppercase tracking-widest text-xs leading-tight break-words">
                    {item.name.replace(/-/g, " ")}
                  </h3>
                  {displayCategory && (
                    <span className="text-[8px] font-black uppercase tracking-wider bg-gray-950 text-[#00E5FF] px-2 py-0.5 rounded border border-gray-800 shrink-0 text-center max-w-[100px] leading-tight">
                      {displayCategory}
                    </span>
                  )}
                </div>
                <p className="text-[10px] font-bold text-gray-400 leading-relaxed italic line-clamp-3">
                  {item.effect || "Sem descrição disponível."}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* ESTADO VAZIO */}
      {!loading && data.length === 0 && (
        <div className="text-center py-16 bg-gray-900 border-4 border-gray-950 rounded-2xl shadow-neo">
          <p className="text-xs font-black text-gray-500 uppercase tracking-widest">Nenhum item encontrado.</p>
        </div>
      )}

      {/* CARREGAR MAIS */}
      {loading && <div className="flex justify-center py-6"><Loader2 className="animate-spin text-[#00E5FF]" size={32}/></div>}
      {hasMore && !loading && data.length > 0 && (
        <button 
          onClick={() => { setPage(p => p + 1); fetchData(page + 1); }} 
          className="w-full py-4 bg-gray-950 border-4 border-gray-950 rounded-2xl font-black text-white hover:bg-gray-800 transition-all shadow-neo active:translate-y-1 active:shadow-none"
        >
          CARREGAR MAIS
        </button>
      )}
    </div>
  );
}