"use client";
import { useEffect, useState, useMemo } from "react";
import { useParams } from "next/navigation";
import Header from "../../../components/Header";
import { supabase } from "../../../lib/supabase";
import { Loader2, MapPin, CheckCircle2, Circle, ArrowUpDown, AlertTriangle, Swords, Map, Trophy, ChevronDown, ChevronUp, Skull, Crown, Repeat, X, Star } from "lucide-react";
import {
  fetchPlaythroughRoutes, sortRoutes, fetchCaughtStatusMap, toggleCaught,
  RouteGroup, SortMode
} from "../../../lib/playthrough";

const SORT_LABELS: Record<SortMode, string> = {
  progression: "Ordem de Progressão",
  type: "Por Tipo (Rotas/Cidades)",
  alphabetical: "Ordem Alfabética",
};

// ==========================================
// INTERFACES ATUALIZADAS (Conforme seu Banco)
// ==========================================
interface TrainerPokemon {
  id: string;
  level: number;
  held_item: string | null;
  is_ace: boolean | null;
  ability: { name: string } | null;
  moves: string[]; // Simplificado após o Join da tabela trainer_pokemon_moves
  pokemon: {
    name: string;
    sprite_default: string | null;
    pokemon_type: { type: { name: string; color: string } }[];
  };
}

interface Trainer {
  id: string;
  name: string;
  title: string;
  sprite_url: string | null;
  battle_context: string | null;
  type?: { name: string; color: string } | null;
  team?: TrainerPokemon[];
}

export default function PlaythroughPage() {
  const params = useParams();
  const gameApiName = params.game as string;

  const [activeTab, setActiveTab] = useState<"routes" | "gyms">("routes");
  const [routes, setRoutes] = useState<RouteGroup[]>([]);
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [sortMode, setSortMode] = useState<SortMode>("progression");
  const [caughtMap, setCaughtMap] = useState<Record<number, { slotId: string; caught: boolean }>>({});
  
  const [loading, setLoading] = useState(true);
  const [hasOrganizer, setHasOrganizer] = useState(true);
  const [expandedRoute, setExpandedRoute] = useState<string | null>(null);

  const [defeatedTrainers, setDefeatedTrainers] = useState<Record<string, boolean>>({});
  
  const [selectedTrainer, setSelectedTrainer] = useState<Trainer | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();

      const [routesData, caughtData] = await Promise.all([
        fetchPlaythroughRoutes(gameApiName),
        user ? fetchCaughtStatusMap(user.id, gameApiName) : Promise.resolve({}),
      ]);

      // Busca os Chefes com JOIN para pegar o Time, a Habilidade e os Golpes!
      const { data: trainersData, error: trainersError } = await supabase
        .from("trainers")
        .select(`
          id, 
          name, 
          title, 
          sprite_url, 
          battle_context,
          type:specialty_type_id(name, color),
          games!inner(api_name),
          team:trainer_pokemon(
            id,
            level,
            held_item,
            is_ace,
            ability:ability_id(name),
            pokemon:pokemon_id(
              name,
              sprite_default,
              pokemon_type(type(name, color))
            ),
            trainer_pokemon_moves(
              slot,
              move:move_id(name)
            )
          )
        `)
        .eq("games.api_name", gameApiName)
        .order("order_in_game", { ascending: true });

      if (trainersError) console.error("Erro ao carregar treinadores:", trainersError);

      setRoutes(routesData);
      setCaughtMap(caughtData);
      
      if (trainersData) {
        const formattedTrainers = trainersData.map(t => ({
          ...t,
          type: Array.isArray(t.type) ? t.type[0] : t.type,
          // Processa o time e os golpes
          team: (t.team as any[] | null)
            ?.map(tp => ({
              ...tp,
              ability: Array.isArray(tp.ability) ? tp.ability[0] : tp.ability,
              // Ordena os golpes pelo slot (1 a 4) e extrai apenas o nome
              moves: (tp.trainer_pokemon_moves || [])
                .sort((a: any, b: any) => a.slot - b.slot)
                .map((m: any) => m.move?.name)
                .filter(Boolean)
            }))
            // Ordena o time: "is_ace = true" vai para o final da lista (como nos jogos)
            .sort((a, b) => (a.is_ace === b.is_ace ? 0 : a.is_ace ? 1 : -1))
        })) as Trainer[];
        setTrainers(formattedTrainers);
      }
      
      setHasOrganizer(Object.keys(caughtData).length > 0 || routesData.length === 0);
      setLoading(false);
    };
    load();
  }, [gameApiName]);

  const handleToggle = async (pokemonId: number) => {
    const entry = caughtMap[pokemonId];
    if (!entry) return;

    const newCaught = !entry.caught;
    setCaughtMap((prev) => ({ ...prev, [pokemonId]: { ...prev[pokemonId], caught: newCaught } }));
    await toggleCaught(entry.slotId, newCaught);
  };

  const handleToggleTrainer = (trainerId: string) => {
    setDefeatedTrainers(prev => ({ ...prev, [trainerId]: !prev[trainerId] }));
  };

  const sortedRoutes = sortRoutes(routes, sortMode);

  const progressStats = useMemo(() => {
    const globalUniqueIds = new Set<number>();
    routes.forEach(route => {
      route.encounters.forEach(e => globalUniqueIds.add(e.pokemon_id));
    });
    
    const total = globalUniqueIds.size;
    let caught = 0;
    
    globalUniqueIds.forEach(id => {
      if (caughtMap[id]?.caught) caught++;
    });
    
    return { total, caught, percent: total > 0 ? Math.round((caught / total) * 100) : 0 };
  }, [routes, caughtMap]);

  const groupedTrainers = useMemo(() => {
    const groups = [
      { key: "gyms", label: "Líderes de Ginásio", icon: Trophy, color: "text-yellow-400", items: [] as Trainer[] },
      { key: "evil", label: "Equipe Vilã / Rivais", icon: Skull, color: "text-poke-red", items: [] as Trainer[] },
      { key: "league", label: "Elite 4 & Campeão", icon: Crown, color: "text-purple-400", items: [] as Trainer[] },
      { key: "rematch", label: "Revanches (Post-Game)", icon: Repeat, color: "text-[#00E5FF]", items: [] as Trainer[] },
      { key: "others", label: "Outros Desafios", icon: Swords, color: "text-gray-400", items: [] as Trainer[] },
    ];

    trainers.forEach((t) => {
      const c = (t.title || "").toLowerCase();
      const ctx = (t.battle_context || "").toLowerCase();
      
      if (c.includes("rematch") || ctx.includes("rematch") || ctx.includes("post") || ctx.includes("revanche")) {
        groups.find(g => g.key === "rematch")!.items.push(t);
      } else if (c.includes("gym") || c.includes("leader") || c.includes("líder")) {
        groups.find(g => g.key === "gyms")!.items.push(t);
      } else if (c.includes("elite") || c.includes("champion") || c.includes("campeão") || c.includes("kahuna")) {
        groups.find(g => g.key === "league")!.items.push(t);
      } else if (c.includes("rocket") || c.includes("magma") || c.includes("aqua") || c.includes("galactic") || c.includes("plasma") || c.includes("flare") || c.includes("skull") || c.includes("yell") || c.includes("star") || c.includes("boss") || c.includes("admin") || c.includes("rival")) {
        groups.find(g => g.key === "evil")!.items.push(t);
      } else {
        groups.find(g => g.key === "others")!.items.push(t);
      }
    });

    return groups.filter(g => g.items.length > 0);
  }, [trainers]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-[#00E5FF] animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white pb-10 font-sans relative">
      <Header />
      
      <main className="max-w-4xl mx-auto px-4 py-8">
        
        {/* HEADER NEO-BRUTALISTA */}
        <div className="bg-gray-800 border-4 border-gray-950 p-6 rounded-3xl shadow-neo mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-widest text-white flex items-center gap-3">
              <Map className="text-[#00E5FF]" size={32} /> Playthrough
            </h1>
            <p className="text-gray-400 font-bold text-xs uppercase mt-1">
              {gameApiName.replace(/-/g, " ")}
            </p>
          </div>

          {activeTab === "routes" && (
            <div className="w-full md:w-64 bg-gray-950 border-4 border-gray-950 p-3 rounded-2xl shadow-inner animate-fade-in">
              <div className="flex justify-between items-end mb-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Progresso Geral</span>
                <span className="text-xs font-black text-emerald-400">{progressStats.caught} / {progressStats.total}</span>
              </div>
              <div className="w-full bg-gray-800 h-3 border border-gray-900 rounded-md overflow-hidden">
                <div style={{ width: `${progressStats.percent}%` }} className="bg-emerald-400 h-full transition-all duration-500" />
              </div>
            </div>
          )}
        </div>

        {!hasOrganizer && (
          <div className="flex items-center gap-3 bg-yellow-950/40 border-2 border-poke-yellow rounded-xl px-4 py-3 text-[11px] font-black uppercase tracking-wide text-poke-yellow mb-6">
            <AlertTriangle size={18} className="shrink-0" />
            Você não tem uma organização "por jogo" criada pra esse jogo na Home Organizer — os checkboxes não vão sincronizar até você criar uma.
          </div>
        )}

        {/* ABAS */}
        <div className="flex flex-wrap gap-3 mb-8 bg-gray-950 p-3 rounded-2xl border-4 border-gray-950 shadow-inner">
          <button
            onClick={() => setActiveTab("routes")}
            className={`flex items-center gap-2 px-5 py-3 rounded-xl border-4 font-black uppercase tracking-widest text-xs transition-all flex-1 justify-center min-w-[150px]
              ${activeTab === "routes" ? "bg-[#00E5FF] border-gray-950 text-gray-950 shadow-neo active:translate-y-1 active:shadow-none" : "bg-gray-800 border-gray-900 text-gray-500 hover:text-white"}`}
          >
            <MapPin size={18} /> Exploração
          </button>
          
          <button
            onClick={() => setActiveTab("gyms")}
            className={`flex items-center gap-2 px-5 py-3 rounded-xl border-4 font-black uppercase tracking-widest text-xs transition-all flex-1 justify-center min-w-[150px]
              ${activeTab === "gyms" ? "bg-[#FF0055] border-gray-950 text-white shadow-neo active:translate-y-1 active:shadow-none" : "bg-gray-800 border-gray-900 text-gray-500 hover:text-white"}`}
          >
            <Swords size={18} /> Desafios & Chefes
          </button>
        </div>

        {/* ========================================= */}
        {/* ABA: EXPLORAÇÃO (ROTAS) */}
        {/* ========================================= */}
        {activeTab === "routes" && (
          <div className="animate-fade-in">
            <div className="flex justify-end mb-4">
              <div className="relative">
                <select
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as SortMode)}
                  className="pl-9 pr-4 py-2.5 bg-gray-950 border-2 border-gray-700 rounded-xl text-white font-black uppercase text-[10px] tracking-wider outline-none appearance-none cursor-pointer"
                >
                  {Object.entries(SORT_LABELS).map(([mode, label]) => (
                    <option key={mode} value={mode}>{label}</option>
                  ))}
                </select>
                <ArrowUpDown size={14} className="absolute left-3 top-3 text-gray-500 pointer-events-none" />
              </div>
            </div>

            {sortedRoutes.length === 0 ? (
              <div className="text-center py-16 bg-gray-800 border-4 border-gray-950 border-dashed rounded-3xl">
                <MapPin className="w-14 h-14 text-gray-600 mx-auto mb-4" />
                <p className="text-gray-400 font-black uppercase tracking-widest">Nenhuma rota sincronizada ainda pra esse jogo.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {sortedRoutes.map((route) => {
                  const isOpen = expandedRoute === route.location_name;
                  
                  const uniquePokemon = route.encounters.filter((enc, index, self) =>
                    index === self.findIndex((t) => t.pokemon_id === enc.pokemon_id)
                  );

                  const caughtCount = uniquePokemon.filter((e) => caughtMap[e.pokemon_id]?.caught).length;
                  const isCompleted = caughtCount === uniquePokemon.length && uniquePokemon.length > 0;

                  return (
                    <div key={route.location_name} className={`bg-gray-800 border-4 ${isCompleted ? 'border-emerald-500/50' : 'border-gray-950'} rounded-2xl shadow-neo overflow-hidden transition-colors duration-300`}>
                      <button
                        onClick={() => setExpandedRoute(isOpen ? null : route.location_name)}
                        className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-700/50 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <MapPin size={18} className={isCompleted ? "text-emerald-400" : "text-[#00E5FF]"} />
                          <div className="flex flex-col items-start gap-1">
                            <div className="flex items-center gap-2 flex-wrap text-left">
                              <span className={`font-black uppercase tracking-wide text-sm sm:text-base ${isCompleted ? "text-emerald-400" : "text-white"}`}>
                                {route.location_display_name}
                              </span>
                              {isCompleted && (
                                <span className="text-[9px] font-black uppercase tracking-widest bg-emerald-400 text-gray-950 px-2 py-0.5 rounded border-2 border-emerald-600 shadow-sm animate-fade-in">
                                  Finalizada
                                </span>
                              )}
                            </div>
                            <span className="hidden sm:inline-block text-[9px] font-bold uppercase text-gray-500 bg-gray-950 border border-gray-800 px-2 py-0.5 rounded mt-0.5">
                              {route.location_type}
                            </span>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-3">
                          <span className={`text-[10px] font-black ${isCompleted ? 'text-emerald-400' : 'text-gray-400'}`}>
                            {caughtCount}/{uniquePokemon.length}
                          </span>
                          {isOpen ? <ChevronUp size={20} className="text-gray-500" /> : <ChevronDown size={20} className="text-gray-500" />}
                        </div>
                      </button>

                      {isOpen && (
                        <div className="border-t-4 border-gray-950 divide-y-2 divide-gray-900 bg-gray-900">
                          {uniquePokemon.map((enc) => {
                            const caught = caughtMap[enc.pokemon_id]?.caught ?? false;
                            const hasSlot = !!caughtMap[enc.pokemon_id];
                            const encounterData = enc as any; 

                            return (
                              <button
                                key={enc.pokemon_id}
                                onClick={() => handleToggle(enc.pokemon_id)}
                                disabled={!hasSlot}
                                className={`w-full flex items-center gap-3 px-5 py-3 transition-colors text-left ${
                                  hasSlot ? "hover:bg-gray-800/80 cursor-pointer" : "opacity-50 cursor-not-allowed"
                                }`}
                              >
                                {caught ? (
                                  <CheckCircle2 size={20} className="text-emerald-400 shrink-0" strokeWidth={3} />
                                ) : (
                                  <Circle size={20} className="text-gray-600 shrink-0" strokeWidth={2.5} />
                                )}
                                <div className="w-10 h-10 bg-gray-950 rounded-xl border border-gray-800 flex items-center justify-center shrink-0 shadow-inner">
                                  <img src={enc.sprite_default} alt={enc.name} className={`w-8 h-8 object-contain rendering-pixelated ${!caught && 'grayscale opacity-70'}`} />
                                </div>
                                <div className="flex flex-col flex-1 min-w-0">
                                  <span className="text-xs font-black uppercase text-white truncate">{enc.name.replace(/-/g, " ")}</span>
                                  
                                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                                    <span className="text-[8px] text-gray-400 font-bold uppercase tracking-widest bg-gray-950 px-1.5 py-0.5 rounded border border-gray-800 truncate">
                                      {enc.method.replace(/-/g, " ")}
                                    </span>
                                    {enc.min_level && (
                                      <span className="text-[8px] font-pixel text-gray-400 bg-gray-950 border border-gray-800 px-1.5 py-0.5 rounded">
                                        Lv. {enc.min_level}{enc.max_level && enc.max_level !== enc.min_level ? `-${enc.max_level}` : ""}
                                      </span>
                                    )}
                                    {encounterData.chance && (
                                      <span className="text-[8px] font-black uppercase tracking-widest text-[#00E5FF] bg-[#00E5FF]/10 border border-[#00E5FF]/30 px-1.5 py-0.5 rounded">
                                        {encounterData.chance}% Chance
                                      </span>
                                    )}
                                    {(encounterData.capture_rate || encounterData.catch_rate) && (
                                      <span className="text-[8px] font-black uppercase tracking-widest text-poke-red bg-poke-red/10 border border-poke-red/30 px-1.5 py-0.5 rounded">
                                        Taxa de Captura: {encounterData.capture_rate || encounterData.catch_rate}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ========================================= */}
        {/* ABA: DESAFIOS E CHEFES */}
        {/* ========================================= */}
        {activeTab === "gyms" && (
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
                        <h2 className="text-xl font-black uppercase tracking-widest text-white">
                          {group.label}
                        </h2>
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
                                onClick={(e) => { e.stopPropagation(); handleToggleTrainer(trainer.id); }}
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
                                    <img src={trainer.sprite_url} alt={trainer.name} className={`h-full object-cover rendering-pixelated transition-all ${isDefeated ? 'scale-110 drop-shadow-[0_0_10px_rgba(52,211,153,0.8)]' : 'opacity-90'}`} />
                                  ) : (
                                    <Swords size={32} className="text-gray-700" />
                                  )}
                                </div>
                                
                                <span className={`text-[10px] font-black uppercase tracking-widest mb-1 ${isDefeated ? 'text-emerald-500' : 'text-gray-400'}`}>
                                  {trainer.title}
                                </span>
                                <h3 className={`text-xl font-black uppercase tracking-widest mb-3 ${isDefeated ? 'text-white' : 'text-gray-200'}`}>
                                  {trainer.name}
                                </h3>
                                
                                <div className={`border-2 px-4 py-1.5 rounded-xl shadow-inner inline-flex items-center gap-2 ${isDefeated ? 'bg-emerald-950 border-emerald-900' : 'bg-gray-950 border-gray-900'}`}>
                                  <span 
                                    className="w-2.5 h-2.5 rounded-full" 
                                    style={{ backgroundColor: isDefeated ? '#34D399' : (trainer.type?.color || '#00E5FF') }}
                                  ></span>
                                  <span className={`text-[9px] font-black uppercase tracking-widest ${isDefeated ? 'text-emerald-400' : 'text-gray-300'}`}>
                                    {trainer.type?.name || "Multi"} Type Specialist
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
          </div>
        )}
      </main>

      {/* ========================================= */}
      {/* MODAL: TIME DO TREINADOR */}
      {/* ========================================= */}
      {selectedTrainer && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-gray-950/80 backdrop-blur-sm" onClick={() => setSelectedTrainer(null)}></div>
          
          <div className="relative w-full max-w-2xl bg-gray-900 border-4 border-gray-950 rounded-3xl p-6 shadow-neo animate-slide-down flex flex-col max-h-[90vh]">
            
            <div className="flex justify-between items-start mb-6 border-b-4 border-gray-950 pb-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-gray-800 border-2 border-gray-950 rounded-full overflow-hidden shadow-inner flex items-center justify-center">
                  {selectedTrainer.sprite_url ? (
                    <img src={selectedTrainer.sprite_url} alt={selectedTrainer.name} className="h-full object-cover rendering-pixelated" />
                  ) : <Swords size={24} className="text-gray-600" />}
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 block">Time de {selectedTrainer.title}</span>
                  <h2 className="text-2xl font-black uppercase tracking-widest text-white">{selectedTrainer.name}</h2>
                </div>
              </div>
              <button onClick={() => setSelectedTrainer(null)} className="p-2 bg-gray-800 border-2 border-gray-950 rounded-xl text-gray-400 hover:text-white active:scale-95 transition-all">
                <X size={20} strokeWidth={3} />
              </button>
            </div>

            <div className="overflow-y-auto custom-scrollbar pr-2 pb-2">
              {!selectedTrainer.team || selectedTrainer.team.length === 0 ? (
                <div className="text-center py-10">
                  <Swords className="w-12 h-12 text-gray-700 mx-auto mb-3 opacity-50" />
                  <p className="text-gray-500 font-black uppercase tracking-widest text-xs">O time deste treinador ainda não foi catalogado.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {selectedTrainer.team.map((tp, idx) => (
                    <div key={idx} className={`bg-gray-800 border-4 rounded-2xl p-4 flex flex-col md:flex-row items-center gap-4 shadow-inner relative transition-colors ${tp.is_ace ? 'border-poke-red' : 'border-gray-950'}`}>
                      
                      {/* Selo ACE */}
                      {tp.is_ace && (
                        <div className="absolute -top-3 -right-2 bg-poke-red border-2 border-gray-950 rounded-lg px-2 py-0.5 flex items-center gap-1 shadow-neo z-10 rotate-3">
                          <Star size={10} className="text-white fill-white" />
                          <span className="text-[9px] font-black uppercase tracking-widest text-white">Ace</span>
                        </div>
                      )}

                      {/* Avatar e Nível */}
                      <div className="w-20 h-20 bg-gray-900 border-2 border-gray-950 rounded-xl flex items-center justify-center relative shrink-0">
                        <span className="absolute -top-2 -left-2 bg-gray-950 text-white text-[10px] font-pixel px-2 py-1 rounded-lg border border-gray-700 z-10 shadow-md">
                          Lv.{tp.level}
                        </span>
                        {tp.pokemon.sprite_default ? (
                          <img src={tp.pokemon.sprite_default} alt={tp.pokemon.name} className="w-16 h-16 object-contain rendering-pixelated" />
                        ) : <span className="text-gray-700 font-black">?</span>}
                      </div>
                      
                      {/* Info Base */}
                      <div className="flex-1 text-center md:text-left w-full">
                        <h4 className="font-black uppercase tracking-widest text-white">{tp.pokemon.name.replace(/-/g, ' ')}</h4>
                        
                        <div className="flex flex-wrap gap-2 justify-center md:justify-start mt-1.5">
                          {tp.pokemon.pokemon_type?.map((pt, i) => (
                            <span key={i} className="text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded border border-gray-800" style={{ backgroundColor: `${pt.type.color}20`, color: pt.type.color }}>
                              {pt.type.name}
                            </span>
                          ))}
                        </div>
                        
                        <div className="text-[9px] font-bold text-gray-400 mt-2 flex flex-col sm:flex-row gap-2 sm:gap-4 uppercase">
                          {tp.ability?.name && <span>Hab: <span className="text-gray-200">{tp.ability.name.replace(/-/g, ' ')}</span></span>}
                          {tp.held_item && <span>Item: <span className="text-yellow-400">{tp.held_item.replace(/-/g, ' ')}</span></span>}
                        </div>
                      </div>

                      {/* Golpes (Grid 2x2) */}
                      {tp.moves && tp.moves.length > 0 && (
                        <div className="w-full md:w-1/3 grid grid-cols-2 gap-1.5 shrink-0 mt-3 md:mt-0">
                          {tp.moves.map((move, i) => (
                            <div key={i} className="bg-gray-950 text-gray-300 text-[9px] font-black uppercase text-center py-2 px-1 rounded-lg border border-gray-800 truncate shadow-inner" title={move}>
                              {move.replace(/-/g, ' ')}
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
      )}
    </div>
  );
}