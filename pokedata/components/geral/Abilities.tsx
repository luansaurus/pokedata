"use client";
import { useState, useEffect, useCallback } from "react";
import { supabase } from "../../lib/supabase";
import { Loader2, Search, Zap, ShieldAlert } from "lucide-react";

export default function Abilities() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const pageSize = 50;

  const fetchData = useCallback(async (pageNum: number, reset = false) => {
    setLoading(true);
    // Ajuste da busca para aceitar espaços (ex: "Magic Guard")
    const sanitizedSearch = search.trim().replace(/\s+/g, '%');
    
    let query = supabase
      .from("ability")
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
          placeholder="PESQUISAR HABILIDADE..." 
          className="w-full p-4 pl-12 bg-gray-950 border-4 border-gray-950 rounded-2xl font-black text-white outline-none focus:border-[#00E5FF] shadow-inner transition-colors" 
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* GRID DE HABILIDADES */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.map((item) => (
          <div 
            key={item.id} 
            className="bg-gray-900 border-4 border-gray-950 p-5 rounded-2xl shadow-neo transition-transform hover:-translate-y-1 hover:border-[#00E5FF] flex flex-col gap-3"
          >
            <div className="flex justify-between items-start">
              <h3 className="font-black text-white uppercase tracking-widest text-sm flex items-center gap-2">
                <Zap size={16} className="text-[#00E5FF]" /> {item.name.replace(/-/g, " ")}
              </h3>
              
              {item.is_hidden && (
                <span className="flex items-center gap-1 text-[8px] font-black uppercase bg-purple-600 text-white px-2 py-1 rounded-lg border-2 border-gray-950 shadow-sm">
                  <ShieldAlert size={10} /> Hidden
                </span>
              )}
            </div>
            
            <p className="text-[11px] font-bold text-gray-400 leading-relaxed italic bg-gray-950/20 p-3 rounded-lg border border-gray-950/30">
              {item.effect_short || item.effect || "Sem descrição disponível."}
            </p>
          </div>
        ))}
      </div>

      {/* STATUS DE CARREGAMENTO E BOTÃO */}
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