"use client";
import { useState, useEffect, useCallback } from "react";
import { supabase } from "../../lib/supabase";
import { Loader2, Search } from "lucide-react";

export default function Moves() {
  const [data, setData] = useState<any[]>([]);
  const [types, setTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("");
  const [filterClass, setFilterClass] = useState("");
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const pageSize = 50;

  useEffect(() => {
    supabase.from("type").select("id, name").order("name").then(({ data }) => {
      if (data) setTypes(data);
    });
  }, []);

  const fetchData = useCallback(async (pageNum: number, reset = false) => {
    setLoading(true);
    let query = supabase
      .from("move")
      .select("*, type(name, color, icon)")
      .range(pageNum * pageSize, (pageNum + 1) * pageSize - 1)
      .order("name", { ascending: true });

    if (search) {
      const sanitizedSearch = search.trim().replace(/\s+/g, '%');
      query = query.ilike("name", `%${sanitizedSearch}%`);
    }
    if (filterType) query = query.eq("type_id", filterType);
    if (filterClass) query = query.eq("damage_class", filterClass);

    const { data: results } = await query;

    if (results) {
      setData(prev => reset ? results : [...prev, ...results]);
      setHasMore(results.length === pageSize);
    }
    setLoading(false);
  }, [search, filterType, filterClass]);

  useEffect(() => {
    setPage(0);
    fetchData(0, true);
  }, [fetchData]);

  return (
    <div className="space-y-6">
      {/* FILTROS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="relative">
          <Search className="absolute left-4 top-4 text-gray-500" size={20} />
          <input 
            type="text" 
            placeholder="BUSCAR GOLPE..." 
            className="w-full p-4 pl-12 bg-gray-950 border-4 border-gray-950 rounded-2xl font-black text-white outline-none focus:border-[#00E5FF] shadow-inner transition-colors" 
            onChange={(e) => setSearch(e.target.value)} 
          />
        </div>
        <select className="p-4 bg-gray-950 border-4 border-gray-950 rounded-2xl font-black text-white outline-none cursor-pointer hover:border-gray-700 focus:border-[#00E5FF] transition-all shadow-inner" onChange={(e) => setFilterType(e.target.value)}>
          <option value="">TODOS OS TIPOS</option>
          {types.map(t => <option key={t.id} value={t.id}>{t.name.toUpperCase()}</option>)}
        </select>
        <select className="p-4 bg-gray-950 border-4 border-gray-950 rounded-2xl font-black text-white outline-none cursor-pointer hover:border-gray-700 focus:border-[#00E5FF] transition-all shadow-inner" onChange={(e) => setFilterClass(e.target.value)}>
          <option value="">CATEGORIAS</option>
          <option value="physical">FÍSICO</option>
          <option value="special">ESPECIAL</option>
          <option value="status">STATUS</option>
        </select>
      </div>

      {/* GRID DE GOLPES (ESTILO BOXES) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {data.map((m) => (
          <div 
            key={m.id} 
            className="rounded-2xl p-4 flex flex-col justify-between border-4 border-gray-950 shadow-neo text-white relative transition-transform hover:-translate-y-1" 
            style={{ backgroundColor: m.type?.color || "#4B5563" }}
          >
            <div className="flex justify-between items-start mb-3">
              <div className="flex items-center gap-2">
                {m.type?.icon && (
                  <div className="w-6 h-6 bg-gray-950/40 rounded-full border-2 border-gray-950 shadow-inner flex items-center justify-center p-1 shrink-0">
                    <img referrerPolicy="no-referrer"src={m.type.icon} alt={m.type.name} className="w-4 h-4 drop-shadow-md" />
                  </div>
                )}
                <span className="font-black text-sm uppercase tracking-wider drop-shadow-md leading-tight">
                  {m.name.replace(/-/g, " ")}
                </span>
              </div>
            </div>

            <div className="mb-4">
              <p className="text-xs font-bold text-white/90 leading-relaxed line-clamp-3 bg-gray-950/20 p-2 rounded-lg border border-gray-950/30">
                {m.effect_short || m.effect_full || "Sem descrição disponível."}
              </p>
            </div>

            <div className="grid grid-cols-4 gap-1.5 bg-gray-950/40 border-2 border-gray-950 p-2.5 rounded-xl text-center items-center shadow-inner mt-auto relative z-10">
              <div className="flex flex-col items-center">
                <span className="text-white/70 text-[8px] font-black uppercase mb-1">Poder</span>
                <span className="font-pixel text-[10px] text-white drop-shadow">{m.power ?? "--"}</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-white/70 text-[8px] font-black uppercase mb-1">Prec.</span>
                <span className="font-pixel text-[10px] text-white drop-shadow">{m.accuracy ?? "--"}</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-white/70 text-[8px] font-black uppercase mb-1">PP</span>
                <span className="font-pixel text-[10px] text-white drop-shadow">{m.pp ?? "--"}</span>
              </div>
              <div className="flex justify-center">
                <span className={`text-[8px] uppercase font-black tracking-wider px-2 py-1 rounded-lg border-2 border-gray-950 shadow-neo ${m.damage_class === "physical" ? "bg-red-500 text-white" : m.damage_class === "special" ? "bg-[#00E5FF] text-gray-950" : "bg-gray-400 text-gray-950"}`}>
                  {m.damage_class === "physical" ? "FÍS" : m.damage_class === "special" ? "ESP" : "STA"}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {loading && <div className="flex justify-center py-6"><Loader2 className="animate-spin text-[#00E5FF]" size={32}/></div>}
      {hasMore && !loading && (
        <button onClick={() => { setPage(p => p + 1); fetchData(page + 1); }} className="w-full py-4 bg-gray-950 border-4 border-gray-950 rounded-2xl font-black text-white hover:bg-gray-800 transition-all shadow-neo">
          CARREGAR MAIS
        </button>
      )}
    </div>
  );
}