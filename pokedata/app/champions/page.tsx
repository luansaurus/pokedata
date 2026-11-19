"use client";

import { useEffect, useState } from "react";
import Header from "../../components/Header";
import { Loader2, Swords, Search, Sparkles } from "lucide-react";
import { fetchChampionsRoster } from "../../lib/champions";
import TeamEditor from "../../components/team-builder/TeamEditor";
import { supabase } from "@/lib/supabase";

export default function ChampionsPage() {
  const [roster, setRoster] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [showBuilder, setShowBuilder] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showLeaveWarning, setShowLeaveWarning] = useState(false);
const [championsMechanics, setChampionsMechanics] = useState({ mega: false, gmax: false });

useEffect(() => {
  supabase.from("games").select("supports_mega, supports_gmax").eq("api_name", "champions").maybeSingle()
    .then(({ data }) => setChampionsMechanics({ mega: data?.supports_mega || false, gmax: data?.supports_gmax || false }));
}, []);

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
                <div className="absolute top-2 left-2 flex gap-1 z-10">
                  {p.has_mega && championsMechanics.mega && (
                    <div className="bg-gray-950 border-2 border-purple-500 rounded-full p-1 shadow-sm">
                      <img referrerPolicy="no-referrer"src="https://archives.bulbagarden.net/media/upload/c/cd/Mega_Evolution_key_stone_icon.png" className="w-3.5 h-3.5 rendering-pixelated" alt="Mega" title="Possui Mega Evolução" />
                    </div>
                  )}
                  {p.has_gmax && championsMechanics.gmax && (
                    <div className="bg-gray-950 border-2 border-red-500 rounded-full p-1 shadow-sm">
                      <img referrerPolicy="no-referrer"src="https://images-wixmp-ed30a86b8c4ca887773594c2.wixmp.com/f/e8ddc4da-23dd-4502-b65b-378c9cfe5efa/dffv4gc-26ecc0c6-34dd-49ec-a93a-7360dd5a95fc.png/v1/fill/w_1280,h_1280/gigantamax_icon_by_jormxdos_dffv4gc-fullview.png?token=eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1cm46YXBwOjdlMGQxODg5ODIyNjQzNzNhNWYwZDQxNWVhMGQyNmUwIiwiaXNzIjoidXJuOmFwcDo3ZTBkMTg4OTgyMjY0MzczYTVmMGQ0MTVlYTBkMjZlMCIsIm9iaiI6W1t7ImhlaWdodCI6Ijw9MTI4MCIsInBhdGgiOiIvZi9lOGRkYzRkYS0yM2RkLTQ1MDItYjY1Yi0zNzhjOWNmZTVlZmEvZGZmdjRnYy0yNmVjYzBjNi0zNGRkLTQ5ZWMtYTkzYS03MzYwZGQ1YTk1ZmMucG5nIiwid2lkdGgiOiI8PTEyODAifV1dLCJhdWQiOlsidXJuOnNlcnZpY2U6aW1hZ2Uub3BlcmF0aW9ucyJdfQ.upz_uLqCRF7S-DJzDuL5PH6jled4GkiHebFWE0-fMSM" className="w-3.5 h-3.5 rendering-pixelated" alt="Gmax" title="Possui Gigantamax" />
                    </div>
                  )}
                </div>

                {(p.is_legendary || p.is_mythical) && (
                  <Sparkles size={14} className="text-poke-yellow absolute top-2 right-2" />
                )}

                <div className="bg-gray-950 rounded-xl p-2 w-full flex justify-center border-2 border-gray-950 mb-3 shadow-inner">
                  <img referrerPolicy="no-referrer"src={p.sprite_default} alt={p.name} className="w-16 h-16 object-contain rendering-pixelated" loading="lazy" />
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