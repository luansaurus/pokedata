"use client";
import { useState, useEffect } from "react";
import ItemSelectorModal from "./ItemSelectorModal";
import StatControl from "./editorModalComponents/StatControl"; 
import PokemonInfo from "./editorModalComponents/PokemonInfo";
import MoveSlot from "./editorModalComponents/MoveSlot";
import { usePokemonBuild } from "../../hooks/usePokemonBuild";
import MoveSelectorModal from "./MoveSelectorModal";
import { X, Activity, Swords, Check, Loader2, Package, Plus, Wand2 } from "lucide-react";
import { fetchValidMovesForPokemon, pickBestMoveset, ScoredMove } from "../../lib/moveSelection";


const NATURES = [
  { name: "Hardy", plus: "none", minus: "none" }, { name: "Docile", plus: "none", minus: "none" },
  { name: "Serious", plus: "none", minus: "none" }, { name: "Bashful", plus: "none", minus: "none" }, { name: "Quirky", plus: "none", minus: "none" },
  { name: "Lonely", plus: "atk", minus: "def" }, { name: "Brave", plus: "atk", minus: "spe" }, { name: "Adamant", plus: "atk", minus: "spa" }, { name: "Naughty", plus: "atk", minus: "spd" },
  { name: "Bold", plus: "def", minus: "atk" }, { name: "Relaxed", plus: "def", minus: "spe" }, { name: "Impish", plus: "def", minus: "spa" }, { name: "Lax", plus: "def", minus: "spd" },
  { name: "Modest", plus: "spa", minus: "atk" }, { name: "Mild", plus: "spa", minus: "def" }, { name: "Quiet", plus: "spa", minus: "spe" }, { name: "Rash", plus: "spa", minus: "spd" },
  { name: "Calm", plus: "spd", minus: "atk" }, { name: "Gentle", plus: "spd", minus: "def" }, { name: "Sassy", plus: "spd", minus: "spe" }, { name: "Careful", plus: "spd", minus: "spa" },
  { name: "Timid", plus: "spe", minus: "atk" }, { name: "Hasty", plus: "spe", minus: "def" }, { name: "Jolly", plus: "spe", minus: "spa" }, { name: "Naive", plus: "spe", minus: "spd" }
];

export default function PokemonEditorModal({ pokemon, selectedFormat, onClose, onSave }: any) {  
  const { evs, setEvs, ivs, setIvs, level, setLevel, nature, setNature, calculateStat, remainingEvs } = usePokemonBuild(pokemon);
  const getEv = (s: string) => evs[s as keyof typeof evs] ?? pokemon[`ev_${s}`] ?? 0;
  const getIv = (s: string) => ivs[s as keyof typeof ivs] ?? pokemon[`iv_${s}`] ?? 31;
  const [autoFilling, setAutoFilling] = useState(false);

const [autoFillError, setAutoFillError] = useState<string | null>(null);
  
  const [selectedAbility, setSelectedAbility] = useState<any>(pokemon.ability || { id: pokemon.ability_id, name: pokemon.ability?.name || "" } || null);
  const [isShiny, setIsShiny] = useState(pokemon.is_shiny || false);
  const [activeForm, setActiveForm] = useState<"base" | "mega" | "gmax">(pokemon.build?.activeForm || pokemon.active_form || "base");
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "success">("idle");
  const [activeTab, setActiveTab] = useState<"stats" | "moves" | "item">("stats");
  const [moves, setMoves] = useState<any[]>(pokemon.build?.moves || pokemon.moves || [null, null, null, null]);
  const [editingMoveIndex, setEditingMoveIndex] = useState<number | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(
    pokemon.held_item ? { name: pokemon.held_item, sprite: pokemon.held_item_sprite || null } : null
  );
  const [isItemSelectorOpen, setIsItemSelectorOpen] = useState(false);

  useEffect(() => {
    setIsShiny(pokemon.is_shiny || false);
    setActiveForm(pokemon.build?.activeForm || pokemon.active_form || "base");
    setMoves(pokemon.build?.moves || pokemon.moves || [null, null, null, null]);
    setSelectedItem(
      pokemon.held_item ? { name: pokemon.held_item, sprite: pokemon.held_item_sprite || null } : null
    );
    if (pokemon.ability) {
        setSelectedAbility(pokemon.ability);
    } else if (pokemon.ability_id) {
        setSelectedAbility({ id: pokemon.ability_id, name: pokemon.ability?.name || "" });
    }

    if (pokemon.level) setLevel(pokemon.level);
    
    if (pokemon.nature) {
        const nName = typeof pokemon.nature === 'object' ? pokemon.nature.name : pokemon.nature;
        const nObj = NATURES.find(n => n.name === nName) || NATURES[2];
        setNature(nObj);
    }
    
  }, [pokemon]);

  const handleRemoveMove = (index: number) => {
    const newMoves = [...moves];
    newMoves[index] = null;
    setMoves(newMoves);
  };
const handleAutoFillMoves = async () => {
  setAutoFilling(true);
  setAutoFillError(null);
  try {
    const rawTypes = pokemon.types || pokemon.pokemon_type || [];
    const pokemonTypes = rawTypes.map((t: any) => typeof t === 'string' ? t : (t.type?.name || t.name)).filter(Boolean);
    const groups = await fetchValidMovesForPokemon(pokemon.name, selectedFormat);
    const best = pickBestMoveset(groups, pokemonTypes);
    if (best.length === 0) {
      setAutoFillError("Nenhum golpe válido encontrado pra esse formato.");
      return;
    }
    const filled: (ScoredMove | null)[] = [null, null, null, null];
    best.forEach((m, i) => { filled[i] = m; });
    setMoves(filled);
  } catch (e: any) {
    console.error(e);
    setAutoFillError(e?.message || "Erro desconhecido ao buscar golpes.");
  } finally {
    setAutoFilling(false);
  }
};

  return (
    <div className="fixed inset-0 z-50 bg-gray-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 animate-fade-in">
      <div className="bg-gray-800 w-full max-w-5xl h-[95vh] md:h-[85vh] rounded-3xl flex flex-col border-4 border-gray-950 shadow-neo overflow-hidden relative">
        
        {/* HEADER */}
        <div className="p-5 border-b-4 border-gray-950 flex justify-between items-center bg-gray-900 z-20 shrink-0 shadow-sm">
          <div className="flex items-center gap-3">
            <h2 className="font-black text-xl md:text-2xl text-white uppercase tracking-widest">
              {pokemon.name.replace(/-/g, " ")}
            </h2>
            <span className="hidden sm:inline-block text-[10px] font-black uppercase tracking-widest text-[#00E5FF] bg-gray-950 border-2 border-gray-800 px-2 py-1 rounded shadow-inner">
              Editor de Treinador
            </span>
          </div>
          <button 
            onClick={onClose} 
            className="p-2 bg-red-600 border-2 border-gray-950 text-white hover:bg-red-500 rounded-xl transition-all shadow-neo active:translate-y-1 active:shadow-none"
          >
            <X size={20} strokeWidth={3} />
          </button>
        </div>

        {/* BODY */}
        <div className="flex flex-col md:flex-row flex-1 overflow-y-auto md:overflow-hidden custom-scrollbar">
          
          {/* SIDEBAR ESQUERDA (Pokemon Info) */}
          <div className="w-full md:w-[35%] lg:w-[35%] p-5 border-b-4 md:border-b-0 md:border-r-4 border-gray-950 bg-gray-900 shrink-0 md:overflow-y-auto custom-scrollbar">
            <PokemonInfo 
                pokemon={pokemon} 
                isShiny={isShiny} 
                activeForm={activeForm}
                toggleShiny={() => setIsShiny(!isShiny)}
                setActiveForm={setActiveForm}
                level={level}
                setLevel={setLevel}
                nature={nature}
                setNature={setNature}
                calculateStat={calculateStat}
                selectedAbility={selectedAbility}
                setSelectedAbility={setSelectedAbility}
            />
          </div>    

          {/* ÁREA PRINCIPAL (Tabs) */}
          <div className="flex-1 flex flex-col bg-gray-800 md:overflow-hidden shrink-0">
            
            {/* TABS DE NAVEGAÇÃO */}
            <div className="flex border-b-4 border-gray-950 bg-gray-900 shrink-0 sticky top-0 z-10 md:static p-3 gap-2">
              <button 
                onClick={() => setActiveTab("stats")} 
                className={`flex-1 py-3 font-black text-[10px] md:text-xs uppercase tracking-widest rounded-xl flex items-center justify-center gap-2 transition-all border-2 active:translate-y-1 active:shadow-none ${
                  activeTab === "stats" 
                    ? "bg-[#00E5FF] text-gray-950 border-gray-950 shadow-sm" 
                    : "bg-gray-800 text-gray-400 border-transparent hover:text-white hover:bg-gray-700"
                }`}
              >
                <Activity size={18} strokeWidth={3} /> Stats & EVs
              </button>
              
              <button
                onClick={() => setActiveTab("moves")}
                className={`flex-1 py-3 font-black text-[10px] md:text-xs uppercase tracking-widest rounded-xl flex items-center justify-center gap-2 transition-all border-2 active:translate-y-1 active:shadow-none ${
                  activeTab === "moves"
                    ? "bg-purple-500 text-white border-gray-950 shadow-sm"
                    : "bg-gray-800 text-gray-400 border-transparent hover:text-white hover:bg-gray-700"
                }`}
              >
                <Swords size={18} strokeWidth={3} /> Moveset
              </button>

              <button
                onClick={() => setActiveTab("item")}
                className={`flex-1 py-3 font-black text-[10px] md:text-xs uppercase tracking-widest rounded-xl flex items-center justify-center gap-2 transition-all border-2 active:translate-y-1 active:shadow-none ${
                  activeTab === "item"
                    ? "bg-poke-yellow text-gray-950 border-gray-950 shadow-sm"
                    : "bg-gray-800 text-gray-400 border-transparent hover:text-white hover:bg-gray-700"
                }`}
              >
                <Package size={18} strokeWidth={3} /> Item
              </button>            
              </div>

            {/* CONTEÚDO DAS TABS */}
            <div className="flex-1 p-5 sm:p-6 md:overflow-y-auto custom-scrollbar">
              
              {activeTab === "stats" && (
                <>
                <div className="bg-gray-950 border-2 border-gray-900 text-[#00E5FF] px-4 py-3 rounded-xl text-[10px] sm:text-xs font-black uppercase tracking-widest mb-6 flex justify-between shadow-inner items-center">
                    <span className="text-gray-400">Pontos de Esforço (EVs):</span>
                    <span className={`text-sm font-pixel ${remainingEvs === 0 ? "text-emerald-400" : "text-[#00E5FF]"}`}>
                      {remainingEvs} / 510
                    </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 animate-fade-in pb-4">
                  {Object.keys(evs).map((stat) => (
                    <StatControl 
                      key={stat} stat={stat} ev={getEv(stat)} iv={getIv(stat)} 
                      onEvChange={(val: number) => setEvs(stat, val)} onIvChange={(val: number) => setIvs({ ...ivs, [stat]: val })}
                    />
                  ))}
                </div>
                </>
              )}

              {activeTab === "moves" && (
                <div className="space-y-6 animate-fade-in pb-4">
                  <div className="bg-gray-950 border-2 border-gray-900 text-gray-400 px-4 py-3 rounded-xl text-[10px] sm:text-xs font-black uppercase tracking-widest shadow-inner flex items-center justify-between gap-2 flex-wrap">
                  <span className="flex items-center gap-2">
                    <Swords size={16} className="text-purple-500" /> Monte o arsenal tático (Mín. 1, Máx. 4)
                  </span>
                  <button
                    onClick={handleAutoFillMoves}
                    disabled={autoFilling}
                    className="shrink-0 flex items-center gap-1.5 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-[9px] font-black uppercase px-3 py-1.5 rounded-lg border-2 border-gray-950 transition-all active:translate-y-0.5"
                  >
                    {autoFilling ? <Loader2 size={12} className="animate-spin" /> : <Wand2 size={12} />} Auto-Preencher
                  </button>
                  {autoFillError && (
  <p className="text-red-400 text-[10px] font-black uppercase mt-2 bg-red-950/30 border-2 border-red-500/40 rounded-lg px-3 py-2">
    ⚠ {autoFillError}
  </p>
)}
                </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {moves.map((move, index) => (
                      <MoveSlot 
                        key={index} 
                        move={move} 
                        index={index} 
                        onClick={() => setEditingMoveIndex(index)} 
                        onRemove={() => handleRemoveMove(index)} 
                      />
                    ))}
                  </div>
                </div>
              )}
              {activeTab === "item" && (
                <div className="space-y-6 animate-fade-in pb-4">
                  <div className="bg-gray-950 border-2 border-gray-900 text-gray-400 px-4 py-3 rounded-xl text-[10px] sm:text-xs font-black uppercase tracking-widest shadow-inner flex items-center gap-2">
                    <Package size={16} className="text-poke-yellow" />
                    Item segurado pelo Pokémon em batalha
                  </div>

                  {selectedItem ? (
                    <div className="flex items-center gap-4 bg-gray-900 border-4 border-gray-950 rounded-2xl p-4 shadow-neo">
                      <div className="w-14 h-14 bg-gray-800 border-2 border-gray-950 rounded-full flex items-center justify-center shadow-inner shrink-0">
                        {selectedItem.sprite ? (
                          <img referrerPolicy="no-referrer"src={selectedItem.sprite} alt={selectedItem.name} className="w-10 h-10 object-contain rendering-pixelated" />
                        ) : (
                          <Package size={22} className="text-gray-500" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-black text-white uppercase tracking-wider text-sm truncate">
                          {selectedItem.name.replace(/-/g, " ")}
                        </p>
                        {selectedItem.effect && (
                          <p className="text-[10px] text-gray-400 font-bold mt-0.5 line-clamp-2">{selectedItem.effect}</p>
                        )}
                      </div>
                      <div className="flex flex-col gap-2 shrink-0">
                        <button
                          onClick={() => setIsItemSelectorOpen(true)}
                          className="text-[9px] font-black uppercase bg-blue-600 text-white px-3 py-1.5 rounded-lg border-2 border-gray-950 hover:bg-blue-500 transition-all"
                        >
                          Trocar
                        </button>
                        <button
                          onClick={() => setSelectedItem(null)}
                          className="text-[9px] font-black uppercase bg-gray-700 text-gray-300 px-3 py-1.5 rounded-lg border-2 border-gray-950 hover:bg-gray-600 transition-all"
                        >
                          Remover
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => setIsItemSelectorOpen(true)}
                      className="w-full flex flex-col items-center justify-center gap-3 bg-gray-900 border-4 border-dashed border-gray-700 rounded-2xl py-10 hover:border-poke-yellow hover:bg-gray-800 transition-all group"
                    >
                      <div className="bg-gray-800 p-4 rounded-full group-hover:bg-poke-yellow group-hover:text-gray-950 transition-colors border-2 border-transparent group-hover:border-gray-950">
                        <Plus size={28} className="text-gray-500 group-hover:text-gray-950" />
                      </div>
                      <span className="font-black text-[11px] tracking-widest uppercase text-gray-500 group-hover:text-white">
                        Escolher Item
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* FOOTER - BOTÃO SALVAR */}
        <div className="p-5 border-t-4 border-gray-950 bg-gray-900 shrink-0 z-20 shadow-[0_-4px_10px_rgba(0,0,0,0.2)]">
          <button 
            disabled={saveStatus !== "idle"}
            onClick={async () => {
              setSaveStatus("saving");
              await onSave({
                  ...pokemon,
                  is_shiny: isShiny,
                  nature: typeof nature === 'object' ? nature.name : nature,
                  level: level,
                  ability: selectedAbility,
                  ability_id: selectedAbility?.id || pokemon.ability_id,
                  active_form: activeForm,
                  held_item: selectedItem?.name || null, // NOVO
                  ev_hp: evs.hp, ev_atk: evs.atk, ev_def: evs.def, ev_spa: evs.spa, ev_spd: evs.spd, ev_spe: evs.spe,
                  iv_hp: ivs.hp, iv_atk: ivs.atk, iv_def: ivs.def, iv_spa: ivs.spa, iv_spd: ivs.spd, iv_spe: ivs.spe,
                  build: { evs, ivs, isShiny, activeForm, level, nature: (typeof nature === 'object' ? nature.name : nature), moves, heldItem: selectedItem?.name || null }, // NOVO no build
                  moves: moves
              });
              setSaveStatus("success");
              await new Promise(resolve => setTimeout(resolve, 1000));
              onClose();
            }}
            className={`w-full py-4 rounded-2xl border-4 border-gray-950 font-black text-xs md:text-sm uppercase tracking-widest transition-all shadow-neo active:translate-y-1 active:shadow-none flex items-center justify-center gap-3 ${
              saveStatus === "saving" 
                ? "bg-blue-600 text-white cursor-wait" 
                : saveStatus === "success" 
                  ? "bg-emerald-500 text-gray-950 cursor-default" 
                  : "bg-blue-600 hover:bg-blue-500 text-white"
            }`}
          >
            {saveStatus === "saving" ? (
              <><Loader2 size={20} className="animate-spin" strokeWidth={3} /> TRANSFERINDO DADOS...</>
            ) : saveStatus === "success" ? (
              <><Check size={20} strokeWidth={4} /> CONFIGURAÇÃO SALVA</>
            ) : (
              "SALVAR POKÉMON"
            )}
          </button>
        </div>
      </div>

{editingMoveIndex !== null && (
  <MoveSelectorModal
    pokemonName={pokemon.name}
    selectedFormat={selectedFormat}
    onClose={() => setEditingMoveIndex(null)}
    onSelect={(selectedMove: any) => {
      const newMoves = [...moves];
      newMoves[editingMoveIndex] = selectedMove;
      setMoves(newMoves);
      setEditingMoveIndex(null);
    }}
  />
)}

{isItemSelectorOpen && (
  <ItemSelectorModal
    selectedFormat={selectedFormat}
    onClose={() => setIsItemSelectorOpen(false)}
    onSelect={(item: any) => {
      setSelectedItem(item);
      setIsItemSelectorOpen(false);
    }}
  />
)}
    </div>
  );
}