"use client";
import { useState, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight, Trash2, ArrowLeft, Loader2, Eye, EyeOff, Sparkles } from "lucide-react";
import ConfirmModal from "../../components/ConfirmModal";
import { useUser } from "../../contexts/UserContext";
import { loadUserBoxes, toggleSlotCaught, deleteBox } from "../../lib/homeOrganizer";
import OrganizerSetup from "../../components/OrganizerSetup";
import OrganizerList from "../../components/OrganizerList";
import BoxSearch from "../../components/BoxSearch";
import Header from "@/components/Header";

type View = "list" | "boxes" | "setup";

export default function HomeOrganizerPage() {
  const { profile } = useUser();
  const [view, setView] = useState<View>("list");
  const [selectedSettingsId, setSelectedSettingsId] = useState<string | null>(null);
  const [boxes, setBoxes] = useState<any[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [confirmDeleteBox, setConfirmDeleteBox] = useState(false);
  const [deletingBox, setDeletingBox] = useState(false);

  // Nova flag para filtrar apenas os que faltam na visualização da Box ativa
  const [showOnlyMissing, setShowOnlyMissing] = useState(false);

  const refreshBoxes = useCallback(async () => {
    if (!profile || !selectedSettingsId) return;
    setLoading(true);
    const data = await loadUserBoxes(profile.id, selectedSettingsId);
    setBoxes(data);
    setActiveIndex(0);
    setLoading(false);
  }, [profile, selectedSettingsId]);

  useEffect(() => {
    if (view === "boxes") refreshBoxes();
  }, [view, refreshBoxes]);

  const activeBox = boxes[activeIndex];

  const handleToggle = async (slot: any) => {
    if (!slot?.id || !slot?.pokemon_id) return;
    const newCaught = !slot.is_caught;
    setBoxes((prev) => {
      const copy = [...prev];
      const box = { ...copy[activeIndex] };
      box.user_box_slots = box.user_box_slots.map((s: any) =>
        s.id === slot.id ? { ...s, is_caught: newCaught } : s
      );
      copy[activeIndex] = box;
      return copy;
    });
    await toggleSlotCaught(slot.id, newCaught);
  };

  const [highlightedSlotId, setHighlightedSlotId] = useState<string | null>(null);

  const handleJumpToSlot = (boxIndex: number, slotId: string) => {
    setActiveIndex(boxIndex);
    setHighlightedSlotId(slotId);
    setTimeout(() => setHighlightedSlotId(null), 2500);
  };

  const requestDeleteBox = () => setConfirmDeleteBox(true);

  const confirmDeleteBoxAction = async () => {
    if (!activeBox) return;
    setDeletingBox(true);
    await deleteBox(activeBox.id);
    setConfirmDeleteBox(false);
    setDeletingBox(false);
    await refreshBoxes();
  };

  // Cálculos táticos de progresso da Box Ativa
  const totalSlots = activeBox?.user_box_slots?.filter((s: any) => s.pokemon_id).length || 0;
  const caughtSlots = activeBox?.user_box_slots?.filter((s: any) => s.pokemon_id && s.is_caught).length || 0;
  const completionPercentage = totalSlots > 0 ? Math.round((caughtSlots / totalSlots) * 100) : 0;

  if (!profile) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center gap-4 animate-fade-in">
        <Loader2 className="w-12 h-12 text-[#00E5FF] animate-spin" />
      </div>
    );
  }

  if (view === "list") {
    return (
      <div className="min-h-screen bg-gray-900 pb-10 font-sans">
        <Header />
        <div className="px-4 py-8">
          <OrganizerList
            onSelect={(id: string) => { setSelectedSettingsId(id); setView("boxes"); }}
            onCreateNew={() => setView("setup")}
          />
        </div>
      </div>
    );
  }

  if (view === "setup") {
    return (
      <div className="min-h-screen bg-gray-900 pb-10 font-sans">
        <Header />
        <div className="px-4 py-8">
          <div className="max-w-lg mx-auto mb-6">
            <button 
              onClick={() => setView("list")} 
              className="text-gray-400 hover:text-white flex items-center gap-2 text-[11px] font-black uppercase tracking-widest transition-colors w-max bg-gray-950 border-2 border-gray-900 px-4 py-2 rounded-xl shadow-inner hover:bg-gray-800 active:translate-y-0.5"
            >
              <ArrowLeft size={16} /> Voltar
            </button>
          </div>
          <OrganizerSetup onDone={() => setView("list")} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white font-sans pb-10">
      <Header />
      <main className="max-w-5xl mx-auto flex flex-col gap-6 px-4 py-8">
        
        {/* TOP BAR NEO-BRUTALISTA */}
        <div className="flex justify-between items-center bg-gray-800 border-4 border-gray-950 p-5 rounded-3xl shadow-neo">
          <button 
            onClick={() => setView("list")} 
            className="flex items-center gap-2 font-black text-xs sm:text-sm uppercase tracking-widest text-gray-300 hover:text-[#00E5FF] transition-colors bg-gray-950 px-4 py-2.5 rounded-xl border-2 border-gray-900 shadow-inner hover:border-gray-800"
          >
            <ArrowLeft size={18} /> Outras caixas
          </button>
          
          {activeBox && (
            <button
              onClick={requestDeleteBox}
              className="bg-red-600 border-4 border-gray-950 p-2.5 rounded-xl hover:bg-red-500 shadow-neo active:translate-y-1 active:shadow-none transition-all group"
              title="Excluir esta box"
            >
              <Trash2 size={18} className="text-white group-hover:scale-110 transition-transform" />
            </button>
          )}
        </div>

        {loading && (
          <div className="flex items-center justify-center gap-3 text-gray-400 py-12 bg-gray-800 border-4 border-gray-950 rounded-3xl shadow-neo">
            <Loader2 size={32} className="animate-spin text-[#00E5FF]" />
            <span className="font-black uppercase tracking-widest text-sm">Carregando boxes...</span>
          </div>
        )}

        {!loading && boxes.length === 0 && (
          <div className="text-center text-gray-500 py-16 bg-gray-800 border-4 border-gray-950 rounded-3xl shadow-neo font-black uppercase tracking-widest text-xs">
            Não existem caixas para organizar.
          </div>
        )}

        <div className="w-full">
          <BoxSearch
            boxes={boxes}
            onJumpToBox={setActiveIndex}
            onJumpToSlot={handleJumpToSlot}
          />
        </div>

        {/* NAVEGADOR DE CAIXA + PROGRESSO DA BOX ATIVA */}
        {!loading && activeBox && (
          <div className="space-y-4">
            <div className="flex justify-center items-center gap-3 sm:gap-4">
              <button
                onClick={() => setActiveIndex(Math.max(0, activeIndex - 1))}
                className="shrink-0 p-3 sm:p-4 bg-gray-800 border-4 border-gray-950 rounded-2xl shadow-neo active:translate-y-1 active:shadow-none transition-all hover:bg-gray-700 hover:text-[#00E5FF]"
              >
                <ChevronLeft className="w-6 h-6" strokeWidth={3} />
              </button>
              
              <div className="flex-1 min-w-0 bg-[#00E5FF] border-4 border-gray-950 rounded-2xl px-4 sm:px-6 py-4 shadow-neo flex flex-col sm:flex-row items-center justify-between overflow-hidden gap-2">
                <span className="font-black text-sm uppercase tracking-widest truncate text-gray-950 flex items-center gap-2">
                  {activeBox.is_shiny && <Sparkles size={16} strokeWidth={3} className="text-gray-950" />}
                  {activeBox.box_name}
                </span>
                
                {/* INDICADOR DE PROGRESÃO DESTA BOX CONTEXTUAL (ALTERA COR SE FOR SHINY) */}
                <div className="flex items-center gap-3 w-full sm:w-auto shrink-0 bg-gray-950 border-2 border-gray-950 rounded-xl px-3 py-1.5 shadow-inner">
                  <span className={`text-[10px] font-black uppercase tracking-wider ${activeBox.is_shiny ? "text-yellow-400" : "text-emerald-400"}`}>
                    {caughtSlots}/{totalSlots}
                  </span>
                  <div className="w-24 bg-gray-800 h-3.5 border border-gray-900 rounded-md overflow-hidden relative">
                    <div 
                      style={{ width: `${completionPercentage}%` }}
                      className={`h-full transition-all duration-300 ${activeBox.is_shiny ? "bg-yellow-400" : "bg-emerald-400"}`}
                    />
                  </div>
                  <span className="text-[9px] font-black text-white">{completionPercentage}%</span>
                </div>
              </div>

              <button
                onClick={() => setActiveIndex(Math.min(boxes.length - 1, activeIndex + 1))}
                className="shrink-0 p-3 sm:p-4 bg-gray-800 border-4 border-gray-950 rounded-2xl shadow-neo active:translate-y-1 active:shadow-none transition-all hover:bg-gray-700 hover:text-[#00E5FF]"
              >
                <ChevronRight className="w-6 h-6" strokeWidth={3} />
              </button>
            </div>

            {/* BARRA DE BOTÕES DE FILTRAGEM */}
            <div className="flex justify-end px-1">
              <button
                onClick={() => setShowOnlyMissing(!showOnlyMissing)}
                className={`flex items-center gap-2 px-4 py-2 border-4 border-gray-950 rounded-xl font-black text-xs uppercase tracking-wider shadow-neo active:translate-y-0.5 active:shadow-none transition-all ${
                  showOnlyMissing 
                    ? "bg-yellow-500 text-gray-950 border-gray-950" 
                    : "bg-gray-800 text-gray-400 border-gray-950 hover:text-white"
                }`}
              >
                {showOnlyMissing ? <EyeOff size={16} /> : <Eye size={16} />}
                {showOnlyMissing ? "Mostrando o que falta" : "Mostrar o que falta"}
              </button>
            </div>
          </div>
        )}

        {/* CONTENEDOR DA GRADE DA BOX */}
        {!loading && activeBox && (
          <div className="bg-gray-800 border-4 border-gray-950 rounded-3xl p-4 sm:p-6 shadow-neo mb-8">
            <div className="grid grid-cols-6 gap-2 sm:gap-3">
              {[...activeBox.user_box_slots]
                .sort((a: any, b: any) => a.slot_index - b.slot_index)
                .map((slot: any) => {
                  const sprite = activeBox.is_shiny ? slot.pokemon?.sprite_shiny : slot.pokemon?.sprite_default;
                  
                  // Se o filtro estiver ativado, as caixas capturadas reduzem a opacidade quase a zero e desativam cliques
                  const isFilteredOut = showOnlyMissing && slot.pokemon_id && slot.is_caught;

                  return (
                    <div
                      key={slot.id}
                      onClick={() => handleToggle(slot)}
                      className={`aspect-square rounded-2xl border-4 flex items-center justify-center cursor-pointer transition-all relative overflow-hidden group
                        ${slot.is_caught ? "bg-gray-700 border-[#00E5FF] shadow-inner" : "bg-gray-950 border-gray-900 shadow-inner hover:border-gray-800"}
                        ${!slot.pokemon_id ? "opacity-30 cursor-default hover:border-gray-900" : ""}
                        ${slot.id === highlightedSlotId ? "ring-4 ring-[#00E5FF] animate-pulse z-10" : ""}
                        ${isFilteredOut ? "opacity-5 border-dashed border-gray-900 bg-gray-950 pointer-events-none" : ""}`}
                    >
                      <div className="absolute inset-0 bg-[linear-gradient(rgba(0,0,0,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.05)_1px,transparent_1px)] bg-[size:8px_8px] pointer-events-none opacity-50" />
                      
                      {sprite && !isFilteredOut && (
                        <img
                          src={sprite}
                          alt={slot.pokemon?.name ?? ""}
                          className={`w-3/4 h-3/4 object-contain rendering-pixelated drop-shadow-md transition-all 
                            ${slot.is_caught ? "opacity-100 scale-110" : "opacity-40 grayscale group-hover:grayscale-0 group-hover:opacity-70"}`}
                        />
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        )}
      </main>

      <ConfirmModal
        open={confirmDeleteBox}
        message={`Excluir a box "${activeBox?.box_name}"? Essa ação não pode ser desfeita.`}
        confirmLabel={deletingBox ? "Excluindo..." : "Excluir Box"}
        onCancel={() => setConfirmDeleteBox(false)}
        onConfirm={confirmDeleteBoxAction}
      />
    </div>
  );
}