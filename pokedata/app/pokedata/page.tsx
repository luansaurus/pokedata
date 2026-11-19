"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Header from "../../components/Header";
import { Loader2, Search, Sparkles, Gamepad2, Hash, Layers } from "lucide-react";
import { supabase } from "../../lib/supabase";

interface TypeInfo { name: string; color: string; icon: string; }
interface GameInfo { api_name: string; title: string; version_group: string; console: string; }
interface Pokemon { 
  id: number; 
  name: string; 
  sprite_default: string; 
  sprite_shiny: string; 
  types: string[]; 
  is_default: boolean; 
  form_name: string; 
}

const GENERATIONS = [
  { label: "Gen 1 (Kanto)", min: 1, max: 151 },
  { label: "Gen 2 (Johto)", min: 152, max: 251 },
  { label: "Gen 3 (Hoenn)", min: 252, max: 386 },
  { label: "Gen 4 (Sinnoh)", min: 387, max: 493 },
  { label: "Gen 5 (Unova)", min: 494, max: 649 },
  { label: "Gen 6 (Kalos)", min: 650, max: 721 },
  { label: "Gen 7 (Alola)", min: 722, max: 809 },
  { label: "Gen 8 (Galar)", min: 810, max: 905 },
  { label: "Gen 9 (Paldea)", min: 906, max: 1025 },
];

export default function PokeDataPage() {
  const [pokemonList, setPokemonList] = useState<Pokemon[]>([]);
  const [availableTypes, setAvailableTypes] = useState<TypeInfo[]>([]);
  const [availableGames, setAvailableGames] = useState<GameInfo[]>([]);
  const [loading, setLoading] = useState(true);

  const [availableDexes, setAvailableDexes] = useState<any[]>([]);
  const [selectedDexId, setSelectedDexId] = useState<string>("all");
  const [regionalDex, setRegionalDex] = useState<Map<number, number>>(new Map());
  const [isLoadingRegional, setIsLoadingRegional] = useState(false);

  const [search, setSearch] = useState("");
  const [genFilter, setGenFilter] = useState<number>(0);
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [formFilter, setFormFilter] = useState<string>("default");
  const [isShiny, setIsShiny] = useState(false);
  const [gameFilter, setGameFilter] = useState<string>("all");
  const [isGameFilterLoaded, setIsGameFilterLoaded] = useState(false);

  useEffect(() => {
    const savedGame = localStorage.getItem("pokedex_preferred_game");
    if (savedGame) setGameFilter(savedGame);
    setIsGameFilterLoaded(true);

    const fetchAllData = async () => {
      const { data: types } = await supabase.from("type").select("*").order("name");
      if (types) setAvailableTypes(types);

      const { data: games } = await supabase.from("games").select("*").order("id", { ascending: false });
      if (games) setAvailableGames(games);

      let allPokes: any[] = [];
      let from = 0;
      const step = 1000;
      let hasMore = true;

      while (hasMore) {
        const { data: pokes, error } = await supabase
          .from("pokemon")
          .select(`id, name, sprite_default, sprite_shiny, is_default, form_name, pokemon_type(type(name))`)
          .order("id")
          .range(from, from + step - 1);

        if (error) break;

        if (pokes && pokes.length > 0) {
          allPokes = [...allPokes, ...pokes];
          from += step;
          if (pokes.length < step) hasMore = false;
        } else {
          hasMore = false;
        }
      }

      if (allPokes.length > 0) {
        const formatted = allPokes.map((p: any) => ({
          id: p.id, name: p.name, sprite_default: p.sprite_default, sprite_shiny: p.sprite_shiny,
          is_default: p.is_default, form_name: p.form_name || "",
          types: p.pokemon_type.map((pt: any) => pt.type.name),
        }));
        setPokemonList(formatted);
      }
      setLoading(false);
    };
    
    fetchAllData();
  }, []);

  useEffect(() => {
    if (gameFilter === "all") {
      setAvailableDexes([]);
      setSelectedDexId("all");
      setRegionalDex(new Map());
      return;
    }

    const fetchGameDexes = async () => {
      setIsLoadingRegional(true);
      const selectedGame = availableGames.find(g => g.api_name === gameFilter);
      if (!selectedGame) return;

      const { data: dexes } = await supabase
        .from("game_pokedexes")
        .select("id, name")
        .eq("version_group_name", selectedGame.version_group);

      if (dexes) {
        setAvailableDexes(dexes);
        setSelectedDexId("all");

        const dexIds = dexes.map(d => d.id);
        const { data: entries } = await supabase
          .from("game_pokedex_pokemon")
          .select("pokemon_id, entry_number")
          .in("pokedex_id", dexIds);

        const newMap = new Map();
        entries?.forEach(e => {
          if (!newMap.has(e.pokemon_id) || newMap.get(e.pokemon_id) > e.entry_number) {
            newMap.set(e.pokemon_id, e.entry_number);
          }
        });
        setRegionalDex(newMap);
      }
      setIsLoadingRegional(false);
    };

    fetchGameDexes();
  }, [gameFilter, availableGames]);

  useEffect(() => {
    if (selectedDexId === "all" || gameFilter === "all") return;

    const fetchSpecificDexEntries = async () => {
      setIsLoadingRegional(true);
      const { data: entries } = await supabase
        .from("game_pokedex_pokemon")
        .select("pokemon_id, entry_number")
        .eq("pokedex_id", selectedDexId);

      const newMap = new Map();
      entries?.forEach(e => {
        newMap.set(e.pokemon_id, e.entry_number);
      });
      setRegionalDex(newMap);
      setIsLoadingRegional(false);
    };

    fetchSpecificDexEntries();
  }, [selectedDexId]);

  const handleGameFilterChange = (val: string) => {
    setGameFilter(val);
    if (val === "all") localStorage.removeItem("pokedex_preferred_game");
    else localStorage.setItem("pokedex_preferred_game", val);
  };

  const filteredPokemon = pokemonList.filter((p) => {
    if (search.length >= 3 && !p.name.includes(search.toLowerCase())) return false;
    if (formFilter === "default" && !p.is_default) return false;
    if (formFilter === "regional" && !(/alola|galar|hisui|paldea/i.test(p.form_name))) return false;
    if (formFilter === "mega" && !p.form_name.includes("mega")) return false;
    if (formFilter === "gmax" && !p.form_name.includes("gmax")) return false;
    if (genFilter !== 0) {
      const gen = GENERATIONS[genFilter - 1];
      if (p.id < gen.min || p.id > gen.max) return false;
    }
    if (typeFilter !== "all" && !p.types.includes(typeFilter)) return false;
    if (gameFilter !== "all" && isGameFilterLoaded) {
      if (!regionalDex.has(p.id)) return false;
    }
    return true;
  }).sort((a, b) => {
    if (gameFilter !== "all" && regionalDex.has(a.id) && regionalDex.has(b.id)) {
      return regionalDex.get(a.id)! - regionalDex.get(b.id)!;
    }
    return a.id - b.id;
  });

  return (
    <div className="min-h-screen bg-poke-darker text-white pb-20">
      <Header />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 mt-6 pokedex-paper rounded-3xl border-4 border-gray-950 shadow-neo">
        
        <div className="flex flex-col lg:flex-row lg:items-end justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-black mb-2 uppercase tracking-widest text-gray-900 drop-shadow-sm">PokéData Explorer</h1>
            <p className="text-gray-700 font-bold">Catálogo completo de espécies e formas.</p>
          </div>
          
          <div className="bg-poke-red border-4 border-gray-950 p-1.5 rounded-2xl shadow-neo flex items-center gap-2">
            <div className="bg-gray-950 p-2 rounded-xl text-white">
              {isLoadingRegional ? <Loader2 size={20} className="animate-spin" /> : <Gamepad2 size={20} />}
            </div>
            <select 
              className="bg-transparent text-white font-black focus:outline-none px-2 py-1 pr-6 cursor-pointer capitalize text-sm appearance-none outline-none"
              value={gameFilter}
              onChange={(e) => handleGameFilterChange(e.target.value)}
              disabled={isLoadingRegional}
            >
              <option value="all" className="bg-gray-900 text-white">National Dex (Todos)</option>
              {availableGames.map(game => (
                <option key={game.api_name} value={game.api_name} className="bg-gray-900 text-white">Região: {game.title}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-col flex-wrap lg:flex-row gap-4 mb-8 bg-gray-800 p-5 rounded-2xl border-4 border-gray-950 shadow-neo">
          <div className="flex flex-1 min-w-[250px] gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-3.5 text-gray-400" size={20} />
              <input type="text" placeholder="Buscar (min. 3 letras)..." className="w-full pl-12 pr-4 py-3 bg-gray-950 border-2 border-gray-700 rounded-xl text-white outline-none focus:border-poke-blue transition-all font-bold" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <button type="button" onClick={() => setIsShiny(!isShiny)} className={`px-4 py-3 rounded-xl border-2 shadow-neo transition-all flex items-center justify-center active:translate-x-1 active:translate-y-1 active:shadow-none ${isShiny ? "bg-poke-yellow border-gray-950 text-gray-900" : "bg-gray-950 border-gray-700 text-gray-400 hover:text-white"}`}>
              <Sparkles size={20} className={isShiny ? "animate-pulse" : ""} />
            </button>
          </div>
          <select className="flex-1 md:flex-none px-4 py-3 bg-gray-950 border-2 border-gray-700 rounded-xl text-poke-blue focus:outline-none font-black uppercase text-xs tracking-wider outline-none" value={formFilter} onChange={(e) => setFormFilter(e.target.value)}>
            <option value="default">Apenas Padrão</option><option value="regional">Regionais</option><option value="mega">Megas</option><option value="gmax">Gigantamax</option><option value="all">Todas Formas</option>
          </select>
          <select className="flex-1 md:flex-none px-4 py-3 bg-gray-950 border-2 border-gray-700 rounded-xl text-white focus:outline-none font-black uppercase text-xs tracking-wider outline-none" value={genFilter} onChange={(e) => setGenFilter(Number(e.target.value))}>
            <option value={0}>Todas Gerações</option>{GENERATIONS.map((gen, idx) => <option key={idx} value={idx + 1}>{gen.label}</option>)}
          </select>
          <select className="flex-1 md:flex-none px-4 py-3 bg-gray-950 border-2 border-gray-700 rounded-xl text-white focus:outline-none capitalize font-black text-xs tracking-wider outline-none" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="all">Todos Tipos</option>{availableTypes.map((t) => <option key={t.name} value={t.name}>{t.name}</option>)}
          </select>
        </div>

        {/* BARRAS DE SUB-POKÉDEXES (Vira botões acima da lista) */}
        {gameFilter !== "all" && availableDexes.length > 1 && (
          <div className="flex flex-wrap gap-2 mb-6 bg-gray-800 p-3 rounded-2xl border-4 border-gray-950 shadow-neo animate-fade-in items-center">
            <Layers size={20} className="text-gray-400 ml-2 mr-1" />
            <button
              onClick={() => setSelectedDexId("all")}
              className={`px-4 py-2 rounded-xl font-black uppercase text-[10px] tracking-wider border-2 transition-all shadow-neo active:translate-y-0.5 active:shadow-none ${
                selectedDexId === "all" ? "bg-[#00E5FF] text-gray-950 border-gray-950" : "bg-gray-900 border-gray-700 text-gray-400 hover:text-white"
              }`}
            >
              Lista Completa
            </button>
            {availableDexes.map(dex => (
              <button
                key={dex.id}
                onClick={() => setSelectedDexId(dex.id)}
                className={`px-4 py-2 rounded-xl font-black uppercase text-[10px] tracking-wider border-2 transition-all shadow-neo active:translate-y-0.5 active:shadow-none ${
                  selectedDexId === dex.id ? "bg-poke-yellow text-gray-950 border-gray-950" : "bg-gray-900 border-gray-700 text-gray-400 hover:text-white"
                }`}
              >
                {dex.name || "Lista Regional"}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-12 h-12 text-poke-red animate-spin" /></div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-4">
            {filteredPokemon.map((p) => {
              const spriteUrl = isShiny ? (p.sprite_shiny || p.sprite_default) : p.sprite_default;
              const displayNumber = regionalDex.has(p.id) ? regionalDex.get(p.id) : p.id;
              const dexPrefix = gameFilter !== "all" ? "REG" : "NAT";

              return (
                <Link key={p.id} href={`/pokedata/${p.name}`} className="bg-gray-800 border-4 border-gray-950 rounded-2xl p-4 flex flex-col items-center transition-all hover:-translate-y-2 hover:shadow-none shadow-neo relative group">
                  {isShiny && <Sparkles size={14} className="text-poke-yellow absolute top-2 right-2 group-hover:animate-spin" />}
                  
                  <div className="w-full flex justify-between items-center mb-1 px-1">
                    <span className="text-[8px] font-black uppercase text-gray-500 tracking-widest">{dexPrefix}</span>
                    <span className="text-[10px] text-gray-300 font-pixel flex items-center gap-0.5">
                      <Hash size={10} className="text-gray-500" />{String(displayNumber).padStart(3, '0')}
                    </span>
                  </div>

                  <div className="bg-gray-950 rounded-xl p-2 w-full flex justify-center border-2 border-gray-950 mb-3 shadow-inner">
                    <img referrerPolicy="no-referrer"src={spriteUrl} alt={p.name} className="w-16 h-16 object-contain rendering-pixelated group-hover:scale-110 transition-transform" loading="lazy" />
                  </div>
                  
                  <span className="font-black uppercase tracking-wider text-xs text-center w-full text-white">{p.name.replace("-", " ")}</span>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}