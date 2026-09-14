"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Header from "../../../components/Header";
import { supabase } from "../../../lib/supabase";
import { Loader2, AlertTriangle, MapPin, Swords, Map, ArrowRightLeft, PlusCircle } from "lucide-react";
import { 
  fetchPlaythroughRoutes, fetchCaughtStatusMap, toggleCaught, 
  fetchItemProgress, toggleItemCollected, RouteGroup, 
  fetchVersionExclusives, VersionExclusive,
  fetchExtraCatchesMap, toggleExtraCatch // <-- NOVAS FUNÇÕES IMPORTADAS
} from "../../../lib/playthrough";

import RoutesTab from "../../../components/playthrough/RoutesTab";
import GymsTab from "../../../components/playthrough/GymsTab";
import ExclusivesTab from "../../../components/playthrough/ExclusivesTab";
import PokemonModal from "../../../components/playthrough/PokemonModal";

export default function PlaythroughPage() {
  const params = useParams();
  const gameApiName = params?.game ? (Array.isArray(params.game) ? params.game[0] : params.game) : "";

  const [activeTab, setActiveTab] = useState<"routes" | "gyms" | "exclusives">("routes");
  const [routes, setRoutes] = useState<RouteGroup[]>([]);
  const [trainers, setTrainers] = useState<any[]>([]);
  const [exclusives, setExclusives] = useState<VersionExclusive[]>([]);
  const [gameId, setGameId] = useState<number | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  // NOVO: Adicionado 'isExtra' opcional no estado do mapa de capturas
  const [caughtMap, setCaughtMap] = useState<Record<number, { slotId: string; caught: boolean; isExtra?: boolean }>>({});
  const [collectedItems, setCollectedItems] = useState<Record<number, boolean>>({});
  const [defeatedTrainers, setDefeatedTrainers] = useState<Record<string, boolean>>({});

  const [loading, setLoading] = useState(true);
  const [hasOrganizer, setHasOrganizer] = useState(true);
  const [isCreatingBox, setIsCreatingBox] = useState(false);
  const [selectedPokemon, setSelectedPokemon] = useState<{id: number, name: string, sprite: string} | null>(null);

  useEffect(() => {
    if (gameApiName) localStorage.setItem("lastPlaythroughGame", gameApiName);
  }, [gameApiName]);

  const loadData = async () => {
    setLoading(true);
    if (!gameApiName) { setLoading(false); return; }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      setUserId(user?.id ?? null);

      const { data: gameRow, error: gameError } = await supabase.from("games").select("id").eq("api_name", gameApiName).maybeSingle();
      if (gameError) console.error("Erro ao buscar jogo:", gameError);
      setGameId(gameRow?.id ?? null);

      // NOVO: Busca os extras e as caixas normais simultaneamente
      const [routesData, caughtData, extraData, itemProgressData, trainersData, exclusivesData] = await Promise.all([
        fetchPlaythroughRoutes(gameApiName),
        user ? fetchCaughtStatusMap(user.id, gameApiName) : Promise.resolve({}),
        user ? fetchExtraCatchesMap(user.id, gameApiName) : Promise.resolve({}), // Busca os extras da nova tabela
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
      
      // Mescla os dados das Caixas (caughtData) com os dados Extracurriculares (extraData)
      setCaughtMap({ ...caughtData, ...extraData });
      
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
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [gameApiName]);

  const handleCreateBoxes = async () => {
    if (!userId || !gameId) return;
    setIsCreatingBox(true);
    
    try {
      let { data: setting } = await supabase.from('user_organizer_settings').select('id').eq('user_id', userId).eq('game_id', gameId).maybeSingle();
      if (!setting) {
        const { data: newSetting, error: setErr } = await supabase.from('user_organizer_settings').insert({
          user_id: userId, organization_type: 'game', game_id: gameId
        }).select().single();
        if (setErr) throw setErr;
        setting = newSetting;
      }

      const { data: gameRow } = await supabase.from("games").select("version_group").eq("id", gameId).single();
      const vgName = gameRow?.version_group || gameApiName;
      const { data: dexRow } = await supabase.from("game_pokedexes").select("id").eq("version_group_name", vgName).maybeSingle();

      const validPokeIds = new Set<number>();

      if (dexRow) {
        const { data: dexPokes } = await supabase.from("game_pokedex_pokemon").select("pokemon_id").eq("pokedex_id", dexRow.id);
        dexPokes?.forEach(p => validPokeIds.add(p.pokemon_id));
      }

      const { data: routePokes } = await supabase.from("game_route_encounters").select("pokemon_id").eq("game_id", gameId);
      routePokes?.forEach(p => validPokeIds.add(p.pokemon_id));

      const pokemonIdsArray = Array.from(validPokeIds).sort((a, b) => a - b);

      if (pokemonIdsArray.length === 0) {
        alert("Nenhum Pokémon indexado para criar caixas.");
        setIsCreatingBox(false);
        return;
      }

      const BOX_SIZE = 30;
      const numBoxes = Math.ceil(pokemonIdsArray.length / BOX_SIZE);

      for (let i = 0; i < numBoxes; i++) {
        const { data: box, error: boxErr } = await supabase.from("user_boxes").insert({
          user_id: userId, organizer_setting_id: setting!.id, name: `Box ${i + 1}`, box_number: i + 1, is_shiny: false, is_gender: false
        }).select().single();

        if (boxErr) throw boxErr;

        const slotsToInsert = [];
        const startIdx = i * BOX_SIZE;
        const endIdx = Math.min(startIdx + BOX_SIZE, pokemonIdsArray.length);

        for (let j = startIdx; j < endIdx; j++) {
          slotsToInsert.push({ box_id: box.id, pokemon_id: pokemonIdsArray[j], position: (j - startIdx) + 1, is_caught: false });
        }

        if (slotsToInsert.length > 0) {
          await supabase.from("user_box_slots").insert(slotsToInsert);
        }
      }
      
      await loadData();
    } catch (error) {
      console.error("Erro ao criar organização:", error);
      alert("Houve um erro ao criar as caixas.");
    } finally {
      setIsCreatingBox(false);
    }
  };

  // ==========================================
  // INTELIGÊNCIA DIVIDIDA (Caixas Nativas vs Extras)
  // ==========================================
  const handleTogglePoke = async (pokemonId: number) => {
    try {
      let entry = caughtMap[pokemonId];
      
      // CENÁRIO 1: O Pokémon nunca foi clicado e não tem slot nativo (É um Extra novo)
      if (!entry) {
        if (!userId || !gameApiName) return;

        // Atualiza a tela instantaneamente
        setCaughtMap(prev => ({ ...prev, [pokemonId]: { slotId: "extra", caught: true, isExtra: true } }));

        // Salva na tabela paralela silenciosamente
        await toggleExtraCatch(userId, gameApiName, pokemonId, true);
        return;
      }

      const newCaught = !entry.caught;

      // Atualiza a tela instantaneamente
      setCaughtMap((prev) => ({ ...prev, [pokemonId]: { ...prev[pokemonId], caught: newCaught } }));

      // CENÁRIO 2: O Pokémon já era um Extra (Salva/Deleta na tabela paralela)
      if (entry.isExtra) {
        await toggleExtraCatch(userId!, gameApiName, pokemonId, newCaught);
      } 
      // CENÁRIO 3: O Pokémon tem um Slot Nativo nas Caixas (Salva na tabela user_box_slots)
      else {
        await toggleCaught(entry.slotId, newCaught);
      }

    } catch (err: any) {
      console.error("Erro interno:", err);
      alert("Erro ao salvar captura: " + err.message);
    }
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

  if (loading) return <div className="min-h-screen bg-gray-900 flex items-center justify-center"><Loader2 className="w-12 h-12 text-[#00E5FF] animate-spin" /></div>;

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
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-yellow-950/40 border-2 border-poke-yellow rounded-xl px-5 py-4 mb-6 shadow-inner">
            <div className="flex items-center gap-3">
              <AlertTriangle size={24} className="text-poke-yellow shrink-0" />
              <p className="text-[11px] sm:text-xs font-black uppercase tracking-wide text-poke-yellow leading-tight">
                Você não tem uma organização "por jogo" para esta versão. <br className="hidden sm:block"/>
                <span className="text-yellow-600">Pokémon das rotas não poderão ser salvos nas caixas.</span>
              </p>
            </div>
            
            <button 
              onClick={handleCreateBoxes}
              disabled={isCreatingBox}
              className="w-full sm:w-auto flex items-center justify-center gap-2 bg-poke-yellow text-gray-950 font-black uppercase tracking-widest text-[10px] px-4 py-2.5 rounded-lg border-2 border-yellow-600 shadow-neo hover:-translate-y-0.5 active:translate-y-0 transition-all disabled:opacity-70 disabled:cursor-not-allowed shrink-0"
            >
              {isCreatingBox ? <><Loader2 size={14} className="animate-spin" /> Criando...</> : <><PlusCircle size={14} /> Criar Caixas Agora</>}
            </button>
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