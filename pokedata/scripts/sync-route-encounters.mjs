import fetch from "node-fetch";
import { createClient } from "@supabase/supabase-js";
import "dotenv/config";

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const DELAY_MS = 250;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ==========================================
// MAPA DE PROGRESSÃO CRONOLÓGICA MANUAL
// ==========================================
// Adicione outras regiões aqui conforme você for jogando (ex: "johto", "hoenn")
const PROGRESSION_MAP = {
  "kanto": [
    "pallet-town", "route-1", "viridian-city", "route-22", "route-2",
    "viridian-forest", "pewter-city", "route-3", "mt-moon", "route-4",
    "cerulean-city", "route-24", "route-25", "route-5", "underground-path-5-6",
    "route-6", "vermilion-city", "route-11", "digletts-cave", "route-9",
    "route-10", "rock-tunnel", "lavender-town", "route-8", "route-7",
    "celadon-city", "route-16", "route-17", "route-18", "fuchsia-city",
    "safari-zone", "route-15", "route-14", "route-13", "route-12",
    "route-19", "route-20", "seafoam-islands", "cinnabar-island", "route-21",
    "route-23", "victory-road", "indigo-plateau", "route-26", "route-27",
    "route-28", "cerulean-cave",
  ]
};

function classifyLocation(slug) {
  if (/city|town|plateau|village|resort/.test(slug)) return "city";
  if (/cave|tunnel|path|cavern|hole|mt|mountain|ruins/.test(slug)) return "cave";
  if (/forest|woods|maze/.test(slug)) return "forest";
  if (/island|seafoam|ocean|sea|lake|coast|beach/.test(slug)) return "water";
  if (/route/.test(slug)) return "route";
  return "other";
}

function displayName(slug) {
  return slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function getOrder(regionName, slug, fallbackCounter) {
  const map = PROGRESSION_MAP[regionName];
  if (map) {
    const idx = map.indexOf(slug);
    if (idx !== -1) return idx + 1; // Ordem perfeita do seu mapa!
  }
  // Se não mapeou ainda, joga pro final da lista (+1000)
  return 1000 + fallbackCounter; 
}

async function resolvePokemonId(pokemonApiName) {
  const { data } = await supabase.from("pokemon").select("id").eq("name", pokemonApiName).maybeSingle();
  return data?.id ?? null;
}

async function syncGame(gameRow) {
  try {
    const versionRes = await fetch(`https://pokeapi.co/api/v2/version/${gameRow.api_name}`);
    if (!versionRes.ok) return;
    const versionData = await versionRes.json();
    await sleep(DELAY_MS);

    const groupRes = await fetch(versionData.version_group.url);
    const groupData = await groupRes.json();
    await sleep(DELAY_MS);

    let locationOrderCounter = 1;
    let totalRows = 0;

    for (const regionRef of groupData.regions) {
      console.log(` -> Mapeando região: ${regionRef.name.toUpperCase()}`);
      
      const regionRes = await fetch(regionRef.url);
      const regionData = await regionRes.json();
      await sleep(DELAY_MS);

      for (const loc of regionData.locations) {
        const locRes = await fetch(loc.url);
        const locData = await locRes.json();
        await sleep(DELAY_MS);

        const regexRegion = new RegExp(`^${regionData.name}-`);
        const cleanSlug = locData.name.replace(regexRegion, "");

        let savedLocally = 0;

        for (const areaRef of locData.areas) {
          const areaRes = await fetch(areaRef.url);
          const areaData = await areaRes.json();
          await sleep(DELAY_MS);

          const rows = [];

          for (const encounter of areaData.pokemon_encounters) {
            const versionDetail = encounter.version_details.find((v) => v.version.name === gameRow.api_name);
            if (!versionDetail) continue;

            const pokemonId = await resolvePokemonId(encounter.pokemon.name);
            if (!pokemonId) continue;

            const byMethod = new Map();
            versionDetail.encounter_details.forEach((d) => {
              const key = d.method.name;
              const existing = byMethod.get(key);
              if (!existing || d.chance > existing.chance) byMethod.set(key, d);
            });

            byMethod.forEach((d) => {
              rows.push({
                game_id: gameRow.id,
                location_name: cleanSlug,
                location_display_name: displayName(cleanSlug),
                location_type: classifyLocation(cleanSlug),
                location_order: getOrder(regionData.name, cleanSlug, locationOrderCounter),
                pokemon_id: pokemonId,
                method: d.method.name,
                min_level: d.min_level,
                max_level: d.max_level,
                chance: d.chance,
              });
            });
          }

          if (rows.length > 0) {
            const { error } = await supabase.from("game_route_encounters").upsert(rows, { onConflict: "game_id,location_name,pokemon_id,method,min_level,max_level" });
            if (!error) {
              savedLocally += rows.length;
              totalRows += rows.length;
            }
          }
        }
        
        if (savedLocally > 0) {
           console.log(`    ✓ ${displayName(cleanSlug)}: ${savedLocally} encontros.`);
           locationOrderCounter++; 
        }
      }
    }
    console.log(`🏆 Jogo ${gameRow.title} finalizado! Total: ${totalRows}\n`);
  } catch (err) {
    console.error(`❌ Erro em ${gameRow.api_name}:`, err);
  }
}

async function main() {
  console.log("Preparando para sincronizar Jogos...\n");
  const { data: games } = await supabase.from("games").select("id, api_name, title, generation").lte("generation", 7).order("generation", { ascending: true });

  for (const game of games) {
    console.log(`================================================`);
    console.log(`🎮 INICIANDO: ${game.title}`);
    console.log(`================================================`);
    await syncGame(game);
  }
  console.log("✅ SINCRONIZAÇÃO FINALIZADA!");
}

main();