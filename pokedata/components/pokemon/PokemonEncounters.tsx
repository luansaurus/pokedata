"use client";

import { useEffect, useState, useMemo } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Loader2, MapPin, AlertCircle, Gamepad2, Layers, Pickaxe, Footprints, RefreshCcw, ArrowRightLeft, HelpCircle, Plus, Trash2, X, Lock } from "lucide-react";
import { useUser } from "../../contexts/UserContext";
import { supabase } from "../../lib/supabase";

const NO_ENCOUNTER_DATA_GROUPS = new Set([
  "sword-shield",
  "legends-arceus",
  "scarlet-violet",
  "legends-za",
]);

const DLC_KEYWORDS = /kitakami|blueberry|isle.?of.?armor|crown.?tundra|dlc|expansion/i;

interface ManualEncounter {
  id: string;
  location: string;
  method: string | null;
  level_range: string | null;
  notes: string | null;
  source_url: string | null;
  source: "manual" | "bulbapedia_import";
}

interface GameInfo {
  id: number;
  api_name: string;
  title: string;
  console: string;
  generation: number;
  version_group: string;
  logo?: string;
}

interface EncounterDetail {
  place: string;
  method: string;
  level: string;
  chance: string;
}

interface EncounterData {
  places: EncounterDetail[];
  isDlc: boolean;
  title: string;
  console: string;
  isWild: boolean;
  id: number;
  tradeOnly: boolean;
  tradeFrom: string[];
  noApiData: boolean;
}

interface PokemonFormInfo {
  id: number;
  name: string;
  form_name: string | null;
  base_species_id: number | null;
}

// CORREÇÃO: Interface de propriedades adicionada para resolver o erro do TypeScript
interface PokemonEncountersProps {
  pokemonData: any;
  encountersUrl: string;
  dbGames: GameInfo[];
  accentColor?: string;
  onChangePokemon?: (name: string) => void;
  lockedGame?: string | null; // <--- A propriedade que causou o erro agora existe
}

const translateMethod = (methodName: string) => {
  const methods: Record<string, string> = {
    "walk": "Grama Alta / Caverna",
    "surf": "Surfando na Água",
    "old-rod": "Vara Velha",
    "good-rod": "Vara Boa",
    "super-rod": "Vara Super",
    "wanderer": "Visível no Mapa (Wanderer)",
    "gift": "Presente de NPC",
    "squirt-bottle": "Uso de Item",
    "headbutt": "Cabeçada em Árvore",
    "rock-smash": "Quebrando Pedras",
    "dark-grass": "Grama Escura"
  };
  return methods[methodName] || methodName.replace(/-/g, " ");
};

export default function PokemonEncounters({ 
  pokemonData, 
  encountersUrl, 
  dbGames, 
  accentColor, 
  onChangePokemon,
  lockedGame 
}: PokemonEncountersProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const selectedGameParam = searchParams.get("game");
  const { profile } = useUser();
  const profileAny = profile as any;

  const [encounters, setEncounters] = useState<Record<string, EncounterData>>({});
  const [loading, setLoading] = useState(true);
  const [evolvesFrom, setEvolvesFrom] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [manualByGame, setManualByGame] = useState<Record<number, ManualEncounter[]>>({});
  const [addingForGame, setAddingForGame] = useState<number | null>(null);
  const [formInfo, setFormInfo] = useState<PokemonFormInfo | null>(null);
  const [siblingForms, setSiblingForms] = useState<PokemonFormInfo[]>([]);
  const [manualTradeExclusive, setManualTradeExclusive] = useState<Record<number, string>>({});

  // CORREÇÃO: Força o uso do jogo travado (lockedGame) no estado inicial do filtro
  useEffect(() => {
    if (lockedGame) {
      setActiveFilter(lockedGame);
    } else if (selectedGameParam) {
      setActiveFilter(selectedGameParam);
    }
  }, [selectedGameParam, lockedGame]);

  const REGION_MIN_GENERATION: Record<string, number> = {
    alola: 7,
    galar: 8,
    hisui: 8,
    paldea: 9,
  };

  function getMinGenerationForForm(formName: string | null): number {
    if (!formName) return 0;
    const lower = formName.toLowerCase();
    for (const [region, gen] of Object.entries(REGION_MIN_GENERATION)) {
      if (lower.includes(region)) return gen;
    }
    return 0;
  }

  const fetchEncounters = async () => {
    try {
      setLoading(true);

      const speciesRes = await fetch(pokemonData.species.url);
      const speciesData = await speciesRes.json();
      setEvolvesFrom(speciesData.evolves_from_species?.name || null);

      const res = await fetch(encountersUrl);
      const wildData = await res.json();

      const { data: formRow } = await supabase
        .from("pokemon")
        .select("id, name, form_name, base_species_id")
        .eq("id", pokemonData.id)
        .single();
      setFormInfo(formRow ?? null);

      const dexLookupId = formRow?.base_species_id ?? formRow?.id ?? pokemonData.id;

      const minGeneration = formRow?.base_species_id
        ? getMinGenerationForForm(formRow.form_name)
        : 0;
      
      if (formRow) {
        const rootId = formRow.base_species_id ?? formRow.id;
        const { data: forms } = await supabase
          .from("pokemon")
          .select("id, name, form_name, base_species_id")
          .or(`id.eq.${rootId},base_species_id.eq.${rootId}`)
          .order("id", { ascending: true });
        setSiblingForms(forms ?? []);
      }

      const { data: dexEntries } = await supabase
        .from("game_pokedex_pokemon")
        .select("game_pokedexes ( version_group_name, name )")
        .eq("pokemon_id", dexLookupId);

      const dexByVersionGroup: Record<string, string[]> = {};
      dexEntries?.forEach((entry: any) => {
        const vg = entry.game_pokedexes?.version_group_name;
        const name = entry.game_pokedexes?.name ?? "";
        if (!vg) return;
        if (!dexByVersionGroup[vg]) dexByVersionGroup[vg] = [];
        dexByVersionGroup[vg].push(name);
      });

      const isDlcOnlyForGroup = (vg: string) => {
        const dexNames = dexByVersionGroup[vg];
        if (!dexNames || dexNames.length === 0) return false;
        return dexNames.every((n) => DLC_KEYWORDS.test(n));
      };

      const { data: manualData } = await supabase
        .from("manual_encounters")
        .select("id, game_id, location, method, level_range, notes, source_url, source")
        .eq("pokemon_id", pokemonData.id);

      const manualGrouped: Record<number, ManualEncounter[]> = {};
      const tradeExclusive: Record<number, string> = {};

      manualData?.forEach((m: any) => {
        if (m.location === "__TRADE_EXCLUSIVE__") {
          tradeExclusive[m.game_id] = m.notes || "";
          return;
        }
        if (!manualGrouped[m.game_id]) manualGrouped[m.game_id] = [];
        manualGrouped[m.game_id].push(m);
      });
      setManualByGame(manualGrouped);
      setManualTradeExclusive(tradeExclusive);

      const grouped: Record<string, EncounterData> = {};

      wildData.forEach((location: any) => {
        location.version_details.forEach((v: any) => {
          const apiName = v.version.name;
          const dbGame = dbGames.find((g) => g.api_name === apiName);
          if (!dbGame) return;

          if (!grouped[dbGame.api_name]) {
            grouped[dbGame.api_name] = {
              title: dbGame.title,
              console: dbGame.console,
              isDlc: isDlcOnlyForGroup(dbGame.version_group),
              isWild: true,
              id: dbGame.id,
              places: [],
              tradeOnly: false,
              tradeFrom: [],
              noApiData: false,
            };
          }
          const bestDetail = v.encounter_details[0];
          grouped[dbGame.api_name].places.push({
            place: location.location_area.name.replace(/-/g, " "),
            method: bestDetail.method.name,
            level: `${bestDetail.min_level}-${bestDetail.max_level}`,
            chance: `${bestDetail.chance}%`,
          });
        });
      });

      dbGames.forEach((game) => {
        if (minGeneration && game.generation < minGeneration) return; 
        const inDex = !!dexByVersionGroup[game.version_group];
        if (!inDex || grouped[game.api_name]) return;

        grouped[game.api_name] = {
          title: game.title,
          console: game.console,
          isDlc: isDlcOnlyForGroup(game.version_group),
          isWild: false,
          id: game.id,
          places: [],
          tradeOnly: false,
          tradeFrom: [],
          noApiData: NO_ENCOUNTER_DATA_GROUPS.has(game.version_group),
        };
      });

      Object.keys(manualGrouped).forEach((gameIdStr) => {
        const gameId = Number(gameIdStr);
        const game = dbGames.find((g) => g.id === gameId);
        if (!game) return;
        if (grouped[game.api_name]) return;

        grouped[game.api_name] = {
          title: game.title,
          console: game.console,
          isDlc: isDlcOnlyForGroup(game.version_group),
          isWild: false,
          id: game.id,
          places: [],
          tradeOnly: false,
          tradeFrom: [],
          noApiData: false,
        };
      });

      Object.entries(tradeExclusive).forEach(([gameIdStr, sourceGameName]) => {
        const gameId = Number(gameIdStr);
        const game = dbGames.find((g) => g.id === gameId);
        if (!game) return;

        if (!grouped[game.api_name]) {
          grouped[game.api_name] = {
            title: game.title,
            console: game.console,
            isDlc: isDlcOnlyForGroup(game.version_group),
            isWild: false,
            id: game.id,
            places: [],
            tradeOnly: false,
            tradeFrom: [],
            noApiData: false,
          };
        }
        grouped[game.api_name].tradeOnly = true;
        grouped[game.api_name].tradeFrom = sourceGameName ? [sourceGameName] : grouped[game.api_name].tradeFrom;
      });

      const groupsSeen = new Set<string>();
      dbGames.forEach((game) => {
        if (groupsSeen.has(game.version_group)) return;
        groupsSeen.add(game.version_group);

        const siblings = dbGames.filter((g) => g.version_group === game.version_group);
        if (siblings.length < 2) return;

        const wildSiblings = siblings.filter((s) => grouped[s.api_name]?.isWild);
        const nonWildSiblings = siblings.filter(
          (s) => grouped[s.api_name] && !grouped[s.api_name].isWild && !grouped[s.api_name].noApiData
        );

        if (wildSiblings.length > 0 && nonWildSiblings.length > 0) {
          nonWildSiblings.forEach((s) => {
            grouped[s.api_name].tradeOnly = true;
            grouped[s.api_name].tradeFrom = wildSiblings.map((w) => w.title);
          });
        }
      });

      setEncounters(grouped);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEncounters();
  }, [pokemonData, dbGames, encountersUrl]);

  const handleAddManual = async (gameId: number, form: { location: string; method: string; level_range: string; notes: string; source_url: string }) => {
    await supabase.from("manual_encounters").insert({
      pokemon_id: pokemonData.id,
      game_id: gameId,
      location: form.location,
      method: form.method || null,
      level_range: form.level_range || null,
      notes: form.notes || null,
      source_url: form.source_url || null,
      source: "manual",
      created_by: profileAny?.id ?? null,
    });
    setAddingForGame(null);
    await fetchEncounters();
  };

  const handleDeleteManual = async (id: string) => {
    await supabase.from("manual_encounters").delete().eq("id", id);
    await fetchEncounters();
  };

  const handleMarkTradeExclusive = async (gameId: number, sourceGameName: string) => {
    await supabase.from("manual_encounters").insert({
      pokemon_id: pokemonData.id,
      game_id: gameId,
      location: "__TRADE_EXCLUSIVE__",
      notes: sourceGameName,
      source: "manual",
      created_by: profileAny?.id ?? null,
    });
    setAddingForGame(null);
    await fetchEncounters();
  };

  const handleClearFilter = () => {
    setActiveFilter("all");
    router.push(`?tab=encounters`, { scroll: false });
  };

  // CORREÇÃO E MELHORIA: O entriesToDisplay agora obedece o filtro que construímos!
  const entriesToDisplay = useMemo(() => {
    let arr = Object.values(encounters);
    
    // Filtra pelo selecionado (ou travado)
    if (activeFilter !== "all") {
      const specific = encounters[activeFilter];
      arr = specific ? [specific] : [];
    }

    return arr.sort((a, b) => {
      const gameA = dbGames.find((g) => g.id === a.id);
      const gameB = dbGames.find((g) => g.id === b.id);
      const genA = gameA?.generation || 0;
      const genB = gameB?.generation || 0;
      if (genB !== genA) return genB - genA;
      return (b.id || 0) - (a.id || 0);
    });
  }, [encounters, dbGames, activeFilter]);

  if (loading) return <div className="flex justify-center py-10"><Loader2 className="animate-spin text-poke-red w-12 h-12" /></div>;

  if (Object.keys(encounters).length === 0) return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center bg-gray-800 border-4 border-gray-950 border-dashed rounded-3xl shadow-neo max-w-xl mx-auto mt-6">
      <AlertCircle className="w-16 h-16 text-gray-500 mb-4 opacity-50" />
      <h3 className="text-2xl font-black uppercase tracking-widest text-white mb-2">Habitat Desconhecido</h3>
      <p className="text-gray-400 text-sm font-bold max-w-md">Este Pokémon ainda não foi indexado nas versões mapeadas ou é exclusivo de eventos de distribuição.</p>
    </div>
  );

  return (
    <div className="animate-fade-in space-y-8">
      {/* FILTRO DE VERSÕES */}
      {Object.keys(encounters).length > 1 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gray-800 p-5 rounded-2xl border-4 border-gray-950 shadow-neo">
          <div>
            <h3 className="text-lg font-black uppercase tracking-widest text-white drop-shadow-sm flex items-center gap-2">
              <MapPin size={20} className="text-poke-red" /> Rotas & Habitats
            </h3>
            <p className="text-xs text-gray-400 font-bold flex items-center gap-1.5 mt-1">
              {lockedGame ? (
                <><Lock size={12} className="text-[#00E5FF]" /> Filtrado para o seu Playthrough atual.</>
              ) : (
                `Presente no banco de dados de ${Object.keys(encounters).length} jogos.`
              )}
            </p>
          </div>

          <div className="flex gap-2">
            <select
              disabled={!!lockedGame}
              className={`px-4 py-3 bg-gray-950 border-2 border-gray-700 transition-colors rounded-xl text-white font-black uppercase text-[10px] tracking-wider shadow-inner outline-none appearance-none w-full sm:w-auto ${!!lockedGame ? 'opacity-70 cursor-not-allowed' : 'hover:border-gray-500 cursor-pointer'}`}
              style={{ borderBottomColor: accentColor, borderBottomWidth: '4px' }}
              value={activeFilter}
              onChange={(e) => {
                setActiveFilter(e.target.value);
                router.push(`?tab=encounters${e.target.value !== "all" ? `&game=${e.target.value}` : ''}`, { scroll: false });
              }}
            >
              <option value="all">TODAS AS VERSÕES</option>
              {Object.entries(encounters).map(([apiName, info]) => (
                <option key={apiName} value={apiName}>
                  {info.isDlc ? "DLC: " : ""}{info.title}
                </option>
              ))}
            </select>

            {!lockedGame && activeFilter !== "all" && (
              <button
                onClick={handleClearFilter}
                className="px-4 py-3 bg-gray-900 border-2 border-gray-950 shadow-neo rounded-xl text-gray-400 hover:text-white hover:bg-gray-800 transition-all font-black uppercase text-[10px] tracking-wider active:translate-y-0.5 active:shadow-none"
              >
                Limpar
              </button>
            )}
          </div>
        </div>
      )}

      {/* GRID DE JOGOS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {entriesToDisplay.map((info) => (
          <div key={info.title} className="bg-gray-200 border-4 border-gray-950 p-5 rounded-2xl shadow-neo transition-transform hover:-translate-y-1 flex flex-col relative overflow-hidden group">

            <div className="flex justify-between items-start mb-4 border-b-4 border-gray-950/20 pb-3">
              <div>
                <h4 className="font-black text-xl uppercase tracking-widest flex items-center gap-2 text-gray-950">
                  <Gamepad2 size={20} className="text-gray-700" /> {info.title}
                </h4>
                <span className="text-[10px] uppercase font-bold tracking-widest text-gray-600 mt-1 block">
                  {info.console}
                </span>
              </div>

              <div className="flex flex-col gap-1 items-end">
                {info.isDlc && (
                  <span className="bg-poke-yellow text-gray-950 border-2 border-gray-950 px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest flex items-center gap-1 shadow-inner">
                    <Layers size={12} /> DLC
                  </span>
                )}
                {info.tradeOnly && (
                  <span className="bg-[#00E5FF] text-gray-950 border-2 border-gray-950 px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest flex items-center gap-1 shadow-inner">
                    <ArrowRightLeft size={12} /> Troca
                  </span>
                )}
              </div>
            </div>

            <div className="flex-1">
              {info.places.length > 0 ? (
                <ul className="space-y-3 max-h-64 overflow-y-auto custom-scrollbar pr-2">
                  {info.places.map((p, idx) => (
                    <li key={idx} className="bg-white p-3 rounded-xl border-2 border-gray-950 shadow-inner group-hover:bg-gray-50 transition-colors">
                      <div className="flex justify-between items-start gap-2 mb-2">
                        <span className="text-sm font-black capitalize flex items-start gap-2 text-gray-950 leading-tight">
                          <MapPin size={16} className="text-poke-red shrink-0 mt-0.5" />
                          {p.place}
                        </span>
                        <span className="text-[10px] font-pixel bg-gray-950 text-[#00E5FF] px-2 py-1 rounded-lg shrink-0 shadow-inner border border-gray-700">
                          {p.chance}
                        </span>
                      </div>
                      <div className="flex justify-between items-center pl-6">
                        <span className="capitalize font-bold text-[11px] text-gray-600 flex items-center gap-1.5 uppercase tracking-wider">
                          <Footprints size={12} className="text-gray-400" /> {translateMethod(p.method)}
                        </span>
                        <span className="font-pixel text-[10px] bg-gray-300 border-2 border-gray-950 px-2 py-0.5 rounded-lg text-gray-950 shadow-neo">
                          Lv. {p.level}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : manualByGame[info.id]?.length > 0 ? (
                <div className="space-y-3">
                  <ul className="space-y-3 max-h-64 overflow-y-auto custom-scrollbar pr-2">
                    {manualByGame[info.id].map((m) => (
                      <li key={m.id} className="bg-white p-3 rounded-xl border-2 border-gray-950 shadow-inner relative">
                        <div className="flex justify-between items-start gap-2 mb-1">
                          <span className="text-sm font-black capitalize flex items-start gap-2 text-gray-950 leading-tight pr-6">
                            <MapPin size={16} className="text-poke-red shrink-0 mt-0.5" />
                            {m.location}
                          </span>
                          {profileAny?.is_admin && (
                            <button onClick={() => handleDeleteManual(m.id)} className="absolute top-2 right-2 text-gray-400 hover:text-red-500">
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                        {m.method && (
                          <p className="pl-6 text-[11px] font-bold text-gray-600 uppercase tracking-wider flex items-center gap-1.5">
                            <Footprints size={12} className="text-gray-400" /> {m.method}
                            {m.level_range && <span className="ml-2 font-pixel text-[10px] bg-gray-300 border-2 border-gray-950 px-2 py-0.5 rounded-lg text-gray-950">Lv. {m.level_range}</span>}
                          </p>
                        )}
                        {profileAny?.is_admin && m.notes && <p className="pl-6 text-xs text-gray-500 mt-1">{m.notes}</p>}
                          {profileAny?.is_admin && (
                            <p className="pl-6 text-[9px] mt-1 uppercase font-bold flex items-center gap-1">
                              {m.source === "bulbapedia_import" ? (
                                <span className="text-poke-yellow">⚠ Importado (não revisado)</span>
                              ) : (
                                <span className="text-emerald-500">✓ Confirmado manualmente</span>
                              )}
                            </p>
                          )}
                      </li>
                    ))}
                  </ul>
                  {profileAny?.is_admin && (
                    <AdminAddEncounterForm
                      gameId={info.id}
                      onSubmit={handleAddManual}
                      onCancel={() => setAddingForGame(null)}
                      isOpen={addingForGame === info.id}
                      onOpen={() => setAddingForGame(info.id)}
                    />
                  )}
                </div>
              ) : (
                <div className="p-4 bg-gray-900 rounded-xl border-2 border-gray-950 shadow-inner text-sm flex flex-col h-full justify-center">
                  {evolvesFrom ? (
                    <>
                      <p className="flex items-center gap-2 mb-2 font-black uppercase tracking-widest text-white text-[11px]">
                        <RefreshCcw size={16} className="text-[#00E5FF]" /> Evolução Necessária
                      </p>
                      <p className="pl-6 text-gray-400 text-xs leading-relaxed font-bold">
                        Não é possível encontrar {pokemonData.name.replace(/-/g, " ")} na natureza neste jogo. Capture e evolua um {evolvesFrom.replace(/-/g, " ")}.
                      </p>
                    </>
                  ) : info.tradeOnly ? (
                    <>
                      <p className="flex items-center gap-2 mb-2 font-black uppercase tracking-widest text-white text-[11px]">
                        <ArrowRightLeft size={16} className="text-[#00E5FF]" /> Exclusivo de Versão
                      </p>
                      <p className="pl-6 text-gray-400 text-xs leading-relaxed font-bold">
                        Não é encontrado na natureza em {info.title}. Está disponível em {info.tradeFrom.join(" / ")} — troque com outro jogador para obtê-lo aqui.
                      </p>
                    </>
                  ) : info.isDlc ? (
                    <>
                      <p className="flex items-center gap-2 mb-2 font-black uppercase tracking-widest text-white text-[11px]">
                        <Layers size={16} className="text-poke-yellow" /> Somente via DLC
                      </p>
                      <p className="pl-6 text-gray-400 text-xs leading-relaxed font-bold">
                        Não aparece na Pokédex base de {info.title}. É necessário ter o conteúdo adicional (DLC) instalado para capturá-lo.
                      </p>
                    </>
                  ) : info.noApiData ? (
                    <>
                      <p className="flex items-center gap-2 mb-2 font-black uppercase tracking-widest text-white text-[11px]">
                        <HelpCircle size={16} className="text-gray-400" /> Localização Não Mapeada
                      </p>
                      <p className="pl-6 text-gray-400 text-xs leading-relaxed font-bold mb-3">
                        Este Pokémon está na Pokédex de {info.title}, mas ainda não temos dados de localização cadastrados.
                      </p>
                      {profileAny?.is_admin && (
                        <div className="pl-6 flex flex-col gap-2 items-start">
                          <AdminAddEncounterForm
                            gameId={info.id}
                            onSubmit={handleAddManual}
                            onCancel={() => setAddingForGame(null)}
                            isOpen={addingForGame === info.id}
                            onOpen={() => setAddingForGame(info.id)}
                          />
                          <AdminMarkTradeExclusiveButton
                            gameId={info.id}
                            currentGameTitle={info.title}
                            onSubmit={handleMarkTradeExclusive}
                          />
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <p className="flex items-center gap-2 mb-2 font-black uppercase tracking-widest text-white text-[11px]">
                        <Pickaxe size={16} className="text-poke-yellow" /> Exclusivo / Alternativo
                      </p>
                      <p className="pl-6 text-gray-400 text-xs leading-relaxed font-bold">
                        Não encontrado na natureza. Pode ser obtido via Troca, Ovos, Fósseis ou Presente de NPCs.
                      </p>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
        
        {entriesToDisplay.length === 0 && (
          <div className="col-span-full text-center py-6 text-gray-500 font-black uppercase text-xs">
            Nenhuma informação encontrada para o jogo selecionado.
          </div>
        )}
      </div>
    </div>
  );
}

function AdminAddEncounterForm({
  gameId, onSubmit, onCancel, isOpen, onOpen,
}: {
  gameId: number;
  onSubmit: (gameId: number, form: any) => Promise<void>;
  onCancel: () => void;
  isOpen: boolean;
  onOpen: () => void;
}) {
  const [location, setLocation] = useState("");
  const [method, setMethod] = useState("");
  const [levelRange, setLevelRange] = useState("");
  const [notes, setNotes] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [saving, setSaving] = useState(false);

  if (!isOpen) {
    return (
      <button
        onClick={onOpen}
        className="flex items-center gap-2 text-[11px] font-black uppercase tracking-wide text-gray-950 bg-poke-yellow border-2 border-gray-950 px-3 py-2 rounded-xl shadow-neo hover:bg-yellow-400 active:translate-y-0.5 transition-all"
      >
        <Plus size={14} /> Cadastrar localização
      </button>
    );
  }

  const handleSave = async () => {
    if (!location.trim()) return;
    setSaving(true);
    await onSubmit(gameId, { location, method, level_range: levelRange, notes, source_url: sourceUrl });
    setSaving(false);
    setLocation(""); setMethod(""); setLevelRange(""); setNotes(""); setSourceUrl("");
  };

  return (
    <div className="bg-gray-900 border-2 border-gray-950 rounded-xl p-3 space-y-2">
      <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Local (ex: Rota 3)" className="w-full bg-gray-950 border-2 border-gray-700 rounded-lg px-2 py-1.5 text-xs text-white" />
      <div className="flex gap-2">
        <input value={method} onChange={(e) => setMethod(e.target.value)} placeholder="Método (ex: Grama alta)" className="flex-1 bg-gray-950 border-2 border-gray-700 rounded-lg px-2 py-1.5 text-xs text-white" />
        <input value={levelRange} onChange={(e) => setLevelRange(e.target.value)} placeholder="Lv. (ex: 12-15)" className="w-24 bg-gray-950 border-2 border-gray-700 rounded-lg px-2 py-1.5 text-xs text-white" />
      </div>
      <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Observações (opcional)" className="w-full bg-gray-950 border-2 border-gray-700 rounded-lg px-2 py-1.5 text-xs text-white" />
      <input value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="Fonte (link, opcional)" className="w-full bg-gray-950 border-2 border-gray-700 rounded-lg px-2 py-1.5 text-xs text-white" />
      <div className="flex gap-2">
        <button onClick={handleSave} disabled={saving || !location.trim()} className="flex-1 bg-emerald-500 disabled:opacity-40 text-gray-950 font-black text-[10px] uppercase py-2 rounded-lg">
          {saving ? "Salvando..." : "Salvar"}
        </button>
        <button onClick={onCancel} className="px-3 bg-gray-700 text-gray-300 font-black text-[10px] uppercase py-2 rounded-lg">
          Cancelar
        </button>
      </div>
    </div>
  );
}

function AdminMarkTradeExclusiveButton({
  gameId, currentGameTitle, onSubmit,
}: {
  gameId: number;
  currentGameTitle: string;
  onSubmit: (gameId: number, sourceGameName: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [sourceGameName, setSourceGameName] = useState("");
  const [saving, setSaving] = useState(false);

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 text-[11px] font-black uppercase tracking-wide text-white bg-gray-700 border-2 border-gray-950 px-3 py-2 rounded-xl shadow-neo hover:bg-gray-600 active:translate-y-0.5 transition-all"
      >
        <ArrowRightLeft size={14} /> Marcar como exclusivo do outro jogo
      </button>
    );
  }

  const handleSave = async () => {
    if (!sourceGameName.trim()) return;
    setSaving(true);
    await onSubmit(gameId, sourceGameName.trim());
    setSaving(false);
  };

  return (
    <div className="bg-gray-900 border-2 border-gray-950 rounded-xl p-3 space-y-2 w-full">
      <p className="text-[10px] text-gray-400 font-bold">
        Não é encontrado em {currentGameTitle}. De qual jogo ele precisa vir (troca)?
      </p>
      <input
        value={sourceGameName}
        onChange={(e) => setSourceGameName(e.target.value)}
        placeholder="Nome do jogo (ex: Scarlet)"
        className="w-full bg-gray-950 border-2 border-gray-700 rounded-lg px-2 py-1.5 text-xs text-white"
      />
      <div className="flex gap-2">
        <button
          onClick={handleSave}
          disabled={saving || !sourceGameName.trim()}
          className="flex-1 bg-[#00E5FF] disabled:opacity-40 text-gray-950 font-black text-[10px] uppercase py-2 rounded-lg"
        >
          {saving ? "Salvando..." : "Salvar"}
        </button>
        <button onClick={() => setOpen(false)} className="px-3 bg-gray-700 text-gray-300 font-black text-[10px] uppercase py-2 rounded-lg">
          Cancelar
        </button>
      </div>
    </div>
  );
}