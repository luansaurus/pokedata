"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import { Gamepad2, Loader2, ArrowRight } from "lucide-react";
import Header from "../../components/Header";
import Link from "next/link";

export default function GamesListPage() {
  const [gamesByGen, setGamesByGen] = useState<Record<number, any[]>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchGames = async () => {
      const { data, error } = await supabase
        .from("games")
        .select("*")
        .order("generation", { ascending: false })
        .order("id", { ascending: true });

      if (data && !error) {
        // Agrupa os jogos por geração
        const grouped = data.reduce((acc, game) => {
          if (!acc[game.generation]) acc[game.generation] = [];
          acc[game.generation].push(game);
          return acc;
        }, {} as Record<number, any[]>);
        
        setGamesByGen(grouped);
      }
      setLoading(false);
    };

    fetchGames();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-poke-darker flex flex-col items-center justify-center gap-4">
        <Loader2 className="w-12 h-12 text-[#00E5FF] animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-poke-darker font-sans pb-20">
      <Header />
      
      <main className="max-w-6xl mx-auto px-4 py-8">
        
        {/* HEADER DA PÁGINA */}
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-gray-800 border-4 border-gray-950 p-6 sm:p-8 rounded-3xl shadow-neo mb-10">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black uppercase text-white tracking-widest flex items-center gap-3">
              <Gamepad2 className="text-[#00E5FF]" size={32} /> Central de Jogos
            </h1>
            <p className="text-gray-400 font-bold text-xs sm:text-sm uppercase tracking-widest mt-2">
              Explore os jogos e suas respectivas Pokédexes.
            </p>
          </div>
        </div>

        {/* LISTAGEM POR GERAÇÃO */}
        <div className="space-y-12">
          {Object.entries(gamesByGen)
            .sort(([genA], [genB]) => Number(genB) - Number(genA)) // Maior gen primeiro
            .map(([gen, games]) => (
              <section key={gen} className="animate-fade-in">
                <div className="flex items-center gap-4 mb-6">
                  <h2 className="text-xl font-black text-white uppercase tracking-widest bg-gray-950 px-4 py-2 rounded-xl border-4 border-gray-950 shadow-neo">
                    Geração {gen}
                  </h2>
                  <div className="h-1 bg-gray-800 flex-1 rounded-full border-y border-gray-950"></div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {games.map((game) => (
                    <Link
                      key={game.id}
                      href={`/games/${game.api_name}`}
                      className="bg-gray-800 border-4 border-gray-950 rounded-3xl p-5 shadow-neo hover:-translate-y-1 hover:border-[#00E5FF] transition-all group flex flex-col justify-between cursor-pointer"
                    >
                      <div>
                        {/* Logo do Jogo ou Título fallback */}
                        <div className="h-32 bg-gray-950 border-2 border-gray-900 rounded-2xl flex items-center justify-center p-4 mb-4 shadow-inner relative overflow-hidden group-hover:border-[#00E5FF]/50 transition-colors">
                          <div className="absolute inset-0 bg-[linear-gradient(rgba(0,0,0,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.05)_1px,transparent_1px)] bg-[size:8px_8px] pointer-events-none opacity-50" />
                          {game.logo ? (
                            <img referrerPolicy="no-referrer"src={game.logo} alt={game.title} className="max-h-full max-w-full object-contain drop-shadow-md group-hover:scale-110 transition-transform" />
                          ) : (
                            <span className="font-black text-white uppercase tracking-widest text-center">{game.title}</span>
                          )}
                        </div>
                        
                        <h3 className="font-black text-lg text-white uppercase tracking-wider mb-2 leading-tight">
                          {game.title}
                        </h3>
                        <div className="flex flex-wrap gap-2 mb-4">
                          <span className="text-[9px] font-black uppercase tracking-widest bg-gray-950 text-gray-300 px-2.5 py-1 rounded-md border border-gray-800">
                            {game.console}
                          </span>
                          {game.supports_mega && (
                            <span className="text-[9px] font-black uppercase tracking-widest bg-purple-900/30 text-purple-400 px-2.5 py-1 rounded-md border border-purple-900/50">
                              Mega
                            </span>
                          )}
                          {game.supports_gmax && (
                            <span className="text-[9px] font-black uppercase tracking-widest bg-red-900/30 text-red-400 px-2.5 py-1 rounded-md border border-red-900/50">
                              G-Max
                            </span>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between border-t-2 border-gray-900 pt-4 mt-2">
                        <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest group-hover:text-[#00E5FF] transition-colors">
                          Ver Pokédex
                        </span>
                        <div className="w-8 h-8 bg-gray-950 rounded-lg border-2 border-gray-900 flex items-center justify-center text-gray-500 group-hover:text-gray-950 group-hover:bg-[#00E5FF] group-hover:border-gray-950 transition-all shadow-inner">
                          <ArrowRight size={16} strokeWidth={3} />
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            ))}
        </div>
      </main>
    </div>
  );
}