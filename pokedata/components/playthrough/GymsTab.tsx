"use client";
import { useState, useMemo } from "react";
import { Trophy, Skull, Crown, Repeat, Swords, CheckCircle2, Circle } from "lucide-react";
import TrainerTeamModal from "./TrainerTeamModal";

interface Props {
  trainers: any[];
  defeatedTrainers: Record<string, boolean>;
  onToggleTrainer: (trainerId: string) => void;
}

export default function GymsTab({ trainers, defeatedTrainers, onToggleTrainer }: Props) {
  const [selectedTrainer, setSelectedTrainer] = useState<any | null>(null);

  const groupedTrainers = useMemo(() => {
    const groups = [
      { key: "gyms", label: "Líderes de Ginásio", icon: Trophy, color: "text-yellow-400", items: [] as any[] },
      { key: "evil", label: "Equipe Vilã / Rivais", icon: Skull, color: "text-poke-red", items: [] as any[] },
      { key: "league", label: "Elite 4 & Campeão", icon: Crown, color: "text-purple-400", items: [] as any[] },
      { key: "rematch", label: "Revanches (Post-Game)", icon: Repeat, color: "text-[#00E5FF]", items: [] as any[] },
      { key: "others", label: "Outros Desafios", icon: Swords, color: "text-gray-400", items: [] as any[] },
    ];

    const rematchKeywords = /rematch|post.?game|round\s*2|segunda vez|revanche|pokénav|after.*champion/i;
    // O pulo do gato: Silph Co e Hideout mandam o treinador direto pra aba de "Equipe Vilã", mesmo que o title seja "Gym Leader"
    const evilKeywords = /rocket|magma|aqua|galactic|plasma|flare|skull|yell|star|boss|admin|rival|hideout|silph/i;

    trainers.forEach((t) => {
      const title = (t.title || "").toLowerCase();
      const ctx = (t.battle_context || "").toLowerCase();

      if (rematchKeywords.test(title) || rematchKeywords.test(ctx)) {
        groups.find((g) => g.key === "rematch")!.items.push(t);
      } else if (evilKeywords.test(title) || evilKeywords.test(ctx)) {
        groups.find((g) => g.key === "evil")!.items.push(t);
      } else if (title.includes("gym") || title.includes("leader") || title.includes("líder")) {
        groups.find((g) => g.key === "gyms")!.items.push(t);
      } else if (title.includes("elite") || title.includes("champion") || title.includes("campeão") || title.includes("kahuna")) {
        groups.find((g) => g.key === "league")!.items.push(t);
      } else {
        groups.find((g) => g.key === "others")!.items.push(t);
      }
    });

    return groups.filter((g) => g.items.length > 0);
  }, [trainers]);

  return (
    <div className="animate-fade-in">
      {groupedTrainers.length === 0 ? (
        <div className="text-center py-20 bg-gray-800 border-4 border-gray-950 border-dashed rounded-3xl flex flex-col items-center">
          <Trophy className="w-16 h-16 text-gray-600 mb-4 opacity-50" />
          <p className="text-gray-500 font-black uppercase tracking-widest text-sm">Nenhum líder ou chefe cadastrado para este jogo.</p>
        </div>
      ) : (
        <div className="space-y-10">
          {groupedTrainers.map((group) => {
            const GroupIcon = group.icon;
            return (
              <section key={group.key} className="animate-fade-in">
                <div className="flex items-center gap-3 mb-5 border-b-4 border-gray-800 pb-2">
                  <GroupIcon size={24} className={group.color} strokeWidth={2.5} />
                  <h2 className="text-xl font-black uppercase tracking-widest text-white">{group.label}</h2>
                  <span className="bg-gray-950 border border-gray-800 text-gray-500 text-[10px] px-2 py-0.5 rounded font-black">
                    {group.items.length}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {group.items.map((trainer) => {
                    const isDefeated = defeatedTrainers[trainer.id];
                    return (
                      <div
                        key={trainer.id}
                        onClick={() => setSelectedTrainer(trainer)}
                        className={`relative bg-gray-800 border-4 rounded-3xl p-6 shadow-neo transition-all duration-300 cursor-pointer ${
                          isDefeated ? "border-emerald-500 bg-emerald-950/20 hover:-translate-y-1" : "border-gray-950 hover:-translate-y-1 hover:border-gray-600"
                        }`}
                      >
                        <button
                          onClick={(e) => { e.stopPropagation(); onToggleTrainer(trainer.id); }}
                          className={`absolute top-4 right-4 p-1.5 rounded-lg border-2 shadow-inner transition-colors z-10 ${
                            isDefeated ? "bg-emerald-400 border-emerald-600 text-gray-950" : "bg-gray-950 border-gray-800 text-gray-600 hover:text-white"
                          }`}
                        >
                          {isDefeated ? <CheckCircle2 size={20} strokeWidth={3} /> : <Circle size={20} strokeWidth={3} />}
                        </button>

                        <div className="flex flex-col items-center text-center mt-2">
                          <div className={`w-24 h-24 rounded-full border-4 shadow-inner mb-4 flex items-center justify-center overflow-hidden transition-all ${
                            isDefeated ? "border-emerald-500 bg-emerald-900/50" : "border-gray-950 bg-gray-900"
                          }`}>
                            {trainer.sprite_url ? (
                              <img referrerPolicy="no-referrer"src={trainer.sprite_url} alt={trainer.name} className={`h-full object-cover rendering-pixelated transition-all ${isDefeated ? "scale-110 drop-shadow-[0_0_10px_rgba(52,211,153,0.8)]" : "opacity-90"}`} />
                            ) : (
                              <Swords size={32} className="text-gray-700" />
                            )}
                          </div>

                          <span className={`text-[10px] font-black uppercase tracking-widest mb-1 ${isDefeated ? "text-emerald-500" : "text-gray-400"}`}>
                            {trainer.title}
                          </span>
                          <h3 className={`text-xl font-black uppercase tracking-widest mb-3 ${isDefeated ? "text-white" : "text-gray-200"}`}>
                            {trainer.name}
                          </h3>
                          {trainer.battle_context && (
                            <p className="text-[9px] text-gray-500 font-bold uppercase mb-2">{trainer.battle_context}</p>
                          )}

                          <div className={`border-2 px-4 py-1.5 rounded-xl shadow-inner inline-flex items-center gap-2 ${isDefeated ? "bg-emerald-950 border-emerald-900" : "bg-gray-950 border-gray-900"}`}>
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: isDefeated ? "#34D399" : (trainer.type?.color || "#00E5FF") }}></span>
                            <span className={`text-[9px] font-black uppercase tracking-widest ${isDefeated ? "text-emerald-400" : "text-gray-300"}`}>
                              Especialista em {trainer.type?.name || "Variado"}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {selectedTrainer && <TrainerTeamModal trainer={selectedTrainer} onClose={() => setSelectedTrainer(null)} />}
    </div>
  );
}