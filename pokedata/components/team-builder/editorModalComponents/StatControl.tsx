"use client";
import React from "react";
import { Minus, Plus, CircleOff } from "lucide-react";

export default function StatControl({ stat, ev, iv, onEvChange, onIvChange }: any) {
  // Garante que o valor nunca passe de 252 visualmente
  const safeEv = Math.max(0, Math.min(252, Number(ev) || 0));
  const percentage = (safeEv / 252) * 100;

  // Garante múltiplos de 4 e limites
  const handleEvChange = (val: number) => {
    let newVal = Math.max(0, Math.min(252, val));
    onEvChange(newVal);
  };

  // Garante IV entre 0 e 31
  const handleIvChange = (val: number) => {
    onIvChange(Math.max(0, Math.min(31, val)));
  };

  return (
    <div className="bg-gray-800 border-4 border-gray-950 p-4 sm:p-5 rounded-3xl shadow-neo flex flex-col group transition-all hover:border-[#00E5FF]">
      
      {/* HEADER: Nome do Stat & Input do IV */}
      <div className="flex justify-between items-center mb-5">
        <span className="font-black text-white uppercase tracking-widest text-sm flex items-center gap-2">
          <div className="w-2 h-5 bg-[#00E5FF] rounded-sm shadow-sm" /> 
          {stat}
        </span>
        
        <div className="flex items-center gap-2 bg-gray-950 p-1.5 rounded-xl border-4 border-gray-950 shadow-inner" title="Individual Values (0 a 31)">
          <span className="text-[10px] text-gray-500 uppercase font-black tracking-widest pl-2">IV</span>
          <input 
            type="number" 
            value={iv} 
            onChange={(e) => handleIvChange(Number(e.target.value))}
            min="0" max="31"
            className="w-12 bg-gray-900 rounded-lg py-1 text-center text-[#00E5FF] text-xs font-pixel outline-none focus:bg-gray-800 transition-colors appearance-none"
          />
        </div>
      </div>

      {/* SLIDER FÍSICO COM DRAG NATIVO INVISÍVEL */}
      <div className="relative h-8 bg-gray-950 border-4 border-gray-950 rounded-2xl mb-6 shadow-inner overflow-hidden">
        
        {/* Marcações de fundo (opcional visual) */}
        <div className="absolute inset-0 w-full h-full flex justify-between px-2 opacity-10 pointer-events-none">
           <div className="w-1 h-full bg-white" />
           <div className="w-1 h-full bg-white" />
           <div className="w-1 h-full bg-white" />
        </div>

        {/* Barra Preenchida Neo-Brutalista */}
        <div 
          className="absolute top-0 left-0 h-full bg-[#00E5FF] border-r-4 border-gray-950 transition-all duration-75 flex items-center justify-end pr-1.5" 
          style={{ width: `${percentage}%` }} 
        >
           {/* Detalhe visual (risquinho) na ponta do slider para dar textura */}
           {safeEv > 15 && <div className="w-2 h-4 bg-gray-950/25 rounded-sm" />}
        </div>

        {/* Input Range Nativo Invisível (Fornece o Drag perfeito e responsivo) */}
        <input 
          type="range"
          min="0" max="252" step="4" // step="4" garante a regra de matemática oficial Pokémon
          value={safeEv}
          onChange={(e) => handleEvChange(Number(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-10 m-0"
        />
      </div>

      {/* CONTROLES RÁPIDOS */}
      <div className="flex gap-2 h-11 items-stretch mb-4">
        <button 
          onClick={() => handleEvChange(0)} 
          className="w-12 bg-gray-700 text-white border-4 border-gray-950 rounded-xl flex items-center justify-center hover:bg-gray-600 active:translate-y-1 shadow-neo transition-all"
          title="Zerar EV"
        >
          <CircleOff size={16} strokeWidth={3} />
        </button>
        
        <div className="flex gap-1 flex-1">
          <button 
            onClick={() => handleEvChange(safeEv - 4)} 
            className="flex-1 bg-poke-red text-white border-4 border-gray-950 rounded-xl flex items-center justify-center hover:bg-red-500 active:translate-y-1 shadow-neo transition-all"
          >
            <Minus size={18} strokeWidth={4} />
          </button>
          <button 
            onClick={() => handleEvChange(safeEv + 4)} 
            className="flex-1 bg-[#3B82F6] text-white border-4 border-gray-950 rounded-xl flex items-center justify-center hover:bg-blue-400 active:translate-y-1 shadow-neo transition-all"
          >
            <Plus size={18} strokeWidth={4} />
          </button>
        </div>
        
        <button 
          onClick={() => handleEvChange(252)} 
          className="flex-1 max-w-[4.5rem] bg-poke-yellow text-gray-950 border-4 border-gray-950 rounded-xl flex items-center justify-center font-black text-[10px] uppercase tracking-widest hover:bg-yellow-400 active:translate-y-1 shadow-neo transition-all"
        >
          MAX
        </button>
      </div>

      {/* DISPLAY LCD (EV TOTAL ATUAL) */}
      <div className="mt-auto flex justify-between items-center bg-gray-950 px-4 py-3 border-4 border-gray-950 rounded-2xl shadow-inner">
         <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">Effort Value</span>
         <span className="font-pixel text-[#00E5FF] text-sm drop-shadow-[0_0_8px_rgba(0,229,255,0.4)]">
           {safeEv}
         </span>
      </div>
      
    </div>
  );
}