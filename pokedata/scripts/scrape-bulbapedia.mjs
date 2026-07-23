import fetch from "node-fetch";
import * as cheerio from "cheerio";
import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import "dotenv/config";

// use a SERVICE ROLE key aqui (não a anon key), só localmente, nunca commitar
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

const USER_AGENT = "PokedataApp-EncounterImporter/1.0 (contato: seu-email@exemplo.com)";
const DELAY_MS = 1200; // seja educado com a API deles

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchRenderedSection(pageTitle) {
  const url = `https://bulbapedia.bulbagarden.net/w/api.php?action=parse&page=${encodeURIComponent(pageTitle)}&prop=text&format=json&formatversion=2`;
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  if (!res.ok) throw new Error(`Falha ao buscar a página (HTTP ${res.status})`);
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

const unmappedGameNames = new Set();
const TARGET_GAME_MAP = {
  "Sword": ["sword"],
  "Shield": ["shield"],
  "Expansion Pass": ["sword", "shield"],
  "Legends: Arceus": ["legends-arceus"],
  "Scarlet": ["scarlet"],
  "Violet": ["violet"],
  "The Hidden Treasure of Area Zero": ["scarlet","violet"],
  "The Indigo Disk": ["scarlet","violet"],
  "Legends: Z-A": ["legends-za"],
  "Brilliant Diamond": ["brilliant-diamond"],
  "Shining Pearl":["shining-pearl"]
};

// Dicionário para tratar Pokémon com caracteres especiais que a lógica de split não resolve
const BULBAPEDIA_EXCEPTIONS = {
  "nidoran-f": "Nidoran♀",
  "nidoran-m": "Nidoran♂",
  "farfetchd": "Farfetch'd",
  "sirfetchd": "Sirfetch'd",
  "mr-mime": "Mr._Mime",
  "mime-jr": "Mime_Jr.",
  "mr-rime": "Mr._Rime",
  "flabebe": "Flabébé",
  "type-null": "Type:_Null",
  // Pokémon que realmente mantêm o hífen na wiki
  "ho-oh": "Ho-Oh",
  "porygon-z": "Porygon-Z",
  "jangmo-o": "Jangmo-o",
  "hakamo-o": "Hakamo-o",
  "kommo-o": "Kommo-o",
  "ting-lu": "Ting-Lu",
  "wo-chien": "Wo-Chien",
  "chien-pao": "Chien-Pao",
  "chi-yu": "Chi-Yu"
};

// Transforma o nome da PokéAPI na string exata que o Bulbapedia espera
function getBulbapediaTitle(apiName) {
  if (BULBAPEDIA_EXCEPTIONS[apiName]) {
    return BULBAPEDIA_EXCEPTIONS[apiName];
  }

  return apiName
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join('_');
}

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
    if (!TARGET_GAME_MAP[gameName]) {
      unmappedGameNames.add(gameName); 
      return;
    }
    segments.forEach((seg) => rows.push({ gameName, ...seg }));
  });
  });

  return rows;
}

const FORM_LABEL_TO_DB_FORM = {
  kantonian: null, 
  alolan: "alola",
  galarian: "galar",
  hisuian: "hisui",
  paldean: "paldea",
};

async function resolvePokemonId(basePokemonId, formLabel) {
  if (!formLabel) return basePokemonId;

  const dbFormKey = FORM_LABEL_TO_DB_FORM[formLabel];
  if (!dbFormKey) return basePokemonId; 

  const { data } = await supabase
    .from("pokemon")
    .select("id, form_name")
    .eq("base_species_id", basePokemonId);

  const match = (data ?? []).find((p) =>
    p.form_name?.toLowerCase().includes(dbFormKey)
  );

  if (!match) {
    console.warn(`  ⚠ Forma "${formLabel}" (esperado "${dbFormKey}") não encontrada no banco pro pokemon_id base ${basePokemonId}. Usando base como fallback.`);
  }

  return match ? match.id : basePokemonId;
}

const DRY_RUN = false; 

async function importPokemon(basePokemonId, pokemonName, dbGameIdByApiName) {
  console.log(`\nProcessando ${pokemonName}...`);
  const html = await fetchRenderedSection(`${pokemonName}_(Pokémon)`);
  
  // Agora Lançamos um erro em vez de dar return
  if (!html) {
    throw new Error(`Página não encontrada.`);
  }

  const parsedRows = parseGameLocationsTable(html);
  if (parsedRows.length === 0) {
    throw new Error(`Nenhuma entrada relevante encontrada na tabela de Localização.`);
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
    throw new Error(`Nada pra inserir (jogos não mapeados no banco).`);
  }

  if (DRY_RUN) {
    console.log(`  [DRY RUN] ${finalRows.length} registros seriam inseridos.`);
    return;
  }

  const { error } = await supabase.from("manual_encounters").insert(finalRows);
  if (error) {
    throw new Error(`Erro ao salvar no banco: ${error.message}`);
  } else {
    console.log(`  ${finalRows.length} registros inseridos.`);
  }
}

async function main() {
  const PROGRESS_FILE = "./import-progress.json";
  const ERROR_LOG_FILE = "./import-errors.log";

  function loadProgress() {
    if (!fs.existsSync(PROGRESS_FILE)) return { done: [], failed: [] };
    return JSON.parse(fs.readFileSync(PROGRESS_FILE, "utf-8"));
  }

  function saveProgress(progress) {
    fs.writeFileSync(PROGRESS_FILE, JSON.stringify(progress, null, 2), "utf-8");
  }

  function logError(message) {
    fs.appendFileSync(ERROR_LOG_FILE, `[${new Date().toISOString()}] ${message}\n`, "utf-8");
  }

  async function fetchAllBasePokemon() {
    let allData = [];
    let start = 0;
    const step = 1000;
    
    while (true) {
      const { data, error } = await supabase
        .from("pokemon")
        .select("id, name")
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

  async function alreadyImported(basePokemonId) {
    const { data } = await supabase
      .from("pokemon")
      .select("id")
      .or(`id.eq.${basePokemonId},base_species_id.eq.${basePokemonId}`);

    const ids = (data ?? []).map((p) => p.id);
    if (ids.length === 0) return false;

    const { count } = await supabase
      .from("manual_encounters")
      .select("id", { count: "exact", head: true })
      .in("pokemon_id", ids)
      .eq("source", "bulbapedia_import");

    return (count ?? 0) > 0;
  }

  const { data: games } = await supabase.from("games").select("id, api_name");
  const dbGameIdByApiName = Object.fromEntries(games.map((g) => [g.api_name, g.id]));

  const allPokemon = await fetchAllBasePokemon(); 
  const progress = loadProgress();
  const doneSet = new Set(progress.done);

  console.log(`Total de espécies no banco: ${allPokemon.length}`);
  console.log(`Já processadas com sucesso: ${doneSet.size}`);
  console.log(`Na fila de falhas (tentando novamente): ${progress.failed.length}`);

  for (const p of allPokemon) {
    if (doneSet.has(p.id)) {
      continue; 
    }

    const skip = await alreadyImported(p.id);
    if (skip) {
      console.log(`[SKIP] ${p.name} já tem dados importados, pulando.`);
      progress.done.push(p.id);
      saveProgress(progress);
      continue;
    }

    try {
      const pageName = getBulbapediaTitle(p.name);
      await importPokemon(p.id, pageName, dbGameIdByApiName);
      
      progress.done.push(p.id);
      
      // Se deu sucesso, remove do array de failed (caso ele estivesse lá antes)
      progress.failed = progress.failed.filter(f => f.id !== p.id);
      
    } catch (err) {
      console.error(`[ERRO] ${p.name}: ${err.message}`);
      logError(`${p.name} (id ${p.id}): ${err.message}`);
      
      // Evita duplicar no array de failed
      const existingFailIndex = progress.failed.findIndex(f => f.id === p.id);
      if (existingFailIndex >= 0) {
        progress.failed[existingFailIndex].error = err.message;
      } else {
        progress.failed.push({ id: p.id, name: p.name, error: err.message });
      }
    }

    saveProgress(progress); 
    await sleep(DELAY_MS);
  }

  if (unmappedGameNames.size > 0) {
    fs.writeFileSync(
      "./unmapped-game-names.txt",
      Array.from(unmappedGameNames).sort().join("\n"),
      "utf-8"
    );
    console.log(`\n⚠ ${unmappedGameNames.size} nomes de jogo não mapeados salvos em unmapped-game-names.txt`);
  }

  console.log(`\nConcluído. ${progress.done.length} processados, ${progress.failed.length} com erro.`);
}

main();