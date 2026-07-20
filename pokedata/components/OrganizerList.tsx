// no topo, ajustar imports:
import { Plus, Trash2, ChevronRight, Loader2 } from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import { useUser } from "../contexts/UserContext";
import { listOrganizerSettings, deleteOrganizerSetting } from "../lib/homeOrganizer";
import ConfirmModal from "./ConfirmModal";

interface Props {
  onSelect: (settingsId: string) => void;
  onCreateNew: () => void;
}

export default function OrganizerList({ onSelect, onCreateNew }: Props) {
  const { profile } = useUser();
  const [settings, setSettings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingDelete, setPendingDelete] = useState<{ id: string; label: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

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
      <div className="flex items-center justify-center gap-3 text-white p-12">
        <Loader2 size={24} className="animate-spin text-emerald-400" />
        <span className="font-bold uppercase tracking-wide text-sm">Carregando organizações...</span>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="flex justify-between items-center bg-gray-800 border-4 border-gray-950 p-6 rounded-3xl shadow-neo">
        <h1 className="text-2xl font-black uppercase text-white tracking-widest">Minhas Organizações</h1>
        <button
          onClick={onCreateNew}
          className="bg-emerald-500 border-4 border-gray-950 p-3 rounded-xl shadow-neo hover:bg-emerald-400 active:translate-y-1 active:shadow-none transition-all"
        >
          <Plus size={24} className="text-gray-950" strokeWidth={3} />
        </button>
      </div>

      {settings.length === 0 && (
        <div className="text-center text-gray-400 py-12 bg-gray-800 border-4 border-gray-950 rounded-3xl">
          Nenhuma organização criada ainda. Clique no + para começar.
        </div>
      )}

      {settings.map((s) => (
        <div
          key={s.id}
          className="flex items-center justify-between bg-gray-800 border-4 border-gray-950 rounded-2xl p-5 shadow-neo"
        >
          <button onClick={() => onSelect(s.id)} className="flex-1 text-left flex items-center gap-3">
            <div>
              <p className="font-black text-white uppercase tracking-wide">{s.label ?? "Organização"}</p>
              <p className="text-xs text-gray-400 uppercase">
                {s.organization_type === "national" ? "Pokédex Nacional" : "Por Jogo"}
                {s.include_shiny ? " · Shiny" : ""}
                {s.include_forms ? " · Formas" : ""}
                {s.include_gender ? " · Fêmeas" : ""}
              </p>
            </div>
          </button>
          <div className="flex items-center gap-2">
            <button onClick={() => onSelect(s.id)} className="text-gray-500 hover:text-white">
              <ChevronRight size={20} />
            </button>
            <button
              onClick={() => setPendingDelete({ id: s.id, label: s.label ?? "Organização" })}
              className="text-gray-500 hover:text-red-500"
            >
              <Trash2 size={18} />
            </button>
          </div>
        </div>
      ))}

      <ConfirmModal
        open={!!pendingDelete}
        message={`Excluir a organização "${pendingDelete?.label}"? Isso apaga todas as boxes e o progresso dela.`}
        confirmLabel={deleting ? "Excluindo..." : "Excluir"}
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}