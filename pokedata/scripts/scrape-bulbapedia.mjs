import fetch from "node-fetch";
import * as cheerio from "cheerio";
import { createClient } from "@supabase/supabase-js";
import "dotenv/config";

// use a SERVICE ROLE key aqui (não a anon key), só localmente, nunca commitar
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

const USER_AGENT = "PokedataApp-EncounterImporter/1.0 (contato: seu-email@exemplo.com)";
const DELAY_MS = 1200; // seja educado com a API deles

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// mapeia o "nome do jogo" que aparece no Bulbapedia -> api_name da sua tabela games
// PRECISA SER AJUSTADO/EXPANDIDO por você depois de ver os nomes reais retornados
const GAME_NAME_MAP = {
  "Sword": "sword",
  "Shield": "shield",
  "Legends: Arceus": "legends-arceus",
  "Scarlet": "scarlet",
  "Violet": "violet",
  "Legends: Z-A": "legends-za"
};

async function fetchRenderedSection(pageTitle) {
  const url = `https://bulbapedia.bulbagarden.net/w/api.php?action=parse&page=${encodeURIComponent(pageTitle)}&prop=text&format=json&formatversion=2`;
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  if (!res.ok) throw new Error(`Falha ao buscar ${pageTitle}: ${res.status}`);
  const data = await res.json();
  return data.parse?.text ?? null;
}

// PASSO DE INSPEÇÃO: rode isso primeiro pra UM pokémon e olhe o HTML salvo,
// antes de confiar no parser abaixo — a estrutura real pode ter mudado.
async function inspectPage(pokemonName) {
  const html = await fetchRenderedSection(`${pokemonName}_(Pokémon)`);
  const fs = await import("fs");
  fs.writeFileSync(`./debug-${pokemonName}.html`, html, "utf-8");
  console.log(`Salvo em debug-${pokemonName}.html — abra e confira a seção "Game locations"`);
}

// Só nos importam esses jogos — os outros (Red, Gold, X/Y, etc.) já são cobertos
// pela API automática + lógica de troca que você já tem no PokemonEncounters.tsx
const TARGET_GAME_MAP = {
  "Sword": ["sword"],
  "Shield": ["shield"],
  "Expansion Pass": ["sword", "shield"], // aparece em ambos, sem distinguir na página
  "Legends: Arceus": ["legends-arceus"],
  "Scarlet": ["scarlet"],
  "Violet": ["violet"],
  "The Hidden Treasure of Area Zero (Scarlet)": ["scarlet"],
  "The Hidden Treasure of Area Zero (Violet)": ["violet"],
};

// termos que não são localizações de verdade, não vale inserir
const SKIP_LOCATION_REGEX = /^(Trade|Unobtainable|Reward for|Breed\b)/i;
const FORM_ANNOTATION_REGEX = /\((Kantonian|Alolan|Galarian|Hisuian|Paldean)\s*Form\)/i;

function extractLocationSegments($, contentTd) {
  const html = $.html(contentTd);
  const parts = html.split(/<br\s*\/?>/i);

  return parts
    .map((part) => {
      const $frag = cheerio.load(`<div>${part}</div>`);
      let text = $frag("div").text().replace(/\s+/g, " ").trim();
      text = text.replace(/\*\s*$/, "").trim(); // remove marcador de nota-de-rodapé "*"
      const formMatch = text.match(FORM_ANNOTATION_REGEX);
      const form = formMatch ? formMatch[1].toLowerCase() : null;
      const location = text.replace(FORM_ANNOTATION_REGEX, "").trim();
      return { location, form };
    })
    .filter((p) => p.location && !SKIP_LOCATION_REGEX.test(p.location));
}

function parseGameLocationsTable(html) {
  const $ = cheerio.load(html);
  const outerTable = $("span#Game_locations").closest("h3").nextAll("table.roundy").first();
  if (!outerTable.length) return [];

  const rows = [];
  outerTable.find("tr").each((_, trEl) => {
    const tr = $(trEl);
    const ths = tr.children("th");
    const tds = tr.children("td");
    if (ths.length === 0 || tds.length === 0) return;

    const gameNames = [];
    ths.each((_, thEl) => {
      const a = $(thEl).find("a").first();
      if (a.length) gameNames.push(a.text().trim());
    });
    if (gameNames.length === 0) return; // linha de cabeçalho de geração, ignora

    const contentTd = tds.last();
    const segments = extractLocationSegments($, contentTd);
    if (segments.length === 0) return;

    gameNames.forEach((gameName) => {
      if (!TARGET_GAME_MAP[gameName]) return; // fora do nosso interesse, ignora
      segments.forEach((seg) => rows.push({ gameName, ...seg }));
    });
  });

  return rows;
}

// Resolve o pokemon_id certo (base ou forma alternativa) a partir da anotação de forma
async function resolvePokemonId(basePokemonId, form) {
  if (!form) return basePokemonId;
  const { data } = await supabase
    .from("pokemon")
    .select("id, form_name")
    .eq("base_species_id", basePokemonId);

  const match = (data ?? []).find((p) =>
    p.form_name?.toLowerCase().includes(form.toLowerCase())
  );
  return match ? match.id : basePokemonId; // se não achar a forma, cai pro base como fallback
}

const DRY_RUN = false; // deixe true pra só conferir no console antes de gravar no banco

async function importPokemon(basePokemonId, pokemonName, dbGameIdByApiName) {
  console.log(`\nProcessando ${pokemonName}...`);
  const html = await fetchRenderedSection(`${pokemonName}_(Pokémon)`);
  if (!html) {
    console.log(`  Página não encontrada.`);
    return;
  }

  const parsedRows = parseGameLocationsTable(html);
  if (parsedRows.length === 0) {
    console.log(`  Nenhuma entrada relevante encontrada (Sword/Shield/PLA/Scarlet/Violet).`);
    return;
  }

  const finalRows = [];
  for (const row of parsedRows) {
    const pokemonId = await resolvePokemonId(basePokemonId, row.form);
    const apiNames = TARGET_GAME_MAP[row.gameName];

    for (const apiName of apiNames) {
      const gameId = dbGameIdByApiName[apiName];
      if (!gameId) continue;

      finalRows.push({
        pokemon_id: pokemonId,
        game_id: gameId,
        location: row.location,
        notes: `Importado do Bulbapedia (linha: "${row.gameName}") — revisar`,
        source_url: `https://bulbapedia.bulbagarden.net/wiki/${pokemonName}_(Pokémon)`,
        source: "bulbapedia_import",
      });
    }
  }

  if (finalRows.length === 0) {
    console.log(`  Nada pra inserir (jogos não mapeados no banco).`);
    return;
  }

  if (DRY_RUN) {
    console.log(`  [DRY RUN] ${finalRows.length} registros seriam inseridos:`);
    console.table(finalRows.map((r) => ({ pokemon_id: r.pokemon_id, game_id: r.game_id, location: r.location })));
    return;
  }

  const { error } = await supabase.from("manual_encounters").insert(finalRows);
  if (error) console.error(`  Erro ao salvar: ${error.message}`);
  else console.log(`  ${finalRows.length} registros inseridos.`);
}

async function main() {
  const { data: games } = await supabase.from("games").select("id, api_name");
  const dbGameIdByApiName = Object.fromEntries(games.map((g) => [g.api_name, g.id]));

  const pilotList = [{ id: 37, name: "Vulpix" }]; // confirme esse ID no seu banco

  for (const p of pilotList) {
    await importPokemon(p.id, p.name, dbGameIdByApiName);
    await sleep(DELAY_MS);
  }
}

// Descomente UMA das linhas abaixo pra rodar:
//inspectPage("Vulpix");   // 1º: rode isso, abra o HTML salvo, ajuste os seletores
 main();                  // 2º: só depois de validar o parser