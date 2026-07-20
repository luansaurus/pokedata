"use client";
import { AlertTriangle } from "lucide-react";

interface Props {
  open: boolean;
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmModal({
  open,
  title = "Atenção!",
  message,
  confirmLabel = "Excluir",
  cancelLabel = "Cancelar",
  onConfirm,
  onCancel,
}: Props) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-gray-950/80 flex items-center justify-center p-4 animate-fade-in backdrop-blur-sm">
      <div className="bg-gray-800 border-4 border-gray-950 p-8 rounded-3xl max-w-sm w-full text-center shadow-neo">
        <div className="bg-yellow-500 border-4 border-gray-950 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
          <AlertTriangle className="w-10 h-10 text-gray-950" />
        </div>
        <h3 className="text-2xl font-black uppercase tracking-widest text-white mb-2">{title}</h3>
        <p className="text-gray-400 text-sm mb-8 font-bold">{message}</p>
        <div className="flex flex-col gap-3">
          <button
            onClick={onCancel}
            className="w-full py-3 bg-blue-600 border-4 border-gray-950 text-white font-black uppercase tracking-wider rounded-xl hover:bg-blue-500 transition-all shadow-neo active:translate-y-1 active:shadow-none"
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            className="w-full py-3 bg-gray-700 border-4 border-gray-950 text-red-400 font-black uppercase tracking-wider rounded-xl hover:bg-gray-600 transition-all shadow-neo active:translate-y-1 active:shadow-none"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}