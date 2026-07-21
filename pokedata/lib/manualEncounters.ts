import { supabase } from "./supabase";

export interface ManualEncounterRow {
  id: string;
  pokemon_id: number;
  game_id: number;
  location: string;
  method: string | null;
  level_range: string | null;
  notes: string | null;
  source_url: string | null;
  source: "manual" | "bulbapedia_import"; // NOVO
  created_at: string;
  pokemon: { name: string; sprite_default: string | null } | null;
  games: { title: string } | null;
}

export async function countManualEncounters() {
  const { count, error } = await supabase
    .from("manual_encounters")
    .select("id", { count: "exact", head: true });
  if (error) throw error;
  return count ?? 0;
}

export async function listManualEncounters(search?: string): Promise<ManualEncounterRow[]> {
  let query = supabase
    .from("manual_encounters")
    .select(
  `id, pokemon_id, game_id, location, method, level_range, notes, source_url, source, created_at,
   pokemon:pokemon_id ( name, sprite_default ),
   games:game_id ( title )`
)
    .order("created_at", { ascending: false });

  const { data, error } = await query;
  if (error) throw error;

  let rows = (data ?? []) as any as ManualEncounterRow[];

  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    rows = rows.filter(
      (r) =>
        r.pokemon?.name?.toLowerCase().includes(q) ||
        r.games?.title?.toLowerCase().includes(q) ||
        r.location?.toLowerCase().includes(q)
    );
  }

  return rows;
}

export async function searchPokemonByName(query: string) {
  if (query.trim().length < 2) return [];
  const { data, error } = await supabase
    .from("pokemon")
    .select("id, name, sprite_default")
    .ilike("name", `%${query.trim()}%`)
    .limit(10);
  if (error) throw error;
  return data ?? [];
}

export async function listAllGames() {
  const { data, error } = await supabase
    .from("games")
    .select("id, title, generation")
    .order("generation", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function createManualEncounter(payload: {
  pokemon_id: number;
  game_id: number;
  location: string;
  method?: string | null;
  level_range?: string | null;
  notes?: string | null;
  source_url?: string | null;
  created_by?: string | null;
}) {
  const { error } = await supabase.from("manual_encounters").insert(payload);
  if (error) throw error;
}

export async function updateManualEncounter(id: string, payload: Partial<ManualEncounterRow>) {
  const { error } = await supabase.from("manual_encounters").update(payload).eq("id", id);
  if (error) throw error;
}

export async function deleteManualEncounter(id: string) {
  const { error } = await supabase.from("manual_encounters").delete().eq("id", id);
  if (error) throw error;
}