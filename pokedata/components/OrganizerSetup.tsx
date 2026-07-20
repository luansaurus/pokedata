"use client";
import { useState, useEffect } from "react";
import { useUser } from "../contexts/UserContext";
import {
  fetchGameOptions,
  generateBoxLayout,
  createOrganizerSettings,
  persistGeneratedBoxes,
  type GameOption,
  type OrganizerSettings,
} from "../lib/homeOrganizer";
import { Loader2 } from "lucide-react";

export default function OrganizerSetup({ onDone }: { onDone: () => void }) {
  const { profile } = useUser();
  const [options, setOptions] = useState<GameOption[]>([]);
  const [mode, setMode] = useState<"game" | "national">("national");
  const [selectedGame, setSelectedGame] = useState<GameOption | null>(null);
  const [includeShiny, setIncludeShiny] = useState(false);
  const [includeForms, setIncludeForms] = useState(false);
  const [includeGender, setIncludeGender] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchGameOptions().then(setOptions);
  }, []);

  const handleGenerate = async () => {
    if (!profile) return;
    if (mode === "game" && !selectedGame) return;

    setLoading(true);
    try {
      const settings: OrganizerSettings = {
        organizationType: mode,
        gameId: mode === "game" && selectedGame?.type === "game" ? selectedGame.id : null,
        gameGroupId: mode === "game" && selectedGame?.type === "group" ? selectedGame.id : null,
        includeShiny,
        includeForms,
        includeGender,
      };

      const label = mode === "national" ? "Pokédex Nacional" : selectedGame?.label ?? "Jogo";
      const settingsId = await createOrganizerSettings(profile.id, settings, label);
      const boxes = await generateBoxLayout(settings);
      await persistGeneratedBoxes(profile.id, settingsId, settings, boxes);
      onDone();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto bg-gray-800 border-4 border-gray-950 rounded-3xl p-6 shadow-neo text-white space-y-6">
      <h2 className="text-xl font-black uppercase">Nova Organização</h2>

      <div className="flex gap-2">
        <button
          onClick={() => setMode("national")}
          className={`flex-1 py-3 rounded-xl border-4 border-gray-950 font-bold ${mode === "national" ? "bg-emerald-500 text-gray-950" : "bg-gray-900"}`}
        >
          Pokédex Nacional
        </button>
        <button
          onClick={() => setMode("game")}
          className={`flex-1 py-3 rounded-xl border-4 border-gray-950 font-bold ${mode === "game" ? "bg-emerald-500 text-gray-950" : "bg-gray-900"}`}
        >
          Por Jogo
        </button>
      </div>

      {mode === "game" && (
        <select
          className="w-full bg-gray-900 border-2 border-gray-700 rounded-xl p-3"
          value={selectedGame ? `${selectedGame.type}-${selectedGame.id}` : ""}
          onChange={(e) => {
            const [type, id] = e.target.value.split("-");
            const found = options.find((o) => o.type === type && o.id === Number(id));
            setSelectedGame(found ?? null);
          }}
        >
          <option value="">Selecione um jogo</option>
          {options.map((o) => (
            <option key={`${o.type}-${o.id}`} value={`${o.type}-${o.id}`}>
              {o.label}
            </option>
          ))}
        </select>
      )}

      <div className="space-y-3">
        <label className="flex items-center gap-3">
          <input type="checkbox" checked={includeShiny} onChange={(e) => setIncludeShiny(e.target.checked)} />
          Incluir box de Shiny (box normal + box shiny em pares)
        </label>
        <label className="flex items-center gap-3">
          <input type="checkbox" checked={includeForms} onChange={(e) => setIncludeForms(e.target.checked)} />
          Incluir formas alternativas (regionais, Rotom, Deoxys...)
        </label>
        <label className="flex items-center gap-3">
          <input type="checkbox" checked={includeGender} onChange={(e) => setIncludeGender(e.target.checked)} />
          Incluir box separada de fêmeas (dimorfismo)
        </label>
      </div>

      <button
        disabled={loading || (mode === "game" && !selectedGame)}
        onClick={handleGenerate}
        className="w-full flex items-center justify-center gap-2 bg-emerald-500 disabled:opacity-40 text-gray-950 font-black py-4 rounded-xl border-4 border-gray-950 shadow-neo active:translate-y-1 active:shadow-none transition-all"
        >
        {loading ? (
            <>
            <Loader2 size={20} className="animate-spin" />
            Gerando...
            </>
        ) : (
            "Gerar Boxes"
        )}
      </button>
    </div>
  );
}