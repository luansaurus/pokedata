"use client";
import { Plus, Trash2, ChevronRight, Loader2, Database, Sparkles } from "lucide-react";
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
  
  // Novo estado para guardar o progresso numérico de cada configuração (Normal vs Shiny)
  const [progressMap, setProgressMap] = useState<Record<string, { caughtNormal: number; totalNormal: number; caughtShiny: number; totalShiny: number }>>({});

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

    if (data && data.length > 0) {
      const progAcc: Record<string, { caughtNormal: number; totalNormal: number; caughtShiny: number; totalShiny: number }> = {};
      
      for (const s of data) {
        const { data: boxesData } = await supabase
          .from("user_boxes")
          .select(`id, is_shiny, user_box_slots(is_caught, pokemon_id)`)
          .eq("organizer_setting_id", s.id);

        let totalNormal = 0;
        let caughtNormal = 0;
        let totalShiny = 0;
        let caughtShiny = 0;

        boxesData?.forEach((box: any) => {
          const slots = box.user_box_slots || [];
          const validSlots = slots.filter((sl: any) => sl.pokemon_id != null);
          
          if (box.is_shiny) {
            totalShiny += validSlots.length;
            caughtShiny += validSlots.filter((sl: any) => sl.is_caught).length;
          } else {
            totalNormal += validSlots.length;
            caughtNormal += validSlots.filter((sl: any) => sl.is_caught).length;
          }
        });

        progAcc[s.id] = { caughtNormal, totalNormal, caughtShiny, totalShiny };
      }
      setProgressMap(progAcc);
    }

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
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      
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

      {settings.length === 0 && (
        <div className="text-center py-20 bg-gray-800 border-4 border-dashed border-gray-700 rounded-3xl shadow-neo flex flex-col items-center justify-center gap-4">
          <Database size={48} className="text-gray-600 opacity-50" />
          <h2 className="text-lg font-black uppercase tracking-widest text-gray-500">Nenhuma caixa de organização criada.</h2>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4">
        {settings.map((s) => {
          const logoUrl = s.organization_type === "national" ? NATIONAL_DEX_LOGO : (s.game_id ? gameLogos[s.game_id] : null);
          const prog = progressMap[s.id] || { caughtNormal: 0, totalNormal: 0, caughtShiny: 0, totalShiny: 0 };

          // Porcentagens calculadas
          const pctNormal = prog.totalNormal > 0 ? Math.round((prog.caughtNormal / prog.totalNormal) * 100) : 0;
          const pctShiny = prog.totalShiny > 0 ? Math.round((prog.caughtShiny / prog.totalShiny) * 100) : 0;

          return (
            <div
              key={s.id}
              className="flex flex-col md:flex-row md:items-center justify-between bg-gray-800 border-4 border-gray-950 rounded-3xl p-5 shadow-neo transition-transform hover:-translate-y-1 hover:border-[#00E5FF] group gap-4"
            >
              <button onClick={() => onSelect(s.id)} className="flex-1 text-left flex items-start gap-4 min-w-0">
                <div className="w-14 h-14 bg-gray-950 border-2 border-gray-800 rounded-xl flex items-center justify-center shrink-0 shadow-inner group-hover:border-[#00E5FF] transition-colors p-2 relative overflow-hidden">
                  {logoUrl ? (
                    <img referrerPolicy="no-referrer"src={logoUrl} alt="Logo" className="w-full h-full object-contain rendering-pixelated drop-shadow-md group-hover:scale-110 transition-transform" />
                  ) : (
                    <Database size={24} className="text-[#00E5FF]" />
                  )}
                </div>

                <div className="flex flex-col justify-center min-w-0 flex-1 h-14">
                  <p className="font-black text-white text-lg uppercase tracking-wide truncate">{s.label ?? "Caixa de organização"}</p>
                  <div className="flex flex-wrap gap-2 mt-1">
                    <span className="text-[9px] font-black uppercase tracking-widest bg-gray-950 text-emerald-400 px-2 py-0.5 rounded border border-gray-800">
                      {s.organization_type === "national" ? "Pokédex Nacional" : "Por Jogo"}
                    </span>
                    {s.include_shiny && <span className="text-[9px] font-black uppercase tracking-widest bg-yellow-900/30 text-yellow-400 px-2 py-0.5 rounded border border-yellow-900/50 flex items-center gap-1"><Sparkles size={10} strokeWidth={3} /> Shiny</span>}
                  </div>
                </div>
              </button>
              {/* BARRAS DE CONCLUSÃO SEPARADAS E BOTÕES */}
              <div className="flex flex-col md:flex-row items-stretch md:items-center gap-4 border-t-2 border-gray-700 pt-4 md:border-0 md:pt-0 w-full md:w-auto">
                
                <div className="flex flex-col gap-1.5 w-full md:w-auto">
                  {/* BARRA NORMAL (Só aparece se a caixa possuir Pokémon normais) */}
                  {prog.totalNormal > 0 && (
                    <div className="bg-gray-950 border-2 border-gray-950 p-1.5 rounded-xl flex items-center gap-2 shadow-inner min-w-[210px] justify-between">
                      <span className="text-[8px] font-black text-emerald-400 bg-gray-900 px-1.5 py-0.5 rounded border border-gray-800 uppercase tracking-widest">Reg</span>
                      <span className="text-[10px] font-black text-gray-300 uppercase tracking-widest whitespace-nowrap">
                        {prog.caughtNormal}/{prog.totalNormal}
                      </span>
                      <div className="w-16 bg-gray-800 h-2.5 border border-gray-900 rounded overflow-hidden">
                        <div style={{ width: `${pctNormal}%` }} className="bg-emerald-400 h-full transition-all" />
                      </div>
                      <span className="text-[9px] font-black text-white w-6 text-right">{pctNormal}%</span>
                    </div>
                  )}

                  {/* BARRA SHINY (Se ativado na config e existirem shinies) */}
                  {s.include_shiny && prog.totalShiny > 0 && (
                    <div className="bg-gray-950 border-2 border-gray-950 p-1.5 rounded-xl flex items-center gap-2 shadow-inner min-w-[210px] justify-between border-dashed border-yellow-600/30">
                      <span className="text-[8px] text-yellow-400 bg-gray-900 px-1.5 py-0.5 rounded border border-gray-800 flex items-center justify-center">
                        <Sparkles size={10} strokeWidth={3} />
                      </span>
                      <span className="text-[10px] font-black text-gray-300 uppercase tracking-widest whitespace-nowrap">
                        {prog.caughtShiny}/{prog.totalShiny}
                      </span>
                      <div className="w-16 bg-gray-800 h-2.5 border border-gray-900 rounded overflow-hidden">
                        <div style={{ width: `${pctShiny}%` }} className="bg-yellow-400 h-full transition-all" />
                      </div>
                      <span className="text-[9px] font-black text-white w-6 text-right">{pctShiny}%</span>
                    </div>
                  )}
                </div>

                {/* BOTÕES DE AÇÃO */}
                <div className="flex items-center justify-end gap-2 shrink-0">
                  <button onClick={() => onSelect(s.id)} className="p-3 bg-gray-950 border-2 border-gray-800 rounded-xl text-gray-400 hover:text-[#00E5FF] hover:border-[#00E5FF] transition-all shadow-inner group-hover:bg-gray-900 h-full">
                    <ChevronRight size={20} strokeWidth={3} />
                  </button>
                  <button
                    onClick={() => setPendingDelete({ id: s.id, label: s.label ?? "Caixa de Organização" })}
                    className="p-3 bg-red-600 border-2 border-gray-950 rounded-xl text-white hover:bg-red-500 shadow-neo active:translate-y-1 active:shadow-none transition-all h-full"
                  >
                    <Trash2 size={20} />
                  </button>
                </div>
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