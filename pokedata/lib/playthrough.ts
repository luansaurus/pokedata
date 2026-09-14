import { supabase } from "./supabase";

export type SortMode = "progression" | "type" | "alphabetical";

export interface RouteEncounter {
  pokemon_id: number;
  name: string;
  sprite_default: string;
  method: string;
  min_level: number | null;
  max_level: number | null;
  chance: number | null;
}

export interface RouteItem {
  item_id: number;
  name: string;
  sprite: string | null;
  method: string | null;
}

export interface RouteGroup {
  location_name: string;
  location_display_name: string;
  location_type: string;
  location_order: number | null;
  encounters: RouteEncounter[];
  items: RouteItem[];
}

export async function fetchPlaythroughRoutes(gameApiName: string): Promise<RouteGroup[]> {
  const { data: gameRow } = await supabase.from("games").select("id").eq("api_name", gameApiName).maybeSingle();
  if (!gameRow) return [];

  const { data: encountersData } = await supabase
    .from("game_route_encounters")
    .select(`
      location_name, location_display_name, location_type, location_order,
      method, min_level, max_level, chance,
      pokemon:pokemon_id ( id, name, sprite_default )
    `)
    .eq("game_id", gameRow.id);

  const { data: itemsData } = await supabase
    .from("game_route_items")
    .select(`
      location_name, method,
      item:item_id ( id, name, sprite )
    `)
    .eq("game_id", gameRow.id);

  const grouped = new Map<string, RouteGroup>();

  (encountersData || []).forEach((row: any) => {
    if (!grouped.has(row.location_name)) {
      grouped.set(row.location_name, {
        location_name: row.location_name,
        location_display_name: row.location_display_name,
        location_type: row.location_type,
        location_order: row.location_order,
        encounters: [],
        items: [],
      });
    }
    grouped.get(row.location_name)!.encounters.push({
      pokemon_id: row.pokemon.id,
      name: row.pokemon.name,
      sprite_default: row.pokemon.sprite_default,
      method: row.method,
      min_level: row.min_level,
      max_level: row.max_level,
      chance: row.chance,
    });
  });

  (itemsData || []).forEach((row: any) => {
    if (!grouped.has(row.location_name)) {
      grouped.set(row.location_name, {
        location_name: row.location_name,
        location_display_name: row.location_name.replace(/-/g, ' '), 
        location_type: "route",
        location_order: 999,
        encounters: [],
        items: [],
      });
    }
    if (row.item) {
      grouped.get(row.location_name)!.items.push({
        item_id: row.item.id,
        name: row.item.name,
        sprite: row.item.sprite,
        method: row.method,
      });
    }
  });

  return Array.from(grouped.values());
}

export function sortRoutes(routes: RouteGroup[], mode: SortMode): RouteGroup[] {
  const sorted = [...routes];
  if (mode === "progression") {
    sorted.sort((a, b) => (a.location_order ?? 999) - (b.location_order ?? 999));
  } else if (mode === "type") {
    const typeOrder = ["route", "city", "forest", "cave", "water", "other"];
    sorted.sort((a, b) => {
      const typeCompare = typeOrder.indexOf(a.location_type) - typeOrder.indexOf(b.location_type);
      if (typeCompare !== 0) return typeCompare;
      return a.location_display_name.localeCompare(b.location_display_name);
    });
  } else {
    sorted.sort((a, b) => a.location_display_name.localeCompare(b.location_display_name));
  }
  return sorted;
}

export async function findGameOrganizerId(userId: string, gameId: number): Promise<string | null> {
  const { data } = await supabase.from("user_organizer_settings").select("id").eq("user_id", userId).eq("organization_type", "game").eq("game_id", gameId).maybeSingle();
  return data?.id ?? null;
}

export async function fetchCaughtStatusMap(userId: string, gameApiName: string): Promise<Record<number, { slotId: string; caught: boolean }>> {
  const { data: gameRow } = await supabase.from("games").select("id").eq("api_name", gameApiName).maybeSingle();
  if (!gameRow) return {};
  const organizerSettingId = await findGameOrganizerId(userId, gameRow.id);
  if (!organizerSettingId) return {};

  const { data: boxes } = await supabase.from("user_boxes").select("id").eq("organizer_setting_id", organizerSettingId).eq("is_shiny", false).eq("is_gender", false);
  const boxIds = (boxes ?? []).map((b: any) => b.id);
  if (boxIds.length === 0) return {};

  const { data: slots } = await supabase.from("user_box_slots").select("id, pokemon_id, is_caught").in("box_id", boxIds).not("pokemon_id", "is", null);
  const map: Record<number, { slotId: string; caught: boolean }> = {};
  (slots ?? []).forEach((s: any) => { map[s.pokemon_id] = { slotId: s.id, caught: s.is_caught }; });
  return map;
}

export async function toggleCaught(slotId: string, caught: boolean) {
  const { error } = await supabase.from("user_box_slots").update({ is_caught: caught, caught_at: caught ? new Date().toISOString() : null }).eq("id", slotId);
  if (error) throw error;
}

// ==========================================
// BUSCA BLINDADA COM 3 CAMADAS DE CHECAGEM
// ==========================================
export interface SearchResultLocation {
  location_name: string;
  location_display_name: string;
  method: string;
  min_level: number | null;
  max_level: number | null;
}

export interface SearchResult {
  pokemon_id: number;
  name: string;
  sprite_default: string;
  locations: SearchResultLocation[];
  exclusiveToGame?: string;
}

export async function searchPokemonInGame(gameApiName: string, query: string): Promise<SearchResult[]> {
  if (query.trim().length < 3) return [];

  const { data: gameRow } = await supabase.from("games").select("*").eq("api_name", gameApiName).maybeSingle();
  if (!gameRow) return [];

  // 1. Busca flexível pela Pokedex (Tenta achar pelo version_group OU api_name)
  let vgQuery = gameRow.version_group ? `version_group_name.eq.${gameRow.version_group}` : "";
  let apiQuery = `version_group_name.eq.${gameRow.api_name}`;
  let orQuery = vgQuery ? `${vgQuery},${apiQuery}` : apiQuery;
  const { data: dexRow } = await supabase.from("game_pokedexes").select("id").or(orQuery).maybeSingle();

  // 2. Traz o pokemon digitado + array de games dele
  const { data: matches } = await supabase
    .from("pokemon")
    .select("id, name, sprite_default, base_species_id, games")
    .ilike("name", `%${query.trim()}%`)
    .limit(25);

  if (!matches || matches.length === 0) return [];

  let validMatches = matches;

  // 3. CAMADA 1 DE FILTRO: Tabela de Pokedex
  if (dexRow) {
    const matchIds = matches.map(m => m.id);
    const { data: dexCheck } = await supabase.from("game_pokedex_pokemon").select("pokemon_id").eq("pokedex_id", dexRow.id).in("pokemon_id", matchIds);
    const dexSet = new Set((dexCheck || []).map(d => d.pokemon_id));
    validMatches = matches.filter(m => dexSet.has(m.id));
  } else {
    // CAMADA 2 DE FILTRO: Usa o array "games" para barrar as gerações futuras
    let siblingQuery = supabase.from("games").select("api_name").neq("id", gameRow.id);
    if (gameRow.version_group_id) siblingQuery = siblingQuery.eq("version_group_id", gameRow.version_group_id);
    else if (gameRow.version_group) siblingQuery = siblingQuery.eq("version_group", gameRow.version_group);
    
    const { data: sibs } = await siblingQuery;
    const siblingNames = sibs?.map(s => s.api_name) || [];
    
    validMatches = matches.filter(m => {
      if (!m.games || !Array.isArray(m.games)) return false;
      return m.games.includes(gameRow.api_name) || siblingNames.some(sn => m.games.includes(sn));
    });
  }

  if (validMatches.length === 0) return [];

  const validIds = validMatches.map(m => m.id);
  const { data: myEncounters } = await supabase
    .from("game_route_encounters")
    .select("pokemon_id, location_name, location_display_name, method, min_level, max_level")
    .eq("game_id", gameRow.id)
    .in("pokemon_id", validIds);

  let siblingQuery2 = supabase.from("games").select("id, title, api_name").neq("id", gameRow.id);
  if (gameRow.version_group_id) siblingQuery2 = siblingQuery2.eq("version_group_id", gameRow.version_group_id);
  else if (gameRow.version_group) siblingQuery2 = siblingQuery2.eq("version_group", gameRow.version_group);

  const { data: siblingGames } = await siblingQuery2;
  const siblingRow = siblingGames && siblingGames.length > 0 ? siblingGames[0] : null;

  const myFamilies = new Set<number>();
  const siblingFamilies = new Set<number>();

  // Mapeia famílias para checar exclusividade
  if (siblingRow) {
    const [myAll, sibAll] = await Promise.all([
      supabase.from("game_route_encounters").select("pokemon:pokemon_id(base_species_id, id)").eq("game_id", gameRow.id),
      supabase.from("game_route_encounters").select("pokemon:pokemon_id(base_species_id, id)").eq("game_id", siblingRow.id)
    ]);
    (myAll.data || []).forEach((e: any) => myFamilies.add(e.pokemon?.base_species_id || e.pokemon?.id));
    (sibAll.data || []).forEach((e: any) => siblingFamilies.add(e.pokemon?.base_species_id || e.pokemon?.id));
  }

  const results: SearchResult[] = [];

  for (const p of validMatches) {
    const locs = (myEncounters || []).filter(e => e.pokemon_id === p.id);
    let exclusiveToGame: string | undefined;

    if (locs.length === 0 && siblingRow) {
      const baseId = p.base_species_id || p.id;
      
      // CHECAGEM DE EXCLUSIVIDADE:
      // Tenta cruzar as rotas da família. Se falhar, usa o array "games" como plano B.
      if (siblingFamilies.has(baseId) && !myFamilies.has(baseId)) {
        exclusiveToGame = siblingRow.title;
      } else if (p.games && Array.isArray(p.games)) {
        if (!p.games.includes(gameRow.api_name) && p.games.includes(siblingRow.api_name)) {
          exclusiveToGame = siblingRow.title;
        }
      }
    }

    results.push({ pokemon_id: p.id, name: p.name, sprite_default: p.sprite_default, locations: locs, exclusiveToGame });
  }

  return results;
}

// ==========================================
// ABA DE EXCLUSIVOS (LÓGICA BLINDADA)
// ==========================================
export interface VersionExclusive {
  pokemon_id: number;
  name: string;
  sprite_default: string;
  exclusive_to: string;
}

export async function fetchVersionExclusives(gameApiName: string): Promise<VersionExclusive[]> {
  const { data: gameRow, error: gameErr } = await supabase.from("games").select("*").eq("api_name", gameApiName).maybeSingle();
  if (gameErr || !gameRow) return [];

  let siblingQuery = supabase.from("games").select("id, title, api_name").neq("id", gameRow.id);
  if (gameRow.version_group_id) siblingQuery = siblingQuery.eq("version_group_id", gameRow.version_group_id);
  else if (gameRow.version_group) siblingQuery = siblingQuery.eq("version_group", gameRow.version_group);
  
  const { data: siblingGames } = await siblingQuery;
  
  // TRAVA DE SEGURANÇA: Se não tem jogo irmão cadastrado, não tem como ter exclusivos. Retorna vazio.
  if (!siblingGames || siblingGames.length === 0) return [];
  const siblingRow = siblingGames[0];

  let vgQuery = gameRow.version_group ? `version_group_name.eq.${gameRow.version_group}` : "";
  let apiQuery = `version_group_name.eq.${gameRow.api_name}`;
  let orQuery = vgQuery ? `${vgQuery},${apiQuery}` : apiQuery;
  const { data: dexRow } = await supabase.from("game_pokedexes").select("id").or(orQuery).maybeSingle();

  const [myEncounters, siblingEncounters] = await Promise.all([
    supabase.from("game_route_encounters").select("pokemon:pokemon_id(base_species_id, id)").eq("game_id", gameRow.id),
    supabase.from("game_route_encounters").select("pokemon:pokemon_id(base_species_id, id)").eq("game_id", siblingRow.id)
  ]);

  const myFamilies = new Set<number>();
  const siblingFamilies = new Set<number>();

  (myEncounters.data || []).forEach((e: any) => myFamilies.add(e.pokemon?.base_species_id || e.pokemon?.id));
  (siblingEncounters.data || []).forEach((e: any) => siblingFamilies.add(e.pokemon?.base_species_id || e.pokemon?.id));

  const exclusivesMap = new Map<number, VersionExclusive>();

  if (dexRow) {
    const { data: dexPokes } = await supabase
      .from("game_pokedex_pokemon")
      .select("pokemon_id, pokemon!inner(id, name, sprite_default, base_species_id, games)")
      .eq("pokedex_id", dexRow.id);

    (dexPokes || []).forEach((dp: any) => {
      const poke = dp.pokemon;
      if (!poke) return;
      const baseId = poke.base_species_id || poke.id;
      if (siblingFamilies.has(baseId) && !myFamilies.has(baseId)) {
        exclusivesMap.set(poke.id, { pokemon_id: poke.id, name: poke.name, sprite_default: poke.sprite_default, exclusive_to: siblingRow.title });
      } else if (poke.games && Array.isArray(poke.games) && !poke.games.includes(gameRow.api_name) && poke.games.includes(siblingRow.api_name)) {
        exclusivesMap.set(poke.id, { pokemon_id: poke.id, name: poke.name, sprite_default: poke.sprite_default, exclusive_to: siblingRow.title });
      }
    });
  }

  if (exclusivesMap.size === 0) {
    const { data: fallbackPokes } = await supabase
      .from("pokemon")
      .select("id, name, sprite_default, base_species_id, games")
      .contains("games", [siblingRow.api_name]);

    (fallbackPokes || []).forEach((poke: any) => {
      if (poke.games && Array.isArray(poke.games) && !poke.games.includes(gameRow.api_name)) {
        exclusivesMap.set(poke.id, { pokemon_id: poke.id, name: poke.name, sprite_default: poke.sprite_default, exclusive_to: siblingRow.title });
      }
    });
  }

  return Array.from(exclusivesMap.values()).sort((a, b) => a.pokemon_id - b.pokemon_id);
}

// ==========================================
// ITENS
// ==========================================
export async function fetchItemProgress(userId: string, gameId: number): Promise<Record<number, boolean>> {
  const { data } = await supabase.from("user_item_progress").select("item_id, collected").eq("user_id", userId).eq("game_id", gameId);
  const map: Record<number, boolean> = {};
  (data ?? []).forEach((r: any) => { map[r.item_id] = r.collected; });
  return map;
}

export async function toggleItemCollected(userId: string, gameId: number, itemId: number, collected: boolean) {
  const { error } = await supabase.from("user_item_progress").upsert({ user_id: userId, game_id: gameId, item_id: itemId, collected }, { onConflict: "user_id,game_id,item_id" });
  if (error) throw error;
}

// --- FUNÇÕES PARA AS CAPTURAS EXTRAS (POST-GAME) ---

export async function fetchExtraCatchesMap(userId: string, gameApiName: string) {
  const { data } = await supabase
    .from("playthrough_extra_catches")
    .select("pokemon_id, id")
    .eq("user_id", userId)
    .eq("game_api_name", gameApiName);

  const map: Record<number, { slotId: string; caught: boolean; isExtra: boolean }> = {};
  data?.forEach(row => {
    map[row.pokemon_id] = { slotId: row.id, caught: true, isExtra: true };
  });
  return map;
}

export async function toggleExtraCatch(userId: string, gameApiName: string, pokemonId: number, isCaught: boolean) {
  if (isCaught) {
    await supabase.from("playthrough_extra_catches").insert({
      user_id: userId,
      game_api_name: gameApiName,
      pokemon_id: pokemonId
    });
  } else {
    await supabase.from("playthrough_extra_catches")
      .delete()
      .eq("user_id", userId)
      .eq("game_api_name", gameApiName)
      .eq("pokemon_id", pokemonId);
  }
}