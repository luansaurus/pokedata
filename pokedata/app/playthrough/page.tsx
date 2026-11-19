"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Header from "../../components/Header";
import { supabase } from "../../lib/supabase";
import { Loader2, Map, Gamepad2, ChevronRight, Play } from "lucide-react";

export default function PlaythroughHub() {
  const [games, setGames] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastPlayed, setLastPlayed] = useState<string | null>(null);

  useEffect(() => {
    // Lê do navegador qual foi o último jogo acessado
    const savedGame = localStorage.getItem("lastPlaythroughGame");
    if (savedGame) setLastPlayed(savedGame);

    const loadGames = async () => {
      const { data, error } = await supabase
        .from("games")
        .select("id, api_name, title, generation, logo")
        .order("generation", { ascending: true })
        .order("id", { ascending: true });

      if (error) {
        console.error("Erro ao buscar os jogos:", error);
      } else if (data) {
        setGames(data);
      }
      setLoading(false);
    };
    
    loadGames();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-[#00E5FF] animate-spin" />
      </div>
    );
  }

  const lastGameObj = lastPlayed ? games.find(g => g.api_name === lastPlayed) : null;

  return (
    <div className="min-h-screen bg-gray-900 text-white font-sans">
      <Header />
      
      <main className="max-w-5xl mx-auto px-4 py-10">
        
        {/* CABEÇALHO DO HUB */}
        <div className="bg-gray-800 border-4 border-gray-950 p-6 rounded-3xl shadow-neo mb-10 flex items-center gap-5">
          <div className="bg-[#00E5FF] p-3 sm:p-4 rounded-2xl border-4 border-gray-950 shadow-inner shrink-0">
            <Map size={32} className="text-gray-950" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-widest text-white">
              Playthrough Hub
            </h1>
            <p className="text-gray-400 font-bold text-[10px] sm:text-xs uppercase mt-1">
              Selecione um jogo para iniciar ou continuar sua jornada
            </p>
          </div>
        </div>

        {/* DESTAQUE: CONTINUAR JORNADA */}
        {lastGameObj && (
          <div className="mb-10 animate-fade-in">
            <h2 className="text-xs font-black uppercase tracking-widest text-gray-500 mb-3 flex items-center gap-2">
              <Play size={14} className="text-[#00E5FF]" /> Último Jogo Acessado
            </h2>
            <Link href={`/playthrough/${lastGameObj.api_name}`}>
              <div className="bg-gradient-to-r from-gray-800 to-gray-900 border-4 border-[#00E5FF] rounded-3xl p-5 sm:p-8 shadow-[8px_8px_0px_0px_rgba(0,229,255,1)] hover:translate-x-1 hover:-translate-y-1 hover:shadow-[12px_12px_0px_0px_rgba(0,229,255,1)] transition-all duration-300 group flex items-center justify-between cursor-pointer">
                <div className="flex items-center gap-4 sm:gap-6">
                  {lastGameObj.logo ? (
                    <img referrerPolicy="no-referrer"src={lastGameObj.logo} alt={lastGameObj.title} className="w-20 sm:w-32 object-contain drop-shadow-md group-hover:scale-110 transition-transform" />
                  ) : (
                    <div className="w-20 h-20 bg-gray-950 rounded-xl flex items-center justify-center border-2 border-gray-800">
                      <Gamepad2 size={32} className="text-gray-600" />
                    </div>
                  )}
                  <div>
                    <span className="bg-gray-950 text-gray-400 border border-gray-800 text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-lg mb-2 inline-block">
                      Gen {lastGameObj.generation}
                    </span>
                    <h3 className="text-lg sm:text-2xl font-black uppercase tracking-widest text-white">{lastGameObj.title}</h3>
                  </div>
                </div>
                <div className="hidden sm:flex bg-gray-950 p-3 rounded-xl border-2 border-gray-800 group-hover:bg-[#00E5FF] group-hover:border-gray-950 transition-colors">
                  <ChevronRight size={24} className="text-gray-500 group-hover:text-gray-950" strokeWidth={3} />
                </div>
              </div>
            </Link>
          </div>
        )}

        {/* GRADE DE JOGOS */}
        {games.length === 0 ? (
          <div className="text-center py-20 bg-gray-800 border-4 border-gray-950 border-dashed rounded-3xl">
            <Gamepad2 className="w-16 h-16 text-gray-600 mx-auto mb-4 opacity-50" />
            <p className="text-gray-400 font-black uppercase tracking-widest text-sm">
              Nenhum jogo cadastrado no banco de dados.
            </p>
          </div>
        ) : (
          <>
            <h2 className="text-xs font-black uppercase tracking-widest text-gray-500 mb-4">Todos os Jogos</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {games.map((game) => (
                <Link href={`/playthrough/${game.api_name}`} key={game.id}>
                  <div className="bg-gray-800 border-4 border-gray-950 rounded-3xl p-5 shadow-neo hover:-translate-y-2 hover:border-[#00E5FF] hover:shadow-[8px_8px_0px_0px_rgba(0,229,255,1)] transition-all duration-300 group cursor-pointer h-full flex flex-col justify-between">
                    
                    <div>
                      <div className="flex justify-between items-start mb-4">
                        <span className="bg-gray-950 text-gray-400 border border-gray-800 text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-lg">
                          Gen {game.generation}
                        </span>
                        <Gamepad2 size={18} className="text-gray-600 group-hover:text-[#00E5FF] transition-colors" />
                      </div>
                      
                      {/* Logo + Título Embaixo */}
                      <div className="flex flex-col items-center justify-center mb-4 min-h-[100px]">
                        {game.logo && (
                          <img referrerPolicy="no-referrer"
                            src={game.logo} 
                            alt={game.title} 
                            className="max-h-16 w-auto object-contain drop-shadow-md group-hover:scale-110 transition-transform duration-300 mb-3" 
                          />
                        )}
                        <h2 className="text-[11px] font-black uppercase tracking-widest text-gray-300 text-center group-hover:text-white transition-colors">
                          {game.title}
                        </h2>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t-2 border-gray-900 pt-4 mt-2 group-hover:border-[#00E5FF]/30 transition-colors">
                      <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 group-hover:text-white transition-colors">
                        Acessar Rotas
                      </span>
                      <div className="bg-gray-950 p-1.5 rounded-lg border border-gray-800 group-hover:bg-[#00E5FF] group-hover:border-gray-950 transition-colors">
                        <ChevronRight size={14} className="text-gray-500 group-hover:text-gray-950" strokeWidth={3} />
                      </div>
                    </div>

                  </div>
                </Link>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}