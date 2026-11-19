"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Header from "../../components/Header";
import { Loader2, Users, ShieldQuestion, Search, MapPin, Award } from "lucide-react";
import { fetchTrainerList, TrainerListItem } from "../../lib/trainers";

// Ordem ideal que queremos exibir as regiões na tela
const REGION_ORDER = ["Kanto", "Johto", "Hoenn", "Sinnoh", "Unova", "Kalos", "Alola", "Galar", "Paldea", "Hisui", "Legends: ZA"];

export default function TrainersPage() {
  const [trainers, setTrainers] = useState<TrainerListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeRegion, setActiveRegion] = useState("Kanto");

  useEffect(() => {
    fetchTrainerList().then((data) => { 
      setTrainers(data); 
      setLoading(false); 
    });
  }, []);

  // 1. Filtra os treinadores pelo termo de busca
  const filteredTrainers = trainers.filter((t) =>
    t.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // 2. Se o usuário estiver buscando ativamente, ignoramos as abas de região e listamos tudo direto
  const isSearching = searchTerm.trim().length > 0;

  // 3. Filtra os treinadores da região ativa (caso não esteja buscando)
  const regionTrainers = isSearching 
    ? filteredTrainers 
    : filteredTrainers.filter(t => t.region.split('/')[0] === activeRegion || t.region.includes(activeRegion));

  // 4. Agrupa os treinadores filtrados por suas categorias de Título
  const categorizeTrainers = (list: TrainerListItem[]) => {
    const categories: Record<string, TrainerListItem[]> = {
      "Champions": [],
      "Gym Leaders": [],
      "Elite Four": [],
      "Rivais & Outros": []
    };

    list.forEach(t => {
      const title = t.title.toLowerCase();
      if (title.includes("champion")) {
        categories["Champions"].push(t);
      } else if (title.includes("gym leader")) {
        categories["Gym Leaders"].push(t);
      } else if (title.includes("elite four")) {
        categories["Elite Four"].push(t);
      } else {
        categories["Rivais & Outros"].push(t);
      }
    });

    return categories;
  };

  const groupedTrainers = categorizeTrainers(regionTrainers);

  return (
    <div className="min-h-screen bg-gray-900 text-white pb-10 font-sans">
      <Header />
      <main className="max-w-6xl mx-auto px-4 py-8">
        
        {/* BANNER HEADLINE */}
        <div className="bg-poke-yellow border-4 border-gray-950 p-6 rounded-3xl shadow-neo mb-8 flex flex-col md:flex-row justify-between md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-black uppercase tracking-widest text-gray-950 flex items-center gap-3">
              <Users className="text-gray-950" size={32} /> Liga Pokémon
            </h1>
            <p className="text-gray-800 font-black text-sm uppercase tracking-wider mt-1">
              Catálogo de Treinadores Oficiais por Região e Categoria.
            </p>
          </div>
          
          {/* BUSCA NEO-BRUTALISTA */}
          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-950" size={20} />
            <input
              type="text"
              placeholder="Buscar treinador..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white text-gray-950 border-4 border-gray-950 rounded-2xl py-3 pl-10 pr-4 font-black uppercase placeholder-gray-500 focus:outline-none focus:ring-4 focus:ring-[#00E5FF] shadow-[4px_4px_0px_rgba(0,0,0,1)] transition-all"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-12 h-12 text-[#00E5FF] animate-spin" /></div>
        ) : (
          <>
            {/* ABAS DE SELEÇÃO DE REGIÃO (Escondidas se o usuário estiver digitando na busca) */}
            {!isSearching && (
              <div className="bg-gray-800 p-4 border-4 border-gray-950 rounded-3xl shadow-neo mb-8 flex flex-wrap gap-2.5 items-center">
                <span className="text-xs font-black uppercase tracking-widest text-gray-400 mr-2 flex items-center gap-1.5">
                  <MapPin size={16} /> Regiões:
                </span>
                {REGION_ORDER.map((region) => {
                  const isActive = activeRegion === region;
                  return (
                    <button
                      key={region}
                      onClick={() => setActiveRegion(region)}
                      className={`px-4 py-2 rounded-xl font-black text-xs uppercase tracking-wider border-4 transition-all ${
                        isActive 
                          ? "bg-[#00E5FF] text-gray-950 border-gray-950 translate-y-0.5 shadow-none" 
                          : "bg-gray-900 text-white border-gray-950 shadow-[4px_4px_0px_rgba(0,0,0,1)] hover:-translate-y-0.5 hover:bg-gray-700"
                      }`}
                    >
                      {region}
                    </button>
                  );
                })}
              </div>
            )}

            {/* LISTAGEM AGRUPADA */}
            {regionTrainers.length === 0 ? (
              <div className="text-center py-20 bg-gray-800 border-4 border-gray-950 border-dashed rounded-3xl">
                <ShieldQuestion className="w-14 h-14 text-gray-600 mx-auto mb-4" />
                <p className="text-gray-400 font-black uppercase tracking-widest">Nenhum treinador encontrado nesta seção.</p>
              </div>
            ) : (
              <div className="space-y-10">
                {Object.entries(groupedTrainers).map(([categoryName, list]) => {
                  if (list.length === 0) return null; // Oculta categorias vazias na região ativa
                  
                  return (
                    <div key={categoryName} className="space-y-4">
                      {/* Subtítulo da Categoria */}
                      <h2 className="text-lg font-black uppercase tracking-widest text-[#00E5FF] flex items-center gap-2 border-b-4 border-gray-800 pb-2">
                        <Award size={20} /> {categoryName}
                      </h2>

                      {/* Grade dos Cards */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
                        {list.map((t) => (
                          <Link
                            key={`${t.name}-${t.title}-${t.region}`}
                            href={`/trainers/${encodeURIComponent(t.name)}`}
                            className="bg-gray-800 border-4 border-gray-950 rounded-2xl p-4 flex flex-col items-center shadow-neo hover:-translate-y-1 hover:shadow-[6px_6px_0px_rgba(0,0,0,1)] hover:border-[#00E5FF] transition-all group"
                          >
                            {/* Ajustado: Removido o scale e o overflow-hidden restrito para não cortar as sprites */}
                            <div className="bg-gray-900 rounded-xl w-24 h-24 flex items-center justify-center border-4 border-gray-950 mb-3 group-hover:bg-gray-700 transition-colors">
                              {t.sprite_url ? (
                                <img referrerPolicy="no-referrer"
                                  src={t.sprite_url} 
                                  alt={t.name} 
                                  className="w-20 h-20 object-contain rendering-pixelated" 
                                />
                              ) : (
                                <ShieldQuestion className="text-gray-600" size={32} />
                              )}
                            </div>
                            <span className="font-black uppercase tracking-wider text-sm text-center text-white truncate w-full">
                              {t.name}
                            </span>
                            <span className="text-[9px] font-black uppercase text-gray-950 bg-[#00E5FF] border-2 border-gray-950 px-2 py-0.5 rounded-md mt-2 shadow-[2px_2px_0px_rgba(0,0,0,1)] max-w-full truncate">
                              {t.title}
                            </span>
                            {isSearching && (
                              <span className="text-[9px] text-gray-500 font-black uppercase mt-1.5">
                                {t.region.split('/')[0]}
                              </span>
                            )}
                          </Link>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}