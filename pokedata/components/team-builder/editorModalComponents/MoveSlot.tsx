"use client";
import React, { useState, useEffect } from "react";
import { X, Loader2, Plus } from "lucide-react";
import { supabase } from "../../../lib/supabase";

export default function MoveSlot({ move, onClick, onRemove }: any) {
  const [moveDetails, setMoveDetails] = useState(move);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Se o move for um objeto completo (com type), usa ele. 
    // Se for apenas ID ou objeto parcial, busca.
    if (move && (!move.type || !move.effect_full || !move.effect_short)) {
        setLoading(true);
        supabase
          .from("move")
          .select("id, name, effect_full,effect_short, power, accuracy, pp, damage_class, type(name, color, icon)")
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
      <button onClick={onClick} className="h-20 flex flex-col items-center justify-center border-2 border-dashed border-gray-700 rounded-xl bg-gray-800/30 hover:bg-gray-800 hover:border-gray-500 transition-all text-gray-600 w-full">
        <Plus size={20} />
        <span className="text-[10px] font-bold mt-1">ADICIONAR GOLPE</span>
      </button>
    );
  }

  if (loading) return <div className="h-20 flex items-center justify-center border border-gray-700 rounded-xl bg-gray-800 w-full"><Loader2 className="animate-spin text-gray-500" size={20} /></div>;

  return (
    <div className="flex flex-col border border-gray-700 rounded-xl bg-gray-800 p-3 w-full shadow-md">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full flex items-center justify-center shadow-sm" style={{ backgroundColor: moveDetails.type?.color || "#6B7280" }}>
            {moveDetails.type?.icon && <img src={moveDetails.type.icon} alt={moveDetails.type.name} className="w-3.5 h-3.5" />}
          </div>
          <span className="font-black text-white capitalize text-sm">{moveDetails.name?.replace(/-/g, " ")}</span>
        </div>
        <button onClick={(e) => { e.stopPropagation(); onRemove(); }} className="text-gray-500 hover:text-red-500"><X size={16} /></button>
      </div>
      
      <p className="text-[11px] text-gray-400 italic leading-tight mb-2 line-clamp-3">
  {moveDetails.effect_full || moveDetails.effect_short || "Sem descrição disponível."}
</p>
      <div className="flex gap-2 text-[10px] text-gray-300 font-bold uppercase mt-auto">
        <span className="px-1.5 py-0.5 rounded bg-gray-900">{moveDetails.damage_class || "Status"}</span>
        <span>PWR: {moveDetails.power ?? "--"}</span>
        <span>ACC: {moveDetails.accuracy ?? "--"}%</span>
      </div>
    </div>
  );
}