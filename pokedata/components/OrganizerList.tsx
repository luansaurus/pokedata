"use client";
import { Plus, Trash2, ChevronRight, Loader2, Database } from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import { useUser } from "../contexts/UserContext";
import { listOrganizerSettings, deleteOrganizerSetting } from "../lib/homeOrganizer";
import ConfirmModal from "./ConfirmModal";
import { supabase } from "../lib/supabase";

const NATIONAL_DEX_LOGO = "https://archives.bulbagarden.net/media/upload/c/cc/HOME_HOME_icon.png";

interface Props {
  onSelect: (settingsId: string) => void;
  onCreateNew: () => void;
}

export default function OrganizerList({ onSelect, onCreateNew }: Props) {
  const { profile } = useUser();
  const [settings, setSettings] = useState<any[]>([]);
  const [gameLogos, setGameLogos] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [pendingDelete, setPendingDelete] = useState<{ id: string; label: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Busca rápida das logos direto da tabela games para não precisarmos alterar a lib
  useEffect(() => {
    const fetchLogos = async () => {
      const { data } = await supabase.from("games").select("id, logo").not("logo", "is", null);
      if (data) {
        const logosMap = data.reduce((acc, game) => {
          acc[game.id] = game.logo;
          return acc;
        }, {} as Record<number, string>);
        setGameLogos(logosMap);
      }
    };
    fetchLogos();
  }, []);

  const refresh = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    const data = await listOrganizerSettings(profile.id);
    setSettings(data);
    setLoading(false);
  }, [profile]);

  useEffect(() => { refresh(); }, [refresh]);

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    await deleteOrganizerSetting(pendingDelete.id);
    setPendingDelete(null);
    setDeleting(false);
    await refresh();
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20">
        <Loader2 size={40} className="animate-spin text-[#00E5FF]" />
        <span className="font-black uppercase tracking-widest text-gray-500 text-xs">Carregando caixas...</span>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      
      {/* HEADER DA LISTA */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-gray-800 border-4 border-gray-950 p-6 rounded-3xl shadow-neo">
        <div>
            <h1 className="text-2xl font-black uppercase text-white tracking-widest flex items-center gap-3">
                <Database className="text-[#00E5FF]" size={28} /> Minhas Caixas
            </h1>
            <p className="text-gray-400 font-bold text-xs uppercase tracking-widest mt-1">Gerencie suas caixas e progressos.</p>
        </div>
        <button
          onClick={onCreateNew}
          className="bg-[#00E5FF] border-4 border-gray-950 px-6 py-3 rounded-2xl shadow-neo hover:bg-cyan-400 active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2"
        >
          <Plus size={20} className="text-gray-950" strokeWidth={3} />
          <span className="font-black uppercase tracking-widest text-gray-950 text-xs">Criar Nova</span>
        </button>
      </div>

      {/* ESTADO VAZIO */}
      {settings.length === 0 && (
        <div className="text-center py-20 bg-gray-800 border-4 border-dashed border-gray-700 rounded-3xl shadow-neo flex flex-col items-center justify-center gap-4">
            <Database size={48} className="text-gray-600 opacity-50" />
            <h2 className="text-lg font-black uppercase tracking-widest text-gray-500">Nenhuma caixa de organização criada.</h2>
        </div>
      )}

      {/* LISTA DE ORGANIZAÇÕES */}
      <div className="grid grid-cols-1 gap-4">
        {settings.map((s) => {
          // Lógica do Logo: Se for National Dex, usa a logo do HOME. Senão, procura a logo do jogo correspondente.
          const logoUrl = s.organization_type === "national" 
            ? NATIONAL_DEX_LOGO 
            : (s.game_id ? gameLogos[s.game_id] : null);

          return (
            <div
            key={s.id}
            className="flex flex-col sm:flex-row sm:items-center justify-between bg-gray-800 border-4 border-gray-950 rounded-3xl p-5 shadow-neo transition-transform hover:-translate-y-1 hover:border-[#00E5FF] group gap-4"
            >
            <button onClick={() => onSelect(s.id)} className="flex-1 text-left flex items-start gap-4">
                
                {/* ÍCONE DINÂMICO: LOGO DO HOME, LOGO DO JOGO OU DATABASE */}
                <div className="w-12 h-12 bg-gray-950 border-2 border-gray-800 rounded-xl flex items-center justify-center shrink-0 shadow-inner group-hover:border-[#00E5FF] transition-colors p-1.5 relative overflow-hidden">
                    {logoUrl ? (
                        <img src={logoUrl} alt="Logo" className="w-full h-full object-contain rendering-pixelated drop-shadow-md group-hover:scale-110 transition-transform" />
                    ) : (
                        <Database size={24} className="text-[#00E5FF]" />
                    )}
                </div>

                <div className="flex flex-col justify-center h-12">
                    <p className="font-black text-white text-lg uppercase tracking-wide truncate">{s.label ?? "Caixa de organização"}</p>
                    <div className="flex flex-wrap gap-2 mt-1">
                        <span className="text-[9px] font-black uppercase tracking-widest bg-gray-950 text-emerald-400 px-2 py-0.5 rounded border border-gray-800">
                            {s.organization_type === "national" ? "Pokédex Nacional" : "Por Jogo"}
                        </span>
                        {s.include_shiny && <span className="text-[9px] font-black uppercase tracking-widest bg-yellow-900/30 text-yellow-400 px-2 py-0.5 rounded border border-yellow-900/50">Shiny</span>}
                        {s.include_forms && <span className="text-[9px] font-black uppercase tracking-widest bg-purple-900/30 text-purple-400 px-2 py-0.5 rounded border border-purple-900/50">Formas</span>}
                        {s.include_gender && <span className="text-[9px] font-black uppercase tracking-widest bg-pink-900/30 text-pink-400 px-2 py-0.5 rounded border border-pink-900/50">Fêmeas</span>}
                    </div>
                </div>
            </button>
            
            <div className="flex items-center gap-3 sm:ml-4 border-t-2 border-gray-800 pt-4 sm:border-0 sm:pt-0 w-full sm:w-auto justify-end">
                <button onClick={() => onSelect(s.id)} className="p-3 bg-gray-950 border-2 border-gray-800 rounded-xl text-gray-400 hover:text-[#00E5FF] hover:border-[#00E5FF] transition-all shadow-inner group-hover:bg-gray-900">
                    <ChevronRight size={20} strokeWidth={3} />
                </button>
                <button
                onClick={() => setPendingDelete({ id: s.id, label: s.label ?? "Caixa de Organização" })}
                className="p-3 bg-red-600 border-2 border-gray-950 rounded-xl text-white hover:bg-red-500 shadow-neo active:translate-y-1 active:shadow-none transition-all"
                >
                    <Trash2 size={20} />
                </button>
            </div>
            </div>
          );
        })}
      </div>

      <ConfirmModal
        open={!!pendingDelete}
        message={`Excluir a caixa de organização "${pendingDelete?.label}"? Isso apaga todas as boxes e o progresso associado a ela.`}
        confirmLabel={deleting ? "Excluindo..." : "Excluir"}
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}