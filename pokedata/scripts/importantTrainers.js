import fetch from "node-fetch";
import * as cheerio from "cheerio";
import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import "dotenv/config";

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const DELAY_MS = 1500;
const DRY_RUN = false;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ============================================================================
// LOGS DE DADOS NÃO MAPEADOS E PÁGINAS QUEBRADAS (404)
// ============================================================================
const unmappedGameTitles = new Set();
const unmappedPokemon = new Set();
const unmappedAbilities = new Set();
const unmappedTrainers = new Set(); // <-- Novo log para páginas com erro 404 ou rede

// ============================================================================
// CONFIGURAÇÃO DOS TREINADORES COM OVERRIDES (Transição de Carreira)
// ============================================================================
const TARGET_TRAINERS = [
  // // --- KANTO / JOHTO ---
  // { page: "Brock (game)", title: "Gym Leader", region: "Kanto" },
  // { page: "Misty (game)", title: "Gym Leader", region: "Kanto" },
  // { page: "Lt. Surge", title: "Gym Leader", region: "Kanto" },
  // { page: "Erika", title: "Gym Leader", region: "Kanto" },
  // { page: "Sabrina", title: "Gym Leader", region: "Kanto" },
  // { page: "Blaine", title: "Gym Leader", region: "Kanto" },
  // { page: "Giovanni", title: "Gym Leader", region: "Kanto" },
  // { page: "Lorelei", title: "Elite Four", region: "Kanto" },
  // { page: "Bruno", title: "Elite Four", region: "Kanto", overrides: { "gold": { region: "Johto" }, "silver": { region: "Johto" }, "crystal": { region: "Johto" }, "heartgold": { region: "Johto" }, "soulsilver": { region: "Johto" } } },
  // { page: "Agatha", title: "Elite Four", region: "Kanto" },
  
  // // Koga: Líder em Kanto (Gen 1/3/7) -> Elite Four em Johto (Gen 2/4)
  // { page: "Koga", title: "Gym Leader", region: "Kanto", overrides: { "gold": { title: "Elite Four", region: "Johto" }, "silver": { title: "Elite Four", region: "Johto" }, "crystal": { title: "Elite Four", region: "Johto" }, "heartgold": { title: "Elite Four", region: "Johto" }, "soulsilver": { title: "Elite Four", region: "Johto" } } },
  
  // // Lance: Elite 4 em Kanto -> Campeão em Johto
  // { page: "Lance", title: "Elite Four", region: "Kanto", overrides: { "gold": { title: "Champion", region: "Johto" }, "silver": { title: "Champion", region: "Johto" }, "crystal": { title: "Champion", region: "Johto" }, "heartgold": { title: "Champion", region: "Johto" }, "soulsilver": { title: "Champion", region: "Johto" } } },
  
  // // Blue: Campeão/Rival em Kanto -> Líder de Ginásio em Johto
  // { page: "Blue (game)", title: "Champion / Rival", region: "Kanto", overrides: { "gold": { title: "Gym Leader", region: "Kanto" }, "silver": { title: "Gym Leader", region: "Kanto" }, "crystal": { title: "Gym Leader", region: "Kanto" }, "heartgold": { title: "Gym Leader", region: "Kanto" }, "soulsilver": { title: "Gym Leader", region: "Kanto" } } },
  
  // { page: "Falkner", title: "Gym Leader", region: "Johto" },
  // { page: "Bugsy", title: "Gym Leader", region: "Johto" },
  // { page: "Whitney", title: "Gym Leader", region: "Johto" },
  // { page: "Morty", title: "Gym Leader", region: "Johto" },
  // { page: "Chuck", title: "Gym Leader", region: "Johto" },
  // { page: "Jasmine", title: "Gym Leader", region: "Johto" },
  // { page: "Pryce", title: "Gym Leader", region: "Johto" },
  // { page: "Clair", title: "Gym Leader", region: "Johto" },
  // { page: "Will", title: "Elite Four", region: "Johto" },
  // { page: "Karen", title: "Elite Four", region: "Johto" },
  // { page: "Red (game)", title: "Pokémon Trainer", region: "Kanto" },
  // { page: "Silver (game)", title: "Rival", region: "Johto" },

  // // --- HOENN ---
  // { page: "Roxanne", title: "Gym Leader", region: "Hoenn" },
  // { page: "Brawly", title: "Gym Leader", region: "Hoenn" },
  // { page: "Wattson", title: "Gym Leader", region: "Hoenn" },
  // { page: "Flannery", title: "Gym Leader", region: "Hoenn" },
  // { page: "Norman", title: "Gym Leader", region: "Hoenn" },
  // { page: "Winona", title: "Gym Leader", region: "Hoenn" },
  // { page: "Tate and Liza", title: "Gym Leader", region: "Hoenn" },
  // { page: "Wallace", title: "Gym Leader", region: "Hoenn", overrides: { "emerald": { title: "Champion" } } },
  // { page: "Juan", title: "Gym Leader", region: "Hoenn" },
  // { page: "Sidney", title: "Elite Four", region: "Hoenn" },
  // { page: "Phoebe", title: "Elite Four", region: "Hoenn" },
  // { page: "Glacia", title: "Elite Four", region: "Hoenn" },
  // { page: "Drake", title: "Elite Four", region: "Hoenn" },
  // { page: "Steven Stone", title: "Champion", region: "Hoenn" },
  // { page: "Wally", title: "Rival", region: "Hoenn" },

  // // --- SINNOH / HISUI ---
  // { page: "Roark", title: "Gym Leader", region: "Sinnoh" },
  // { page: "Gardenia", title: "Gym Leader", region: "Sinnoh" },
  // { page: "Maylene", title: "Gym Leader", region: "Sinnoh" },
  // { page: "Crasher Wake", title: "Gym Leader", region: "Sinnoh" },
  // { page: "Fantina", title: "Gym Leader", region: "Sinnoh" },
  // { page: "Byron", title: "Gym Leader", region: "Sinnoh" },
  // { page: "Candice", title: "Gym Leader", region: "Sinnoh" },
  // { page: "Volkner", title: "Gym Leader", region: "Sinnoh" },
  // { page: "Aaron (Elite Four)", title: "Elite Four", region: "Sinnoh" },
  // { page: "Bertha", title: "Elite Four", region: "Sinnoh" },
  // { page: "Flint (Elite Four)", title: "Elite Four", region: "Sinnoh" },
  // { page: "Lucian", title: "Elite Four", region: "Sinnoh" },
   { page: "Cynthia", title: "Champion", region: "Sinnoh" },
  // { page: "Barry (game)", title: "Rival", region: "Sinnoh" },
  // { page: "Volo", title: "Pokémon Trainer", region: "Hisui" },

  // // --- UNOVA ---
  // { page: "Cilan", title: "Gym Leader", region: "Unova" },
  // { page: "Chili", title: "Gym Leader", region: "Unova" },
  // { page: "Cress", title: "Gym Leader", region: "Unova" },
  // { page: "Lenora", title: "Gym Leader", region: "Unova" },
  // { page: "Burgh", title: "Gym Leader", region: "Unova" },
  // { page: "Elesa", title: "Gym Leader", region: "Unova" },
  // { page: "Clay", title: "Gym Leader", region: "Unova" },
  // { page: "Skyla", title: "Gym Leader", region: "Unova" },
  // { page: "Brycen", title: "Gym Leader", region: "Unova" },
  // { page: "Drayden", title: "Gym Leader", region: "Unova" },
  // { page: "Iris (game)", title: "Gym Leader", region: "Unova", overrides: { "black-2": { title: "Champion" }, "white-2": { title: "Champion" } } },
  // { page: "Cheren", title: "Rival", region: "Unova", overrides: { "black-2": { title: "Gym Leader" }, "white-2": { title: "Gym Leader" } } },
  // { page: "Roxie", title: "Gym Leader", region: "Unova" },
  // { page: "Marlon", title: "Gym Leader", region: "Unova" },
  // { page: "Shauntal", title: "Elite Four", region: "Unova" },
  // { page: "Grimsley", title: "Elite Four", region: "Unova" }, // Corrigido de Grimmsley para Grimsley (Bulbapedia usa um M só)
  // { page: "Caitlin", title: "Elite Four", region: "Unova" },
  // { page: "Marshal", title: "Elite Four", region: "Unova" },
  // { page: "Alder", title: "Champion", region: "Unova" },
  // { page: "Bianca (game)", title: "Rival", region: "Unova" },
  // { page: "Hugh", title: "Rival", region: "Unova" },
  // { page: "N", title: "Pokémon Trainer", region: "Unova" }

  // ============================================================================
  // GERAÇÃO 6 (KALOS)
  // ============================================================================
  { page: "Viola", title: "Gym Leader", region: "Kalos" },
  { page: "Grant", title: "Gym Leader", region: "Kalos" },
  { page: "Korrina", title: "Gym Leader", region: "Kalos" },
  { page: "Ramos", title: "Gym Leader", region: "Kalos" },
  { page: "Clemont (game)", title: "Gym Leader", region: "Kalos" },
  { page: "Valerie", title: "Gym Leader", region: "Kalos" },
  { page: "Olympia", title: "Gym Leader", region: "Kalos" },
  { page: "Wulfric", title: "Gym Leader", region: "Kalos" },
  { page: "Malva", title: "Elite Four", region: "Kalos" },
  { page: "Siebold", title: "Elite Four", region: "Kalos" },
  { page: "Wikstrom", title: "Elite Four", region: "Kalos" },
  { page: "Drasna", title: "Elite Four", region: "Kalos" },
  { page: "Diantha", title: "Champion", region: "Kalos" },
  { page: "Serena (game)", title: "Rival", region: "Kalos" },
  { page: "Calem", title: "Rival", region: "Kalos" },

  // ============================================================================
  // GERAÇÃO 7 (ALOLA)
  // ============================================================================
  { page: "Ilima", title: "Trial Captain", region: "Alola" },
  { page: "Lana", title: "Trial Captain", region: "Alola" },
  { page: "Kiawe", title: "Trial Captain", region: "Alola" },
  { page: "Mallow", title: "Trial Captain", region: "Alola" },
  { page: "Sophocles", title: "Trial Captain / Elite Four", region: "Alola" },
  { page: "Acerola", title: "Trial Captain / Elite Four", region: "Alola" },
  { page: "Mina", title: "Trial Captain", region: "Alola" },
  { page: "Hala", title: "Island Kahuna / Elite Four", region: "Alola" },
  { page: "Olivia", title: "Island Kahuna / Elite Four", region: "Alola" },
  { page: "Nanu", title: "Island Kahuna", region: "Alola" },
  { page: "Hapu", title: "Island Kahuna", region: "Alola" },
  { page: "Kahili", title: "Elite Four", region: "Alola" },
  { page: "Molayne", title: "Elite Four", region: "Alola" },
  { page: "Professor Kukui", title: "Pokémon Trainer", region: "Alola" },
  { page: "Hau", title: "Rival", region: "Alola" },
  { page: "Gladion", title: "Rival", region: "Alola" },

  // ============================================================================
  // GERAÇÃO 8 (GALAR & HISUI)
  // ============================================================================
  { page: "Milo", title: "Gym Leader", region: "Galar" },
  { page: "Nessa", title: "Gym Leader", region: "Galar" },
  { page: "Kabu", title: "Gym Leader", region: "Galar" },
  { page: "Bea", title: "Gym Leader", region: "Galar" },
  { page: "Allister", title: "Gym Leader", region: "Galar" },
  { page: "Opal", title: "Gym Leader", region: "Galar" },
  { page: "Bede", title: "Gym Leader / Rival", region: "Galar" },
  { page: "Gordie", title: "Gym Leader", region: "Galar" },
  { page: "Melony", title: "Gym Leader", region: "Galar" },
  { page: "Piers", title: "Gym Leader", region: "Galar" },
  { page: "Marnie", title: "Gym Leader / Rival", region: "Galar" },
  { page: "Raihan", title: "Gym Leader", region: "Galar" },
  { page: "Klara", title: "Rival", region: "Galar" },
  { page: "Avery", title: "Rival", region: "Galar" },
  { page: "Leon", title: "Champion", region: "Galar" },
  { page: "Hop (game)", title: "Rival", region: "Galar" },
  { page: "Volo", title: "Pokémon Trainer", region: "Hisui" },

  // ============================================================================
  // GERAÇÃO 9 (PALDEA) + ACESSOS FUTUROS (LEGENDS: Z-A)
  // ============================================================================
  { page: "Katy", title: "Gym Leader", region: "Paldea" },
  { page: "Brassius", title: "Gym Leader", region: "Paldea" },
  { page: "Iono", title: "Gym Leader", region: "Paldea" },
  { page: "Kofu", title: "Gym Leader", region: "Paldea" },
  { page: "Larry", title: "Gym Leader / Elite Four", region: "Paldea" },
  { page: "Ryme", title: "Gym Leader", region: "Paldea" },
  { page: "Tulip", title: "Gym Leader", region: "Paldea" },
  { page: "Grusha", title: "Gym Leader", region: "Paldea" },
  { page: "Rika", title: "Elite Four", region: "Paldea" },
  { page: "Poppy", title: "Elite Four", region: "Paldea" },
  { page: "Hassel", title: "Elite Four", region: "Paldea" },
  { page: "Geeta", title: "Top Champion", region: "Paldea" },
  { page: "Nemona", title: "Champion / Rival", region: "Paldea" },
  { page: "Arven", title: "Rival", region: "Paldea" },
  { page: "Penny (game)", title: "Rival", region: "Paldea" },
  { page: "Kieran", title: "Rival / Champion", region: "Paldea" },
  { page: "Carmine", title: "Rival", region: "Paldea" },
  // ============================================================================
  // GERAÇÃO 9 - EXPANSÃO (LEGENDS: Z-A)
  // ============================================================================
  { page: "AZ", title: "Pokémon Trainer", region: "Kalos" }, // AZ do passado/Lumiose
  { page: "Emma (Pokémon)", title: "Pokémon Trainer", region: "Kalos" },
  { page: "Lysandre", title: "Boss", region: "Kalos" }, // Caso haja batalhas relacionadas às origens da Team Flare
  { page: "Lida", title: "Rival / Trainer", region: "Kalos" }, 
  { page: "Naveen", title: "Rival / Trainer", region: "Kalos" },
  { page: "Taunie", title: "Trainer", region: "Kalos" },
  { page: "Urbain", title: "Trainer", region: "Kalos" },
  { page: "Jett (Pokémon)", title: "Trainer", region: "Kalos" },
  { page: "Vinnie", title: "Trainer", region: "Kalos" },
  { page: "Gwynn", title: "Ranked Battle", region: "Kalos" },
  { page: "Jacinthe", title: "Ranked Battle", region: "Kalos" },
  { page: "Tarragon", title: "Ranked Battle", region: "Kalos" },
  { page: "Lebanne", title: "Ranked Battle", region: "Kalos" }

];

const GAME_TITLE_MAP = {
  "Red, Green, and Blue": ["red", "blue"],
  "Red and Blue": ["red", "blue"],
  "Yellow": ["yellow"],
  "Gold, Silver, and Crystal": ["gold", "silver", "crystal"],
  "Ruby, Sapphire, and Emerald": ["ruby", "sapphire", "emerald"],
  "FireRed and LeafGreen": ["firered", "leafgreen"],
  "Diamond and Pearl": ["diamond", "pearl"],
  "Platinum": ["platinum"],
  "HeartGold and SoulSilver": ["heartgold", "soulsilver"],
  "Black and White": ["black", "white"],
  "Black 2 and White 2": ["black-2", "white-2"],
  "X and Y": ["x", "y"],
  "Omega Ruby and Alpha Sapphire": ["omega-ruby", "alpha-sapphire"],
  "Sun and Moon": ["sun", "moon"],
  "Ultra Sun and Ultra Moon": ["ultra-sun", "ultra-moon"],
  "Let's Go, Pikachu! and Let's Go, Eevee!": ["lets-go-pikachu", "lets-go-eevee"],
  "Sword and Shield": ["sword", "shield"],
  "Brilliant Diamond and Shining Pearl": ["brilliant-diamond", "shining-pearl"],
  "Scarlet and Violet": ["scarlet", "violet"],
  "Legends: Arceus": ["legends-arceus"],
  "Legends: ZA": ["legends-za"],
};

// ============================================================================
// FUNÇÕES DE RESOLUÇÃO
// ============================================================================
async function resolvePokemonId(pokemonName, trainerPage) {
  if (!pokemonName) return null;
  const apiName = pokemonName.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  const { data } = await supabase.from("pokemon").select("id").eq("name", apiName).maybeSingle();
  if (!data) {
    unmappedPokemon.add(`[${trainerPage}] ${pokemonName}`);
    console.warn(`⚠ Pokémon não encontrado: ${pokemonName} (Treinador: ${trainerPage})`);
  }
  return data ? data.id : null;
}

async function resolveMoveId(moveName) {
  if (!moveName || moveName === "Unknown" || moveName === "-") return null;
  const apiName = moveName.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  const { data } = await supabase.from("move").select("id").eq("name", apiName).maybeSingle();
  return data ? data.id : null;
}

async function resolveAbilityId(abilityName, trainerPage) {
  if (!abilityName || abilityName === "Unknown" || abilityName.includes("or")) return null;
  const apiName = abilityName.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  const { data } = await supabase.from("ability").select("id").eq("name", apiName).maybeSingle();
  if (!data) {
    unmappedAbilities.add(`[${trainerPage}] ${abilityName}`);
  }
  return data ? data.id : null;
}

// ============================================================================
// SCRAPING RESILIENTE
// ============================================================================
async function fetchTrainerPage(pageTitle) {
  const url = `https://bulbapedia.bulbagarden.net/wiki/${encodeURIComponent(pageTitle)}`;
  try {
    const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" } });
    if (!res.ok) {
      console.error(`❌ Erro de rede ao buscar "${pageTitle}": Código ${res.status}`);
      unmappedTrainers.add(`Erro ${res.status}: ${pageTitle}`); // <-- Salva o erro de rede
      return null;
    }
    return await res.text();
  } catch (err) {
    console.error(`❌ Falha de conexão ao buscar "${pageTitle}":`, err.message);
    unmappedTrainers.add(`Falha Conexão: ${pageTitle} (${err.message})`);
    return null;
  }
}

function parseTrainerTeams(html) {
  const $ = cheerio.load(html);
  const teams = [];

  $(".partybox").each((index, partyBox) => {
    const $box = $(partyBox);
    const trainerName = $box.find(".partyname").text().trim();
    const gameContext = $box.find(".partygame").text().replace(/\n/g, " ").replace(/\s\s+/g, ' ').trim() || "Unknown Game";
    const location = $box.find(".partylocation").text().trim() || "Gym match";
    const sectionHeader = $box.prevAll("h3, h4, h5").first().text().replace(/\[edit\]/g, '').trim();

    let battleType = location;
    if (sectionHeader && sectionHeader !== location && !sectionHeader.includes(gameContext)) {
      battleType = `${location} - ${sectionHeader}`;
    }

    let spriteUrl = $box.find(".partyimage img").attr("src");
    if (spriteUrl && spriteUrl.startsWith("//")) {
      spriteUrl = `https:${spriteUrl}`;
    }

    const teamPokemon = [];
    $box.find(".PKMNcontainer").each((_, pkmnEl) => {
      const $pkmn = $(pkmnEl);
      const pokeName = $pkmn.find(".PKMNnamebox a").first().text().trim();
      const levelText = $pkmn.find(".PKMNlevel").text();
      const levelMatch = levelText.match(/Lv\.\s*(\d+)/i);
      const level = levelMatch ? parseInt(levelMatch[1]) : 50;

      if (!pokeName) return;

      const moves = [];
      $pkmn.find(".PKMNmovename a").each((_, moveEl) => {
        const moveName = $(moveEl).text().trim();
        if (moveName && !moves.includes(moveName) && moves.length < 4) {
          moves.push(moveName);
        }
      });

      const heldItemText = $pkmn.find(".PKMNheld").text().trim();
      const heldItem = (heldItemText && heldItemText !== "None") ? heldItemText : null;
      const abilityText = $pkmn.find(".PKMNability").text().trim();
      const ability = (abilityText && !abilityText.includes("No Ability")) ? abilityText : null;

      teamPokemon.push({ pokemon_name: pokeName, level, heldItem, ability, moves });
    });

    if (teamPokemon.length > 0) {
      teams.push({ trainerName, rawGameTitle: gameContext, battleContext: battleType, spriteUrl, pokemon: teamPokemon });
    }
  });

  return teams;
}

// ============================================================================
// LÓGICA DE INSERÇÃO
// ============================================================================
async function processTrainer(trainer, dbGameIdByApiName) {
  console.log(`\n🔎 PROCESSANDO TREINADOR: ${trainer.page.toUpperCase()}`);
  const html = await fetchTrainerPage(trainer.page);
  if (!html) return; // Se a página deu 404, o log unmappedTrainers já capturou acima

  const teams = parseTrainerTeams(html);
  
  for (const team of teams) {
    let matchedApiNames = [];
    for (const [key, apiNamesArray] of Object.entries(GAME_TITLE_MAP)) {
      if (team.rawGameTitle.toLowerCase().includes(key.toLowerCase())) {
        matchedApiNames = apiNamesArray;
        break;
      }
    }

    if (matchedApiNames.length === 0) {
      unmappedGameTitles.add(`[${trainer.page}] ${team.rawGameTitle}`);
      continue;
    }

    for (const apiName of matchedApiNames) {
      const gameId = dbGameIdByApiName[apiName];
      if (!gameId) continue;

      const currentTitle = trainer.overrides?.[apiName]?.title || trainer.title;
      const currentRegion = trainer.overrides?.[apiName]?.region || trainer.region;

      if (DRY_RUN) continue;

      const { data: existing } = await supabase
        .from('trainers')
        .select('id')
        .eq('name', team.trainerName || trainer.page)
        .eq('game_id', gameId)
        .eq('battle_context', team.battleContext)
        .eq('title', currentTitle)
        .eq('region', currentRegion)
        .maybeSingle();

      if (existing) {
        console.log(`[SKIP] ${team.trainerName} (${team.battleContext}) já existe no jogo ${apiName}.`);
        continue;
      }

      const { data: trainerData, error: trainerErr } = await supabase.from('trainers').insert({
        name: team.trainerName || trainer.page,
        title: currentTitle,
        region: currentRegion,
        game_id: gameId,
        battle_context: team.battleContext,
        sprite_url: team.spriteUrl
      }).select('id').single();

      if (trainerErr) {
        console.error("❌ Erro ao inserir Trainer:", trainerErr.message);
        continue;
      }

      const trainerId = trainerData.id;

      for (let i = 0; i < team.pokemon.length; i++) {
        const poke = team.pokemon[i];
        const pokemonId = await resolvePokemonId(poke.pokemon_name, trainer.page);
        if (!pokemonId) continue;

        const abilityId = await resolveAbilityId(poke.ability, trainer.page);
        const isAce = (i === team.pokemon.length - 1);

        const { data: tpData, error: tpErr } = await supabase.from('trainer_pokemon').insert({
          trainer_id: trainerId,
          pokemon_id: pokemonId,
          level: poke.level,
          held_item: poke.heldItem,
          ability_id: abilityId,
          is_ace: isAce
        }).select('id').single();

        if (tpErr) continue;

        const trainerPokemonId = tpData.id;

        for (let slotIdx = 0; slotIdx < poke.moves.length; slotIdx++) {
          const moveRawName = poke.moves[slotIdx];
          const moveId = await resolveMoveId(moveRawName);

          await supabase.from('trainer_pokemon_moves').insert({
            trainer_pokemon_id: trainerPokemonId,
            slot: slotIdx + 1,
            move_id: moveId ? moveId : null,
            notes: moveId ? null : `Falha ao resolver: ${moveRawName}`
          });
        }
      }
      console.log(`✓ Salvo: ${currentTitle} ${team.trainerName} em ${apiName}`);
    }
  }
}

// ============================================================================
// EXECUÇÃO EM TEMPO REAL
// ============================================================================
async function main() {
  console.log("Iniciando rotina de carga de Treinadores...");
  
  const logsDir = "./logs";
  if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
  }

  const { data: gamesData, error: gamesErr } = await supabase.from("games").select("id, api_name");
  if (gamesErr) {
    console.error("Erro crítico ao carregar tabela 'games':", gamesErr.message);
    return;
  }

  const dbGameIdByApiName = Object.fromEntries(gamesData.map((g) => [g.api_name, g.id]));

  for (const trainer of TARGET_TRAINERS) {
    try {
      await processTrainer(trainer, dbGameIdByApiName);
    } catch (err) {
      console.error(`❌ Erro inesperado ao processar o treinador ${trainer.page}:`, err.message);
    }

    // Grava todos os logs em tempo real, incluindo o arquivo de páginas quebradas (404)
    if (unmappedTrainers.size > 0) {
      fs.writeFileSync(`${logsDir}/unmapped-trainers.txt`, Array.from(unmappedTrainers).sort().join("\n"), "utf-8");
    }
    if (unmappedGameTitles.size > 0) {
      fs.writeFileSync(`${logsDir}/unmapped-games.txt`, Array.from(unmappedGameTitles).sort().join("\n"), "utf-8");
    }
    if (unmappedPokemon.size > 0) {
      fs.writeFileSync(`${logsDir}/unmapped-pokemon.txt`, Array.from(unmappedPokemon).sort().join("\n"), "utf-8");
    }
    if (unmappedAbilities.size > 0) {
      fs.writeFileSync(`${logsDir}/unmapped-abilities.txt`, Array.from(unmappedAbilities).sort().join("\n"), "utf-8");
    }

    await sleep(DELAY_MS);
  }

  console.log("\nProcesso finalizado com sucesso! Verifique a pasta 'logs' para auditar as pendências e erros 404.");
}

main();