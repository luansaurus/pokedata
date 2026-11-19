"use client";
import { X, Swords, Star } from "lucide-react";

export default function TrainerTeamModal({ trainer, onClose }: { trainer: any; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-gray-950/80 backdrop-blur-sm" onClick={onClose}></div>

      <div className="relative w-full max-w-2xl bg-gray-900 border-4 border-gray-950 rounded-3xl p-6 shadow-neo animate-slide-down flex flex-col max-h-[90vh]">
        <div className="flex justify-between items-start mb-6 border-b-4 border-gray-950 pb-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-gray-800 border-2 border-gray-950 rounded-full overflow-hidden shadow-inner flex items-center justify-center">
              {trainer.sprite_url ? (
                <img referrerPolicy="no-referrer"src={trainer.sprite_url} alt={trainer.name} className="h-full object-cover rendering-pixelated" />
              ) : <Swords size={24} className="text-gray-600" />}
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 block">Time de {trainer.title}</span>
              <h2 className="text-2xl font-black uppercase tracking-widest text-white">{trainer.name}</h2>
            </div>
          </div>
          <button onClick={onClose} className="p-2 bg-gray-800 border-2 border-gray-950 rounded-xl text-gray-400 hover:text-white active:scale-95 transition-all">
            <X size={20} strokeWidth={3} />
          </button>
        </div>

        <div className="overflow-y-auto custom-scrollbar pr-2 pb-2">
          {!trainer.team || trainer.team.length === 0 ? (
            <div className="text-center py-10">
              <Swords className="w-12 h-12 text-gray-700 mx-auto mb-3 opacity-50" />
              <p className="text-gray-500 font-black uppercase tracking-widest text-xs">O time deste treinador ainda não foi catalogado.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {trainer.team.map((tp: any, idx: number) => (
                <div key={idx} className={`bg-gray-800 border-4 rounded-2xl p-4 flex flex-col md:flex-row items-center gap-4 shadow-inner relative transition-colors ${tp.is_ace ? "border-poke-red" : "border-gray-950"}`}>
                  {tp.is_ace && (
                    <div className="absolute -top-3 -right-2 bg-poke-red border-2 border-gray-950 rounded-lg px-2 py-0.5 flex items-center gap-1 shadow-neo z-10 rotate-3">
                      <Star size={10} className="text-white fill-white" />
                      <span className="text-[9px] font-black uppercase tracking-widest text-white">Ace</span>
                    </div>
                  )}

                  <div className="w-20 h-20 bg-gray-900 border-2 border-gray-950 rounded-xl flex items-center justify-center relative shrink-0">
                    <span className="absolute -top-2 -left-2 bg-gray-950 text-white text-[10px] font-pixel px-2 py-1 rounded-lg border border-gray-700 z-10 shadow-md">
                      Lv.{tp.level}
                    </span>
                    {tp.pokemon.sprite_default ? (
                      <img referrerPolicy="no-referrer"src={tp.pokemon.sprite_default} alt={tp.pokemon.name} className="w-16 h-16 object-contain rendering-pixelated" />
                    ) : <span className="text-gray-700 font-black">?</span>}
                  </div>

                  <div className="flex-1 text-center md:text-left w-full">
                    <h4 className="font-black uppercase tracking-widest text-white">{tp.pokemon.name.replace(/-/g, " ")}</h4>
                    <div className="flex flex-wrap gap-2 justify-center md:justify-start mt-1.5">
                      {tp.pokemon.pokemon_type?.map((pt: any, i: number) => (
                        <span key={i} className="text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded border border-gray-800" style={{ backgroundColor: `${pt.type.color}20`, color: pt.type.color }}>
                          {pt.type.name}
                        </span>
                      ))}
                    </div>
                    <div className="text-[9px] font-bold text-gray-400 mt-2 flex flex-col sm:flex-row gap-2 sm:gap-4 uppercase">
                      {tp.ability?.name && <span>Hab: <span className="text-gray-200">{tp.ability.name.replace(/-/g, " ")}</span></span>}
                      {tp.held_item && <span>Item: <span className="text-yellow-400">{tp.held_item.replace(/-/g, " ")}</span></span>}
                    </div>
                  </div>

                  {tp.moves && tp.moves.length > 0 && (
                    <div className="w-full md:w-1/3 grid grid-cols-2 gap-1.5 shrink-0 mt-3 md:mt-0">
                      {tp.moves.map((move: string, i: number) => (
                        <div key={i} className="bg-gray-950 text-gray-300 text-[9px] font-black uppercase text-center py-2 px-1 rounded-lg border border-gray-800 truncate shadow-inner" title={move}>
                          {move.replace(/-/g, " ")}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}