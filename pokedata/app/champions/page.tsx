"use client";

import { useEffect, useState } from "react";
import Header from "../../components/Header";
import { Loader2, Swords, Search, Sparkles } from "lucide-react";
import { fetchChampionsRoster } from "../../lib/champions";
import TeamEditor from "../../components/team-builder/TeamEditor";

export default function ChampionsPage() {
  const [roster, setRoster] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [showBuilder, setShowBuilder] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showLeaveWarning, setShowLeaveWarning] = useState(false);

  useEffect(() => {
    fetchChampionsRoster().then((data) => {
      setRoster(data);
      setLoading(false);
    });
  }, []);

  const filteredRoster = roster.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase().replace(" ", "-"))
  );

  const requestCloseBuilder = () => {
    if (hasUnsavedChanges) setShowLeaveWarning(true);
    else setShowBuilder(false);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white pb-10 font-sans">
      <Header />

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="bg-gray-800 border-4 border-gray-950 p-6 rounded-3xl shadow-neo flex flex-col md:flex-row justify-between items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-black uppercase tracking-widest text-white flex items-center gap-3">
              <Swords className="text-poke-yellow" size={32} /> Pokémon Champions
            </h1>
            <p className="text-gray-400 font-bold text-sm">Elenco disponível neste formato competitivo.</p>
          </div>
          <button
            onClick={() => setShowBuilder(true)}
            className="bg-poke-yellow hover:bg-yellow-400 border-4 border-gray-950 text-gray-950 px-6 py-3 rounded-xl font-black uppercase tracking-wider transition-all shadow-neo active:translate-y-1 active:shadow-none flex items-center gap-2 w-full md:w-auto justify-center"
          >
            <Swords size={20} /> Montar Time
          </button>
        </div>

        <div className="relative mb-6">
          <Search className="absolute left-4 top-3.5 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Buscar pokémon no elenco..."
            className="w-full pl-12 pr-4 py-3 bg-gray-950 border-4 border-gray-950 rounded-2xl font-bold text-white focus:outline-none focus:border-poke-yellow shadow-inner"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-12 h-12 text-poke-yellow animate-spin" /></div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-4">
            {filteredRoster.map((p) => (
              <div key={p.id} className="bg-gray-800 border-4 border-gray-950 rounded-2xl p-4 flex flex-col items-center shadow-neo relative">
                {(p.is_legendary || p.is_mythical) && (
                  <Sparkles size={14} className="text-poke-yellow absolute top-2 right-2" />
                )}
                <div className="bg-gray-950 rounded-xl p-2 w-full flex justify-center border-2 border-gray-950 mb-3 shadow-inner">
                  <img src={p.sprite_default} alt={p.name} className="w-16 h-16 object-contain rendering-pixelated" loading="lazy" />
                </div>
                <span className="font-black uppercase tracking-wider text-xs text-center truncate w-full text-white">
                  {p.name.replace(/-/g, " ")}
                </span>
              </div>
            ))}

            {filteredRoster.length === 0 && (
              <div className="col-span-full py-16 text-center text-gray-500 font-black uppercase tracking-widest">
                Nenhum pokémon encontrado.
              </div>
            )}
          </div>
        )}
      </main>

      {showBuilder && (
        <TeamEditor
          variant="modal"
          lockedFormat="champions"
          initialTeam={null}
          onClose={() => { setShowBuilder(false); setHasUnsavedChanges(false); }}
          onUnsavedChange={setHasUnsavedChanges}
        />
      )}

      {showLeaveWarning && (
        <div className="fixed inset-0 z-[150] bg-gray-950/90 flex items-center justify-center p-4">
          <div className="bg-gray-800 border-4 border-gray-950 p-8 rounded-3xl max-w-sm w-full text-center shadow-neo">
            <h3 className="text-xl font-black uppercase text-white mb-2">Sair sem salvar?</h3>
            <p className="text-gray-400 text-sm mb-6 font-bold">O time que você está montando será perdido.</p>
            <div className="flex flex-col gap-3">
              <button onClick={() => setShowLeaveWarning(false)} className="w-full py-3 bg-blue-600 border-4 border-gray-950 text-white font-black uppercase rounded-xl">
                Continuar Editando
              </button>
              <button
                onClick={() => { setShowLeaveWarning(false); setShowBuilder(false); setHasUnsavedChanges(false); }}
                className="w-full py-3 bg-gray-700 border-4 border-gray-950 text-red-400 font-black uppercase rounded-xl"
              >
                Sair sem Salvar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}