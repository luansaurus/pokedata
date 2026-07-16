"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import { Loader2, Zap, Shield, Heart, Search } from "lucide-react";
import Header from "../../components/Header";

interface PokemonInfo {
  name: string;
  color: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  
  const [teamsCount, setTeamsCount] = useState(0);
  const [favoriteName, setFavoriteName] = useState("Nenhum");
  const [themeColor, setThemeColor] = useState("#3B82F6");

  // Estado da barra de pesquisa
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const fetchDashboardStats = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }

      const { count } = await supabase.from("teams").select("*", { count: 'exact', head: true }).eq("user_id", user.id);
      if (count) setTeamsCount(count);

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

  // Função disparada ao pesquisar um Pokémon
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      // Redireciona para a página dinâmica convertendo tudo para minúsculo
      router.push(`/pokedata/${searchQuery.trim().toLowerCase()}`);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center gap-4">
        <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <Header />

      <main className="max-w-7xl mx-auto px-6 py-8">
        
        {/* BARRA DE PESQUISA RÁPIDA */}
        <div className="mb-8 bg-gray-800/80 p-6 rounded-2xl border border-gray-700 shadow-lg">
          <h2 className="text-xl font-bold mb-4">Pesquisa Rápida</h2>
          <form onSubmit={handleSearch} className="relative max-w-2xl">
            <input 
              type="text"
              placeholder="Digite o nome ou número do Pokémon (ex: charizard ou 6)..."
              className="w-full pl-12 pr-4 py-4 bg-gray-900 border border-gray-600 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-all"
              style={{ '--tw-ring-color': themeColor } as any}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <Search className="absolute left-4 top-4 text-gray-400" size={24} />
            <button 
              type="submit"
              className="absolute right-2 top-2 bottom-2 px-6 rounded-lg font-bold transition-transform active:scale-95"
              style={{ backgroundColor: themeColor, color: '#fff' }}
            >
              Buscar
            </button>
          </form>
        </div>

        {/* CARDS DE ESTATÍSTICA (Mantidos) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* ... [Mantenha os cards de Teams, Home Organizer e Favorito exatamente iguais] ... */}
          <div className="bg-gray-800 border border-gray-700 rounded-2xl p-6 shadow-lg hover:border-gray-600 transition-colors">
            <div className="flex items-center gap-3 mb-4 text-gray-400">
              <Zap className="w-5 h-5" style={{ color: themeColor }} />
              <h3 className="font-bold text-sm uppercase tracking-wider">Suas Equipes</h3>
            </div>
            <p className="text-3xl font-black mb-1">{teamsCount}</p>
            <p className="text-xs text-gray-500">Crie equipes no Team Builder para simular combates.</p>
          </div>

          <div className="bg-gray-800 border border-gray-700 rounded-2xl p-6 shadow-lg hover:border-gray-600 transition-colors">
            <div className="flex items-center gap-3 mb-4 text-gray-400">
              <Shield className="w-5 h-5" style={{ color: themeColor }} />
              <h3 className="font-bold text-sm uppercase tracking-wider">Home Organizer</h3>
            </div>
            <p className="text-3xl font-black mb-1">0 / 1025</p>
            <p className="text-xs text-gray-500">Acompanhe seu progresso de capturas no organizador.</p>
          </div>

          <div className="bg-gray-800 border border-gray-700 rounded-2xl p-6 shadow-lg hover:border-gray-600 transition-colors">
            <div className="flex items-center gap-3 mb-4 text-gray-400">
              <Heart className="w-5 h-5" style={{ color: themeColor }} />
              <h3 className="font-bold text-sm uppercase tracking-wider">Seu Parceiro</h3>
            </div>
            <p className="text-lg font-bold capitalize mb-1">{favoriteName}</p>
            <p className="text-xs text-gray-500">A identidade do seu aplicativo é guiada por ele.</p>
          </div>
        </div>
      </main>
    </div>
  );
}