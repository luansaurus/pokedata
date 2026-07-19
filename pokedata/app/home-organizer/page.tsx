"use client";
import { useState, useEffect } from "react";
import { Plus, ChevronLeft, ChevronRight, Edit3, Check, X, Sparkles } from "lucide-react";

export default function HomeOrganizerPage() {
  // Estado das boxes
  const [boxes, setBoxes] = useState([
    { id: 1, name: "BOX 01 - LENDÁRIOS", slots: Array(30).fill(null) },
    { id: 2, name: "BOX 02 - SHINIES", slots: Array(30).fill(null) }
  ]);
  const [activeBoxIndex, setActiveBoxIndex] = useState(0);
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState("");

  const activeBox = boxes[activeBoxIndex];

  const handleRenameBox = () => {
    const newBoxes = [...boxes];
    newBoxes[activeBoxIndex].name = tempName;
    setBoxes(newBoxes);
    setIsEditingName(false);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4 sm:p-8 font-sans">
      
      {/* HEADER E NAVEGAÇÃO */}
      <div className="max-w-5xl mx-auto flex flex-col gap-6 mb-8">
        <div className="flex justify-between items-center bg-gray-800 border-4 border-gray-950 p-6 rounded-3xl shadow-neo">
          <h1 className="text-2xl md:text-3xl font-black uppercase tracking-widest text-white">HOME ORGANIZER</h1>
          <button className="bg-emerald-500 border-4 border-gray-950 p-3 rounded-xl shadow-neo hover:bg-emerald-400 active:translate-y-1 active:shadow-none transition-all">
            <Plus size={24} className="text-gray-950" strokeWidth={3} />
          </button>
        </div>

        {/* NAVEGAÇÃO ENTRE BOXES */}
        <div className="flex justify-center items-center gap-4">
          <button onClick={() => setActiveBoxIndex(Math.max(0, activeBoxIndex - 1))} className="p-4 bg-gray-800 border-4 border-gray-950 rounded-2xl shadow-neo hover:bg-gray-700 active:translate-y-1 active:shadow-none"><ChevronLeft/></button>
          
          <div className="flex-1 bg-gray-800 border-4 border-gray-950 rounded-2xl px-6 py-4 shadow-neo flex items-center justify-between min-w-[200px]">
            {isEditingName ? (
              <div className="flex w-full gap-2">
                <input 
                  className="bg-gray-950 border-2 border-gray-700 rounded px-2 text-sm font-bold w-full uppercase"
                  value={tempName}
                  onChange={(e) => setTempName(e.target.value)}
                />
                <button onClick={handleRenameBox} className="text-emerald-400"><Check size={20}/></button>
              </div>
            ) : (
              <div className="flex w-full justify-between items-center">
                <span className="font-black text-sm uppercase tracking-widest">{activeBox.name}</span>
                <button onClick={() => { setTempName(activeBox.name); setIsEditingName(true); }} className="text-gray-500 hover:text-white">
                  <Edit3 size={16} />
                </button>
              </div>
            )}
          </div>

          <button onClick={() => setActiveBoxIndex(Math.min(boxes.length - 1, activeBoxIndex + 1))} className="p-4 bg-gray-800 border-4 border-gray-950 rounded-2xl shadow-neo hover:bg-gray-700 active:translate-y-1 active:shadow-none"><ChevronRight/></button>
        </div>
      </div>

      {/* GRID DA BOX */}
      <div className="max-w-5xl mx-auto bg-gray-800 border-4 border-gray-950 rounded-3xl p-4 shadow-neo">
        <div className="grid grid-cols-6 gap-2">
          {activeBox.slots.map((_, i) => (
            <div 
              key={i} 
              className="aspect-square bg-gray-950 rounded-xl border-4 border-gray-900 flex flex-col items-center justify-center cursor-pointer hover:border-[#00E5FF] transition-all relative group shadow-inner"
            >
              {/* Slot Vazio ou com conteúdo */}
              <span className="text-[9px] font-black text-gray-800 group-hover:text-gray-600">{i + 1}</span>
              
              {/* Placeholder para a Sprite */}
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Plus size={20} className="text-[#00E5FF]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}