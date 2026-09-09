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

export interface RouteGroup {
  location_name: string;
  location_display_name: string;
  location_type: string;
  location_order: number | null;
  encounters: RouteEncounter[];
}

export async function fetchPlaythroughRoutes(gameApiName: string): Promise<RouteGroup[]> {
  const { data: gameRow } = await supabase.from("games").select("id").eq("api_name", gameApiName).maybeSingle();
  if (!gameRow) return [];

  const { data, error } = await supabase
    .from("game_route_encounters")
    .select(`
      location_name, location_display_name, location_type, location_order,
      method, min_level, max_level, chance,
      pokemon:pokemon_id ( id, name, sprite_default )
    `)
    .eq("game_id", gameRow.id);

  if (error || !data) return [];

  const grouped = new Map<string, RouteGroup>();
  data.forEach((row: any) => {
    if (!grouped.has(row.location_name)) {
      grouped.set(row.location_name, {
        location_name: row.location_name,
        location_display_name: row.location_display_name,
        location_type: row.location_type,
        location_order: row.location_order,
        encounters: [],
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

// --- Integração com a Home Organizer ---

export async function findGameOrganizerId(userId: string, gameId: number): Promise<string | null> {
  const { data } = await supabase
    .from("user_organizer_settings")
    .select("id")
    .eq("user_id", userId)
    .eq("organization_type", "game")
    .eq("game_id", gameId)
    .maybeSingle();
  return data?.id ?? null;
}

// Retorna um mapa pokemon_id -> { slotId, caught } pra popular os checkboxes da tela
export async function fetchCaughtStatusMap(userId: string, gameApiName: string): Promise<Record<number, { slotId: string; caught: boolean }>> {
  const { data: gameRow } = await supabase.from("games").select("id").eq("api_name", gameApiName).maybeSingle();
  if (!gameRow) return {};

  const organizerSettingId = await findGameOrganizerId(userId, gameRow.id);
  if (!organizerSettingId) return {};

  const { data: boxes } = await supabase
    .from("user_boxes")
    .select("id")
    .eq("organizer_setting_id", organizerSettingId)
    .eq("is_shiny", false)
    .eq("is_gender", false);

  const boxIds = (boxes ?? []).map((b: any) => b.id);
  if (boxIds.length === 0) return {};

  const { data: slots } = await supabase
    .from("user_box_slots")
    .select("id, pokemon_id, is_caught")
    .in("box_id", boxIds)
    .not("pokemon_id", "is", null);

  const map: Record<number, { slotId: string; caught: boolean }> = {};
  (slots ?? []).forEach((s: any) => {
    map[s.pokemon_id] = { slotId: s.id, caught: s.is_caught };
  });
  return map;
}

export async function toggleCaught(slotId: string, caught: boolean) {
  const { error } = await supabase
    .from("user_box_slots")
    .update({ is_caught: caught, caught_at: caught ? new Date().toISOString() : null })
    .eq("id", slotId);
  if (error) throw error;
}