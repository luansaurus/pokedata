"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import Header from "../../../components/Header";
import { supabase } from "../../../lib/supabase";
import { 
  Loader2, AlertCircle, Search, ChevronLeft, ChevronRight, Crown, Star, Sparkles
} from "lucide-react";

import PokemonOverview from "../../../components/pokemon/PokemonOverview";
import PokemonMoves from "../../../components/pokemon/PokemonMoves";
import PokemonEvolutions from "../../../components/pokemon/PokemonEvolutions";
import PokemonEncounters from "../../../components/pokemon/PokemonEncounters";

interface TypeInfo { id: number; name: string; color: string; icon: string; }
interface GameInfo { id: number; api_name: string; title: string; console: string; generation: number; version_group: string; }

export default function PokemonDetailPage({ params }: { params: Promise<{ pokemon: string }> }) {
  const router = useRouter();
  const { pokemon: initialPokemonQuery } = use(params);
  
  // Estado que controla quem estamos visualizando SEM usar a navegação do Next.js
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
  const [activeTab, setActiveTab] = useState<"info" | "moves" | "evolutions" | "encounters">("info");

  const [searchQuery, setSearchQuery] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const tab = urlParams.get('tab');
    if (tab) setActiveTab(tab as any);
  }, []);

  const handleTabChange = (tab: any) => {
    setActiveTab(tab);
    window.history.replaceState(null, '', `?tab=${tab}`);
  };

  // Função customizada para troca de Pokémon 100% silenciosa
  const changePokemonSilently = (newPokemonName: string) => {
    window.history.pushState(null, '', `/pokedata/${newPokemonName}?tab=${activeTab}`);
    setCurrentPokemon(newPokemonName);
  };

  // O useEffect agora "ouve" a mudança do currentPokemon em vez do pokemonQuery original
  useEffect(() => {
    const fetchPokemonDetails = async () => {
      setIsFetching(true); 
      try {
        const { data: typeData } = await supabase.from("type").select("*");
        if (typeData) setDbTypes(typeData);

        const { data: gameData } = await supabase.from("games").select("*").order("id");
        if (gameData) setDbGames(gameData);

        if (allPokemon.length === 0) {
          let allPokeData: any[] = [];
          let fromPoke = 0;
          let hasMorePoke = true;
          while (hasMorePoke) {
            const { data: pokes, error: pokeError } = await supabase
              .from("pokemon")
              .select("id, name")
              .eq("is_default", true)
              .order("id")
              .range(fromPoke, fromPoke + 999);
              
            if (pokeError) break;
            if (pokes && pokes.length > 0) {
              allPokeData = [...allPokeData, ...pokes];
              fromPoke += 1000;
              if (pokes.length < 1000) hasMorePoke = false;
            } else {
              hasMorePoke = false;
            }
          }
          setAllPokemon(allPokeData);
        }

        const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${currentPokemon}`);
        if (!res.ok) throw new Error();
        const pokeJson = await res.json();

        const { data: dbPoke } = await supabase
          .from("pokemon")
          .select("id, name, base_species_id, genus, is_legendary, is_mythical, form_name")
          .eq("name", currentPokemon)
          .single();

        if (dbPoke) {
          setDbPokemon(dbPoke);
          const speciesId = dbPoke.base_species_id || dbPoke.id;

          if (dbPoke.form_name && (dbPoke.form_name.includes("mega") || dbPoke.form_name.includes("gmax"))) {
            try {
              const baseRes = await fetch(`https://pokeapi.co/api/v2/pokemon/${speciesId}`);
              if (baseRes.ok) {
                const baseJson = await baseRes.json();
                pokeJson.moves = baseJson.moves; 
              }
            } catch (e) {
              console.error("Falha ao herdar moves da forma base:", e);
            }
          }

          setData(pokeJson);
          
          const { data: relatedForms } = await supabase
            .from("pokemon")
            .select("name, form_name, is_default")
            .or(`id.eq.${speciesId},base_species_id.eq.${speciesId}`)
            .order("id");
          
          if (relatedForms) setForms(relatedForms);

          const { data: adjacentPokes } = await supabase
            .from("pokemon")
            .select("id, name")
            .in("id", [speciesId - 1, speciesId + 1])
            .eq("is_default", true);

          if (adjacentPokes) {
            setPrevPokemon(adjacentPokes.find(p => p.id === speciesId - 1) || null);
            setNextPokemon(adjacentPokes.find(p => p.id === speciesId + 1) || null);
          }
        } else {
          setData(pokeJson);
        }
      } catch (err) {
        setError(true);
      } finally {
        setLoading(false);
        setIsFetching(false); 
      }
    };
    fetchPokemonDetails();
    setIsShiny(false);
  }, [currentPokemon]); // <--- A dependência principal mudou aqui

  const accentColor = data && dbTypes.length > 0 ? dbTypes.find(t => t.name === data.types[0].type.name)?.color || "#3B82F6" : "#3B82F6";

  const renderFormButton = (form: any) => {
    const isCurrent = form.name === currentPokemon; // Compara com o atual
    let rawLabel = form.is_default ? "Padrão" : form.form_name.replace(/-/g, " ");
    let label = rawLabel.charAt(0).toUpperCase() + rawLabel.slice(1);
    
    let icon = <img src="https://images.icon-icons.com/1898/PNG/512/pokemon_121114.png" alt="Forma Padrão" className="w-5 h-5" />
    let baseClass = "bg-gray-900 border-gray-700 text-gray-400 hover:border-gray-500 hover:text-white";

    if (!form.is_default) {
      if (form.form_name.includes("mega")) {
        label = form.form_name.replace("mega", "Mega").replace("-x", " X").replace("-y", " Y");
        icon = <img src="https://archives.bulbagarden.net/media/upload/c/cd/Mega_Evolution_key_stone_icon.png" alt="Mega" className="w-5 h-5" />;
        if (isCurrent) baseClass = "bg-gradient-to-r from-purple-600 to-pink-600 border-transparent text-white shadow-lg";
      } else if (form.form_name.includes("gmax")) {
        label = "Gigantamax";
        icon = <img src="https://images-wixmp-ed30a86b8c4ca887773594c2.wixmp.com/f/e8ddc4da-23dd-4502-b65b-378c9cfe5efa/dffv4gc-26ecc0c6-34dd-49ec-a93a-7360dd5a95fc.png/v1/fill/w_894,h_894/gigantamax_icon_by_jormxdos_dffv4gc-pre.png?token=eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1cm46YXBwOjdlMGQxODg5ODIyNjQzNzNhNWYwZDQxNWVhMGQyNmUwIiwiaXNzIjoidXJuOmFwcDo3ZTBkMTg4OTgyMjY0MzczYTVmMGQ0MTVlYTBkMjZlMCIsIm9iaiI6W1t7ImhlaWdodCI6Ijw9MTI4MCIsInBhdGgiOiIvZi9lOGRkYzRkYS0yM2RkLTQ1MDItYjY1Yi0zNzhjOWNmZTVlZmEvZGZmdjRnYy0yNmVjYzBjNi0zNGRkLTQ5ZWMtYTkzYS03MzYwZGQ1YTk1ZmMucG5nIiwid2lkdGgiOiI8PTEyODAifV1dLCJhdWQiOlsidXJuOnNlcnZpY2U6aW1hZ2Uub3BlcmF0aW9ucyJdfQ.upz_uLqCRF7S-DJzDuL5PH6jled4GkiHebFWE0-fMSM" alt="Gigantamax" className="w-5 h-5 object-contain" />;
        if (isCurrent) baseClass = "bg-gradient-to-r from-red-600 to-rose-600 border-transparent text-white shadow-lg";
      } else if (form.form_name.includes("alola")) {
        label = "Alola";
        icon = <img src="https://archives.bulbagarden.net/media/upload/0/04/Black_clover_HOME.png" alt="Alola" className="w-5 h-5 rendering-pixelated" />;
        if (isCurrent) baseClass = "bg-gradient-to-r from-yellow-500 to-orange-500 border-transparent text-white shadow-lg";
      } else if (form.form_name.includes("galar")) {
        label = "Galar";
        icon = <img src="https://archives.bulbagarden.net/media/upload/6/6e/Galar_symbol_HOME.png" alt="Galar" className="w-5 h-5 rendering-pixelated" />;
        if (isCurrent) baseClass = "bg-gradient-to-r from-blue-600 to-cyan-600 border-transparent text-white shadow-lg";
      } else if (form.form_name.includes("hisui")) {
        label = "Hisui";
        icon = <img src="https://archives.bulbagarden.net/media/upload/6/6e/Arceus_mark_HOME.png" alt="Hisui" className="w-5 h-5 rendering-pixelated" />;
        if (isCurrent) baseClass = "bg-gradient-to-r from-teal-600 to-emerald-600 border-transparent text-white shadow-lg";
      } else if (form.form_name.includes("paldea")) {
        label = "Paldea";
        icon = <img src="https://archives.bulbagarden.net/media/upload/f/fe/Paldea_icon_HOME.png" alt="Paldea" className="w-5 h-5 rendering-pixelated" />;
        if (isCurrent) baseClass = "bg-gradient-to-r from-orange-600 to-amber-600 border-transparent text-white shadow-lg";
      } else {
        if (isCurrent) baseClass = "bg-gradient-to-r from-emerald-600 to-teal-600 border-transparent text-white shadow-lg";
      }
    }

    if (form.is_default && isCurrent) baseClass = "bg-gray-700 text-white shadow-md border-transparent";

    return (
      <button
        key={form.name}
        onClick={() => changePokemonSilently(form.name)} // Uso da função silenciosa
        className={`px-5 py-2.5 rounded-xl text-sm font-black uppercase tracking-wider transition-all border flex items-center gap-2 ${baseClass}`}
        style={form.is_default && isCurrent ? { borderColor: accentColor, borderWidth: '2px' } : {}}
      >
        {icon} {label}
      </button>
    );
  };

  const getActiveSprite = () => {
    if (!data) return "";
    if (isShiny) {
      return data.sprites.other["official-artwork"].front_shiny || data.sprites.front_shiny;
    }
    return data.sprites.other["official-artwork"].front_default || data.sprites.front_default;
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white pb-10">
      <Header />
      <main className="max-w-5xl mx-auto px-6 py-8">
        
        <div className="relative mb-6 z-40 animate-fade-in">
          <div className="relative">
            <Search className="absolute left-4 top-3.5 text-gray-400" size={20} />
            <input 
              type="text"
              placeholder="Pesquisar outro Pokémon (min. 3 letras)..."
              className="w-full bg-gray-800/80 backdrop-blur-sm border border-gray-700 text-white rounded-xl pl-12 pr-4 py-3 focus:outline-none focus:border-blue-500 shadow-lg transition-colors"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setShowDropdown(true); }}
              onFocus={() => setShowDropdown(true)}
              onBlur={() => setShowDropdown(false)} 
            />
          </div>
          
          {showDropdown && searchQuery.length >= 3 && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-gray-800 border border-gray-700 rounded-xl shadow-2xl max-h-60 overflow-y-auto">
              {allPokemon.filter(p => p.name.includes(searchQuery.toLowerCase())).slice(0, 10).map(p => (
                <button 
                  key={p.id}
                  onMouseDown={(e) => { 
                    e.preventDefault();
                    setShowDropdown(false);
                    setSearchQuery("");
                    // No autocomplete é recomendado manter o router.push pois pode ser uma árvore evolutiva bem diferente
                    router.push(`/pokedata/${p.name}`);
                  }}
                  className="w-full text-left px-4 py-3 hover:bg-gray-700 flex items-center justify-between border-b border-gray-700/50"
                >
                  <span className="font-bold capitalize">{p.name.replace("-", " ")}</span>
                  <span className="text-xs text-gray-500 font-mono">#{String(p.id).padStart(4, '0')}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-12 h-12 text-blue-500 animate-spin" /></div>
        ) : error ? (
          <div className="bg-red-500/10 border border-red-500/30 p-8 rounded-2xl text-center"><AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" /><h2 className="text-2xl font-bold">Pokémon não encontrado!</h2></div>
        ) : (
          <div className="bg-gray-800 rounded-3xl overflow-hidden border border-gray-700 shadow-xl">
            
            <div className="flex justify-between items-center bg-gray-900/60 px-6 py-3 border-b border-gray-700/50">
              {prevPokemon ? (
                <button 
                  onClick={() => changePokemonSilently(prevPokemon.name)} // Uso da função silenciosa
                  className="flex items-center gap-3 text-gray-400 hover:text-white group transition-colors"
                >
                  <div className="bg-gray-800 p-1.5 rounded-full group-hover:bg-gray-700 transition-colors shadow-inner border border-gray-700 group-hover:border-gray-500">
                    <ChevronLeft size={16} />
                  </div>
                  <div className="flex flex-col items-start hidden sm:flex">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-gray-500 group-hover:text-gray-400">Anterior</span>
                    <span className="font-bold capitalize leading-none text-sm">{prevPokemon.name.replace("-", " ")} <span className="font-mono text-xs opacity-50 ml-1">#{String(prevPokemon.id).padStart(4, '0')}</span></span>
                  </div>
                </button>
              ) : <div />}
              
              {nextPokemon ? (
                <button 
                  onClick={() => changePokemonSilently(nextPokemon.name)} // Uso da função silenciosa
                  className="flex items-center gap-3 text-gray-400 hover:text-white group transition-colors text-right"
                >
                  <div className="flex flex-col items-end hidden sm:flex">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-gray-500 group-hover:text-gray-400">Próximo</span>
                    <span className="font-bold capitalize leading-none text-sm"><span className="font-mono text-xs opacity-50 mr-1">#{String(nextPokemon.id).padStart(4, '0')}</span> {nextPokemon.name.replace("-", " ")}</span>
                  </div>
                  <div className="bg-gray-800 p-1.5 rounded-full group-hover:bg-gray-700 transition-colors shadow-inner border border-gray-700 group-hover:border-gray-500">
                    <ChevronRight size={16} />
                  </div>
                </button>
              ) : <div />}
            </div>

            <div className={`transition-all duration-300 ${isFetching ? 'opacity-40 blur-[2px] pointer-events-none' : 'opacity-100'}`}>
              <div className="flex flex-col md:flex-row items-center gap-8 p-8 border-b border-gray-700 bg-gray-800/50 relative">
                
                <div className="flex flex-col items-center gap-4">
                  <div className="relative group">
                    <img 
                      src={getActiveSprite()} 
                      alt={data.name} 
                      className="w-48 h-48 object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.5)] transition-transform duration-300 group-hover:scale-105" 
                    />
                    {isShiny && (
                      <div className="absolute top-0 right-0 bg-yellow-500/20 border border-yellow-500/30 p-1 rounded-full animate-pulse shadow-md">
                        <Sparkles size={16} className="text-yellow-400" />
                      </div>
                    )}
                  </div>
                  
                  <button 
                    onClick={() => setIsShiny(!isShiny)}
                    className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider transition-all border flex items-center gap-1.5 shadow-md ${
                      isShiny 
                        ? "bg-gradient-to-r from-yellow-500/20 to-orange-500/20 border-yellow-500/40 text-yellow-400" 
                        : "bg-gray-900 border-gray-700 text-gray-400 hover:text-white hover:border-gray-500"
                    }`}
                  >
                    <Sparkles size={12} className={isShiny ? "animate-spin text-yellow-400" : ""} /> 
                    {isShiny ? "Shiny Ativado!" : "Ver Shiny"}
                  </button>
                </div>

                <div className="text-center md:text-left flex-1">
                  <div className="flex items-center justify-center md:justify-start gap-3 mb-2">
                    <span className="text-gray-400 font-mono text-xl tracking-widest">#{String(data.id).padStart(4, '0')}</span>
                    
                    {dbPokemon?.is_legendary && (
                      <span className="bg-yellow-500/20 text-yellow-400 border border-yellow-500/40 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest flex items-center gap-1 shadow-sm">
                        <Crown size={12} /> Lendário
                      </span>
                    )}
                    {dbPokemon?.is_mythical && (
                      <span className="bg-purple-500/20 text-purple-400 border border-purple-500/40 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest flex items-center gap-1 shadow-sm">
                        <Star size={12} /> Mítico
                      </span>
                    )}
                  </div>

                  <h1 className="text-5xl font-black capitalize leading-none flex items-center gap-4 justify-center md:justify-start">
                    {data.name.replace("-", " ")}
                    {isFetching && <Loader2 className="w-6 h-6 animate-spin text-gray-500" />}
                  </h1>
                  
                  {dbPokemon?.genus && (
                    <p className="text-gray-400 font-medium italic mt-1.5 mb-4 text-lg">
                      The {dbPokemon.genus}
                    </p>
                  )}
                  
                  <div className="flex flex-wrap justify-center md:justify-start gap-2 mb-6">
                    {data.types.map((t: any) => {
                      const typeInfo = dbTypes.find(dbT => dbT.name === t.type.name);
                      return (
                        <span key={t.type.name} className="flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-bold uppercase text-white shadow-sm border border-white/20" style={{ backgroundColor: typeInfo?.color || "#4B5563" }}>
                          {typeInfo?.icon && <img src={typeInfo.icon} alt={t.type.name} className="w-4 h-4" />} {t.type.name}
                        </span>
                      );
                    })}
                  </div>

                  {forms.length > 1 && <div className="flex flex-wrap gap-2 justify-center md:justify-start">{forms.map(form => renderFormButton(form))}</div>}
                </div>
              </div>
              
              <div className="flex border-b border-gray-700 bg-gray-900/50 overflow-x-auto custom-scrollbar">
                {[{ id: "info", label: "Visão Geral" }, { id: "moves", label: "Moveset" }, { id: "evolutions", label: "Cadeia Evolutiva" }, { id: "encounters", label: "Onde Encontrar" }].map(tab => (
                  <button 
                    key={tab.id} onClick={() => handleTabChange(tab.id)}
                    className={`px-6 py-4 font-bold whitespace-nowrap transition-colors border-b-2 ${activeTab === tab.id ? "border-blue-500 text-blue-400" : "border-transparent text-gray-400 hover:text-white"}`}
                    style={activeTab === tab.id ? { borderColor: accentColor, color: accentColor } : {}}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="p-8">
                {activeTab === "info" && <PokemonOverview pokemonData={data} dbGames={dbGames} dbTypes={dbTypes} accentColor={accentColor} />}
                {activeTab === "moves" && <PokemonMoves movesData={data.moves} dbGames={dbGames} accentColor={accentColor} />}
                {activeTab === "evolutions" && <PokemonEvolutions speciesUrl={data.species.url} activePokemon={data.name} accentColor={accentColor} />}
                {activeTab === "encounters" && <PokemonEncounters encountersUrl={data.location_area_encounters} accentColor={accentColor} />}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}