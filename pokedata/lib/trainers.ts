import { supabase } from "./supabase";

export interface TrainerListItem {
  name: string;
  title: string;
  region: string;
  sprite_url: string | null;
  variantCount: number;
}

export async function fetchTrainerList(): Promise<TrainerListItem[]> {
  // Puxamos também a geração do jogo para podermos ordenar
  const { data, error } = await supabase
    .from("trainers")
    .select("name, title, region, sprite_url, games ( generation )");
    
  if (error) throw error;

  // Ordenamos tudo pela geração mais alta primeiro (DESC)
  const sortedData = (data ?? []).sort((a: any, b: any) => {
    return (b.games?.generation || 0) - (a.games?.generation || 0);
  });

  const grouped = new Map<string, TrainerListItem>();
  
  sortedData.forEach((t: any) => {
    const key = `${t.name}-${t.title}-${t.region}`;
    
    if (!grouped.has(key)) {
      grouped.set(key, { 
        name: t.name, 
        title: t.title, 
        region: t.region, 
        sprite_url: t.sprite_url, // Como está ordenado, a primeira sprite que entrar será a do jogo mais recente!
        variantCount: 0 
      });
    }
    
    const entry = grouped.get(key)!;
    entry.variantCount++;
    
    // Fallback: se a primeira entrada não tinha sprite, tenta pegar da próxima
    if (!entry.sprite_url && t.sprite_url) entry.sprite_url = t.sprite_url;
  });

  // Retorna a lista final em ordem alfabética
  return Array.from(grouped.values()).sort((a, b) => a.name.localeCompare(b.name));
}

export async function fetchTrainerVariants(trainerName: string) {
  const { data, error } = await supabase
    .from("trainers")
    .select(`
      id, name, title, region, battle_context, sprite_url,
      games ( id, api_name, title, generation ),
      trainer_pokemon (
        id, level, held_item, is_ace,
        ability:ability_id ( id, name, effect_short ),
        pokemon:pokemon_id (
          id, name, sprite_default, base_hp, base_atk, base_def, base_spa, base_spd, base_spe,
          pokemon_type ( type ( name, color, icon ) )
        ),
        trainer_pokemon_moves ( slot, move:move_id ( id, name, damage_class, power, accuracy, type ( name, color, icon ) ) )
      )
    `)
    .eq("name", trainerName);

  if (error) throw error;

  // Ordena os times: Jogos mais recentes (maior geração) primeiro
  const sortedVariants = (data ?? []).sort((a: any, b: any) => {
    if (b.games?.generation !== a.games?.generation) {
      return (b.games?.generation || 0) - (a.games?.generation || 0);
    }
    return (b.games?.id || 0) - (a.games?.id || 0);
  });

  return sortedVariants;
}