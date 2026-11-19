"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabase";
import { ArrowLeft, Loader2, Search, Trash2, MapPin, ShieldAlert, X } from "lucide-react";
import Header from "../../../components/Header";
import ConfirmModal from "../../../components/ConfirmModal";
import {
  listManualEncounters,
  deleteManualEncounter,
  createManualEncounter,
  searchPokemonByName,
  listAllGames,
  type ManualEncounterRow,
} from "../../../lib/manualEncounters";

export default function ManualEncountersAdminPage() {
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [rows, setRows] = useState<ManualEncounterRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [pendingDelete, setPendingDelete] = useState<ManualEncounterRow | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  useEffect(() => {
    const checkAdmin = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.push("/login");
      const { data } = await supabase.from("profiles").select("is_admin").eq("id", user.id).single();
      if (!data?.is_admin) return router.push("/dashboard");
      setIsAdmin(true);
    };
    checkAdmin();
  }, [router]);

  const refresh = useCallback(async () => {
    setLoading(true);
    const data = await listManualEncounters(search);
    setRows(data);
    setLoading(false);
  }, [search]);

  useEffect(() => { if (isAdmin) refresh(); }, [isAdmin, refresh]);

  const handleDelete = async () => {
    if (!pendingDelete) return;
    await deleteManualEncounter(pendingDelete.id);
    setPendingDelete(null);
    await refresh();
  };

  if (isAdmin === null) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-[#00E5FF] animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 font-sans pb-20">
      <Header />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <button onClick={() => router.push("/admin")} className="text-gray-400 hover:text-white flex items-center gap-2 mb-6 text-xs font-black uppercase tracking-widest">
          <ArrowLeft size={16} /> Centro de Comando
        </button>

        <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h1 className="text-2xl font-black text-white uppercase tracking-widest flex items-center gap-3">
            <MapPin className="text-poke-yellow" size={28} /> Encontros Manuais
          </h1>
          <button
            onClick={() => setShowAddForm(true)}
            className="bg-poke-yellow border-4 border-gray-950 px-5 py-3 rounded-xl text-gray-950 font-black text-xs uppercase tracking-widest shadow-neo active:translate-y-1 transition-all"
          >
            + Novo Registro
          </button>
        </div>

        <div className="relative mb-6">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por pokémon, jogo ou local..."
            className="w-full bg-gray-800 border-4 border-gray-950 rounded-xl pl-10 pr-4 py-3 text-sm text-white shadow-neo"
          />
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 text-gray-400 py-16">
            <Loader2 size={22} className="animate-spin text-emerald-400" />
            <span className="font-bold uppercase tracking-wide text-sm">Carregando registros...</span>
          </div>
        ) : rows.length === 0 ? (
          <div className="text-center text-gray-400 py-16 bg-gray-800 border-4 border-gray-950 rounded-3xl">
            Nenhum registro encontrado.
          </div>
        ) : (
          <div className="space-y-3">
            {rows.map((r) => (
              <div key={r.id} className="flex items-center gap-4 bg-gray-800 border-4 border-gray-950 rounded-2xl p-4 shadow-neo">
                {r.pokemon?.sprite_default && (
                  <img referrerPolicy="no-referrer"src={r.pokemon.sprite_default} alt="" className="w-12 h-12 object-contain shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-black text-white capitalize truncate">{r.pokemon?.name} <span className="text-gray-500 text-xs">· {r.games?.title}</span></p>
                  {r.source === "bulbapedia_import" && (
                    <span className="bg-poke-yellow text-gray-950 text-[9px] font-black uppercase px-1.5 py-0.5 rounded">
                        Revisar
                    </span>
                    )}
                  <p className="text-sm text-gray-300 flex items-center gap-1"><MapPin size={12} /> {r.location}</p>
                  <p className="text-[10px] text-gray-500 uppercase font-bold">
                    {r.method || "—"} {r.level_range ? `· Lv. ${r.level_range}` : ""}
                  </p>
                </div>
                <button onClick={() => setPendingDelete(r)} className="text-gray-500 hover:text-red-500 shrink-0">
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>
        )}
      </main>

      <ConfirmModal
        open={!!pendingDelete}
        message={`Excluir o registro de "${pendingDelete?.pokemon?.name}" em ${pendingDelete?.games?.title}?`}
        onCancel={() => setPendingDelete(null)}
        onConfirm={handleDelete}
      />

      {showAddForm && (
        <AddManualEncounterModal
          onClose={() => setShowAddForm(false)}
          onSaved={async () => { setShowAddForm(false); await refresh(); }}
        />
      )}
    </div>
  );
}

function AddManualEncounterModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [pokemonQuery, setPokemonQuery] = useState("");
  const [pokemonResults, setPokemonResults] = useState<any[]>([]);
  const [selectedPokemon, setSelectedPokemon] = useState<any | null>(null);
  const [games, setGames] = useState<any[]>([]);
  const [gameId, setGameId] = useState<number | null>(null);
  const [location, setLocation] = useState("");
  const [method, setMethod] = useState("");
  const [levelRange, setLevelRange] = useState("");
  const [notes, setNotes] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => { listAllGames().then(setGames); }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (pokemonQuery.trim().length >= 2 && !selectedPokemon) {
        searchPokemonByName(pokemonQuery).then(setPokemonResults);
      } else {
        setPokemonResults([]);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [pokemonQuery, selectedPokemon]);

  const handleSave = async () => {
    if (!selectedPokemon || !gameId || !location.trim()) return;
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    await createManualEncounter({
      pokemon_id: selectedPokemon.id,
      game_id: gameId,
      location,
      method: method || null,
      level_range: levelRange || null,
      notes: notes || null,
      source_url: sourceUrl || null,
      created_by: user?.id ?? null,
    });
    setSaving(false);
    onSaved();
  };

  return (
    <div className="fixed inset-0 z-[100] bg-gray-950/80 flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="bg-gray-800 border-4 border-gray-950 p-6 rounded-3xl max-w-md w-full shadow-neo max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-black uppercase text-white">Novo Registro</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white"><X size={20} /></button>
        </div>

        <div className="space-y-3">
          {!selectedPokemon ? (
            <div className="relative">
              <input
                value={pokemonQuery}
                onChange={(e) => setPokemonQuery(e.target.value)}
                placeholder="Buscar pokémon..."
                className="w-full bg-gray-900 border-2 border-gray-700 rounded-xl px-3 py-2 text-sm text-white"
              />
              {pokemonResults.length > 0 && (
                <div className="absolute z-10 w-full bg-gray-900 border-2 border-gray-700 rounded-xl mt-1 max-h-48 overflow-y-auto">
                  {pokemonResults.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => { setSelectedPokemon(p); setPokemonQuery(""); setPokemonResults([]); }}
                      className="w-full flex items-center gap-2 p-2 hover:bg-gray-800 text-left"
                    >
                      {p.sprite_default && <img referrerPolicy="no-referrer"src={p.sprite_default} className="w-6 h-6" alt="" />}
                      <span className="text-sm text-white capitalize">{p.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-between bg-gray-900 border-2 border-gray-700 rounded-xl px-3 py-2">
              <span className="text-sm text-white capitalize flex items-center gap-2">
                {selectedPokemon.sprite_default && <img referrerPolicy="no-referrer"src={selectedPokemon.sprite_default} className="w-6 h-6" alt="" />}
                {selectedPokemon.name}
              </span>
              <button onClick={() => setSelectedPokemon(null)} className="text-gray-400 hover:text-white"><X size={16} /></button>
            </div>
          )}

          <select
            value={gameId ?? ""}
            onChange={(e) => setGameId(Number(e.target.value))}
            className="w-full bg-gray-900 border-2 border-gray-700 rounded-xl px-3 py-2 text-sm text-white"
          >
            <option value="">Selecione o jogo</option>
            {games.map((g) => (
              <option key={g.id} value={g.id}>{g.title}</option>
            ))}
          </select>

          <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Local (ex: Área Norte da Província)" className="w-full bg-gray-900 border-2 border-gray-700 rounded-xl px-3 py-2 text-sm text-white" />
          <div className="flex gap-2">
            <input value={method} onChange={(e) => setMethod(e.target.value)} placeholder="Método" className="flex-1 bg-gray-900 border-2 border-gray-700 rounded-xl px-3 py-2 text-sm text-white" />
            <input value={levelRange} onChange={(e) => setLevelRange(e.target.value)} placeholder="Lv." className="w-24 bg-gray-900 border-2 border-gray-700 rounded-xl px-3 py-2 text-sm text-white" />
          </div>
          <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Observações (opcional)" className="w-full bg-gray-900 border-2 border-gray-700 rounded-xl px-3 py-2 text-sm text-white" />
          <input value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="Fonte / link (opcional)" className="w-full bg-gray-900 border-2 border-gray-700 rounded-xl px-3 py-2 text-sm text-white" />

          <button
            onClick={handleSave}
            disabled={saving || !selectedPokemon || !gameId || !location.trim()}
            className="w-full bg-emerald-500 disabled:opacity-40 text-gray-950 font-black py-3 rounded-xl border-4 border-gray-950 shadow-neo"
          >
            {saving ? "Salvando..." : "Salvar Registro"}
          </button>
        </div>
      </div>
    </div>
  );
}