import { createClient } from "@supabase/supabase-js";
import "dotenv/config";

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

const PROGRESSION_MAP = {
  "galar": [
    "postwick", "route-1", "wedgehurst", "slumbering-weald", "route-2", 
    "wild-area", "special-encounters"
  ],
  "paldea": [
    "cabo-poco", "poco-path", "los-platos", "south-province-area-one", 
    "mesagoza", "special-encounters"
  ]
};

function slugify(text) {
  if (!text) return "unknown-route";
  return text.toString().toLowerCase().trim()
    .replace(/\s+/g, '-')           
    .replace(/[^\w\-]+/g, '')       
    .replace(/\-\-+/g, '-');        
}

function classifyLocation(slug) {
  if (slug === "special-encounters") return "other";
  if (/city|town|village|resort|postwick|wedgehurst|motostoke|hammerlocke|wyndon|mesagoza/.test(slug)) return "city";
  if (/cave|tunnel|path|cavern|hole|mt|mountain|ruins|mine/.test(slug)) return "cave";
  if (/forest|woods|maze|slumbering|tangle|thicket/.test(slug)) return "forest";
  if (/island|ocean|sea|lake|coast|beach|river/.test(slug)) return "water";
  if (/wild-area|province|area|lair/.test(slug)) return "wild-area";
  if (/route/.test(slug)) return "route";
  return "other";
}

function getOrder(regionName, slug, fallbackCounter) {
  if (slug === "special-encounters") return 9999; // Sempre joga para o final da tela

  const map = PROGRESSION_MAP[regionName];
  if (map) {
    const idx = map.indexOf(slug);
    if (idx !== -1) return idx + 1;
  }
  return 1000 + fallbackCounter; 
}

function parseLevel(levelString) {
  if (!levelString) return { min: null, max: null };
  const parts = levelString.split('-').map(s => parseInt(s.trim()));
  if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
    return { min: parts[0], max: parts[1] };
  } else if (parts.length === 1 && !isNaN(parts[0])) {
    return { min: parts[0], max: parts[0] };
  }
  return { min: null, max: null };
}

// ==========================================
// MÁGICA: O LIMPADOR INTELIGENTE DE ROTAS
// ==========================================
function parseLocations(rawLocation) {
  const lowerLoc = rawLocation.toLowerCase();

  // 1. FILTRO DE EVENTOS (Remove lixo que quebra os Exclusivos)
  if (lowerLoc.includes("news") || lowerLoc.includes("event") || lowerLoc.includes("home") || lowerLoc.includes("mystery gift")) {
    return { locations: [], methodExtra: "" }; // Ignora completamente
  }

  // 2. AGRUPADOR DE ESPECIAIS (Evoluções, Fósseis, Presentes)
  if (lowerLoc.includes("evolve") || lowerLoc.includes("received") || lowerLoc.includes("redeem") || lowerLoc.includes("only one")) {
    return { 
      locations: ["Special Encounters & Evolutions"], 
      methodExtra: rawLocation.trim() // Salva o texto original inteiro como o método
    };
  }

  // 3. SEPARADOR DE ROTAS COMUNS E MÉTODOS (Ex: Max Raid)
  let methodExtra = "";
  let cleanLoc = rawLocation;
  
  const parenRegex = /\((.*?)\)/g;
  let match;
  const extras = [];
  while ((match = parenRegex.exec(rawLocation)) !== null) {
    extras.push(match[1]);
  }
  
  if (extras.length > 0) {
    methodExtra = extras.join(" / ");
    cleanLoc = cleanLoc.replace(/\((.*?)\)/g, "").trim();
  }

  cleanLoc = cleanLoc.replace(/Routes?\s+([0-9\s,and]+)/gi, (match, p1) => {
    const nums = p1.split(/,|and/i).map(n => n.trim()).filter(n => n && !isNaN(n));
    return nums.map(n => "Route " + n).join(", ") + ", ";
  });

  cleanLoc = cleanLoc.replace(/\*/g, '').replace(/,\s*$/, '').trim();
  let splitLocs = cleanLoc.split(/,| and /i).map(l => l.trim()).filter(l => l.length > 0);

  return { locations: splitLocs, methodExtra };
}

async function syncManualEncounters() {
  console.log("🚀 Iniciando migração INTELIGENTE de Manual Encounters...\n");

  const { data: games } = await supabase
    .from("games")
    .select("id, api_name, title")
    .gte("generation", 8)
    .order("generation", { ascending: true });

  if (!games || games.length === 0) return;

  for (const game of games) {
    console.log(`================================================`);
    console.log(`🎮 INICIANDO: ${game.title}`);
    
    // PAGINAÇÃO
    let allManualData = [];
    let page = 0;
    const PAGE_SIZE = 1000;
    let hasMore = true;

    while (hasMore) {
      const from = page * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;

      const { data, error } = await supabase
        .from("manual_encounters")
        .select("pokemon_id, location, method, level_range")
        .eq("game_id", game.id)
        .neq("location", "__TRADE_EXCLUSIVE__")
        .range(from, to); 

      if (error) {
        console.error("   ❌ Erro ao buscar dados:", error.message);
        hasMore = false; break;
      }

      if (data && data.length > 0) {
        allManualData.push(...data);
        if (data.length < PAGE_SIZE) hasMore = false;
        else page++;
      } else {
        hasMore = false;
      }
    }

    if (allManualData.length === 0) continue;

    const rowsToUpsert = [];
    const uniqueLocations = new Set();
    
    for (const enc of allManualData) {
      const levels = parseLevel(enc.level_range);

      let regionStr = "unknown";
      if (game.api_name.includes("sword") || game.api_name.includes("shield")) regionStr = "galar";
      if (game.api_name.includes("scarlet") || game.api_name.includes("violet")) regionStr = "paldea";
      if (game.api_name.includes("arceus")) regionStr = "hisui";

      // Usa o Limpador Inteligente
      const { locations, methodExtra } = parseLocations(enc.location);

      for (const displayLoc of locations) {
        const slugLoc = slugify(displayLoc);
        uniqueLocations.add(slugLoc);

        // Formata o método de forma inteligente
        let finalMethod = "";
        if (slugLoc === "special-encounters") {
          finalMethod = methodExtra; // Ignora o método original se for especial (fica só a string)
        } else {
          let baseMethod = enc.method ? enc.method.toLowerCase() : "walk";
          finalMethod = methodExtra ? `${baseMethod} (${methodExtra})` : baseMethod;
        }

        rowsToUpsert.push({
          game_id: game.id,
          location_name: slugLoc,
          location_display_name: displayLoc,
          location_type: classifyLocation(slugLoc),
          location_order: getOrder(regionStr, slugLoc, uniqueLocations.size),
          pokemon_id: enc.pokemon_id,
          method: finalMethod,
          min_level: levels.min,
          max_level: levels.max,
          chance: null 
        });
      }
    }

    console.log(` -> Apagando rotas antigas/sujas do jogo ${game.title}...`);
    await supabase.from("game_route_encounters").delete().eq("game_id", game.id);

    console.log(` -> Inserindo ${rowsToUpsert.length} registros estruturados...`);

    const BATCH_SIZE = 500;
    let inserted = 0;
    for (let i = 0; i < rowsToUpsert.length; i += BATCH_SIZE) {
      const batch = rowsToUpsert.slice(i, i + BATCH_SIZE);
      const { error } = await supabase
        .from("game_route_encounters")
        .upsert(batch, { onConflict: "game_id,location_name,pokemon_id,method,min_level,max_level" });
      
      if (!error) inserted += batch.length;
    }
    console.log(`✅ ${inserted} registros limpos salvos para ${game.title}!\n`);
  }
  console.log("🎉 MIGRAÇÃO FINALIZADA COM SUCESSO!");
}

syncManualEncounters();