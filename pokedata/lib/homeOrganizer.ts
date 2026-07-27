import { supabase } from "./supabase";

const BOX_SIZE = 30;
const EXCLUDED_FORM_KEYWORDS = [
  "mega", "gmax", "gigantamax",
  "cap", "cosplay", "starter", "totem", "star", "belle",
  "phd", "libre", "spiky", "partner", 
];

export type OrganizationType = "game" | "national";

export interface OrganizerSettings {
  organizationType: OrganizationType;
  gameId?: number | null;
  gameGroupId?: number | null;
  selectedPokedexIds?: string[] | null; // <-- NOVA PROPRIEDADE: Array com IDs de Pokédex específicas
  includeShiny: boolean;
  includeForms: boolean;
  includeGender: boolean;
}

interface PokemonRow {
  id: number;
  name: string;
  sprite_default: string | null;
  sprite_shiny: string | null;
  base_species_id: number | null;
  form_name: string | null;
  has_gender_differences: boolean | null;
}

export interface BoxSlotData {
  pokemonId: number;
  name: string;
  formName: string | null;
  spriteDefault: string | null;
  spriteShiny: string | null;
  gender: "male" | "female" | null;
}

export interface GeneratedBox {
  boxNumber: number;
  boxName: string;
  isShiny: boolean;
  isGender: boolean;
  slots: (BoxSlotData | null)[];
}

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

// 1. Lista base de pokémon, ordenada e agora filtrada por Pokédex específicas
async function fetchBasePokemonList(settings: OrganizerSettings): Promise<PokemonRow[]> {
  if (settings.organizationType === "national") {
    let allData: PokemonRow[] = [];
    let start = 0;
    const step = 1000;
    
    while (true) {
      const { data, error } = await supabase
        .from("pokemon")
        .select("id, name, sprite_default, sprite_shiny, base_species_id, form_name, has_gender_differences")
        .is("base_species_id", null)
        .order("id", { ascending: true })
        .range(start, start + step - 1);
        
      if (error) throw error;
      if (data && data.length > 0) {
        allData.push(...data);
        start += step;
        if (data.length < step) break;
      } else {
        break;
      }
    }
    return allData;
  }

  let versionGroupNames: string[] = [];

  // Se o usuário não filtrou Pokédex específicas, mapeamos o grupo inteiro do jogo normalmente
  if (!settings.selectedPokedexIds || settings.selectedPokedexIds.length === 0) {
    if (settings.gameGroupId) {
      const { data: group, error } = await supabase
        .from("game_group")
        .select("versions")
        .eq("id", settings.gameGroupId)
        .single();
      if (error) throw error;
      versionGroupNames = group?.versions ?? [];
    } else if (settings.gameId) {
      const { data: game, error } = await supabase
        .from("games")
        .select("version_group")
        .eq("id", settings.gameId)
        .single();
      if (error) throw error;
      if (game?.version_group) versionGroupNames = [game.version_group];
    }
  }

  let pokedexIds: string[] = settings.selectedPokedexIds ?? [];

  // Caso precise resolver os IDs das Pokédexes pelo grupo de jogos automaticamente (Fluxo Padrão)
  if (pokedexIds.length === 0 && versionGroupNames.length > 0) {
    const { data: pokedexes, error: pdxError } = await supabase
      .from("game_pokedexes")
      .select("id, version_group_name, pokedex_api_id")
      .in("version_group_name", versionGroupNames)
      .order("pokedex_api_id", { ascending: true });
    if (pdxError) throw pdxError;
    
    if (pokedexes && pokedexes.length > 0) {
      const orderedPokedexes = versionGroupNames.flatMap((vg) =>
        pokedexes.filter((p) => p.version_group_name === vg)
      );
      pokedexIds = orderedPokedexes.map((p) => p.id);
    }
  }

  if (pokedexIds.length === 0) return [];

  // Busca os monstrinhos vinculados estritamente às Pokédexes resolvidas/selecionadas
  const { data: entries, error: entriesError } = await supabase
    .from("game_pokedex_pokemon")
    .select("pokedex_id, pokemon_id, entry_number")
    .in("pokedex_id", pokedexIds);
  if (entriesError) throw entriesError;
  if (!entries || entries.length === 0) return [];

  const entriesByPokedex = new Map<string, typeof entries>();
  for (const e of entries) {
    const arr = entriesByPokedex.get(e.pokedex_id) ?? [];
    arr.push(e);
    entriesByPokedex.set(e.pokedex_id, arr);
  }

  const orderedPokemonIds: number[] = [];
  const seen = new Set<number>();
  
  // Mantém a ordenação sequencial baseada no ID da Pokédex
  for (const pId of pokedexIds) {
    const list = (entriesByPokedex.get(pId) ?? []).sort(
      (a, b) => (a.entry_number ?? 0) - (b.entry_number ?? 0)
    );
    for (const e of list) {
      if (!seen.has(e.pokemon_id)) {
        seen.add(e.pokemon_id);
        orderedPokemonIds.push(e.pokemon_id);
      }
    }
  }

  const pokemonRows: PokemonRow[] = [];
  const idChunks = chunk(orderedPokemonIds, 500); 
  
  for (const idChunk of idChunks) {
    const { data, error: pokemonError } = await supabase
      .from("pokemon")
      .select("id, name, sprite_default, sprite_shiny, base_species_id, form_name, has_gender_differences")
      .in("id", idChunk)
      .is("base_species_id", null);
      
    if (pokemonError) throw pokemonError;
    if (data) pokemonRows.push(...data);
  }

  const byId = new Map(pokemonRows.map((p) => [p.id, p]));
  return orderedPokemonIds.map((id) => byId.get(id)).filter((p): p is PokemonRow => !!p);
}

// 2. Insere as formas alternativas logo após a base
async function expandWithForms(baseList: PokemonRow[]): Promise<PokemonRow[]> {
  if (baseList.length === 0) return baseList;
  const baseIds = baseList.map((p) => p.id);

  const forms: PokemonRow[] = [];
  const baseIdChunks = chunk(baseIds, 500);

  for (const idChunk of baseIdChunks) {
    const { data, error } = await supabase
      .from("pokemon")
      .select("id, name, sprite_default, sprite_shiny, base_species_id, form_name, has_gender_differences")
      .in("base_species_id", idChunk);
      
    if (error) throw error;
    if (data) forms.push(...data);
  }

  const formsByBase = new Map<number, PokemonRow[]>();
  for (const f of forms) {
    if (!f.form_name) continue;
    const lower = f.form_name.toLowerCase();
    if (EXCLUDED_FORM_KEYWORDS.some((kw) => lower.includes(kw))) continue;
    const arr = formsByBase.get(f.base_species_id!) ?? [];
    arr.push(f);
    formsByBase.set(f.base_species_id!, arr);
  }

  const expanded: PokemonRow[] = [];
  for (const base of baseList) {
    expanded.push(base);
    const baseForms = (formsByBase.get(base.id) ?? []).sort((a, b) => a.id - b.id);
    expanded.push(...baseForms);
  }
  return expanded;
}

function toSlot(p: PokemonRow, gender: "male" | "female" | null = null): BoxSlotData {
  return {
    pokemonId: p.id,
    name: p.name,
    formName: p.form_name,
    spriteDefault: p.sprite_default,
    spriteShiny: p.sprite_shiny,
    gender,
  };
}

function padSlots(slots: BoxSlotData[]): (BoxSlotData | null)[] {
  const padded: (BoxSlotData | null)[] = [...slots];
  while (padded.length < BOX_SIZE) padded.push(null);
  return padded;
}

// 3. Monta as boxes
export async function generateBoxLayout(settings: OrganizerSettings): Promise<GeneratedBox[]> {
  const baseList = await fetchBasePokemonList(settings);
  const fullList = settings.includeForms ? await expandWithForms(baseList) : baseList;

  const chunks = chunk(fullList, BOX_SIZE);
  const boxes: GeneratedBox[] = [];
  let boxNumber = 1;

  chunks.forEach((chunkList, idx) => {
    const label = chunks.length > 1 ? ` ${idx + 1}` : "";
    boxes.push({
      boxNumber: boxNumber++,
      boxName: `BOX${label}`,
      isShiny: false,
      isGender: false,
      slots: padSlots(chunkList.map((p) => toSlot(p))),
    });
    if (settings.includeShiny) {
      boxes.push({
        boxNumber: boxNumber++,
        boxName: `BOX${label} - SHINY`,
        isShiny: true,
        isGender: false,
        slots: padSlots(chunkList.map((p) => toSlot(p))),
      });
    }
  });

  if (settings.includeGender) {
    const genderList = fullList.filter((p) => p.has_gender_differences);
    const genderChunks = chunk(genderList, BOX_SIZE);
    genderChunks.forEach((chunkList, idx) => {
      const label = genderChunks.length > 1 ? ` ${idx + 1}` : "";
      boxes.push({
        boxNumber: boxNumber++,
        boxName: `BOX FÊMEAS${label}`,
        isShiny: false,
        isGender: true,
        slots: padSlots(chunkList.map((p) => toSlot(p, "female"))),
      });
      if (settings.includeShiny) {
        boxes.push({
          boxNumber: boxNumber++,
          boxName: `BOX FÊMEAS${label} - SHINY`,
          isShiny: true,
          isGender: true,
          slots: padSlots(chunkList.map((p) => toSlot(p, "female"))),
        });
      }
    });
  }

  return boxes;
}

// 4. Opções de jogo e sub-método para buscar sub-pokedexes de um jogo selecionado
export interface GameOption {
  type: "game" | "group";
  id: number;
  label: string;
  logo?: string | null;
  versionGroup?: string;
}

export async function fetchGameOptions(): Promise<GameOption[]> {
  const [{ data: games, error: gamesError }, { data: groups, error: groupsError }] =
    await Promise.all([
      supabase.from("games").select("id, title, logo, version_group").order("generation", { ascending: true }),
      supabase.from("game_group").select("id, title, versions"),
    ]);
  if (gamesError) throw gamesError;
  if (groupsError) throw groupsError;

  const gameOptions: GameOption[] = (games ?? []).map((g) => ({
    type: "game" as const,
    id: g.id,
    label: g.title,
    logo: g.logo,
    versionGroup: g.version_group ?? undefined
  }));
  const groupOptions: GameOption[] = (groups ?? []).map((g) => ({
    type: "group" as const,
    id: g.id,
    label: `${g.title} (com DLC)`,
  }));

  return [...gameOptions, ...groupOptions];
}

// NOVA FUNÇÃO: Busca as sub-pokedexes disponíveis para o formato selecionado (Base, DLC1, DLC2...)
// NOVA FUNÇÃO: Busca as sub-pokedexes disponíveis baseando-se estritamente na coluna 'name' do banco
export async function fetchPokedexOptions(gameOpt: GameOption): Promise<{ id: string; name: string }[]> {
  let groups: string[] = [];

  if (gameOpt.type === "group") {
    const { data } = await supabase.from("game_group").select("versions").eq("id", gameOpt.id).single();
    groups = data?.versions ?? [];
  } else if (gameOpt.versionGroup) {
    groups = [gameOpt.versionGroup];
  }

  if (groups.length === 0) return [];

  // Busca as sub-caixas trazendo a coluna 'name' diretamente do banco de dados
  const { data, error } = await supabase
    .from("game_pokedexes")
    .select("id, name") 
    .in("version_group_name", groups)
    .order("pokedex_api_id", { ascending: true });

  if (error) throw error;
  
  // Dicionário mapeando estritamente os nomes de strings guardados na coluna "name" do seu banco
  const dbNamesMapping: Record<string, string> = {
    // Kanto & Johto
    "kanto": "Kanto",
    "original-johto": "Johto (Original)",
    "updated-johto": "Johto (Updated)",
    "letsgo-kanto": "Kanto (Let's Go)",
    
    // Hoenn & Sinnoh
    "hoenn": "Hoenn (Original)",
    "updated-hoenn": "Hoenn (Updated)",
    "original-sinnoh": "Sinnoh (Original)",
    "extended-sinnoh": "Sinnoh (Platinum Extended)",
    
    // Unova & Kalos
    "original-unova": "Unova (Original)",
    "updated-unova": "Unova (B2W2)",
    "kalos-central": "Kalos Central",
    "kalos-coastal": "Kalos Coastal",
    "kalos-mountain": "Kalos Mountain",
    
    // Alola
    "original-alola": "Alola (Original)",
    "original-melemele": "Melemele Island",
    "original-akala": "Akala Island",
    "original-ulaula": "Ula'ula Island",
    "original-poni": "Poni Island",
    "updated-alola": "Alola (Ultra)",
    "updated-melemele": "Melemele Island (Ultra)",
    "updated-akala": "Akala Island (Ultra)",
    "updated-ulaula": "Ula'ula Island (Ultra)",
    "updated-poni": "Poni Island (Ultra)",
    
    // Galar & Hisui
    "galar": "Galar",
    "isle-of-armor": "Isle of Armor (DLC)",
    "crown-tundra": "Crown Tundra (DLC)",
    "hisui": "Hisui",
    
    // Scarlet / Violet (Paldea)
    "paldea": "Paldea (Base)",
    "kitakami": "Kitakami (The Teal Mask)",
    "blueberry": "Blueberry Academy (The Indigo Disk)",
    
    // Legends: Z-A
    "lumiose-city": "Lumiose City",
    "hyperspace": "Hyperspace Dex"
  };

  return (data ?? []).map(p => {
    const rawDbName = String(p.name || "").toLowerCase().trim();
    
    // Tenta encontrar no dicionário, se for um nome novo ou não mapeado, limpa os traços e capitaliza
    const friendlyName = dbNamesMapping[rawDbName] || 
      rawDbName.replace(/-/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase());

    return {
      id: p.id,
      name: friendlyName
    };
  });
}

// 5. Persistência
export async function createOrganizerSettings(
  userId: string,
  settings: OrganizerSettings,
  label: string
) {
  const { data, error } = await supabase
    .from("user_organizer_settings")
    .insert({
      user_id: userId,
      organization_type: settings.organizationType,
      game_id: settings.gameId ?? null,
      game_group_id: settings.gameGroupId ?? null,
      include_shiny: settings.includeShiny,
      include_forms: settings.includeForms,
      include_gender: settings.includeGender,
      label,
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

export async function listOrganizerSettings(userId: string) {
  const { data, error } = await supabase
    .from("user_organizer_settings")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function persistGeneratedBoxes(
  userId: string,
  settingsId: string,
  settings: OrganizerSettings,
  boxes: GeneratedBox[]
) {
  const { data: maxRow } = await supabase
    .from("user_boxes")
    .select("box_number")
    .eq("user_id", userId)
    .order("box_number", { ascending: false })
    .limit(1)
    .maybeSingle();

  const offset = maxRow?.box_number ?? 0;

  for (const box of boxes) {
    const { data: insertedBox, error: boxError } = await supabase
      .from("user_boxes")
      .insert({
        user_id: userId,
        organizer_setting_id: settingsId,
        box_number: offset + box.boxNumber,
        box_name: box.boxName,
        organization_type: settings.organizationType,
        game_id: settings.gameId ?? null,
        game_group_id: settings.gameGroupId ?? null,
        is_shiny: box.isShiny,
        is_forms: settings.includeForms,
        is_gender: box.isGender,
      })
      .select("id")
      .single();
    if (boxError) throw boxError;

    const slotRows = box.slots.map((slot, i) => ({
      box_id: insertedBox.id,
      slot_index: i,
      pokemon_id: slot?.pokemonId ?? null,
      form_name: slot?.formName ?? null,
      gender: slot?.gender ?? null,
      is_caught: false,
    }));
    const { error: slotsError } = await supabase.from("user_box_slots").insert(slotRows);
    if (slotsError) throw slotsError;
  }
}

export async function loadUserBoxes(userId: string, organizerSettingId?: string) {
  let query = supabase
    .from("user_boxes")
    .select(
      `id, box_number, box_name, is_shiny, is_gender, organizer_setting_id,
       user_box_slots ( id, slot_index, pokemon_id, form_name, gender, is_caught,
         pokemon:pokemon_id ( name, sprite_default, sprite_shiny ) )`
    )
    .eq("user_id", userId)
    .order("box_number", { ascending: true });

  if (organizerSettingId) query = query.eq("organizer_setting_id", organizerSettingId);

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function toggleSlotCaught(slotId: string, caught: boolean) {
  const { error } = await supabase
    .from("user_box_slots")
    .update({ is_caught: caught, caught_at: caught ? new Date().toISOString() : null })
    .eq("id", slotId);
  if (error) throw error;
}

export async function deleteOrganizerSetting(settingsId: string) {
  const { error } = await supabase.from("user_organizer_settings").delete().eq("id", settingsId);
  if (error) throw error;
}

export async function deleteBox(boxId: string) {
  const { error } = await supabase.from("user_boxes").delete().eq("id", boxId);
  if (error) throw error;
}