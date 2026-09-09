import fetch from "node-fetch";
import { createClient } from "@supabase/supabase-js";
import "dotenv/config";

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const DELAY_MS = 400;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const TARGET_API_NAME = "firered"; // troque pra "leafgreen" e rode de novo se quiser os dois
const TARGET_VERSION_NAME = "firered";

// Ordem de progressão do Kanto clássico. Ajuste livremente depois via SQL se algo estiver fora de ordem.
const PROGRESSION_ORDER = [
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
];

// Categoriza pra permitir o modo de visualização "por tipo" (rota/cidade/caverna/etc)
function classifyLocation(slug) {
  if (/city|town|plateau/.test(slug)) return "city";
  if (/cave|tunnel|path/.test(slug)) return "cave";
  if (/forest/.test(slug)) return "forest";
  if (/island|seafoam/.test(slug)) return "water";
  if (/route/.test(slug)) return "route";
  return "other";
}

function displayName(slug) {
  return slug
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function getOrder(slug) {
  const idx = PROGRESSION_ORDER.indexOf(slug);
  return idx === -1 ? null : idx + 1;
}

async function resolvePokemonId(pokemonApiName) {
  const { data } = await supabase.from("pokemon").select("id").eq("name", pokemonApiName).maybeSingle();
  return data?.id ?? null;
}

async function main() {
  console.log(`Sincronizando encontros por rota para: ${TARGET_API_NAME}...`);

  const { data: gameRow } = await supabase.from("games").select("id").eq("api_name", TARGET_API_NAME).maybeSingle();
  if (!gameRow) {
    console.error(`Jogo '${TARGET_API_NAME}' não encontrado na tabela games.`);
    return;
  }
  const gameId = gameRow.id;

  const regionRes = await fetch("https://pokeapi.co/api/v2/region/kanto");
  const region = await regionRes.json();

  let totalRows = 0;
  let skippedAreas = 0;

  for (const loc of region.locations) {
    const locRes = await fetch(loc.url);
    const locData = await locRes.json();
    await sleep(DELAY_MS);

    // remove o prefixo "kanto-" do slug pra bater com o PROGRESSION_ORDER
    const cleanSlug = locData.name.replace(/^kanto-/, "");

    for (const areaRef of locData.areas) {
      const areaRes = await fetch(areaRef.url);
      const areaData = await areaRes.json();
      await sleep(DELAY_MS);

      const rows = [];

      for (const encounter of areaData.pokemon_encounters) {
        const versionDetail = encounter.version_details.find((v) => v.version.name === TARGET_VERSION_NAME);
        if (!versionDetail) continue;

        const pokemonId = await resolvePokemonId(encounter.pokemon.name);
        if (!pokemonId) {
          console.warn(`  ⚠ Pokémon não encontrado no banco: ${encounter.pokemon.name}`);
          continue;
        }

        // pega o melhor encontro (maior chance) por método, evitando duplicar linhas quase idênticas
        const byMethod = new Map();
        versionDetail.encounter_details.forEach((d) => {
          const key = d.method.name;
          const existing = byMethod.get(key);
          if (!existing || d.chance > existing.chance) byMethod.set(key, d);
        });

        byMethod.forEach((d) => {
          rows.push({
            game_id: gameId,
            location_name: cleanSlug,
            location_display_name: displayName(cleanSlug),
            location_type: classifyLocation(cleanSlug),
            location_order: getOrder(cleanSlug),
            pokemon_id: pokemonId,
            method: d.method.name,
            min_level: d.min_level,
            max_level: d.max_level,
            chance: d.chance,
          });
        });
      }

      if (rows.length === 0) {
        skippedAreas++;
        continue;
      }

      const { error } = await supabase
        .from("game_route_encounters")
        .upsert(rows, { onConflict: "game_id,location_name,pokemon_id,method,min_level,max_level" });

      if (error) {
        console.error(`  ❌ Erro salvando ${areaData.name}:`, error.message);
      } else {
        totalRows += rows.length;
        console.log(`  ✓ ${areaData.name}: ${rows.length} encontros salvos.`);
      }
    }
  }

  console.log(`\nConcluído. ${totalRows} linhas salvas. ${skippedAreas} áreas sem dado pra ${TARGET_API_NAME}.`);
}

main();