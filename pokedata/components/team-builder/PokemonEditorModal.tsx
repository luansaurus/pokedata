"use client";
import { useState, useEffect } from "react";
import { X, Activity, Swords, Check, Loader2 } from "lucide-react";
import StatControl from "./editorModalComponents/StatControl"; 
import PokemonInfo from "./editorModalComponents/PokemonInfo";
import MoveSlot from "./editorModalComponents/MoveSlot";
import { usePokemonBuild } from "../../hooks/usePokemonBuild";
import MoveSelectorModal from "./MoveSelectorModal";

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
  
  const [selectedAbility, setSelectedAbility] = useState<any>(pokemon.ability || { id: pokemon.ability_id, name: pokemon.ability?.name || "" } || null);
  const [isShiny, setIsShiny] = useState(pokemon.is_shiny || false);
  const [activeForm, setActiveForm] = useState<"base" | "mega" | "gmax">(pokemon.build?.activeForm || pokemon.active_form || "base");
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "success">("idle");
  const [activeTab, setActiveTab] = useState<"stats" | "moves">("stats");
  const [moves, setMoves] = useState<any[]>(pokemon.build?.moves || pokemon.moves || [null, null, null, null]);
  const [editingMoveIndex, setEditingMoveIndex] = useState<number | null>(null);

  useEffect(() => {
    setIsShiny(pokemon.is_shiny || false);
    setActiveForm(pokemon.build?.activeForm || pokemon.active_form || "base");
    setMoves(pokemon.build?.moves || pokemon.moves || [null, null, null, null]);
    
    // Resgata a Habilidade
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

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 animate-fade-in">
      <div className="bg-gray-900 w-full max-w-4xl h-[95vh] md:h-[85vh] rounded-2xl md:rounded-3xl flex flex-col border border-gray-700 shadow-2xl overflow-hidden relative">
        
        <div className="p-4 border-b border-gray-800 flex justify-between items-center bg-gray-900 z-20 shrink-0 shadow-sm">
          <h2 className="font-black text-white uppercase tracking-wider">{pokemon.name.replace(/-/g, " ")}</h2>
          <button onClick={onClose} className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded-full transition-colors"><X size={20} /></button>
        </div>

        <div className="flex flex-col md:flex-row flex-1 overflow-y-auto md:overflow-hidden custom-scrollbar">
          <div className="w-full md:w-[35%] lg:w-[30%] p-4 border-b md:border-b-0 md:border-r border-gray-800 bg-gray-950 shrink-0 md:overflow-y-auto custom-scrollbar">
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

          <div className="flex-1 flex flex-col bg-gray-900 md:overflow-hidden shrink-0">
            <div className="flex border-b border-gray-800 bg-gray-900 shrink-0 sticky top-0 z-10 md:static">
              <button onClick={() => setActiveTab("stats")} className={`flex-1 py-3 font-bold text-sm flex items-center justify-center gap-2 border-b-2 transition-colors ${activeTab === "stats" ? "border-blue-500 text-blue-400" : "border-transparent text-gray-500 hover:text-gray-300"}`}>
                <Activity size={18} /> Stats e EVs
              </button>
              <button onClick={() => setActiveTab("moves")} className={`flex-1 py-3 font-bold text-sm flex items-center justify-center gap-2 border-b-2 transition-colors ${activeTab === "moves" ? "border-purple-500 text-purple-400" : "border-transparent text-gray-500 hover:text-gray-300"}`}>
                <Swords size={18} /> Moveset
              </button>
            </div>

            <div className="flex-1 p-4 sm:p-6 md:overflow-y-auto custom-scrollbar">
              {activeTab === "stats" && (
                <>
                <div className="bg-blue-900/20 border border-blue-500/30 text-blue-300 p-3 rounded-xl text-xs font-bold mb-4 flex justify-between">
                    <span>Pontos Disponíveis:</span>
                    <span className="text-white">{remainingEvs} / 510</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 animate-fade-in pb-4">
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
                <div className="space-y-4 animate-fade-in pb-4">
                  <p className="text-sm text-gray-400 mb-4">Selecione até 4 golpes para o seu Pokémon.</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {moves.map((move, index) => (
                      <MoveSlot key={index} move={move} index={index} onClick={() => setEditingMoveIndex(index)} onRemove={() => handleRemoveMove(index)} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-gray-800 bg-gray-950 shrink-0 z-20 shadow-lg">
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
                  ev_hp: evs.hp, ev_atk: evs.atk, ev_def: evs.def, ev_spa: evs.spa, ev_spd: evs.spd, ev_spe: evs.spe,
                  iv_hp: ivs.hp, iv_atk: ivs.atk, iv_def: ivs.def, iv_spa: ivs.spa, iv_spd: ivs.spd, iv_spe: ivs.spe,
                  build: { evs, ivs, isShiny, activeForm, level, nature: (typeof nature === 'object' ? nature.name : nature), moves },
                  moves: moves 
              }); 
              setSaveStatus("success");
              await new Promise(resolve => setTimeout(resolve, 1000));
              onClose(); 
            }}
            className={`w-full py-3 rounded-xl font-bold text-white transition-all duration-300 shadow-lg flex items-center justify-center gap-2 ${saveStatus === "saving" ? "bg-blue-600 cursor-wait" : saveStatus === "success" ? "bg-green-700 cursor-default" : "bg-green-600 hover:bg-green-500 hover:scale-[1.01]"}`}
          >
            {saveStatus === "saving" ? (<><Loader2 size={18} className="animate-spin" /> Salvando...</>) : saveStatus === "success" ? (<>Salvo! <Check size={18} /></>) : ("Salvar Alterações")}
          </button>
        </div>
      </div>

      {editingMoveIndex !== null && (
        <MoveSelectorModal pokemonName={pokemon.name} selectedFormat={selectedFormat} onClose={() => setEditingMoveIndex(null)} onSelect={(selectedMove: any) => { const newMoves = [...moves]; newMoves[editingMoveIndex] = selectedMove; setMoves(newMoves); setEditingMoveIndex(null); }} />
      )}
    </div>
  );
}