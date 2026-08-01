"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import { Loader2, ShieldAlert, Database, Swords, Package, Zap, MapPin, ArrowRight } from "lucide-react";
import Header from "../../components/Header";
import { countManualEncounters } from "../../lib/manualEncounters";


export default function AdminPanelPage() {
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);

const [manualCount, setManualCount] = useState<number | null>(null);
  
  // Estados de progresso e logs
  const [pokeProgress, setPokeProgress] = useState(0);
  const [isPokeRunning, setIsPokeRunning] = useState(false);
  const [pokeLog, setPokeLog] = useState<string[]>([]);

  const [moveProgress, setMoveProgress] = useState(0);
  const [isMoveRunning, setIsMoveRunning] = useState(false);
  const [moveLog, setMoveLog] = useState<string[]>([]);
  const [totalMovesCount, setTotalMovesCount] = useState(918);

  const [itemProgress, setItemProgress] = useState(0);
  const [isItemRunning, setIsItemRunning] = useState(false);
  const [itemLog, setItemLog] = useState<string[]>([]);

  const [isDexRunning, setIsDexRunning] = useState(false);
  const [dexProgress, setDexProgress] = useState(0);
  const [dexLog, setDexLog] = useState<string[]>([]);

  // NOVOS ESTADOS PARA HABILIDADES
  const [abilityProgress, setAbilityProgress] = useState(0);
  const [isAbilityRunning, setIsAbilityRunning] = useState(false);
  const [abilityLog, setAbilityLog] = useState<string[]>([]);
  const [totalAbilitiesCount, setTotalAbilitiesCount] = useState(307);

  useEffect(() => {
  countManualEncounters().then(setManualCount).catch(() => setManualCount(0));
}, []);

  useEffect(() => {
    const checkAdmin = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.push("/login");
      const { data } = await supabase.from("profiles").select("is_admin").eq("id", user.id).single();
      setIsAdmin(data?.is_admin === true);
    };
    checkAdmin();
  }, [router]);

  const addPokeLog = (msg: string) => setPokeLog(prev => [msg, ...prev]);
  const addMoveLog = (msg: string) => setMoveLog(prev => [msg, ...prev]);
  const addItemLog = (msg: string) => setItemLog(prev => [msg, ...prev]);
  const addAbilityLog = (msg: string) => setAbilityLog(prev => [msg, ...prev]);

  const runPokedexSync = async () => {
    setIsDexRunning(true);
    setDexLog(["Iniciando a carga global de Pokédexes..."]);
    setDexProgress(0);
    
    try {
      const { data: dexes, error } = await supabase.from("game_pokedexes").select("id, pokedex_api_id, name");
      if (error) throw error;
      
      if (!dexes || dexes.length === 0) {
        setDexLog(["⚠️ Nenhuma Pokédex cadastrada no banco. Popule a tabela game_pokedexes primeiro."]);
        return;
      }
      
      setDexLog(prev => [`Encontradas ${dexes.length} Pokédexes. Iniciando sincronização...`, ...prev]);

      for (let i = 0; i < dexes.length; i++) {
        const dex = dexes[i];
        setDexLog(prev => [`Sincronizando: ${dex.name} (ID: ${dex.pokedex_api_id})...`, ...prev]);

        const res = await fetch(`https://pokeapi.co/api/v2/pokedex/${dex.pokedex_api_id}/`);
        if (!res.ok) throw new Error(`Falha ao buscar Pokédex ${dex.pokedex_api_id}`);
        
        const data = await res.json();

        const relations = data.pokemon_entries.map((entry: any) => {
          const urlParts = entry.pokemon_species.url.split("/");
          const pokeId = parseInt(urlParts[urlParts.length - 2]);
          return { 
            pokedex_id: dex.id, 
            pokemon_id: pokeId,
            entry_number: entry.entry_number
          };
        });

        const { error: insertError } = await supabase
          .from("game_pokedex_pokemon")
          .upsert(relations, { onConflict: 'pokedex_id,pokemon_id' });

        if (insertError) throw insertError;

        setDexProgress(((i + 1) / dexes.length) * 100);
        await new Promise(resolve => setTimeout(resolve, 500));
      }
      
      setDexLog(prev => ["✅ Sincronização completa de todas as Pokédexes!", ...prev]);
    } catch (err: any) {
      setDexLog(prev => [`❌ Erro crítico: ${err.message}`, ...prev]);
    } finally {
      setIsDexRunning(false);
    }
  };

const runPokemonSync = async () => {
    setIsPokeRunning(true);
    setPokeProgress(0);
    setPokeLog([]);
    addPokeLog("Iniciando a Grande Carga da Pokédex...");
    
    const TOTAL_SPECIES = 1025;
    const BATCH_SIZE = 20;

    try {
      const { data: dbTypes } = await supabase.from("type").select("id, name");
      if (!dbTypes) throw new Error("Não foi possível carregar os Tipos.");

      for (let offset = 0; offset < TOTAL_SPECIES; offset += BATCH_SIZE) {
        addPokeLog(`Buscando Espécies ${offset + 1} a ${Math.min(offset + BATCH_SIZE, TOTAL_SPECIES)}...`);
        const resSpeciesList = await fetch(`https://pokeapi.co/api/v2/pokemon-species?limit=${BATCH_SIZE}&offset=${offset}`);
        const speciesListData = await resSpeciesList.json();

        const pokemonBatch: any[] = [];
        const relationsBatch: any[] = [];

        await Promise.all(speciesListData.results.map(async (speciesRef: any) => {
          const resSpecDetail = await fetch(speciesRef.url);
          const specDetail = await resSpecDetail.json();
          const flavorEntry = specDetail.flavor_text_entries.find((f: any) => f.language.name === "en");
          const pokedexText = flavorEntry ? flavorEntry.flavor_text.replace(/[\n\f\r]/g, " ") : "Sem descrição na Pokédex.";

          const genusEntry = specDetail.genera.find((g: any) => g.language.name === "en");
          const genusText = genusEntry ? genusEntry.genus : null;

          // Captura a propriedade da espécie (true ou false)
          const hasGenderDifferences = Boolean(specDetail.has_gender_differences);

          await Promise.all(specDetail.varieties.map(async (variety: any) => {
            const resPoke = await fetch(variety.pokemon.url);
            const pokeDetail = await resPoke.json();
            const baseStats = pokeDetail.stats.reduce((acc: any, s: any) => {
            const map: Record<string, string> = {
              'hp': 'base_hp', 'attack': 'base_atk', 'defense': 'base_def',
              'special-attack': 'base_spa', 'special-defense': 'base_spd', 'speed': 'base_spe'
            };
            if (map[s.stat.name]) acc[map[s.stat.name]] = s.base_stat;
            return acc;
          }, {});

            let formName = "default";
            if (!variety.is_default) formName = pokeDetail.name.replace(`${specDetail.name}-`, "");

            const presentInGames = new Set<string>();
            pokeDetail.game_indices.forEach((g: any) => presentInGames.add(g.version.name));
            pokeDetail.moves.forEach((m: any) => m.version_group_details.forEach((vgd: any) => presentInGames.add(vgd.version_group.name)));

            pokemonBatch.push({
              id: pokeDetail.id,
              name: pokeDetail.name,
              base_experience: pokeDetail.base_experience,
              height: pokeDetail.height,
              weight: pokeDetail.weight,
              species_url: speciesRef.url,
              sprite_default: pokeDetail.sprites.other["official-artwork"].front_default || pokeDetail.sprites.front_default,
              sprite_shiny: pokeDetail.sprites.other["official-artwork"].front_shiny || pokeDetail.sprites.front_shiny,
              cry_url: pokeDetail.cries?.latest || pokeDetail.cries?.legacy || null, // NOVO
              is_default: variety.is_default,
              base_species_id: variety.is_default ? null : specDetail.id,
              form_name: formName,
              pokedex_text: pokedexText,
              capture_rate: specDetail.capture_rate,
              is_legendary: specDetail.is_legendary,
              is_mythical: specDetail.is_mythical,
              genus: genusText,
              has_gender_differences: hasGenderDifferences, // <--- ADICIONADO AQUI
              games: Array.from(presentInGames),
              base_hp: baseStats.base_hp || 0,
              base_atk: baseStats.base_atk || 0,
              base_def: baseStats.base_def || 0,
              base_spa: baseStats.base_spa || 0,
              base_spd: baseStats.base_spd || 0,
              base_spe: baseStats.base_spe || 0
            });
            
            for (const t of pokeDetail.types) {
              const typeObj = dbTypes.find(type => type.name === t.type.name);
              if (typeObj) relationsBatch.push({ pokemon_id: pokeDetail.id, type_id: typeObj.id, slot: t.slot });
            }
          }));
        }));

        const { error: pokeError } = await supabase.from("pokemon").upsert(pokemonBatch, { onConflict: "id" });
        if (pokeError) throw pokeError;
        const { error: relError } = await supabase.from("pokemon_type").upsert(relationsBatch, { onConflict: "pokemon_id,type_id" });
        if (relError) throw relError;

        setPokeProgress(Math.min(offset + BATCH_SIZE, TOTAL_SPECIES));
      }
      addPokeLog("✅ Sincronização de Pokémon, Genus, Gênero e Mapeamento de Jogos concluída!");
    } catch (err: any) { addPokeLog(`❌ Erro: ${err.message}`); } finally { setIsPokeRunning(false); }
  };

  const runMovesSync = async () => {
    setIsMoveRunning(true);
    setMoveProgress(0);
    setMoveLog([]);
    addMoveLog("Iniciando Sincronização de Moves...");

    const BATCH_SIZE = 50;

    try {
      const { data: dbTypes } = await supabase.from("type").select("id, name");
      const initialRes = await fetch("https://pokeapi.co/api/v2/move?limit=1");
      const initialData = await initialRes.json();
      const totalMoves = initialData.count;
      setTotalMovesCount(totalMoves);

      for (let offset = 0; offset < totalMoves; offset += BATCH_SIZE) {
        addMoveLog(`Buscando Golpes do ID ${offset + 1} ao ${Math.min(offset + BATCH_SIZE, totalMoves)}...`);
        const resList = await fetch(`https://pokeapi.co/api/v2/move?limit=${BATCH_SIZE}&offset=${offset}`);
        const listData = await resList.json();

        const movesBatch: any[] = [];
        await Promise.all(listData.results.map(async (item: any) => {
          const resDetail = await fetch(item.url);
          const detail = await resDetail.json();
          
          const englishEffect = detail.effect_entries?.find((e: any) => e.language.name === "en");
          const englishFlavor = detail.flavor_text_entries?.filter((f: any) => f.language.name === "en")?.pop(); 

          const matchedType = dbTypes?.find(t => t.name === detail.type.name);

          movesBatch.push({
            id: detail.id,
            name: detail.name,
            accuracy: detail.accuracy,
            power: detail.power,
            pp: detail.pp,
            priority: detail.priority,
            damage_class: detail.damage_class?.name || "status",
            type_id: matchedType ? matchedType.id : null,
            effect_short: englishEffect ? englishEffect.short_effect : null,
            effect: englishEffect ? englishEffect.effect : null,
            effect_full: englishFlavor ? englishFlavor.flavor_text.replace(/[\n\f\r]/g, " ") : null
          });
        }));

        const { error } = await supabase.from("move").upsert(movesBatch, { onConflict: "id" });
        if (error) throw error;
        setMoveProgress(Math.min(offset + BATCH_SIZE, totalMoves));
      }
      addMoveLog("✅ Sincronização de Moves concluída!");
    } catch (error: any) { addMoveLog(`❌ Erro: ${error.message}`); } finally { setIsMoveRunning(false); }
  };

const runItemsSync = async () => {
    setIsItemRunning(true);
    setItemProgress(0);
    setItemLog([]);
    addItemLog("Iniciando Sincronização de Itens...");

    const BATCH_SIZE = 50;
    
    // Configurações para a busca de sprites faltantes
    const BASE_SPRITE_URL = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items";
    const SPRITE_FOLDERS = [
      "", // raiz
      "/berries",
      "/dreamworld",
      "/gen3",
      "/gen5",
      "/gen8",
      "/gen9",
      "/underground"
    ];

    // Função que procura a imagem em todas as pastas simultaneamente
    const findFallbackSprite = async (itemName: string) => {
      try {
        // Promise.any resolve assim que a primeira requisição tiver sucesso (res.ok === true)
        const validUrl = await Promise.any(
          SPRITE_FOLDERS.map(async (folder) => {
            const testUrl = `${BASE_SPRITE_URL}${folder}/${itemName}.png`;
            const res = await fetch(testUrl, { method: "HEAD" });
            if (res.ok) return testUrl;
            throw new Error("Not found");
          })
        );
        return validUrl;
      } catch (e) {
        return null; // Nenhuma das pastas tinha o arquivo PNG
      }
    };

    try {
      const initialRes = await fetch("https://pokeapi.co/api/v2/item?limit=1");
      const initialData = await initialRes.json();
      const totalItems = initialData.count;

      for (let offset = 0; offset < totalItems; offset += BATCH_SIZE) {
        addItemLog(`Buscando Itens ${offset + 1} a ${Math.min(offset + BATCH_SIZE, totalItems)}...`);
        const resList = await fetch(`https://pokeapi.co/api/v2/item?limit=${BATCH_SIZE}&offset=${offset}`);
        const listData = await resList.json();

        const itemsBatch: any[] = [];
        await Promise.all(listData.results.map(async (item: any) => {
          const resDetail = await fetch(item.url);
          const detail = await resDetail.json();
          
          const englishEffect = detail.effect_entries?.find((e: any) => e.language.name === "en");
          const itemCategory = detail.category?.name || null;

          // Validação e busca dinâmica da Sprite
          let finalSprite = detail.sprites?.default;
          if (!finalSprite) {
            finalSprite = await findFallbackSprite(detail.name);
          }

          itemsBatch.push({
            id: detail.id,
            name: detail.name,
            sprite: finalSprite, // <--- Sprite verificada sendo salva aqui
            effect: englishEffect ? englishEffect.short_effect : null,
            category: itemCategory
          });
        }));

        const { error } = await supabase.from("item").upsert(itemsBatch, { onConflict: "id" });
        if (error) throw error;
        setItemProgress(Math.min(offset + BATCH_SIZE, totalItems));
      }
      addItemLog("✅ Sincronização de Itens concluída com busca avançada de sprites!");
    } catch (error: any) { 
      addItemLog(`❌ Erro nos Itens: ${error.message}`); 
    } finally { 
      setIsItemRunning(false); 
    }
  };

  const runAbilitiesSync = async () => {
    setIsAbilityRunning(true);
    setAbilityProgress(0);
    setAbilityLog([]);
    addAbilityLog("Iniciando Sincronização de Abilities...");
    
    try {
      const resCount = await fetch("https://pokeapi.co/api/v2/ability?limit=1");
      const countData = await resCount.json();
      const total = countData.count;
      setTotalAbilitiesCount(total);

      const BATCH_SIZE = 50;
      for (let offset = 0; offset < total; offset += BATCH_SIZE) {
        addAbilityLog(`Buscando Abilities ${offset + 1} a ${Math.min(offset + BATCH_SIZE, total)}...`);
        const resList = await fetch(`https://pokeapi.co/api/v2/ability?limit=${BATCH_SIZE}&offset=${offset}`);
        const listData = await resList.json();

        const abilitiesBatch = await Promise.all(listData.results.map(async (item: any) => {
          const resDetail = await fetch(item.url);
          const d = await resDetail.json();
          const effect = d.effect_entries?.find((e: any) => e.language.name === "en");
          
          return {
            id: d.id,
            name: d.name.replace(/-/g, " "),
            effect_short: effect?.short_effect || null,
            effect: effect?.effect || null,
            is_hidden: false
          };
        }));

        const { error } = await supabase.from("ability").upsert(abilitiesBatch, { onConflict: "id" });
        if (error) throw error;
        
        setAbilityProgress(Math.min(offset + BATCH_SIZE, total));
      }
      addAbilityLog("✅ Sincronização de Abilities concluída!");
    } catch (err: any) {
      addAbilityLog(`❌ Erro Abilities: ${err.message}`);
    } finally {
      setIsAbilityRunning(false);
    }
  };

  if (isAdmin === null) return (
    <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center gap-4 animate-fade-in">
      <Loader2 className="w-12 h-12 text-[#00E5FF] animate-spin" />
    </div>
  );
  
  if (!isAdmin) return (
    <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center p-6 text-center animate-fade-in">
      <div className="bg-gray-800 border-4 border-gray-950 p-8 rounded-3xl shadow-neo max-w-sm w-full flex flex-col items-center">
        <ShieldAlert size={64} className="text-red-500 mb-4 drop-shadow-md" />
        <h1 className="text-2xl font-black text-white uppercase tracking-widest mb-2">Acesso Restrito</h1>
        <p className="text-xs text-gray-400 font-bold uppercase tracking-widest mb-6">Apenas mestres autorizados.</p>
        <button 
          onClick={() => router.push("/dashboard")} 
          className="w-full bg-[#00E5FF] border-4 border-gray-950 py-4 rounded-2xl text-gray-950 font-black uppercase tracking-widest shadow-neo hover:bg-cyan-400 active:translate-y-1 transition-all"
        >
          Voltar ao Painel
        </button>
      </div>
    </div>
  );

const isAnyRunning = isPokeRunning || isMoveRunning || isItemRunning || isDexRunning || isAbilityRunning;

  return (
    <div className="min-h-screen bg-gray-900 font-sans pb-20">
      <Header />
      <main className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-8">

        <div className="mb-10 border-b-4 border-gray-950 pb-6">
          <h1 className="text-3xl font-black text-white uppercase tracking-widest flex items-center gap-3">
            <ShieldAlert className="text-red-500" size={32} /> Centro de Comando
          </h1>
          <p className="text-xs text-gray-400 font-bold uppercase tracking-widest mt-2">Área de sincronização de dados mestre da PokéAPI.</p>
        </div>

        {/* SEÇÃO 1: SINCRONIZAÇÃO AUTOMÁTICA (PokéAPI) */}
        <div className="mb-4 flex items-center gap-2">
          <div className="h-6 w-1.5 bg-[#3B82F6] rounded-full" />
          <h2 className="text-sm font-black text-gray-400 uppercase tracking-widest">Sincronização Automática · PokéAPI</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6 mb-10">

          {/* CARD: ESPÉCIES */}
          <div className="bg-gray-800 border-4 border-gray-950 p-6 rounded-3xl shadow-neo flex flex-col">
            <div className="flex items-center gap-3 mb-4">
              <Database className="text-[#3B82F6]" size={24} />
              <h2 className="text-sm font-black text-white uppercase tracking-widest">Espécies</h2>
            </div>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-6 flex-1">Baixa todos os Pokémon, Status e Mapeamentos.</p>
            <div className="w-full h-4 bg-gray-950 border-2 border-gray-950 rounded-full mb-4 shadow-inner overflow-hidden">
              <div className="h-full bg-[#3B82F6] transition-all duration-300" style={{ width: `${(pokeProgress / 1025) * 100}%` }} />
            </div>
            <button
              onClick={runPokemonSync}
              disabled={isAnyRunning}
              className="w-full py-4 bg-[#3B82F6] border-4 border-gray-950 hover:bg-blue-400 disabled:opacity-50 disabled:cursor-not-allowed rounded-2xl text-white font-black text-xs uppercase tracking-widest shadow-neo active:translate-y-1 transition-all"
            >
              {isPokeRunning ? "Processando..." : "Sincronizar"}
            </button>

            <br/>
            <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest">Log de Execução</h3>
            <br/>
              <div className="bg-gray-950 p-4 rounded-2xl border-4 border-gray-950 shadow-inner h-56 overflow-y-auto font-mono text-[10px] text-gray-400 flex flex-col gap-1 custom-scrollbar">
                <span className="text-white font-black uppercase tracking-widest mb-2 border-b-2 border-gray-800 pb-2">Espécies</span>
                {pokeLog.map((msg, i) => (<span key={i} className={msg.includes("❌") ? "text-red-400" : msg.includes("✅") ? "text-[#10B981]" : ""}>{msg}</span>))}
              </div>
          </div>

          {/* CARD: MOVES */}
          <div className="bg-gray-800 border-4 border-gray-950 p-6 rounded-3xl shadow-neo flex flex-col">
            <div className="flex items-center gap-3 mb-4">
              <Swords className="text-[#A855F7]" size={24} />
              <h2 className="text-sm font-black text-white uppercase tracking-widest">Moves</h2>
            </div>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-6 flex-1">Mapeia golpes, poder, precisão e classes de dano.</p>
            <div className="w-full h-4 bg-gray-950 border-2 border-gray-950 rounded-full mb-4 shadow-inner overflow-hidden">
              <div className="h-full bg-[#A855F7] transition-all duration-300" style={{ width: `${(moveProgress / totalMovesCount) * 100}%` }} />
            </div>
            <button
              onClick={runMovesSync}
              disabled={isAnyRunning}
              className="w-full py-4 bg-[#A855F7] border-4 border-gray-950 hover:bg-purple-400 disabled:opacity-50 disabled:cursor-not-allowed rounded-2xl text-white font-black text-xs uppercase tracking-widest shadow-neo active:translate-y-1 transition-all"
            >
              {isMoveRunning ? "Mapeando..." : "Sincronizar"}
            </button>
            <br/>
            <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest">Log de Execução</h3>
            <br/>
            <div className="bg-gray-950 p-4 rounded-2xl border-4 border-gray-950 shadow-inner h-56 overflow-y-auto font-mono text-[10px] text-gray-400 flex flex-col gap-1 custom-scrollbar">
              <span className="text-white font-black uppercase tracking-widest mb-2 border-b-2 border-gray-800 pb-2">Moves</span>
              {moveLog.map((msg, i) => (<span key={i} className={msg.includes("❌") ? "text-red-400" : msg.includes("✅") ? "text-[#10B981]" : ""}>{msg}</span>))}
            </div>
          </div>

          {/* CARD: ITENS */}
          <div className="bg-gray-800 border-4 border-gray-950 p-6 rounded-3xl shadow-neo flex flex-col">
            <div className="flex items-center gap-3 mb-4">
              <Package className="text-[#EAB308]" size={24} />
              <h2 className="text-sm font-black text-white uppercase tracking-widest">Itens</h2>
            </div>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-6 flex-1">Carrega Pedras de Evolução, efeitos e sprites.</p>
            <div className="w-full h-4 bg-gray-950 border-2 border-gray-950 rounded-full mb-4 shadow-inner overflow-hidden">
              <div className="h-full bg-[#EAB308] transition-all duration-300" style={{ width: `${(itemProgress / 2100) * 100}%` }} />
            </div>
            <button
              onClick={runItemsSync}
              disabled={isAnyRunning}
              className="w-full py-4 bg-[#EAB308] border-4 border-gray-950 hover:bg-yellow-400 disabled:opacity-50 disabled:cursor-not-allowed rounded-2xl text-gray-950 font-black text-xs uppercase tracking-widest shadow-neo active:translate-y-1 transition-all"
            >
              {isItemRunning ? "Carregando..." : "Sincronizar"}
            </button>
            <br/>
            <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest">Log de Execução</h3>
            <br/>
            <div className="bg-gray-950 p-4 rounded-2xl border-4 border-gray-950 shadow-inner h-56 overflow-y-auto font-mono text-[10px] text-gray-400 flex flex-col gap-1 custom-scrollbar">
              <span className="text-white font-black uppercase tracking-widest mb-2 border-b-2 border-gray-800 pb-2">Itens</span>
              {itemLog.map((msg, i) => (<span key={i} className={msg.includes("❌") ? "text-red-400" : msg.includes("✅") ? "text-[#10B981]" : ""}>{msg}</span>))}
            </div>
          </div>

          {/* CARD: POKÉDEX REGIONAL */}
          <div className="bg-gray-800 border-4 border-gray-950 p-6 rounded-3xl shadow-neo flex flex-col">
            <div className="flex items-center gap-3 mb-4">
              <Database className="text-[#10B981]" size={24} />
              <h2 className="text-sm font-black text-white uppercase tracking-widest">Pokédexes</h2>
            </div>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-6 flex-1">Relaciona Pokémon com jogos via IDs de API.</p>
            <div className="w-full h-4 bg-gray-950 border-2 border-gray-950 rounded-full mb-4 shadow-inner overflow-hidden">
              <div className="h-full bg-[#10B981] transition-all duration-300" style={{ width: `${dexProgress}%` }} />
            </div>
            <button
              onClick={runPokedexSync}
              disabled={isAnyRunning}
              className="w-full py-4 bg-[#10B981] border-4 border-gray-950 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed rounded-2xl text-gray-950 font-black text-xs uppercase tracking-widest shadow-neo active:translate-y-1 transition-all"
            >
              {isDexRunning ? "Sincronizando..." : "Sincronizar"}
            </button>
            <br/>
            <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest">Log de Execução</h3>
            <br/>
            <div className="bg-gray-950 p-4 rounded-2xl border-4 border-gray-950 shadow-inner h-56 overflow-y-auto font-mono text-[10px] text-gray-400 flex flex-col gap-1 custom-scrollbar">
              <span className="text-white font-black uppercase tracking-widest mb-2 border-b-2 border-gray-800 pb-2">Pokédexes</span>
              {dexLog.map((msg, i) => (<span key={i} className={msg.includes("❌") ? "text-red-400" : msg.includes("✅") ? "text-[#10B981]" : ""}>{msg}</span>))}
            </div>
          </div>

          {/* CARD: ABILITIES */}
          <div className="bg-gray-800 border-4 border-gray-950 p-6 rounded-3xl shadow-neo flex flex-col">
            <div className="flex items-center gap-3 mb-4">
              <Zap className="text-[#00E5FF]" size={24} />
              <h2 className="text-sm font-black text-white uppercase tracking-widest">Abilities</h2>
            </div>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-6 flex-1">Baixa todas as Habilidades e Efeitos do jogo.</p>
            <div className="w-full h-4 bg-gray-950 border-2 border-gray-950 rounded-full mb-4 shadow-inner overflow-hidden">
              <div className="h-full bg-[#00E5FF] transition-all duration-300" style={{ width: `${(abilityProgress / totalAbilitiesCount) * 100}%` }} />
            </div>
            <button
              onClick={runAbilitiesSync}
              disabled={isAnyRunning}
              className="w-full py-4 bg-[#00E5FF] border-4 border-gray-950 hover:bg-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed rounded-2xl text-gray-950 font-black text-xs uppercase tracking-widest shadow-neo active:translate-y-1 transition-all"
            >
              {isAbilityRunning ? "Baixando..." : "Sincronizar"}
            </button>
            <br/>
            <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest">Log de Execução</h3>
            <br/>
            <div className="bg-gray-950 p-4 rounded-2xl border-4 border-gray-950 shadow-inner h-56 overflow-y-auto font-mono text-[10px] text-gray-400 flex flex-col gap-1 custom-scrollbar">
              <span className="text-white font-black uppercase tracking-widest mb-2 border-b-2 border-gray-800 pb-2">Abilities</span>
              {abilityLog.map((msg, i) => (<span key={i} className={msg.includes("❌") ? "text-red-400" : msg.includes("✅") ? "text-[#10B981]" : ""}>{msg}</span>))}
            </div>
          </div>
        </div>
        {/* SEÇÃO 2: DADOS COMUNITÁRIOS / CURADORIA MANUAL */}
        <div className="mb-4 flex items-center gap-2">
          <div className="h-6 w-1.5 bg-poke-yellow rounded-full" />
          <h2 className="text-sm font-black text-gray-400 uppercase tracking-widest">Curadoria Manual · Dados Não Cobertos Pela API</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">
          <div className="bg-gray-800 border-4 border-gray-950 p-6 rounded-3xl shadow-neo flex flex-col">
            <div className="flex items-center gap-3 mb-4">
              <MapPin className="text-poke-yellow" size={24} />
              <h2 className="text-sm font-black text-white uppercase tracking-widest">Encontros Manuais</h2>
            </div>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-4 flex-1">
              Localizações de captura para Sword/Shield, Legends Arceus e Scarlet/Violet — dados que a PokéAPI não fornece.
            </p>
            <p className="text-3xl font-black text-white mb-4">
              {manualCount === null ? "..." : manualCount}
              <span className="text-[10px] text-gray-500 uppercase tracking-widest ml-2">registros</span>
            </p>
            <button
              onClick={() => router.push("/admin/manual-encounters")}
              className="w-full flex items-center justify-center gap-2 py-4 bg-poke-yellow border-4 border-gray-950 hover:bg-yellow-400 rounded-2xl text-gray-950 font-black text-xs uppercase tracking-widest shadow-neo active:translate-y-1 transition-all"
            >
              Gerenciar <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}