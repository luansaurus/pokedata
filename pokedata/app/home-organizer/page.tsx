"use client";
import { useState, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight, Trash2, ArrowLeft, Loader2 } from "lucide-react";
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

  if (!profile) {
    return <div className="min-h-screen bg-gray-900 text-white p-8">Carregando...</div>;
  }

  if (view === "list") {
    return (
      <div className="min-h-screen bg-gray-900 p-4 sm:p-8">
        <Header />
        <OrganizerList
          onSelect={(id: string) => { setSelectedSettingsId(id); setView("boxes"); }}
          onCreateNew={() => setView("setup")}
        />
      </div>
    );
  }

  if (view === "setup") {
    return (
      <div className="min-h-screen bg-gray-900 p-4 sm:p-8">
        <Header />
        <button onClick={() => setView("list")} className="text-white flex items-center gap-2 mb-4 max-w-lg mx-auto">
          <ArrowLeft size={18} /> Voltar
        </button>
        <OrganizerSetup
          onDone={() => setView("list")}
        />
      </div>
    );
  }

  // view === "boxes"
  return (
    <div className="min-h-screen bg-gray-900 text-white p-4 sm:p-8 font-sans">
      <Header />
      <div className="max-w-5xl mx-auto flex flex-col gap-6 mb-8">
        <div className="flex justify-between items-center bg-gray-800 border-4 border-gray-950 p-6 rounded-3xl shadow-neo">
          <button onClick={() => setView("list")} className="flex items-center gap-2 font-black uppercase tracking-widest">
            <ArrowLeft size={20} /> Organizações
          </button>
          {activeBox && (
            <button
              onClick={requestDeleteBox}
              className="bg-red-500/20 border-2 border-red-500 p-2 rounded-xl hover:bg-red-500/40 transition-all"
              title="Excluir esta box"
            >
              <Trash2 size={18} className="text-red-400" />
            </button>
          )}
        </div>

        {loading && (
          <div className="flex items-center justify-center gap-3 text-gray-400 py-8">
            <Loader2 size={22} className="animate-spin text-emerald-400" />
            <span className="font-bold uppercase tracking-wide text-sm">Carregando boxes...</span>
          </div>
        )}
        {!loading && boxes.length === 0 && (
          <div className="text-center text-gray-400 py-12 bg-gray-800 border-4 border-gray-950 rounded-3xl">
            Essa organização não tem boxes (talvez você tenha excluído todas).
          </div>
        )}
        <div className="max-w-5xl mx-auto mb-4">
              <BoxSearch
                boxes={boxes}
                onJumpToBox={setActiveIndex}
                onJumpToSlot={handleJumpToSlot}
              />
            </div>

        {!loading && activeBox && (
          <div className="flex justify-center items-center gap-2 sm:gap-4">
            <button
              onClick={() => setActiveIndex(Math.max(0, activeIndex - 1))}
              className="shrink-0 p-2.5 sm:p-4 bg-gray-800 border-4 border-gray-950 rounded-2xl shadow-neo active:translate-y-1 active:shadow-none transition-all"
            >
              <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
            <div className="flex-1 min-w-0 bg-gray-800 border-4 border-gray-950 rounded-2xl px-3 sm:px-6 py-3 sm:py-4 shadow-neo text-center overflow-hidden">
              <span className="font-black text-xs sm:text-sm uppercase tracking-widest truncate block">
                {activeBox.box_name}
              </span>
            </div>
            <button
              onClick={() => setActiveIndex(Math.min(boxes.length - 1, activeIndex + 1))}
              className="shrink-0 p-2.5 sm:p-4 bg-gray-800 border-4 border-gray-950 rounded-2xl shadow-neo active:translate-y-1 active:shadow-none transition-all"
            >
              <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
          </div>
        )}
      </div>

      {!loading && activeBox && (
        <div className="max-w-5xl mx-auto bg-gray-800 border-4 border-gray-950 rounded-3xl p-4 shadow-neo">
          <div className="grid grid-cols-6 gap-2">
            {[...activeBox.user_box_slots]
              .sort((a: any, b: any) => a.slot_index - b.slot_index)
              .map((slot: any) => {
                const sprite = activeBox.is_shiny ? slot.pokemon?.sprite_shiny : slot.pokemon?.sprite_default;
                return (
                  <div
                    key={slot.id}
                    onClick={() => handleToggle(slot)}
                    className={`aspect-square rounded-xl border-4 flex items-center justify-center cursor-pointer transition-all relative
                      ${slot.is_caught ? "bg-gray-950 border-[#00E5FF]" : "bg-gray-950/60 border-gray-900"}
                      ${!slot.pokemon_id ? "opacity-30 cursor-default" : ""}
                      ${slot.id === highlightedSlotId ? "ring-4 ring-yellow-400 animate-pulse" : ""}`}
                  >
                    {sprite && (
                      <img
                        src={sprite}
                        alt={slot.pokemon?.name ?? ""}
                        className={`w-full h-full object-contain ${slot.is_caught ? "opacity-100" : "opacity-30 grayscale"}`}
                      />
                    )}
                  </div>
                );
              })}
          </div>
        </div>
      )}
      <ConfirmModal
        open={confirmDeleteBox}
        message={`Excluir a box "${activeBox?.box_name}"? Essa ação não pode ser desfeita.`}
        confirmLabel={deletingBox ? "Excluindo..." : "Excluir"}
        onCancel={() => setConfirmDeleteBox(false)}
        onConfirm={confirmDeleteBoxAction}
      />
    </div>
  );
}