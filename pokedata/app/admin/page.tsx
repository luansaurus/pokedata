"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import { Loader2, ShieldAlert, Database, Swords, CheckCircle2, ChevronRight } from "lucide-react";
import Header from "../../components/Header";

export default function AdminPanelPage() {
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  
  // Estados da Carga de Pokémon
  const [pokeProgress, setPokeProgress] = useState(0);
  const [isPokeRunning, setIsPokeRunning] = useState(false);
  const [pokeLog, setPokeLog] = useState<string[]>([]);
  
  useEffect(() => {
    const checkAdmin = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }
      const { data } = await supabase.from("profiles").select("is_admin").eq("id", user.id).single();
      setIsAdmin(data?.is_admin === true);
    };
    checkAdmin();
  }, [router]);

  const addPokeLog = (msg: string) => setPokeLog(prev => [msg, ...prev]);

  const runPokemonSync = async () => {
    setIsPokeRunning(true);
    setPokeProgress(0);
    setPokeLog([]); // Limpa o log antes de começar
    addPokeLog("Iniciando a Grande Carga da Pokédex (Espécies e Formas)...");
    
    const TOTAL_SPECIES = 1025;
    const BATCH_SIZE = 20;

    try {
      const { data: dbTypes } = await supabase.from("type").select("id, name");
      if (!dbTypes) throw new Error("Não foi possível carregar os Tipos.");

      for (let offset = 0; offset < TOTAL_SPECIES; offset += BATCH_SIZE) {
        addPokeLog(`Buscando Espécies ${offset + 1} a ${Math.min(offset + BATCH_SIZE, TOTAL_SPECIES)}...`);
        
        const resSpeciesList = await fetch(`https://pokeapi.co/api/v2/pokemon-species?limit=${BATCH_SIZE}&offset=${offset}`);
        if (!resSpeciesList.ok) throw new Error(`Falha ao buscar lote ${offset}`);
        const speciesListData = await resSpeciesList.json();

        const pokemonBatch: any[] = [];
        const relationsBatch: any[] = [];

        await Promise.all(speciesListData.results.map(async (speciesRef: any) => {
          const resSpecDetail = await fetch(speciesRef.url);
          const specDetail = await resSpecDetail.json();

          const flavorEntry = specDetail.flavor_text_entries.find((f: any) => f.language.name === "en");
          const pokedexText = flavorEntry ? flavorEntry.flavor_text.replace(/[\n\f\r]/g, " ") : "Sem descrição na Pokédex.";

          await Promise.all(specDetail.varieties.map(async (variety: any) => {
            const resPoke = await fetch(variety.pokemon.url);
            const pokeDetail = await resPoke.json();

            let formName = "default";
            if (!variety.is_default) {
              formName = pokeDetail.name.replace(`${specDetail.name}-`, "");
            }

            const spriteDefault = pokeDetail.sprites.other["official-artwork"].front_default || pokeDetail.sprites.front_default;
            const spriteShiny = pokeDetail.sprites.other["official-artwork"].front_shiny || pokeDetail.sprites.front_shiny;

            pokemonBatch.push({
              id: pokeDetail.id,
              name: pokeDetail.name,
              base_experience: pokeDetail.base_experience,
              height: pokeDetail.height,
              weight: pokeDetail.weight,
              species_url: speciesRef.url,
              sprite_default: spriteDefault,
              sprite_shiny: spriteShiny,
              is_default: variety.is_default,
              base_species_id: variety.is_default ? null : specDetail.id,
              form_name: formName,
              pokedex_text: pokedexText,
              capture_rate: specDetail.capture_rate,
              is_legendary: specDetail.is_legendary,
              is_mythical: specDetail.is_mythical
            });

            for (const t of pokeDetail.types) {
              const typeObj = dbTypes.find(type => type.name === t.type.name);
              if (typeObj) {
                relationsBatch.push({ pokemon_id: pokeDetail.id, type_id: typeObj.id, slot: t.slot });
              }
            }
          }));
        }));

        const { error: pokeError } = await supabase.from("pokemon").upsert(pokemonBatch, { onConflict: "id" });
        if (pokeError) throw pokeError;

        const { error: relError } = await supabase.from("pokemon_type").upsert(relationsBatch, { onConflict: "pokemon_id,type_id" });
        if (relError) throw relError;

        setPokeProgress(Math.min(offset + BATCH_SIZE, TOTAL_SPECIES));
        addPokeLog(`Lote processado com sucesso.`);
      }
      addPokeLog("✅ Sincronização de Pokémon concluída!");
    } catch (err: any) {
      addPokeLog(`❌ Erro: ${err.message}`);
    } finally {
      setIsPokeRunning(false);
    }
  };

  if (isAdmin === null) {
    return <div className="min-h-screen bg-gray-900 flex justify-center py-20"><Loader2 className="animate-spin text-blue-500 w-12 h-12" /></div>;
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center p-6 text-center">
        <ShieldAlert size={64} className="text-red-500 mb-4" />
        <h1 className="text-3xl font-bold text-white mb-2">Acesso Restrito</h1>
        <p className="text-gray-400 mb-6">Apenas administradores da Liga Pokémon podem acessar esta área.</p>
        <button onClick={() => router.push("/dashboard")} className="bg-blue-600 px-6 py-2 rounded-lg text-white font-bold">Voltar ao Painel</button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white pb-10">
      <Header />
      <main className="max-w-6xl mx-auto px-6 py-8">
        <div className="mb-8 border-b border-gray-700 pb-6">
          <h1 className="text-3xl font-black flex items-center gap-3">
            <ShieldAlert className="text-red-500" /> Centro de Comando Pokedata
          </h1>
          <p className="text-gray-400 mt-2">Área de sincronização de dados mestre da PokéAPI.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* CARD 1: SYNC POKÉMON */}
          <div className="bg-gray-800 border border-gray-700 p-6 rounded-2xl shadow-lg flex flex-col">
            <div className="flex items-center gap-3 mb-4">
              <Database className="text-blue-500" size={28} />
              <h2 className="text-xl font-bold">Sincronizar Espécies</h2>
            </div>
            <p className="text-sm text-gray-400 mb-6 flex-1">
              Baixa todos os 1025 Pokémon, Mega Evoluções, Status, Tipagens e descrições do Pokedex.
            </p>
            
            <div className="w-full h-2 bg-gray-900 rounded-full mb-4 overflow-hidden">
              <div className="h-full bg-blue-500 transition-all duration-300" style={{ width: `${(pokeProgress / 1025) * 100}%` }} />
            </div>

            <button 
              onClick={runPokemonSync}
              disabled={isPokeRunning}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors"
            >
              {isPokeRunning ? <><Loader2 className="animate-spin" size={18} /> Processando...</> : "Iniciar Sincronização"}
            </button>
          </div>

          {/* CARD 2: SYNC MOVES */}
          <div className="bg-gray-800 border border-gray-700 p-6 rounded-2xl shadow-lg flex flex-col relative overflow-hidden">
            <div className="absolute top-0 right-0 bg-purple-600 text-[10px] font-black uppercase px-3 py-1 rounded-bl-lg">Próximo Passo</div>
            <div className="flex items-center gap-3 mb-4 opacity-70">
              <Swords className="text-purple-500" size={28} />
              <h2 className="text-xl font-bold">Sincronizar Moves (Golpes)</h2>
            </div>
            <p className="text-sm text-gray-500 mb-6 flex-1">
              Mapeia os mais de 900 golpes, poder (BP), precisão, categorias (Physical/Special) e descrições técnicas.
            </p>
            
            <button disabled className="w-full py-3 bg-gray-700 text-gray-500 rounded-xl font-bold flex items-center justify-center gap-2 cursor-not-allowed">
              Aguardando Módulo
            </button>
          </div>

        </div>

        {/* LOG CONSOLE */}
        <div className="mt-8 bg-gray-950 p-4 rounded-xl border border-gray-700 h-40 overflow-y-auto custom-scrollbar font-mono text-xs text-gray-400 flex flex-col gap-1">
          <span className="text-gray-500 mb-2">--- Terminal do Servidor ---</span>
          {pokeLog.map((msg, i) => (
            <span key={i} className={msg.includes("❌") ? "text-red-400" : msg.includes("✅") ? "text-green-400" : ""}>{msg}</span>
          ))}
        </div>
      </main>
    </div>
  );
}