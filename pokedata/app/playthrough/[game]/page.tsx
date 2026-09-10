"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Header from "../../../components/Header";
import { supabase } from "../../../lib/supabase";
import { Loader2, AlertTriangle, MapPin, Swords, Map, ArrowRightLeft } from "lucide-react";
import { 
  fetchPlaythroughRoutes, fetchCaughtStatusMap, toggleCaught, 
  fetchItemProgress, toggleItemCollected, RouteGroup, 
  fetchVersionExclusives, VersionExclusive 
} from "../../../lib/playthrough";

import RoutesTab from "../../../components/playthrough/RoutesTab";
import GymsTab from "../../../components/playthrough/GymsTab";
import ExclusivesTab from "../../../components/playthrough/ExclusivesTab";
import PokemonModal from "../../../components/playthrough/PokemonModal";

export default function PlaythroughPage() {
  const params = useParams();
  const gameApiName = (params?.game as string) || "";

  const [activeTab, setActiveTab] = useState<"routes" | "gyms" | "exclusives">("routes");
  const [routes, setRoutes] = useState<RouteGroup[]>([]);
  const [trainers, setTrainers] = useState<any[]>([]);
  const [exclusives, setExclusives] = useState<VersionExclusive[]>([]);
  const [gameId, setGameId] = useState<number | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  const [caughtMap, setCaughtMap] = useState<Record<number, { slotId: string; caught: boolean }>>({});
  const [collectedItems, setCollectedItems] = useState<Record<number, boolean>>({});
  const [defeatedTrainers, setDefeatedTrainers] = useState<Record<string, boolean>>({});

  const [loading, setLoading] = useState(true);
  const [hasOrganizer, setHasOrganizer] = useState(true);

  const [selectedPokemon, setSelectedPokemon] = useState<{id: number, name: string, sprite: string} | null>(null);

  useEffect(() => {
    if (!gameApiName) return;

    const load = async () => {
      try {
        setLoading(true);
        const { data: { user } } = await supabase.auth.getUser();
        setUserId(user?.id ?? null);

        const { data: gameRow } = await supabase.from("games").select("id").eq("api_name", gameApiName).maybeSingle();
        setGameId(gameRow?.id ?? null);

        const [routesData, caughtData, itemProgressData, trainersData, exclusivesData] = await Promise.all([
          fetchPlaythroughRoutes(gameApiName),
          user ? fetchCaughtStatusMap(user.id, gameApiName) : Promise.resolve({}),
          user && gameRow ? fetchItemProgress(user.id, gameRow.id) : Promise.resolve({}),
          supabase
            .from("trainers")
            .select(`
              id, name, title, sprite_url, battle_context,
              type:specialty_type_id(name, color),
              games!inner(api_name),
              team:trainer_pokemon(
                id, level, held_item, is_ace,
                ability:ability_id(name),
                pokemon:pokemon_id(name, sprite_default, pokemon_type(type(name, color))),
                trainer_pokemon_moves(slot, move:move_id(name))
              )
            `)
            .eq("games.api_name", gameApiName)
            .order("order_in_game", { ascending: true }),
          fetchVersionExclusives(gameApiName) 
        ]);

        setRoutes(routesData);
        setCaughtMap(caughtData);
        setCollectedItems(itemProgressData);
        setExclusives(exclusivesData);

        if (trainersData.data) {
          const formatted = trainersData.data.map((t: any) => ({
            ...t,
            type: Array.isArray(t.type) ? t.type[0] : t.type,
            team: (t.team as any[] | null)
              ?.map((tp) => ({
                ...tp,
                ability: Array.isArray(tp.ability) ? tp.ability[0] : tp.ability,
                moves: (tp.trainer_pokemon_moves || [])
                  .sort((a: any, b: any) => a.slot - b.slot)
                  .map((m: any) => m.move?.name)
                  .filter(Boolean),
              }))
              .sort((a: any, b: any) => (a.is_ace === b.is_ace ? 0 : a.is_ace ? 1 : -1)),
          }));
          setTrainers(formatted);
        }

        setHasOrganizer(Object.keys(caughtData).length > 0 || routesData.length === 0);
      } catch (error) {
        console.error("Erro fatal ao carregar Playthrough:", error);
      } finally {
        // Agora o loading falso sempre executa, mesmo que o banco de dados falhe
        setLoading(false);
      }
    };
    load();
  }, [gameApiName]);

  const handleTogglePoke = async (pokemonId: number) => {
    const entry = caughtMap[pokemonId];
    if (!entry) return;
    const newCaught = !entry.caught;
    setCaughtMap((prev) => ({ ...prev, [pokemonId]: { ...prev[pokemonId], caught: newCaught } }));
    await toggleCaught(entry.slotId, newCaught);
  };

  const handleToggleItem = async (itemId: number) => {
    if (!userId || !gameId) return;
    const newCollected = !collectedItems[itemId];
    setCollectedItems((prev) => ({ ...prev, [itemId]: newCollected }));
    await toggleItemCollected(userId, gameId, itemId, newCollected);
  };

  const handleToggleTrainer = (trainerId: string) => {
    setDefeatedTrainers((prev) => ({ ...prev, [trainerId]: !prev[trainerId] }));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-[#00E5FF] animate-spin" />
      </div>
    );
  }

  const progressStats = (() => {
    const globalUniqueIds = new Set<number>();
    routes.forEach(route => route.encounters.forEach(e => globalUniqueIds.add(e.pokemon_id)));
    const total = globalUniqueIds.size;
    let caught = 0;
    globalUniqueIds.forEach(id => { if (caughtMap[id]?.caught) caught++; });
    return { total, caught, percent: total > 0 ? Math.round((caught / total) * 100) : 0 };
  })();

  return (
    <div className="min-h-screen bg-gray-900 text-white pb-10 font-sans relative">
      <Header />
      <main className="max-w-4xl mx-auto px-4 py-8">
        
        <div className="bg-gray-800 border-4 border-gray-950 p-6 rounded-3xl shadow-neo mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-widest text-white flex items-center gap-3">
              <Map className="text-[#00E5FF]" size={32} /> Playthrough
            </h1>
            <p className="text-gray-400 font-bold text-xs uppercase mt-1">
              {gameApiName ? gameApiName.replace(/-/g, " ") : "Carregando..."}
            </p>
          </div>

          {(activeTab === "routes" || activeTab === "exclusives") && (
            <div className="w-full md:w-64 bg-gray-950 border-4 border-gray-950 p-3 rounded-2xl shadow-inner animate-fade-in">
              <div className="flex justify-between items-end mb-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Progresso de Rotas</span>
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
            Você não tem uma organização "por jogo" criada pra esse jogo na Home Organizer — as rotas ficarão bloqueadas.
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 mb-8 bg-gray-950 p-3 rounded-2xl border-4 border-gray-950 shadow-inner">
          <button onClick={() => setActiveTab("routes")} className={`flex items-center gap-2 px-5 py-3 rounded-xl border-4 font-black uppercase tracking-widest text-xs transition-all flex-1 justify-center ${activeTab === "routes" ? "bg-[#00E5FF] border-gray-950 text-gray-950 shadow-neo" : "bg-gray-800 border-gray-900 text-gray-500 hover:text-white"}`}>
            <MapPin size={18} /> Exploração
          </button>
          <button onClick={() => setActiveTab("gyms")} className={`flex items-center gap-2 px-5 py-3 rounded-xl border-4 font-black uppercase tracking-widest text-xs transition-all flex-1 justify-center ${activeTab === "gyms" ? "bg-[#FF0055] border-gray-950 text-white shadow-neo" : "bg-gray-800 border-gray-900 text-gray-500 hover:text-white"}`}>
            <Swords size={18} /> Desafios & Chefes
          </button>
          <button onClick={() => setActiveTab("exclusives")} className={`flex items-center gap-2 px-5 py-3 rounded-xl border-4 font-black uppercase tracking-widest text-xs transition-all flex-1 justify-center ${activeTab === "exclusives" ? "bg-orange-400 border-gray-950 text-gray-950 shadow-neo" : "bg-gray-800 border-gray-900 text-gray-500 hover:text-white"}`}>
            <ArrowRightLeft size={18} /> Exclusivos
          </button>
        </div>

        {activeTab === "routes" && (
          <RoutesTab 
            routes={routes} 
            gameApiName={gameApiName} 
            caughtMap={caughtMap} 
            collectedItems={collectedItems}
            onTogglePoke={handleTogglePoke} 
            onToggleItem={handleToggleItem}
            onOpenPokemon={(id: number, name: string, sprite: string) => setSelectedPokemon({id, name, sprite})}
          />
        )}
        
        {activeTab === "gyms" && (
          <GymsTab trainers={trainers} defeatedTrainers={defeatedTrainers} onToggleTrainer={handleToggleTrainer} />
        )}

        {activeTab === "exclusives" && (
          <ExclusivesTab 
            exclusives={exclusives} 
            caughtMap={caughtMap} 
            onTogglePoke={handleTogglePoke}
            onOpenPokemon={(id: number, name: string, sprite: string) => setSelectedPokemon({id, name, sprite})}
          />
        )}
      </main>

      {selectedPokemon && (
        <PokemonModal
          pokemonId={selectedPokemon.id}
          pokemonName={selectedPokemon.name}
          spriteUrl={selectedPokemon.sprite}
          gameApiName={gameApiName}
          onClose={() => setSelectedPokemon(null)}
        />
      )}
    </div>
  );
}