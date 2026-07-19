"use client";
import React from "react";
import { Minus, Plus } from "lucide-react";

export default function StatControl({ stat, ev, iv, onEvChange, onIvChange }: any) {
  const percentage = (ev / 252) * 100;

  // Garante que o EV fique nos limites e em múltiplos ideais
  const handleEvChange = (val: number) => {
    if (val < 0) val = 0;
    if (val > 252) val = 252;
    onEvChange(val);
  };

  // Garante que o IV fique dentro do limite (0 a 31)
  const handleIvChange = (val: number) => {
    if (val < 0) val = 0;
    if (val > 31) val = 31;
    onIvChange(val);
  };

  return (
    <div className="bg-gray-800 border-4 border-gray-950 p-3 rounded-2xl shadow-neo flex flex-col group transition-transform hover:-translate-y-1">
      
      {/* HEADER: Nome do Stat & IV */}
      <div className="flex justify-between items-center mb-3 border-b-4 border-gray-950/20 pb-2">
        <span className="font-black text-white uppercase tracking-widest text-xs">{stat}</span>
        
        <div className="flex items-center gap-1.5 bg-gray-950 p-1 rounded-xl border-2 border-gray-800 shadow-inner" title="Individual Values (0 a 31)">
            <span className="text-[9px] text-gray-500 uppercase font-black tracking-widest pl-1.5">IV</span>
            <input 
                type="number" 
                value={iv} 
                onChange={(e) => handleIvChange(Number(e.target.value))}
                min="0" max="31"
                className="w-10 bg-transparent text-center text-white text-[11px] font-pixel outline-none focus:text-[#00E5FF] transition-colors appearance-none"
            />
        </div>
      </div>

      {/* SLIDER FÍSICO / NEO-BRUTALISTA */}
      <div 
        className="relative h-4 bg-gray-950 border-2 border-gray-950 rounded-full mb-4 cursor-pointer shadow-inner overflow-hidden" 
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const rawVal = Math.round((x / rect.width) * 252);
          const snappedVal = Math.round(rawVal / 4) * 4; // Trava nos múltiplos de 4 (Matemática Oficial Pokémon)
          handleEvChange(snappedVal);
      }}>
        {/* Marcadores de visualização de 0, 128, 252 no fundo (opcional visual) */}
        <div className="absolute inset-0 w-full h-full flex justify-between px-1 opacity-20 pointer-events-none">
           <div className="w-0.5 h-full bg-white" />
           <div className="w-0.5 h-full bg-white" />
           <div className="w-0.5 h-full bg-white" />
        </div>

        <div 
          className="absolute top-0 left-0 h-full bg-[#00E5FF] border-r-2 border-gray-950 transition-all duration-150" 
          style={{ width: `${percentage}%` }} 
        />
      </div>

      {/* CONTROLES E DISPLAY DE EV */}
      <div className="flex gap-2 mt-auto items-stretch h-8">
        
        {/* Painel de Botões */}
        <div className="flex gap-1 flex-1">
          <button 
            onClick={() => handleEvChange(0)} 
            className="flex-1 bg-gray-900 text-white border-2 border-gray-950 rounded-lg text-[9px] font-black hover:bg-gray-700 transition-all shadow-sm active:translate-y-0.5 active:shadow-none uppercase"
          >
            0
          </button>
          <button 
            onClick={() => handleEvChange(ev - 4)} 
            className="flex-1 bg-gray-900 text-white border-2 border-gray-950 rounded-lg flex items-center justify-center hover:bg-gray-700 transition-all shadow-sm active:translate-y-0.5 active:shadow-none"
          >
            <Minus size={12} strokeWidth={4} />
          </button>
          <button 
            onClick={() => handleEvChange(ev + 4)} 
            className="flex-1 bg-gray-900 text-white border-2 border-gray-950 rounded-lg flex items-center justify-center hover:bg-gray-700 transition-all shadow-sm active:translate-y-0.5 active:shadow-none"
          >
            <Plus size={12} strokeWidth={4} />
          </button>
          <button 
            onClick={() => handleEvChange(252)} 
            className="flex-1 bg-blue-600 text-white border-2 border-gray-950 rounded-lg text-[9px] font-black hover:bg-blue-500 transition-all shadow-sm active:translate-y-0.5 active:shadow-none uppercase"
          >
            Max
          </button>
        </div>
        
        {/* Display do EV atual (Estilo LCD) */}
        <div className="w-12 bg-gray-950 border-2 border-gray-800 rounded-lg flex items-center justify-center shadow-inner shrink-0" title="Effort Values (0 a 252)">
          <span className="font-pixel text-[#00E5FF] text-[10px] drop-shadow-sm">{ev}</span>
        </div>
      </div>
      
    </div>
  );
}