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
import { Loader2, Settings2 } from "lucide-react";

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
    <div className="max-w-xl mx-auto bg-gray-800 border-4 border-gray-950 rounded-3xl p-6 md:p-8 shadow-neo text-white space-y-8 animate-fade-in">
      
      <div className="flex items-center gap-3 border-b-4 border-gray-950/20 pb-4">
        <div className="bg-[#00E5FF] p-2 rounded-xl border-2 border-gray-950 shadow-neo">
            <Settings2 className="text-gray-950" size={24} />
        </div>
        <h2 className="text-2xl font-black uppercase tracking-widest text-white">Nova Organização</h2>
      </div>

      <div className="space-y-4">
          <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest block ml-1">Modo de Organização</label>
          <div className="flex gap-3">
            <button
              onClick={() => setMode("national")}
              className={`flex-1 py-4 rounded-2xl border-4 font-black uppercase tracking-widest text-xs transition-all shadow-neo active:translate-y-1 active:shadow-none
                ${mode === "national" ? "bg-[#00E5FF] border-gray-950 text-gray-950" : "bg-gray-900 border-gray-950 text-gray-500 hover:text-white"}`}
            >
              Pokédex Nacional
            </button>
            <button
              onClick={() => setMode("game")}
              className={`flex-1 py-4 rounded-2xl border-4 font-black uppercase tracking-widest text-xs transition-all shadow-neo active:translate-y-1 active:shadow-none
                ${mode === "game" ? "bg-[#00E5FF] border-gray-950 text-gray-950" : "bg-gray-900 border-gray-950 text-gray-500 hover:text-white"}`}
            >
              Por Jogo
            </button>
          </div>
      </div>

      {mode === "game" && (
        <div className="space-y-2 animate-fade-in">
            <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest block ml-1">Selecione o Jogo / Formato</label>
            <div className="relative">
                <select
                className="w-full bg-gray-950 border-4 border-gray-950 rounded-2xl p-4 text-xs font-black text-white uppercase tracking-wider shadow-inner outline-none focus:border-[#00E5FF] transition-colors appearance-none cursor-pointer"
                value={selectedGame ? `${selectedGame.type}-${selectedGame.id}` : ""}
                onChange={(e) => {
                    const [type, id] = e.target.value.split("-");
                    const found = options.find((o) => o.type === type && o.id === Number(id));
                    setSelectedGame(found ?? null);
                }}
                >
                <option value="">-- SELECIONE UM JOGO --</option>
                {options.map((o) => (
                    <option key={`${o.type}-${o.id}`} value={`${o.type}-${o.id}`}>
                    {o.label}
                    </option>
                ))}
                </select>
                {/* Custom Seta do Select */}
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500">
                    ▼
                </div>
            </div>
        </div>
      )}

      <div className="bg-gray-950 border-4 border-gray-900 rounded-2xl p-5 space-y-4 shadow-inner">
        <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest block border-b-2 border-gray-800 pb-2 mb-4">Regras da Box</label>
        
        <label className="flex items-center gap-4 text-white font-black text-xs sm:text-sm uppercase tracking-widest cursor-pointer hover:text-[#00E5FF] transition-colors">
          <input type="checkbox" checked={includeShiny} onChange={(e) => setIncludeShiny(e.target.checked)} className="accent-[#00E5FF] w-6 h-6 border-2 border-gray-950 cursor-pointer shrink-0" />
          <span className="leading-tight">Incluir boxes Shiny <span className="text-[9px] text-gray-500 block sm:inline normal-case tracking-normal">(Gera pares de Box Normal/Shiny)</span></span>
        </label>
        
        <label className="flex items-center gap-4 text-white font-black text-xs sm:text-sm uppercase tracking-widest cursor-pointer hover:text-[#00E5FF] transition-colors">
          <input type="checkbox" checked={includeForms} onChange={(e) => setIncludeForms(e.target.checked)} className="accent-[#00E5FF] w-6 h-6 border-2 border-gray-950 cursor-pointer shrink-0" />
          <span className="leading-tight">Incluir Formas Alternativas <span className="text-[9px] text-gray-500 block sm:inline normal-case tracking-normal">(Regionais, Rotom, Deoxys...)</span></span>
        </label>
        
        <label className="flex items-center gap-4 text-white font-black text-xs sm:text-sm uppercase tracking-widest cursor-pointer hover:text-[#00E5FF] transition-colors">
          <input type="checkbox" checked={includeGender} onChange={(e) => setIncludeGender(e.target.checked)} className="accent-[#00E5FF] w-6 h-6 border-2 border-gray-950 cursor-pointer shrink-0" />
          <span className="leading-tight">Incluir Dimorfismo <span className="text-[9px] text-gray-500 block sm:inline normal-case tracking-normal">(Box separada p/ fêmeas com diferenças)</span></span>
        </label>
      </div>

      <button
        disabled={loading || (mode === "game" && !selectedGame)}
        onClick={handleGenerate}
        className="w-full flex items-center justify-center gap-2 bg-emerald-500 disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed text-gray-950 font-black uppercase tracking-widest py-5 rounded-2xl border-4 border-gray-950 shadow-neo active:translate-y-1 active:shadow-none transition-all mt-6"
        >
        {loading ? (
            <>
            <Loader2 size={20} className="animate-spin" />
            Gerando Layout...
            </>
        ) : (
            "Gerar Boxes"
        )}
      </button>
    </div>
  );
}