"use client";

import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { supabase } from "../lib/supabase";
import { LogOut, Award, Database, Swords, Archive, LayoutDashboard, X, Search, Sparkles } from "lucide-react";
import { useUser } from "../contexts/UserContext";

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const { profile, pokemon, color1, color2, updateFavorite } = useUser();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [isShiny, setIsShiny] = useState(false);
  const [pokeList, setPokeList] = useState<any[]>([]);

  useEffect(() => {
    if (isModalOpen && pokeList.length === 0) {
      const fetchAllPokes = async () => {
        let all: any[] = [];
        let from = 0;
        let hasMore = true;

        while (hasMore) {
          const { data, error } = await supabase
            .from("pokemon")
            .select("id, name, sprite_default, sprite_shiny")
            .order("id")
            .range(from, from + 999);
            
          if (error) break;
          if (data && data.length > 0) {
            all = [...all, ...data];
            from += 1000;
            if (data.length < 1000) hasMore = false;
          } else {
            hasMore = false;
          }
        }
        setPokeList(all);
      };
      
      fetchAllPokes();
    }
  }, [isModalOpen]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  const handleSelectNewFavorite = async (id: number) => {
    await updateFavorite(id, isShiny);
    setIsModalOpen(false);
  };

  const isShinyActive = profile?.favorite_pokemon_shiny ?? false;
  const spriteUrl = pokemon ? (isShinyActive ? pokemon.sprite_shiny : pokemon.sprite_default) : null;
  const headerBackground = { background: `linear-gradient(135deg, ${color1}dd, ${color2}dd)` };

  const filteredPokes = pokeList.filter(p => search.length >= 3 ? p.name.includes(search.toLowerCase()) : p.id <= 50);

  return (
    <>
      <header style={headerBackground} className="shadow-2xl transition-all duration-1000 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-white/10 via-transparent to-transparent pointer-events-none"></div>
        <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col gap-6 relative z-10">
          
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => setIsModalOpen(true)}
                className="w-16 h-16 bg-gray-950/40 backdrop-blur-md rounded-xl flex items-center justify-center border border-white/20 shadow-inner group hover:bg-gray-900/60 transition-colors"
                title="Trocar Pokémon Favorito"
              >
                {spriteUrl ? (
                  <img src={spriteUrl} alt={pokemon?.name} className={`w-14 h-14 object-contain rendering-pixelated group-hover:scale-110 duration-300 ${isShinyActive ? 'drop-shadow-[0_0_8px_rgba(234,179,8,0.6)]' : ''}`} />
                ) : <Award className="w-8 h-8 text-white/50" />}
              </button>
              
              <div>
                <h1 className="text-xl font-extrabold tracking-tight capitalize text-white">
                  {profile?.trainer_name || "Carregando..."}
                </h1>
              </div>
            </div>

            <button onClick={handleLogout} className="flex items-center gap-2 bg-black/20 hover:bg-black/40 border border-white/10 px-4 py-2 rounded-lg text-sm font-bold text-white transition-all active:scale-95">
              <LogOut size={16} /> <span className="hidden sm:inline">Sair</span>
            </button>
          </div>

          <nav className="flex gap-2 overflow-x-auto custom-scrollbar pb-2 md:pb-0">
            {[{ name: "Painel", path: "/dashboard", icon: <LayoutDashboard size={18} /> }, { name: "PokéData", path: "/pokedata", icon: <Database size={18} /> }, { name: "Team Builder", path: "/team-builder", icon: <Swords size={18} /> }, { name: "Home Organizer", path: "/home-organizer", icon: <Archive size={18} /> }].map((item) => (
              <Link key={item.name} href={item.path} className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${pathname === item.path ? "bg-white text-gray-900 shadow-md" : "text-white/90 hover:bg-black/20 border border-transparent hover:border-white/10"}`}>
                {item.icon} {item.name}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-gray-900 rounded-3xl border border-gray-700 shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="p-6 border-b border-gray-800 flex justify-between items-center" style={{ backgroundColor: color1 }}>
              <h2 className="text-2xl font-bold text-white">Escolher Novo Parceiro</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-white/80 hover:text-white"><X size={28} /></button>
            </div>
            <div className="p-6 flex-1 overflow-hidden flex flex-col gap-4">
              <div className="flex gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-3 text-gray-400" size={20} />
                  <input type="text" placeholder="Buscar por nome (min 3 letras)..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-blue-500" />
                </div>
                <button onClick={() => setIsShiny(!isShiny)} className={`p-2.5 rounded-lg border transition-colors ${isShiny ? "bg-yellow-500/20 border-yellow-500 text-yellow-400" : "bg-gray-800 border-gray-700 text-gray-400 hover:bg-gray-700"}`}>
                  <Sparkles size={20} />
                </button>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-2 overflow-y-auto custom-scrollbar p-2 h-80">
                {filteredPokes.map(p => (
                  <button key={p.id} onClick={() => handleSelectNewFavorite(p.id)} className="bg-gray-800 border border-gray-700 hover:border-blue-500 rounded-xl p-2 flex flex-col items-center transition-transform hover:scale-105 active:scale-95">
                    <img src={isShiny ? (p.sprite_shiny || p.sprite_default) : p.sprite_default} alt={p.name} className="w-16 h-16 rendering-pixelated" loading="lazy" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}