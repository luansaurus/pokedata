"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import { Loader2, Zap, Shield, Heart, Search } from "lucide-react";
import Header from "../../components/Header";
import Link from "next/link";

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [teamsCount, setTeamsCount] = useState(0);
  const [caughtCount, setCaughtCount] = useState(0); // <--- NOVO ESTADO
  const [favoriteName, setFavoriteName] = useState("Nenhum");
  const [themeColor, setThemeColor] = useState("#3B82F6");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const fetchDashboardStats = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/login"); return; }

      // 1. Busca quantidade de times
      const { count: tCount } = await supabase.from("teams").select("*", { count: 'exact', head: true }).eq("user_id", user.id);
      if (tCount !== null) setTeamsCount(tCount);

      // 2. Busca quantidade de Pokémon capturados na National Dex
      const { count: cCount, error: cError } = await supabase
        .from("user_box_slots")
        .select("id, user_boxes!inner(user_id, organization_type)", { count: 'exact', head: true })
        .eq("is_caught", true)
        .eq("user_boxes.user_id", user.id)
        .eq("user_boxes.organization_type", "national");
        
      if (cCount !== null && !cError) {
        setCaughtCount(cCount);
      } else if (cError) {
        console.error("Erro ao contar pokémon capturados:", cError);
      }

      // 3. Busca o Pokémon favorito
      const { data: profile } = await supabase.from("profiles").select("favorite_pokemon_id").eq("id", user.id).single();
      if (profile?.favorite_pokemon_id) {
        const { data: poke } = await supabase
          .from("pokemon")
          .select("name, pokemon_type(type(color))")
          .eq("id", profile.favorite_pokemon_id)
          .single();
        
        if (poke) {
          setFavoriteName(poke.name);
          const types = poke.pokemon_type as any[];
          if (types.length > 0) setThemeColor(types[0].type.color);
        }
      }
      setLoading(false);
    };
    fetchDashboardStats();
  }, [router]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) router.push(`/pokedata/${searchQuery.trim().toLowerCase()}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-poke-darker flex flex-col items-center justify-center gap-4">
        <Loader2 className="w-12 h-12 text-poke-red animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-poke-darker font-sans">
      <Header />

      <main className="max-w-5xl mx-auto px-4 py-6 pokedex-paper rounded-3xl border-4 border-gray-950 shadow-neo mb-20">
          <div className="mb-12 bg-gray-800 p-6 rounded-2xl border-2 border-gray-700 shadow-neo">
          <h2 className="text-lg font-black text-white mb-4 uppercase tracking-widest flex items-center gap-2">
            <Search className="text-poke-yellow" /> Pesquisa de Espécie
          </h2>
          <form onSubmit={handleSearch} className="relative flex gap-2">
            <input 
              type="text"
              placeholder="Digite o nome ou número..."
              className="w-full px-6 py-4 bg-gray-950 border-2 border-gray-700 rounded-xl text-white outline-none focus:border-poke-blue transition-all"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button 
              type="submit"
              className="px-8 bg-poke-red hover:bg-red-600 text-white font-black uppercase tracking-wider rounded-xl transition-transform active:scale-95 shadow-neo"
            >
              Buscar
            </button>
          </form>
        </div>

        {/* Cards de Estatística */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          
          <Link href="/team-builder" className="bg-gray-800 border-4 border-gray-950 rounded-2xl p-5 shadow-neo hover:-translate-y-1 transition-all cursor-pointer hover:border-[#00E5FF]"> 
            <div className="flex items-center gap-2 mb-3">
              <Zap size={18} style={{ color: themeColor }} />
              <h3 className="font-black text-[10px] uppercase tracking-widest text-gray-400">Suas Equipes</h3>
            </div>
            <p className="text-4xl font-pixel text-white mb-1">{teamsCount}</p>
            <p className="text-[10px] text-gray-500 font-bold">Equipes táticas.</p>
          </Link>

          <Link href="/home-organizer" className="bg-gray-800 border-4 border-gray-950 rounded-2xl p-5 shadow-neo hover:-translate-y-1 transition-all cursor-pointer hover:border-[#00E5FF]">
            <div className="flex items-center gap-2 mb-3">
              <Shield size={18} style={{ color: themeColor }} />
              <h3 className="font-black text-[10px] uppercase tracking-widest text-gray-400">Pokédex Nacional</h3>
            </div>
            {/* VARIÁVEL APLICADA AQUI */}
            <p className="text-4xl font-pixel text-white mb-1">{caughtCount}</p>
            <p className="text-[10px] text-gray-500 font-bold">Pokémon capturados.</p>
            <br/>
            
            <p className="text-[10px] text-gray-500 font-bold">São considerados para esta contagem apenas os Pokémon registrados na box "Pokédex Nacional".</p>
          </Link>

          <Link href="/profile" className="bg-gray-800 border-4 border-gray-950 rounded-2xl p-5 shadow-neo hover:-translate-y-1 transition-all cursor-pointer hover:border-[#00E5FF]">
            <div className="flex items-center gap-2 mb-3">
              <Heart size={18} style={{ color: themeColor }} />
              <h3 className="font-black text-[10px] uppercase tracking-widest text-gray-400">Parceiro</h3>
            </div>
            <p className="text-xl font-black capitalize text-white mb-1 truncate">{favoriteName}</p>
            <p className="text-[10px] text-gray-500 font-bold">O guia do seu time.</p>
          </Link>
          
        </div>
    </main>
    </div>
  );
}