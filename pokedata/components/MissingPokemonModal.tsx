"use client";
import { X, Search, ChevronRight } from "lucide-react";
import { useState, useMemo } from "react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  boxes: any[];
  onJumpToSlot: (boxIndex: number, slotId: string) => void;
}

export default function MissingPokemonModal({ isOpen, onClose, boxes, onJumpToSlot }: Props) {
  const [searchTerm, setSearchTerm] = useState("");

  // Memoriza e achata a lista de todos os Pokémon faltantes de TODAS as caixas
  const missingList = useMemo(() => {
    const list: { boxIndex: number; boxName: string; slot: any; isShiny: boolean }[] = [];
    boxes.forEach((box, boxIndex) => {
      box.user_box_slots?.forEach((slot: any) => {
        // Se o slot tem um Pokémon e ele NÃO foi capturado
        if (slot.pokemon_id && !slot.is_caught) {
          list.push({
            boxIndex,
            boxName: box.box_name,
            isShiny: box.is_shiny,
            slot,
          });
        }
      });
    });
    return list;
  }, [boxes]);

  if (!isOpen) return null;

  // Filtra a lista caso o usuário esteja pesquisando um específico
  const filteredList = missingList.filter((item) =>
    item.slot.pokemon?.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-gray-800 border-4 border-gray-950 rounded-3xl w-full max-w-lg shadow-[8px_8px_0px_rgba(0,0,0,1)] flex flex-col overflow-hidden max-h-[85vh] animate-slide-up">
        
        {/* HEADER */}
        <div className="flex justify-between items-center bg-[#FF0055] p-5 border-b-4 border-gray-950 shrink-0">
          <h2 className="text-lg sm:text-xl font-black uppercase tracking-widest text-white flex items-center gap-2">
            Pokémon Faltantes
          </h2>
          <button 
            onClick={onClose} 
            className="bg-gray-950 text-white p-2 rounded-xl border-2 border-gray-950 hover:bg-gray-800 transition-colors active:translate-y-0.5"
          >
            <X size={20} strokeWidth={3} />
          </button>
        </div>

        {/* SEARCH BAR */}
        <div className="p-4 bg-gray-900 border-b-4 border-gray-950 shrink-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
            <input
              type="text"
              placeholder="Buscar pelo nome..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-gray-950 text-white border-2 border-gray-800 rounded-xl py-3 pl-10 pr-4 font-black uppercase text-xs tracking-wider placeholder-gray-600 focus:outline-none focus:border-[#00E5FF] transition-colors shadow-inner"
            />
          </div>
        </div>

        {/* LISTA ROLÁVEL */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-800 custom-scrollbar">
          {filteredList.length === 0 ? (
            <div className="text-center py-10 text-gray-500 font-black uppercase tracking-widest text-xs">
              Nenhum Pokémon encontrado.
            </div>
          ) : (
            filteredList.map((item, idx) => {
              const sprite = item.isShiny ? item.slot.pokemon?.sprite_shiny : item.slot.pokemon?.sprite_default;
              
              return (
                <button
                  key={`${item.slot.id}-${idx}`}
                  onClick={() => {
                    onJumpToSlot(item.boxIndex, item.slot.id);
                    onClose(); // Fecha o modal após clicar
                  }}
                  className="w-full flex items-center justify-between bg-gray-900 border-2 border-gray-950 p-2.5 rounded-2xl hover:-translate-y-1 hover:shadow-[4px_4px_0px_rgba(0,0,0,1)] hover:border-[#00E5FF] transition-all group"
                >
                  <div className="flex items-center gap-3 md:gap-4">
                    <div className="w-12 h-12 bg-gray-950 border-2 border-gray-800 rounded-xl flex items-center justify-center overflow-hidden shrink-0 shadow-inner group-hover:border-[#00E5FF]/50 transition-colors">
                      {sprite && (
                        <img referrerPolicy="no-referrer"
                          src={sprite} 
                          alt={item.slot.pokemon?.name} 
                          className="w-10 h-10 object-contain rendering-pixelated group-hover:scale-110 transition-transform opacity-70 grayscale group-hover:grayscale-0 group-hover:opacity-100" 
                        />
                      )}
                    </div>
                    <div className="text-left flex flex-col justify-center min-w-0">
                      <span className="font-black text-xs sm:text-sm uppercase text-white tracking-wider flex items-center gap-1.5 truncate">
                        {item.isShiny && <span className="text-yellow-400 text-[10px]">✨</span>}
                        {item.slot.pokemon?.name?.replace(/-/g, " ")}
                      </span>
                      <span className="text-[9px] font-black uppercase tracking-widest text-[#00E5FF] truncate bg-gray-950 px-2 py-0.5 rounded border border-gray-800 mt-1 w-max">
                        📦 {item.boxName}
                      </span>
                    </div>
                  </div>
                  
                  <div className="p-2 text-gray-600 group-hover:text-[#00E5FF] transition-colors shrink-0">
                    <ChevronRight size={20} strokeWidth={3} />
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* FOOTER COUNT */}
        <div className="bg-gray-950 p-4 border-t-4 border-gray-950 text-center shrink-0">
          <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">
            Faltam capturar: <span className="text-[#00E5FF] ml-1">{missingList.length}</span>
          </span>
        </div>
      </div>
    </div>
  );
}