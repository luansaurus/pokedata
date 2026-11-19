"use client";

import { useEffect, useState, use } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Header from "../../../components/Header";
import { supabase } from "../../../lib/supabase";
import { pokeFetch } from "../../../lib/pokeapi";
import { Loader2, AlertCircle, RotateCcw, Search, ChevronLeft, ChevronRight, Crown, Star, Sparkles, Volume2 } from "lucide-react";

import PokemonOverview from "../../../components/pokemon/PokemonOverview";
import PokemonMoves from "../../../components/pokemon/PokemonMoves";
import PokemonEvolutions from "../../../components/pokemon/PokemonEvolutions";
import PokemonEncounters from "../../../components/pokemon/PokemonEncounters";

interface TypeInfo { id: number; name: string; color: string; icon: string; }
interface GameInfo { id: number; api_name: string; title: string; console: string; generation: number; version_group: string; }

export default function PokemonDetailPage({ params }: { params: Promise<{ pokemon: string }> }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { pokemon: initialPokemonQuery } = use(params);
  
  const hideHeader = searchParams.get("hideHeader") === "true";
  
  // NOVA VARIÁVEL: Pega o nome do jogo caso venha do Playthrough Modal
  const lockedGame = searchParams.get("game");
  
  const [currentPokemon, setCurrentPokemon] = useState(initialPokemonQuery);
  const [data, setData] = useState<any>(null);
  const [dbPokemon, setDbPokemon] = useState<any>(null);
  const [dbTypes, setDbTypes] = useState<TypeInfo[]>([]);
  const [dbGames, setDbGames] = useState<GameInfo[]>([]);
  const [forms, setForms] = useState<any[]>([]);
  const [allPokemon, setAllPokemon] = useState<{id: number, name: string}[]>([]);
  
  const [isShiny, setIsShiny] = useState(false);
  const [prevPokemon, setPrevPokemon] = useState<{id: number, name: string} | null>(null);
  const [nextPokemon, setNextPokemon] = useState<{id: number, name: string} | null>(null);

  const [loading, setLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false); 
  const [error, setError] = useState(false);
  
  const [activeTab, setActiveTab] = useState<"evolutions" | "moves" | "encounters">("evolutions");

  const [searchQuery, setSearchQuery] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab && (tab === "moves" || tab === "encounters" || tab === "evolutions")) setActiveTab(tab as any);
  }, [searchParams]);

  const handleTabChange = (tab: "evolutions" | "moves" | "encounters", gameApiName?: string) => {
    setActiveTab(tab);
    // Preserva o lockedGame na URL se ele existir ao trocar de aba
    const lockedQuery = lockedGame ? `&game=${lockedGame}` : "";
    const gameQuery = gameApiName ? `&game=${gameApiName}` : lockedQuery;
    
    // Se a mini-tela estiver ativa, preserva o hideHeader
    const headerQuery = hideHeader ? `&hideHeader=true` : "";
    
    window.history.replaceState(null, '', `?tab=${tab}${gameQuery}${headerQuery}`);
  };

  const changePokemonSilently = (newPokemonName: string) => {
    const lockedQuery = lockedGame ? `&game=${lockedGame}` : "";
    const headerQuery = hideHeader ? `&hideHeader=true` : "";
    window.history.pushState(null, '', `/pokedata/${newPokemonName}?tab=${activeTab}${lockedQuery}${headerQuery}`);
    setCurrentPokemon(newPokemonName);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  
  const playCry = () => {
    if (!dbPokemon?.cry_url) return;
    const audio = new Audio(dbPokemon.cry_url);
    audio.play().catch(() => {});
  };

  // Evita que uma consulta ao banco pendurada trave a tela para sempre.
  const withTimeout = <T,>(p: PromiseLike<T>, ms: number): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      const t = setTimeout(() => reject(new Error("timeout")), ms);
      Promise.resolve(p).then(
        (v) => { clearTimeout(t); resolve(v); },
        (e) => { clearTimeout(t); reject(e); },
      );
    });

  // Dados auxiliares (tipos, jogos e lista para a busca): carregam uma vez, em
  // paralelo, e NÃO bloqueiam a tela do Pokémon.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [typeRes, gameRes] = await Promise.all([
        withTimeout(supabase.from("type").select("*"), 12000).catch(() => null),
        withTimeout(supabase.from("games").select("*").order("id"), 12000).catch(() => null),
      ]);
      if (cancelled) return;
      if (typeRes?.data) setDbTypes(typeRes.data);
      if (gameRes?.data) setDbGames(gameRes.data);

      let allPokeData: any[] = [];
      let fromPoke = 0;
      let hasMorePoke = true;
      while (hasMorePoke) {
        const res = await withTimeout(
          supabase.from("pokemon").select("id, name").eq("is_default", true).order("id").range(fromPoke, fromPoke + 999),
          12000,
        ).catch(() => null);
        if (!res || res.error) break;
        const pokes = res.data;
        if (pokes && pokes.length > 0) {
          allPokeData = [...allPokeData, ...pokes];
          fromPoke += 1000;
          if (pokes.length < 1000) hasMorePoke = false;
        } else {
          hasMorePoke = false;
        }
      }
      if (!cancelled) setAllPokemon(allPokeData);
    })();
    return () => { cancelled = true; };
  }, []);

  const [reloadKey, setReloadKey] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let cancelled = false;

    const fetchPokemonDetails = async () => {
      setIsFetching(true);
      setError(false);
      try {
        // PokéAPI e banco em paralelo. O banco é opcional: se falhar, a página
        // ainda abre só com os dados da PokéAPI.
        const [pokeJson, dbRes] = await Promise.all([
          pokeFetch(`https://pokeapi.co/api/v2/pokemon/${currentPokemon}`),
          withTimeout(
            supabase.from("pokemon").select("id, name, base_species_id, genus, is_legendary, is_mythical, form_name, cry_url").eq("name", currentPokemon).single(),
            10000,
          ).catch(() => ({ data: null } as { data: any })),
        ]);
        if (cancelled) return;

        const dbPoke = dbRes.data;
        if (dbPoke) {
          setDbPokemon(dbPoke);
          const speciesId = dbPoke.base_species_id || dbPoke.id;

          if (dbPoke.form_name && (dbPoke.form_name.includes("mega") || dbPoke.form_name.includes("gmax"))) {
            try {
              const baseJson = await pokeFetch(`https://pokeapi.co/api/v2/pokemon/${speciesId}`);
              pokeJson.moves = baseJson.moves;
            } catch (e) { console.error(e); }
          }
          if (cancelled) return;
          setData(pokeJson);
          // Os dados principais já chegaram: libera a tela agora.
          setLoading(false);
          setIsFetching(false);

          try {
            const { data: relatedForms } = await withTimeout(
              supabase.from("pokemon").select("name, form_name, is_default").or(`id.eq.${speciesId},base_species_id.eq.${speciesId}`).order("id"),
              10000,
            );
            if (!cancelled && relatedForms) {
              const cleanedForms = relatedForms.filter((f: any) => {
                if (f.is_default) return true;
                if (!f.form_name) return true;
                return !/cap|cosplay|starter|totem|star|belle|phd|libre|spiky|partner|resolute|pirouette/i.test(f.form_name);
              });
              setForms(cleanedForms);
            }

            const { data: adjacentPokes } = await withTimeout(
              supabase.from("pokemon").select("id, name").in("id", [speciesId - 1, speciesId + 1]).eq("is_default", true),
              10000,
            );
            if (!cancelled && adjacentPokes) {
              setPrevPokemon(adjacentPokes.find(p => p.id === speciesId - 1) || null);
              setNextPokemon(adjacentPokes.find(p => p.id === speciesId + 1) || null);
            }
          } catch (e) { console.error(e); }
        } else {
          setData(pokeJson);
        }
      } catch (err) {
        if (cancelled) return;
        console.error(err);
        setErrorMsg(err instanceof Error ? err.message : "Erro desconhecido");
        setError(true);
      } finally {
        if (!cancelled) {
          setLoading(false);
          setIsFetching(false);
        }
      }
    };
    fetchPokemonDetails();
    setIsShiny(false);
    return () => { cancelled = true; };
  }, [currentPokemon, reloadKey]);

  const accentColor = data && dbTypes.length > 0 ? dbTypes.find(t => t.name === data.types[0].type.name)?.color || "#3B82F6" : "#3B82F6";

  const renderFormButton = (form: any) => {
    const isCurrent = form.name === currentPokemon;
    let rawLabel = form.is_default ? "Padrão" : form.form_name.replace(/-/g, " ");
    let label = rawLabel.charAt(0).toUpperCase() + rawLabel.slice(1);
    let baseClass = "bg-gray-900 border-2 border-gray-950 text-gray-400 hover:bg-gray-700 shadow-neo active:translate-y-0.5 active:shadow-none";

    if (!form.is_default) {
      if (form.form_name.includes("mega")) {
        label = form.form_name.replace("mega", "Mega").replace("-x", " X").replace("-y", " Y");
        if (isCurrent) baseClass = "bg-purple-600 border-2 border-gray-950 text-white shadow-neo";
      } else if (form.form_name.includes("gmax")) {
        label = "Gigantamax";
        if (isCurrent) baseClass = "bg-poke-red border-2 border-gray-950 text-white shadow-neo";
      } else if (form.form_name.includes("alola")) {
        label = "Alola";
        if (isCurrent) baseClass = "bg-orange-500 border-2 border-gray-950 text-white shadow-neo";
      } else if (form.form_name.includes("galar")) {
        label = "Galar";
        if (isCurrent) baseClass = "bg-cyan-600 border-2 border-gray-950 text-white shadow-neo";
      } else if (form.form_name.includes("hisui")) {
        label = "Hisui";
        if (isCurrent) baseClass = "bg-emerald-600 border-2 border-gray-950 text-white shadow-neo";
      } else if (form.form_name.includes("paldea")) {
        label = "Paldea";
        if (isCurrent) baseClass = "bg-amber-500 border-2 border-gray-950 text-white shadow-neo";
      }
    }
    if (form.is_default && isCurrent) baseClass = "bg-gray-700 text-white shadow-neo border-2 border-gray-950";

    return (
      <button key={form.name} onClick={() => changePokemonSilently(form.name)} className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1 ${baseClass}`}>
        {label}
      </button>
    );
  };

  const getActiveSprite = () => {
    if (!data) return "";
    return isShiny ? (data.sprites.other["official-artwork"].front_shiny || data.sprites.front_shiny) 
                   : (data.sprites.other["official-artwork"].front_default || data.sprites.front_default);
  };

  return (
    <div className="min-h-screen bg-poke-darker text-white pb-20 font-sans">
      
      {!hideHeader && <Header />}
      
      {!hideHeader && (
        <div className="max-w-6xl mx-auto px-4 mt-6 relative z-40">
          <div className="relative max-w-sm">
              <Search className="absolute left-4 top-3.5 text-gray-400" size={18} />
              <input 
                type="text" placeholder="Buscar Pokémon..."
                className="w-full bg-gray-900 border-4 border-gray-950 text-white rounded-2xl pl-12 pr-4 py-2.5 focus:outline-none focus:border-poke-blue shadow-neo transition-all font-bold text-sm"
                value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); setShowDropdown(true); }}
                onFocus={() => setShowDropdown(true)} onBlur={() => setTimeout(() => setShowDropdown(false), 200)} 
              />
          </div>
          {showDropdown && searchQuery.length >= 3 && (
            <div className="absolute top-full left-4 mt-2 w-full max-w-sm bg-gray-800 border-4 border-gray-950 rounded-2xl shadow-neo max-h-64 overflow-y-auto custom-scrollbar">
              {allPokemon.filter(p => p.name.includes(searchQuery.toLowerCase())).slice(0, 10).map(p => (
                <button 
                  key={p.id} 
                  onMouseDown={(e) => { 
                    e.preventDefault(); 
                    setShowDropdown(false); 
                    setSearchQuery(""); 
                    router.push(`/pokedata/${p.name}`); 
                  }}
                  className="w-full text-left px-4 py-3 hover:bg-gray-700 flex items-center justify-between border-b-2 border-gray-900 last:border-0"
                >
                  <span className="font-black uppercase tracking-wider text-sm">{p.name.replace("-", " ")}</span>
                  <span className="text-xs text-gray-400 font-pixel">#{String(p.id).padStart(4, '0')}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <main className={`max-w-6xl mx-auto px-4 ${hideHeader ? 'py-2' : 'py-6'}`}>
        {loading ? (
          <div className="flex justify-center py-40"><Loader2 className="w-16 h-16 text-poke-red animate-spin" /></div>
        ) : error ? (
          <div className="bg-red-900/80 border-4 border-gray-950 p-8 rounded-3xl text-center shadow-neo max-w-xl mx-auto mt-20">
            <AlertCircle className="w-16 h-16 text-poke-red mx-auto mb-4" />
            <h2 className="text-3xl font-black uppercase">Erro de Leitura</h2>
            {errorMsg && <p className="mt-3 text-sm font-bold text-red-200">{errorMsg}</p>}
            <p className="mt-2 text-xs font-bold text-red-300/80">Não foi possível carregar os dados deste Pokémon. Verifique sua conexão (ou bloqueadores de anúncio) e tente de novo.</p>
            <button
              onClick={() => { setLoading(true); setError(false); setReloadKey((k) => k + 1); }}
              className="btn-neo mt-6 inline-flex items-center gap-2 bg-gray-900 text-white px-6 py-3 rounded-xl hover:bg-gray-800"
            >
              <RotateCcw size={16} strokeWidth={3} /> Tentar novamente
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            
            <div className="flex flex-col md:flex-row bg-poke-red border-8 border-gray-950 rounded-3xl shadow-[8px_8px_0px_0px_rgba(0,0,0,0.5)] overflow-hidden relative">
              
              <div className="flex-1 p-3 md:p-4 flex flex-col bg-poke-red">
                 <div className="flex gap-2 mb-3">
                    <div className="w-10 h-10 rounded-full bg-[#00E5FF] border-4 border-gray-950 shadow-inner flex items-center justify-center">
                       <div className="w-2.5 h-2.5 bg-white rounded-full translate-x-[-6px] translate-y-[-6px] opacity-70"></div>
                    </div>
                    <div className="w-3 h-3 rounded-full bg-red-500 border-2 border-gray-950 mt-1"></div>
                    <div className="w-3 h-3 rounded-full bg-yellow-400 border-2 border-gray-950 mt-1"></div>
                    <div className="w-3 h-3 rounded-full bg-green-500 border-2 border-gray-950 mt-1"></div>
                 </div>

                 <div className="bg-[#DEDEDE] border-4 border-gray-950 rounded-xl p-3 flex-1 flex flex-col shadow-inner relative">
                    <div className="flex justify-between items-center bg-gray-950 text-white px-3 py-1.5 rounded border-2 border-gray-700 shadow-inner mb-3">
                      <div className="flex items-center gap-2">
                        <h1 className="text-lg md:text-xl font-black uppercase tracking-widest">{data.name.replace("-", " ")}</h1>
                        {dbPokemon?.cry_url && (
                          <button
                            onClick={playCry}
                            title="Ouvir cry"
                            className="p-1.5 bg-gray-800 rounded-full border-2 border-gray-700 hover:bg-gray-700 hover:border-[#00E5FF] transition-all active:scale-90"
                          >
                            <Volume2 size={13} className="text-[#00E5FF]" />
                          </button>
                        )}
                      </div>
                      <span className="font-pixel text-xs text-gray-300">no. {String(data.id).padStart(3, '0')}</span>
                    </div>

                    <div className="flex-1 bg-white border-2 border-gray-400 rounded flex items-center justify-center relative overflow-hidden group min-h-[200px]">
                       <div className="absolute top-[-50%] left-[-50%] w-[200%] h-[200%] bg-gradient-to-br from-white/40 via-transparent to-transparent -rotate-45 pointer-events-none"></div>
                       <img referrerPolicy="no-referrer"src={getActiveSprite()} alt={data.name} className="w-48 h-48 object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.4)] group-hover:scale-105 transition-transform relative z-10" />
                       {isShiny && <Sparkles size={24} className="absolute top-4 right-4 text-poke-yellow animate-spin-slow z-20 drop-shadow-md" />}
                    </div>

                    <div className="flex justify-between items-center mt-3 gap-3">
                       <button onClick={() => setIsShiny(!isShiny)} className={`btn-neo px-4 py-2 text-[10px] w-full flex justify-center ${isShiny ? "bg-poke-yellow text-gray-900" : "bg-gray-300 text-gray-900"}`}>
                          Mudar Variante (Shiny)
                       </button>
                       <div className="flex gap-2 shrink-0">
                          <button onClick={() => prevPokemon && changePokemonSilently(prevPokemon.name)} disabled={!prevPokemon} className="btn-neo bg-gray-900 text-white p-2 disabled:opacity-50"><ChevronLeft size={16}/></button>
                          <button onClick={() => nextPokemon && changePokemonSilently(nextPokemon.name)} disabled={!nextPokemon} className="btn-neo bg-gray-900 text-white p-2 disabled:opacity-50"><ChevronRight size={16}/></button>
                       </div>
                    </div>
                 </div>
              </div>

              <div className="hidden md:flex w-10 bg-red-800 border-x-4 border-gray-950 shadow-[inset_6px_0px_10px_rgba(0,0,0,0.4)] z-0 flex-col justify-evenly">
                 <div className="h-16 border-y-4 border-gray-950 bg-red-700 shadow-inner"></div>
                 <div className="h-16 border-y-4 border-gray-950 bg-red-700 shadow-inner"></div>
              </div>

              <div className="flex-1 p-3 md:p-4 bg-poke-red border-t-8 md:border-t-0 border-gray-950 flex flex-col relative z-10">
                 
                 <div className="flex flex-wrap gap-2 mb-3 justify-between items-center bg-gray-950 p-2 rounded-xl border-2 border-gray-900 shadow-inner">
                    {dbPokemon?.genus && <p className="text-gray-400 font-black text-[10px] uppercase tracking-wider">Espécie: <span className="text-white">{dbPokemon.genus}</span></p>}
                    <div className="flex gap-1.5">
                      {data.types.map((t: any) => {
                         const typeInfo = dbTypes.find(dbT => dbT.name === t.type.name);
                         return (
                            <div key={t.type.name} className="px-3 py-1 rounded-lg border-2 border-gray-950 shadow-neo text-[10px] font-black uppercase text-white" style={{ backgroundColor: typeInfo?.color || "#4B5563" }}>
                               {t.type.name}
                            </div>
                         );
                      })}
                    </div>
                 
                    <div>
                      {dbPokemon?.pokedex_text && <p className="text-gray-400 font-black text-[10px] uppercase tracking-wider"><i><span className="text-white">{dbPokemon.pokedex_text}</span></i></p>}
                    </div>
                 </div>

                 {forms.length > 1 && (
                    <div className="flex flex-wrap gap-1.5 mb-3 p-2 bg-red-800 rounded-lg shadow-inner border-2 border-gray-950">
                       <p className="text-[8px] font-black uppercase w-full text-white/70 mb-1">Alternar Forma:</p>
                       {forms.map(form => renderFormButton(form))}
                    </div>
                 )}

                 <div className="flex-1 bg-[#8bcc99] border-4 border-gray-950 rounded-xl p-3 shadow-[inset_4px_4px_10px_rgba(0,0,0,0.2)] text-gray-900 flex flex-col gap-2 overflow-y-auto custom-scrollbar">
                  <PokemonOverview 
                      pokemonData={data} 
                      dbGames={dbGames} 
                      dbTypes={dbTypes} 
                      accentColor="#111827" 
                      onChangeTab={handleTabChange as any} 
                  />
                </div>
              </div>
            </div>

            <div className="pokedex-paper rounded-3xl border-4 border-gray-950 shadow-neo overflow-hidden">
               <div className="flex bg-gray-950 p-2 gap-2 border-b-4 border-gray-950 overflow-x-auto custom-scrollbar">
                  {[{ id: "evolutions", label: "Cadeia Evolutiva" }, { id: "moves", label: "Ataques (Moveset)" }, { id: "encounters", label: "Rotas de Captura" }].map(tab => (
                    <button 
                       key={tab.id} onClick={() => handleTabChange(tab.id as any)}
                       className={`px-5 py-2.5 font-black text-xs uppercase tracking-wider rounded-xl border-2 border-gray-950 transition-all whitespace-nowrap ${
                         activeTab === tab.id ? "bg-blue-500 text-white shadow-inner" : "bg-gray-900 text-gray-500 shadow-neo active:translate-y-0.5 active:shadow-none hover:text-white"
                       }`}
                       style={activeTab === tab.id ? { backgroundColor: accentColor, color: '#fff' } : {}}
                    >
                       {tab.label}
                    </button>
                  ))}
               </div>

               <div className="p-6 sm:p-8 bg-gray-900/10 min-h-[300px]">
                  {activeTab === "evolutions" && <PokemonEvolutions speciesUrl={data.species.url} activePokemon={data.name} accentColor={accentColor} onChangePokemon={changePokemonSilently} />}
                  
                  {/* REPASSA O lockedGame PARA OS COMPONENTES AQUI! */}
                  {activeTab === "moves" && <PokemonMoves pokemonData={data} movesData={data.moves} dbGames={dbGames} accentColor={accentColor} lockedGame={lockedGame} />}
                  {activeTab === "encounters" && <PokemonEncounters pokemonData={data} encountersUrl={data.location_area_encounters} dbGames={dbGames} accentColor={accentColor} onChangePokemon={changePokemonSilently} lockedGame={lockedGame} />}
               </div>
            </div>

          </div>
        )}
      </main>
    </div>
  );
}