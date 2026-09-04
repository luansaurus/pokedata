"use client";
import { useState, useEffect } from "react";
import { useUser } from "../contexts/UserContext";
import {
  fetchGameOptions,
  generateBoxLayout,
  createOrganizerSettings,
  persistGeneratedBoxes,
  fetchPokedexOptions,
  type GameOption,
  type OrganizerSettings,
} from "../lib/homeOrganizer";
import { Loader2, Settings2, CheckSquare, Square, Sparkles } from "lucide-react";

export default function OrganizerSetup({ onDone }: { onDone: () => void }) {
  const { profile } = useUser();
  const [options, setOptions] = useState<GameOption[]>([]);
  const [mode, setMode] = useState<"game" | "national">("national");
  const [selectedGame, setSelectedGame] = useState<GameOption | null>(null);
  
  // Novos estados para gerenciar as sub-pokedexes dinâmicas
  const [pokedexOptions, setPokedexOptions] = useState<{ id: string; name: string }[]>([]);
  const [selectedPeds, setSelectedPeds] = useState<string[]>([]);
  const [loadingPokedexes, setLoadingPokedexes] = useState(false);

  // NOVO: Controle triplo do Modo Shiny
  const [shinyMode, setShinyMode] = useState<"none" | "both" | "only">("none");

  const [includeForms, setIncludeForms] = useState(false);
  const [includeGender, setIncludeGender] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchGameOptions().then(setOptions);
  }, []);

  // Monitora a troca de jogo para carregar as Pokédexes disponíveis
  useEffect(() => {
    if (mode === "game" && selectedGame) {
      setLoadingPokedexes(true);
      fetchPokedexOptions(selectedGame)
        .then((pokes) => {
          setPokedexOptions(pokes);
          // Por padrão, deixamos a primeira Pokédex (a base do jogo) pré-marcada
          if (pokes.length > 0) {
            setSelectedPeds([pokes[0].id]);
          } else {
            setSelectedPeds([]);
          }
        })
        .finally(() => setLoadingPokedexes(false));
    } else {
      setPokedexOptions([]);
      setSelectedPeds([]);
    }
  }, [selectedGame, mode]);

  const togglePokedexSelection = (id: string) => {
    setSelectedPeds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleGenerate = async () => {
    if (!profile) return;
    if (mode === "game" && !selectedGame) return;
    // Validação extra: se o jogo tem sub-pokedexes, pelo menos uma deve estar marcada
    if (mode === "game" && pokedexOptions.length > 0 && selectedPeds.length === 0) return;

    setLoading(true);
    try {
      const settings: OrganizerSettings = {
        organizationType: mode,
        gameId: mode === "game" && selectedGame?.type === "game" ? selectedGame.id : null,
        gameGroupId: mode === "game" && selectedGame?.type === "group" ? selectedGame.id : null,
        selectedPokedexIds: mode === "game" ? selectedPeds : null, 
        includeShiny: shinyMode === "both",
        onlyShiny: shinyMode === "only",
        includeForms,
        includeGender,
      };

      // Cria um rótulo personalizado informando se é parcial ou somente Shiny
      let label = mode === "national" ? "Pokédex Nacional" : selectedGame?.label ?? "Jogo";
      if (mode === "game" && pokedexOptions.length > 1 && selectedPeds.length < pokedexOptions.length) {
        label += " (Customizada)";
      }
      if (shinyMode === "only") {
        label += " (Somente Shiny)";
      }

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

      {/* SELEÇÃO DO MODO */}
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

      {/* DROPDOWN DE SELEÇÃO DE JOGO */}
      {mode === "game" && (
        <div className="space-y-4 animate-fade-in">
          <div className="space-y-2">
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
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500">▼</div>
            </div>
          </div>

          {/* CAIXA DE POKÉDEXES DISPONÍVEIS */}
          {loadingPokedexes && (
            <div className="flex items-center gap-2 text-gray-500 text-xs font-black uppercase pl-1 py-2">
              <Loader2 size={16} className="animate-spin text-[#00E5FF]" /> Carregando divisões da Pokédex...
            </div>
          )}

          {!loadingPokedexes && pokedexOptions.length > 1 && (
            <div className="bg-gray-950 border-4 border-gray-950 rounded-2xl p-5 space-y-3 shadow-inner animate-slide-down">
              <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest block border-b-2 border-gray-900 pb-2 mb-3">
                Pokédexes Disponíveis neste Jogo
              </label>
              <div className="flex flex-col gap-2">
                {pokedexOptions.map((pdx) => {
                  const isChecked = selectedPeds.includes(pdx.id);
                  return (
                    <button
                      key={pdx.id}
                      onClick={() => togglePokedexSelection(pdx.id)}
                      className={`flex items-center gap-3 px-4 py-3 rounded-xl border-2 font-black text-xs uppercase text-left transition-all ${
                        isChecked 
                          ? "bg-gray-900 border-[#00E5FF] text-white" 
                          : "bg-gray-900/40 border-gray-900 text-gray-500 hover:text-gray-300"
                      }`}
                    >
                      {isChecked ? (
                        <CheckSquare size={16} className="text-[#00E5FF]" strokeWidth={3} />
                      ) : (
                        <Square size={16} className="text-gray-700" />
                      )}
                      <span>{pdx.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* REGRAS DA BOX REFORMULADAS */}
      <div className="bg-gray-950 border-4 border-gray-900 rounded-2xl p-5 space-y-6 shadow-inner">
        
        {/* SELEÇÃO DO TIPO DE SHINY */}
        <div className="space-y-3">
          <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest block border-b-2 border-gray-800 pb-2">Variantes Brilhantes (Shiny)</label>
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => setShinyMode("none")}
              className={`flex-1 py-3 rounded-xl border-2 font-black uppercase tracking-widest text-[10px] transition-all shadow-neo active:translate-y-1 active:shadow-none
                ${shinyMode === "none" ? "bg-gray-700 border-gray-950 text-white" : "bg-gray-900 border-gray-800 text-gray-500 hover:text-gray-300"}`}
            >
              Só Normal
            </button>
            <button
              onClick={() => setShinyMode("both")}
              className={`flex-1 py-3 rounded-xl border-2 font-black uppercase tracking-widest text-[10px] transition-all shadow-neo active:translate-y-1 active:shadow-none flex items-center justify-center gap-1.5
                ${shinyMode === "both" ? "bg-[#00E5FF] border-gray-950 text-gray-950" : "bg-gray-900 border-gray-800 text-gray-500 hover:text-[#00E5FF]"}`}
            >
              Normal + Shiny
            </button>
            <button
              onClick={() => setShinyMode("only")}
              className={`flex-1 py-3 rounded-xl border-2 font-black uppercase tracking-widest text-[10px] transition-all shadow-neo active:translate-y-1 active:shadow-none flex items-center justify-center gap-1.5
                ${shinyMode === "only" ? "bg-yellow-400 border-gray-950 text-gray-950" : "bg-gray-900 border-gray-800 text-gray-500 hover:text-yellow-400"}`}
            >
              <Sparkles size={14} /> Só Shiny
            </button>
          </div>
        </div>

        {/* OUTROS FILTROS */}
        <div className="space-y-4">
          <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest block border-b-2 border-gray-800 pb-2">Outras Variações</label>
          <label className="flex items-center gap-4 text-white font-black text-xs sm:text-sm uppercase tracking-widest cursor-pointer hover:text-[#00E5FF] transition-colors">
            <input type="checkbox" checked={includeForms} onChange={(e) => setIncludeForms(e.target.checked)} className="accent-[#00E5FF] w-6 h-6 border-2 border-gray-950 cursor-pointer shrink-0" />
            <span className="leading-tight">Incluir Formas Alternativas <span className="text-[9px] text-gray-500 block sm:inline normal-case tracking-normal">(Regionais, Rotom, Deoxys...)</span></span>
          </label>
          
          <label className="flex items-center gap-4 text-white font-black text-xs sm:text-sm uppercase tracking-widest cursor-pointer hover:text-[#00E5FF] transition-colors">
            <input type="checkbox" checked={includeGender} onChange={(e) => setIncludeGender(e.target.checked)} className="accent-[#00E5FF] w-6 h-6 border-2 border-gray-950 cursor-pointer shrink-0" />
            <span className="leading-tight">Incluir Dimorfismo <span className="text-[9px] text-gray-500 block sm:inline normal-case tracking-normal">(Box separada p/ fêmeas com diferenças)</span></span>
          </label>
        </div>
      </div>

      <button
        disabled={loading || (mode === "game" && !selectedGame) || (mode === "game" && pokedexOptions.length > 0 && selectedPeds.length === 0)}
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