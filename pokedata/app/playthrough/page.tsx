"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Header from "../../components/Header";
import { supabase } from "../../lib/supabase";
import { Loader2, Map, Gamepad2, ChevronRight } from "lucide-react";

export default function PlaythroughHub() {
  const [games, setGames] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadGames = async () => {
      // Busca todos os jogos disponíveis no banco ordenados por Geração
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

        {/* GRADE DE JOGOS */}
        {games.length === 0 ? (
          <div className="text-center py-20 bg-gray-800 border-4 border-gray-950 border-dashed rounded-3xl">
            <Gamepad2 className="w-16 h-16 text-gray-600 mx-auto mb-4 opacity-50" />
            <p className="text-gray-400 font-black uppercase tracking-widest text-sm">
              Nenhum jogo cadastrado no banco de dados.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {games.map((game) => (
              <Link href={`/playthrough/${game.api_name}`} key={game.id}>
                <div className="bg-gray-800 border-4 border-gray-950 rounded-3xl p-5 shadow-neo hover:-translate-y-2 hover:border-[#00E5FF] hover:shadow-[8px_8px_0px_0px_rgba(0,229,255,1)] transition-all duration-300 group cursor-pointer h-full flex flex-col justify-between">
                  
                  <div>
                    {/* Badge da Geração */}
                    <div className="flex justify-between items-start mb-4">
                      <span className="bg-gray-950 text-gray-400 border border-gray-800 text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-lg">
                        Gen {game.generation}
                      </span>
                      <Gamepad2 size={18} className="text-gray-600 group-hover:text-[#00E5FF] transition-colors" />
                    </div>
                    
                    {/* Logo ou Título do Jogo */}
                    <div className="h-16 flex items-center justify-center mb-4">
                      {game.logo ? (
                        <img 
                          src={game.logo} 
                          alt={game.title} 
                          className="max-h-full max-w-full object-contain drop-shadow-md group-hover:scale-110 transition-transform duration-300" 
                        />
                      ) : (
                        <h2 className="text-lg font-black uppercase tracking-widest text-white text-center">
                          {game.title}
                        </h2>
                      )}
                    </div>
                  </div>

                  {/* Rodapé do Card */}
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
        )}
      </main>
    </div>
  );
}