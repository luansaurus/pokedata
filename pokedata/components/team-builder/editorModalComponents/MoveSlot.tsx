"use client";
import React, { useState, useEffect } from "react";
import { X, Loader2, Plus } from "lucide-react";
import { supabase } from "../../../lib/supabase";

export default function MoveSlot({ move, onClick, onRemove }: any) {
  const [moveDetails, setMoveDetails] = useState(move);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Se o move for um objeto completo (com type), usa ele. 
    // Se for apenas ID ou objeto parcial, busca no BD.
    if (move && (!move.type || !move.effect_full || !move.effect_short)) {
        setLoading(true);
        supabase
          .from("move")
          .select("id, name, effect_full, effect_short, power, accuracy, pp, damage_class, type(name, color, icon)")
          .eq("id", move.id || move)
          .single()
          .then(({ data }) => {
            if (data) setMoveDetails(data);
            setLoading(false);
          });
    } else {
        setMoveDetails(move);
    }
  }, [move]);

  if (!moveDetails) {
    return (
      <button 
        onClick={onClick} 
        className="min-h-[140px] flex flex-col items-center justify-center border-4 border-dashed border-gray-800 rounded-2xl bg-gray-900 hover:bg-gray-800 hover:border-gray-600 transition-all text-gray-600 hover:text-white w-full group outline-none shadow-inner"
      >
        <div className="bg-gray-800 group-hover:bg-purple-600 text-gray-500 group-hover:text-white p-3 rounded-full mb-3 transition-colors border-2 border-transparent group-hover:border-gray-950 group-hover:shadow-sm">
          <Plus size={24} strokeWidth={3} />
        </div>
        <span className="text-[10px] font-black tracking-widest uppercase">Adicionar Golpe</span>
      </button>
    );
  }

  if (loading) {
    return (
      <div className="min-h-[140px] flex flex-col items-center justify-center border-4 border-gray-950 rounded-2xl bg-gray-800 w-full shadow-neo">
        <Loader2 className="animate-spin text-purple-500 mb-2" size={28} strokeWidth={3} />
        <span className="text-[9px] font-black uppercase text-gray-500 tracking-widest">Carregando TM...</span>
      </div>
    );
  }

  return (
    <div 
      onClick={onClick}
      className="flex flex-col border-4 border-gray-950 rounded-2xl w-full shadow-neo relative overflow-hidden transition-transform hover:-translate-y-1 cursor-pointer group min-h-[140px] select-none"
      style={{ backgroundColor: moveDetails.type?.color || "#4B5563" }}
    >
      {/* Cabeçalho do Cartucho */}
      <div className="flex items-start justify-between p-3 pb-0">
        <div className="flex items-center gap-2">
          {moveDetails.type?.icon && (
            <div className="w-7 h-7 bg-gray-950/40 rounded-full border-2 border-gray-950 shadow-inner flex items-center justify-center p-1.5 shrink-0">
              <img referrerPolicy="no-referrer"src={moveDetails.type.icon} alt={moveDetails.type.name} className="w-full h-full drop-shadow-md rendering-pixelated" />
            </div>
          )}
          <span className="font-black text-white uppercase tracking-widest text-[11px] sm:text-xs drop-shadow-md leading-tight max-w-[120px] truncate">
            {moveDetails.name?.replace(/-/g, " ")}
          </span>
        </div>
        
        <button 
          onClick={(e) => { e.stopPropagation(); onRemove(); }} 
          className="text-white/70 hover:text-white bg-gray-950/20 hover:bg-red-600 rounded-lg p-1.5 transition-colors border-2 border-transparent hover:border-gray-950 shadow-sm active:scale-95"
          title="Remover Golpe"
        >
          <X size={16} strokeWidth={3} />
        </button>
      </div>
      
      {/* Tela de Descrição */}
      <div className="px-3 py-2">
        <p className="text-[9px] font-bold text-white/90 leading-relaxed line-clamp-2 bg-gray-950/20 p-2 rounded-lg border-2 border-gray-950/20 shadow-inner">
          {moveDetails.effect_short || moveDetails.effect_full || "Sem descrição disponível."}
        </p>
      </div>
      
      {/* Painel Inferior: Atributos LCD */}
      <div className="grid grid-cols-4 gap-1.5 bg-gray-950/60 border-t-4 border-gray-950 p-2.5 text-center items-center shadow-inner mt-auto relative z-10 backdrop-blur-sm">
        <div className="flex flex-col items-center">
          <span className="text-white/60 text-[8px] font-black uppercase mb-0.5">PWR</span>
          <span className="font-pixel text-[10px] text-white drop-shadow">{moveDetails.power ?? "--"}</span>
        </div>
        
        <div className="flex flex-col items-center">
          <span className="text-white/60 text-[8px] font-black uppercase mb-0.5">ACC</span>
          <span className="font-pixel text-[10px] text-white drop-shadow">{moveDetails.accuracy ? `${moveDetails.accuracy}%` : "--"}</span>
        </div>
        
        <div className="flex flex-col items-center">
          <span className="text-white/60 text-[8px] font-black uppercase mb-0.5">PP</span>
          <span className="font-pixel text-[10px] text-white drop-shadow">{moveDetails.pp ?? "--"}</span>
        </div>
        
        <div className="flex justify-center">
          <span className={`text-[8px] uppercase font-black tracking-widest px-1.5 py-1 rounded-md border-2 border-gray-950 shadow-sm ${
            moveDetails.damage_class === "physical" ? "bg-red-500 text-white" : 
            moveDetails.damage_class === "special" ? "bg-[#00E5FF] text-gray-950" : 
            "bg-gray-400 text-gray-950"
          }`}>
            {moveDetails.damage_class === "physical" ? "FÍS" : moveDetails.damage_class === "special" ? "ESP" : "STA"}
          </span>
        </div>
      </div>
    </div>
  );
}