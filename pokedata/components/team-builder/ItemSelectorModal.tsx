"use client";

import { useState, useEffect } from "react";
import { Search, X, Loader2, Package } from "lucide-react";
import { supabase } from "../../lib/supabase";

interface ItemSelectorModalProps {
  selectedFormat: string;
  onClose: () => void;
  onSelect: (item: any) => void;
}

const CHAMPIONS_API_NAME = "champions";

// Lista de categorias que representam Itens de Segurar (Held Items) úteis em batalha
const VALID_BATTLE_CATEGORIES = [
  'held-items', 'choice', 'healing', 'bad-held-items', 
  'type-enhancement', 'berries', 'species-specific', 
  'mega-stones', 'z-crystals', 'jewels'
];

export default function ItemSelectorModal({ selectedFormat, onClose, onSelect }: ItemSelectorModalProps) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const fetchItems = async () => {
      setLoading(true);

      // Busca Específica: Formato Champions
      if (selectedFormat === CHAMPIONS_API_NAME) {
        const { data } = await supabase
          .from("champions_available_items")
          .select("item:item_id ( id, name, sprite, effect, category )")
          .order("item(name)", { ascending: true });

        const list = (data ?? []).map((row: any) => row.item).filter(Boolean);
        setItems(list);
        setLoading(false);
        return;
      }

      // Busca Geral: Qualquer outro formato (Filtrando lixos como Key Items e TMs)
      const { data } = await supabase
        .from("item")
        .select("id, name, sprite, effect, category")
        .in("category", VALID_BATTLE_CATEGORIES)
        .order("name", { ascending: true });

      setItems(data ?? []);
      setLoading(false);
    };

    fetchItems();
  }, [selectedFormat]);

  const filteredItems = items.filter((i) =>
    i.name.toLowerCase().includes(searchQuery.toLowerCase().replace(" ", "-"))
  );

  return (
    <div className="fixed inset-0 z-[60] bg-gray-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-gray-800 border-4 border-gray-950 w-full max-w-4xl h-[85vh] rounded-3xl flex flex-col shadow-neo overflow-hidden">

        {/* HEADER */}
        <div className="flex justify-between items-start p-6 border-b-4 border-gray-950 bg-gray-900">
          <div>
            <h2 className="text-2xl font-black uppercase tracking-widest text-white flex items-center gap-3">
              <Package className="text-poke-yellow" size={28} strokeWidth={2.5} /> Equipar Item
            </h2>
            {selectedFormat === CHAMPIONS_API_NAME && (
              <span className="text-[10px] font-black uppercase tracking-widest text-poke-yellow bg-gray-950 border-2 border-gray-800 px-3 py-1.5 rounded-lg shadow-inner mt-2 inline-block">
                Somente itens legais no Champions
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-2 bg-red-600 border-4 border-gray-950 text-white hover:bg-red-500 rounded-xl transition-all shadow-neo active:translate-y-1 active:shadow-none"
          >
            <X size={24} strokeWidth={3} />
          </button>
        </div>

        {/* BARRA DE PESQUISA */}
        <div className="p-5 border-b-4 border-gray-950 bg-gray-800">
          <div className="relative">
            <Search className="absolute left-4 top-3.5 text-gray-500" size={20} strokeWidth={3} />
            <input
              type="text"
              placeholder="PESQUISAR ITEM..."
              className="w-full pl-12 pr-4 py-3.5 bg-gray-950 border-4 border-gray-950 rounded-2xl font-black uppercase tracking-wider text-white focus:outline-none focus:border-[#00E5FF] shadow-inner transition-colors text-sm placeholder-gray-600"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* LISTAGEM DE ITENS */}
        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar bg-gray-900 shadow-inner">
          {loading ? (
            <div className="flex flex-col justify-center items-center h-full gap-4">
              <Loader2 className="animate-spin text-[#00E5FF]" size={48} strokeWidth={3} />
              <span className="text-gray-500 font-black uppercase tracking-widest text-xs">Carregando itens de batalha...</span>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full opacity-50">
              <Package size={48} className="text-gray-600 mb-4" />
              <p className="font-black uppercase tracking-widest text-sm text-gray-500">Nenhum item encontrado.</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-4">
              {filteredItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => onSelect(item)}
                  title={item.effect || item.name}
                  className="bg-gray-800 border-4 border-gray-950 p-3 rounded-2xl flex flex-col items-center justify-center transition-all group shadow-neo hover:-translate-y-1 hover:border-[#00E5FF] active:translate-y-1 active:shadow-none outline-none"
                >
                  <div className="w-14 h-14 bg-gray-950 border-2 border-gray-800 rounded-xl flex items-center justify-center shadow-inner mb-3 group-hover:bg-gray-900 transition-colors p-2">
                    {item.sprite ? (
                      <img referrerPolicy="no-referrer"src={item.sprite} alt={item.name} className="w-full h-full object-contain rendering-pixelated group-hover:scale-110 transition-transform drop-shadow-md" loading="lazy" />
                    ) : (
                      <Package size={24} className="text-gray-600" />
                    )}
                  </div>
                  <span className="text-[9px] font-black uppercase tracking-widest text-white truncate w-full text-center leading-tight">
                    {item.name.replace(/-/g, " ")}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}