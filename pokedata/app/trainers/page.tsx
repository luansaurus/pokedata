"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Header from "../../components/Header";
import { Loader2, Users, ShieldQuestion, Search } from "lucide-react";
import { fetchTrainerList, TrainerListItem } from "../../lib/trainers";

export default function TrainersPage() {
  const [trainers, setTrainers] = useState<TrainerListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    fetchTrainerList().then((data) => { 
      setTrainers(data); 
      setLoading(false); 
    });
  }, []);

  const filteredTrainers = trainers.filter((t) =>
    t.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-900 text-white pb-10 font-sans">
      <Header />
      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="bg-poke-yellow border-4 border-gray-950 p-6 rounded-3xl shadow-neo mb-8 flex flex-col md:flex-row justify-between md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-black uppercase tracking-widest text-gray-950 flex items-center gap-3">
              <Users className="text-gray-950" size={32} /> Treinadores
            </h1>
            <p className="text-gray-800 font-black text-sm uppercase tracking-wider mt-1">Líderes de Ginásio, Elite Four, Campeões e Rivais.</p>
          </div>
          
          {/* BARRA DE PESQUISA NEO-BRUTALISTA */}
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
        ) : filteredTrainers.length === 0 ? (
          <div className="text-center py-20 bg-gray-800 border-4 border-gray-950 border-dashed rounded-3xl">
            <ShieldQuestion className="w-14 h-14 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400 font-black uppercase tracking-widest">Nenhum treinador encontrado.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
            {filteredTrainers.map((t) => (
              <Link
                key={`${t.name}-${t.title}-${t.region}`}
                href={`/trainers/${encodeURIComponent(t.name)}`}
                className="bg-gray-800 border-4 border-gray-950 rounded-2xl p-4 flex flex-col items-center shadow-neo hover:-translate-y-1 hover:shadow-[6px_6px_0px_rgba(0,0,0,1)] hover:border-[#00E5FF] transition-all group"
              >
                <div className="bg-gray-900 rounded-xl w-24 h-24 flex items-center justify-center border-4 border-gray-950 mb-3 overflow-hidden group-hover:bg-gray-700 transition-colors">
                  {t.sprite_url ? (
                    <img src={t.sprite_url} alt={t.name} className="w-full h-full object-contain rendering-pixelated " />
                  ) : (
                    <ShieldQuestion className="text-gray-600" size={32} />
                  )}
                </div>
                <span className="font-black uppercase tracking-wider text-base text-center text-white">{t.name}</span>
                <span className="text-[10px] font-black uppercase text-gray-950 bg-[#00E5FF] border-2 border-gray-950 px-2 py-0.5 rounded-md mt-2 shadow-[2px_2px_0px_rgba(0,0,0,1)]">{t.title}</span>
                <span className="text-[10px] text-gray-400 font-black uppercase mt-2">{t.region} · {t.variantCount} time(s)</span>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}