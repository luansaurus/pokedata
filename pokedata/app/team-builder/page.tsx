"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Header from "../../components/Header";
import { supabase } from "../../lib/supabase";
import { Swords, Plus, Trash2, Loader2, Sparkles, LogIn } from "lucide-react";
import TeamEditor from "../../components/team-builder/TeamEditor";
import { TYPE_COLORS } from "../../lib/teamBuilderConstants";

export default function TeamBuilderPage() {
  const router = useRouter();

  const [viewMode, setViewMode] = useState<"dashboard" | "editor">("dashboard");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userTeams, setUserTeams] = useState<any[]>([]);
  const [loadingTeams, setLoadingTeams] = useState(true);
  const [editingTeam, setEditingTeam] = useState<any | null>(null);
  const [teamToDelete, setTeamToDelete] = useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showUnsavedModal, setShowUnsavedModal] = useState(false);
  const [pendingAction, setPendingAction] = useState<string | null>(null);

  const fetchUserTeams = async () => {
    setLoadingTeams(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setIsLoggedIn(false);
      setUserTeams([]);
      setLoadingTeams(false);
      return;
    }

    setIsLoggedIn(true);

    const { data, error } = await supabase
      .from("teams")
      .select(`
        id, name, format, theme_color, description,
        team_pokemon (
          id, level, nature, is_shiny, active_form, ability_id, held_item, created_at,
          ev_hp, ev_atk, ev_def, ev_spa, ev_spd, ev_spe,
          iv_hp, iv_atk, iv_def, iv_spa, iv_spd, iv_spe,
          team_pokemon_moves ( slot, move:move_id ( id, name, effect_short, power, accuracy, pp, damage_class, type ( name, color, icon ) ) ),
          ability:ability_id ( id, name, effect_short ),
          pokemon:pokemon_id (
            id, name, sprite_default, sprite_shiny, has_mega, has_gmax,
            base_hp, base_atk, base_def, base_spa, base_spd, base_spe,
            pokemon_type ( type ( name ) )
          )
        )
      `)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .order("created_at", { foreignTable: "team_pokemon", ascending: true });

    if (error) console.error("Erro ao buscar times:", error);
    else if (data) setUserTeams(data);

    setLoadingTeams(false);
  };

  useEffect(() => {
    if (viewMode === "dashboard") fetchUserTeams();
  }, [viewMode]);

  const confirmDeleteTeam = async () => {
    if (!teamToDelete) return;
    const { error } = await supabase.from("teams").delete().eq("id", teamToDelete);
    if (!error) setUserTeams(userTeams.filter((t) => t.id !== teamToDelete));
    setTeamToDelete(null);
  };

  const processNavigation = (action: string) => {
    if (hasUnsavedChanges && viewMode === "editor") {
      setPendingAction(action);
      setShowUnsavedModal(true);
    } else {
      executeAction(action);
    }
  };

  const executeAction = async (action: string) => {
    if (action === "dashboard") {
      setViewMode("dashboard");
    } else if (action === "logout") {
      await supabase.auth.signOut();
      router.push("/login");
    } else {
      router.push(action);
    }
  };

  const confirmDiscardChanges = () => {
    setHasUnsavedChanges(false);
    setShowUnsavedModal(false);
    if (pendingAction) {
      executeAction(pendingAction);
      setPendingAction(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white pb-10 relative font-sans">
      <Header onNavigate={processNavigation} />

      {teamToDelete && (
        <div className="fixed inset-0 z-50 bg-gray-950/80 flex items-center justify-center p-4 animate-fade-in backdrop-blur-sm">
          <div className="bg-gray-800 border-4 border-gray-950 p-8 rounded-3xl max-w-sm w-full text-center shadow-neo">
            <div className="bg-red-500 border-4 border-gray-950 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
              <Trash2 className="w-10 h-10 text-white" />
            </div>
            <h3 className="text-2xl font-black uppercase tracking-widest text-white mb-2">Excluir Time?</h3>
            <p className="text-gray-400 text-sm mb-8 font-bold">Essa ação não pode ser desfeita.</p>
            <div className="flex gap-3">
              <button
                onClick={() => setTeamToDelete(null)}
                className="flex-1 py-3 bg-gray-700 border-4 border-gray-950 text-white font-black uppercase tracking-wider rounded-xl hover:bg-gray-600 transition-all shadow-neo active:translate-y-1 active:shadow-none"
              >
                Cancelar
              </button>
              <button
                onClick={confirmDeleteTeam}
                className="flex-1 py-3 bg-red-600 border-4 border-gray-950 text-white font-black uppercase tracking-wider rounded-xl hover:bg-red-500 transition-all shadow-neo active:translate-y-1 active:shadow-none"
              >
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}

      {showUnsavedModal && (
        <div className="fixed inset-0 z-[100] bg-gray-950/80 flex items-center justify-center p-4 animate-fade-in backdrop-blur-sm">
          <div className="bg-gray-800 border-4 border-gray-950 p-8 rounded-3xl max-w-sm w-full text-center shadow-neo">
            <div className="bg-yellow-500 border-4 border-gray-950 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
              <Trash2 className="w-10 h-10 text-gray-950" />
            </div>
            <h3 className="text-2xl font-black uppercase tracking-widest text-white mb-2">Atenção!</h3>
            <p className="text-gray-400 text-sm mb-8 font-bold">
              Você tem alterações não salvas no time. Deseja sair e descartá-las?
            </p>
            <div className="flex flex-col gap-3">
              <button
                onClick={() => setShowUnsavedModal(false)}
                className="w-full py-3 bg-blue-600 border-4 border-gray-950 text-white font-black uppercase tracking-wider rounded-xl hover:bg-blue-500 transition-all shadow-neo active:translate-y-1 active:shadow-none"
              >
                Continuar Editando
              </button>
              <button
                onClick={confirmDiscardChanges}
                className="w-full py-3 bg-gray-700 border-4 border-gray-950 text-red-400 font-black uppercase tracking-wider rounded-xl hover:bg-gray-600 transition-all shadow-neo active:translate-y-1 active:shadow-none"
              >
                Sair sem Salvar
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 py-8 animate-fade-in">
        {viewMode === "dashboard" ? (
          <div className="space-y-8">
            <div className="bg-gray-800 border-4 border-gray-950 p-6 rounded-3xl shadow-neo flex flex-col md:flex-row justify-between items-center gap-4">
              <div>
                <h1 className="text-3xl font-black uppercase tracking-widest text-white flex items-center gap-3">
                  <Swords className="text-[#00E5FF]" size={32} /> Meus Times
                </h1>
                <p className="text-gray-400 font-bold text-sm">Gerencie suas estratégias competitivas.</p>
              </div>
              <button
                onClick={() => {
                  setEditingTeam(null);
                  setViewMode("editor");
                }}
                className="bg-blue-600 hover:bg-blue-500 border-4 border-gray-950 text-white px-6 py-3 rounded-xl font-black uppercase tracking-wider transition-all shadow-neo active:translate-y-1 active:shadow-none flex items-center gap-2 w-full md:w-auto justify-center"
              >
                <Plus size={20} /> Criar Novo
              </button>
            </div>

            {loadingTeams ? (
              <div className="flex justify-center py-20">
                <Loader2 className="animate-spin text-[#00E5FF] w-12 h-12" />
              </div>
            ) : userTeams.length === 0 ? (
              <div className="text-center py-16 px-6 bg-gray-800 border-4 border-gray-950 border-dashed rounded-3xl shadow-neo">
                <Swords className="w-16 h-16 text-gray-600 mx-auto mb-4 opacity-50" />
                {isLoggedIn ? (
                  <h2 className="text-xl font-black uppercase tracking-widest text-gray-400">Nenhum time criado.</h2>
                ) : (
                  <div className="max-w-md mx-auto">
                    <h2 className="text-xl font-black uppercase tracking-widest text-white mb-2">
                      Explore o Team Builder
                    </h2>
                    <p className="text-sm text-gray-400 font-bold mb-6">
                      Você pode montar e testar times livremente agora. Crie uma conta gratuita quando quiser salvar suas
                      equipes.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                      <button
                        onClick={() => {
                          setEditingTeam(null);
                          setViewMode("editor");
                        }}
                        className="px-6 py-3 bg-blue-600 hover:bg-blue-500 border-4 border-gray-950 text-white font-black uppercase tracking-wider text-xs rounded-xl shadow-neo active:translate-y-1 active:shadow-none flex items-center justify-center gap-2"
                      >
                        <Plus size={16} /> Montar Time Agora
                      </button>
                      <Link
                        href="/login"
                        className="px-6 py-3 bg-gray-900 hover:bg-gray-700 border-4 border-gray-950 text-[#00E5FF] font-black uppercase tracking-wider text-xs rounded-xl shadow-neo active:translate-y-1 active:shadow-none flex items-center justify-center gap-2"
                      >
                        <LogIn size={16} /> Entrar / Criar Conta
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {userTeams.map((team) => (
                  <div
                    key={team.id}
                    className="bg-gray-800 border-4 rounded-3xl p-5 shadow-neo transition-transform hover:-translate-y-1 cursor-pointer group flex flex-col relative overflow-hidden"
                    style={{ borderColor: TYPE_COLORS[team.theme_color || "normal"] }}
                    onClick={() => {
                      setEditingTeam(team);
                      setViewMode("editor");
                    }}
                  >
                    <div
                      className="absolute inset-0 opacity-10 pointer-events-none"
                      style={{ backgroundColor: TYPE_COLORS[team.theme_color || "normal"] }}
                    />

                    <div className="flex justify-between items-start mb-4 relative z-10">
                      <div>
                        <h3 className="font-black text-xl text-white uppercase tracking-widest max-w-[200px]">
                          {team.name}
                        </h3>
                        <span className="text-[10px] font-black uppercase tracking-widest bg-gray-950 px-2 py-1 rounded-lg text-[#00E5FF] mt-1 inline-block border-2 border-gray-800 shadow-inner">
                          {team.format ? team.format.replace(/-/g, " ") : "Formato Livre"}
                        </span>
                      </div>
                      <button
                        className="text-gray-500 hover:text-white p-2 bg-gray-950 border-2 border-gray-800 hover:bg-red-600 hover:border-gray-950 rounded-xl transition-all shadow-sm active:translate-y-0.5 active:shadow-none"
                        onClick={(e) => {
                          e.stopPropagation();
                          setTeamToDelete(team.id);
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    {team.description && (
                      <p className="text-xs text-gray-400 mb-4 line-clamp-2 font-bold relative z-10 bg-gray-950/40 p-2 rounded-lg border border-gray-800">
                        &quot;{team.description}&quot;
                      </p>
                    )}

                    <div className="bg-gray-950 rounded-2xl p-3 grid grid-cols-6 gap-1.5 h-16 items-center relative z-10 border-4 border-gray-900 shadow-inner mt-auto">
                      {[0, 1, 2, 3, 4, 5].map((i) => {
                        const member = team.team_pokemon[i];
                        return (
                          <div
                            key={i}
                            className="aspect-square bg-gray-800 rounded-lg flex items-center justify-center border-2 border-gray-700 relative overflow-hidden"
                          >
                            {member && (
                              <Sparkles
                                size={10}
                                className={`absolute top-0.5 right-0.5 z-10 ${
                                  member.is_shiny ? "text-poke-yellow" : "text-gray-600 opacity-30"
                                }`}
                                fill={member.is_shiny ? "currentColor" : "none"}
                              />
                            )}
                            {member?.pokemon?.sprite_default ? (
                              <img
                                src={
                                  member.is_shiny
                                    ? member.pokemon.sprite_shiny || member.pokemon.sprite_default
                                    : member.pokemon.sprite_default
                                }
                                alt="Sprite"
                                className="w-full h-full object-contain rendering-pixelated drop-shadow-md"
                              />
                            ) : (
                              <span className="text-gray-600 text-[10px]">+</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <TeamEditor
            variant="page"
            initialTeam={editingTeam}
            onClose={() => setViewMode("dashboard")}
            onSaved={() => fetchUserTeams()}
            onUnsavedChange={setHasUnsavedChanges}
          />
        )}
      </main>
    </div>
  );
}