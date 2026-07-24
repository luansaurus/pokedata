import { supabase } from "./supabase";

export async function fetchChampionsRoster() {
  const { data: overrides } = await supabase
    .from("champions_roster_overrides")
    .select("pokemon_id, status");

  const overrideMap = new Map((overrides ?? []).map((o: any) => [o.pokemon_id, o.status]));

  const { data: rosterPokes } = await supabase
    .from("pokemon")
    .select("id, name, sprite_default, sprite_shiny, has_mega, has_gmax, is_legendary, is_mythical, base_hp, base_atk, base_def, base_spa, base_spd, base_spe, base_species_id, pokemon_type ( type ( name ) )")
    .is("base_species_id", null)
    .contains("games", ["champions"]);

  let list = (rosterPokes ?? []).filter((p: any) => {
    const status = overrideMap.get(p.id);
    return status !== "removed" && status !== "banned";
  });

  const addedIds = (overrides ?? []).filter((o: any) => o.status === "added").map((o: any) => o.pokemon_id);
  const alreadyIncluded = new Set(list.map((p: any) => p.id));
  const missingIds = addedIds.filter((id: number) => !alreadyIncluded.has(id));

  if (missingIds.length > 0) {
    const { data: extra } = await supabase
      .from("pokemon")
      .select("id, name, sprite_default, sprite_shiny, has_mega, has_gmax, is_legendary, is_mythical, base_hp, base_atk, base_def, base_spa, base_spd, base_spe, base_species_id, pokemon_type ( type ( name ) )")
      .in("id", missingIds);
    if (extra) list = [...list, ...extra];
  }

  list.sort((a: any, b: any) => a.name.localeCompare(b.name));
  return list;
}