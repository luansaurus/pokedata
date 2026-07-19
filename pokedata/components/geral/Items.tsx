"use client";
import { useState, useEffect, useCallback } from "react";
import { supabase } from "../../lib/supabase";
import { Loader2, Search, Package } from "lucide-react";

export default function Items() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const pageSize = 50;

  const fetchData = useCallback(async (pageNum: number, reset = false) => {
    setLoading(true);
    // Busca flexível corrigida
    const sanitizedSearch = search.trim().replace(/\s+/g, '%');
    
    let query = supabase
      .from("item")
      .select("*")
      .range(pageNum * pageSize, (pageNum + 1) * pageSize - 1)
      .order("name", { ascending: true });

    if (search) query = query.ilike("name", `%${sanitizedSearch}%`);

    const { data: results } = await query;

    if (results) {
      setData(prev => reset ? results : [...prev, ...results]);
      setHasMore(results.length === pageSize);
    }
    setLoading(false);
  }, [search]);

  useEffect(() => {
    setPage(0);
    fetchData(0, true);
  }, [fetchData]);

  return (
    <div className="space-y-6">
      {/* INPUT DE BUSCA */}
      <div className="relative">
        <Search className="absolute left-4 top-4 text-gray-500" size={20} />
        <input 
          type="text" 
          placeholder="PESQUISAR ITEM..." 
          className="w-full p-4 pl-12 bg-gray-950 border-4 border-gray-950 rounded-2xl font-black text-white outline-none focus:border-[#00E5FF] shadow-inner transition-colors" 
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* GRID DE ITENS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {data.map((item) => (
          <div 
            key={item.id} 
            className="bg-gray-900 border-4 border-gray-950 p-4 rounded-2xl shadow-neo transition-transform hover:-translate-y-1 hover:border-[#00E5FF] flex items-start gap-4"
          >
            {/* Ícone do Item */}
            <div className="w-14 h-14 bg-gray-950 border-4 border-gray-800 rounded-xl flex items-center justify-center shrink-0 shadow-inner">
              {item.sprite ? (
                <img src={item.sprite} alt={item.name} className="w-8 h-8 object-contain rendering-pixelated" />
              ) : (
                <Package className="text-gray-600" size={24} />
              )}
            </div>

            {/* Informações */}
            <div className="flex-1 min-w-0">
              <h3 className="font-black text-white uppercase tracking-widest text-xs mb-1 truncate">
                {item.name.replace(/-/g, " ")}
              </h3>
              <p className="text-[10px] font-bold text-gray-400 leading-relaxed italic line-clamp-3">
                {item.effect || "Sem descrição disponível."}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* CARREGAR MAIS */}
      {loading && <div className="flex justify-center py-6"><Loader2 className="animate-spin text-[#00E5FF]" size={32}/></div>}
      {hasMore && !loading && (
        <button 
          onClick={() => { setPage(p => p + 1); fetchData(page + 1); }} 
          className="w-full py-4 bg-gray-950 border-4 border-gray-950 rounded-2xl font-black text-white hover:bg-gray-800 transition-all shadow-neo"
        >
          CARREGAR MAIS
        </button>
      )}
    </div>
  );
}