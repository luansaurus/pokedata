"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Header from "../../components/Header";
import { Loader2, Search, Sparkles, Gamepad2 } from "lucide-react";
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
  games: string[]; // Recebendo o array de jogos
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

  // Filtros Básicos
  const [search, setSearch] = useState("");
  const [genFilter, setGenFilter] = useState<number>(0);
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [formFilter, setFormFilter] = useState<string>("default");
  const [isShiny, setIsShiny] = useState(false);

  // Filtro Persistente de Jogo
  const [gameFilter, setGameFilter] = useState<string>("all");
  const [isGameFilterLoaded, setIsGameFilterLoaded] = useState(false); // Evita Hydration Mismatch

  // EFEITO 1: Carrega a preferência de jogo do navegador ao entrar
  useEffect(() => {
    const savedGame = localStorage.getItem("pokedex_preferred_game");
    if (savedGame) {
      setGameFilter(savedGame);
    }
    setIsGameFilterLoaded(true);
  }, []);

  // EFEITO 2: Função que salva o jogo no navegador quando o usuário muda
  const handleGameFilterChange = (val: string) => {
    setGameFilter(val);
    if (val === "all") {
      localStorage.removeItem("pokedex_preferred_game");
    } else {
      localStorage.setItem("pokedex_preferred_game", val);
    }
  };

  // EFEITO 3: Busca de dados em Massa (Batch Fetching)
  useEffect(() => {
    const fetchAllData = async () => {
      const { data: types } = await supabase.from("type").select("*").order("name");
      if (types) setAvailableTypes(types);

      // Busca os jogos do banco para popular o filtro e ordena pelo ID (mais novos primeiro)
      const { data: games } = await supabase.from("games").select("*").order("id", { ascending: false });
      if (games) setAvailableGames(games);

      let allPokes: any[] = [];
      let from = 0;
      const step = 1000;
      let hasMore = true;

      while (hasMore) {
        const { data: pokes, error } = await supabase
          .from("pokemon")
          .select(`id, name, sprite_default, sprite_shiny, is_default, form_name, games, pokemon_type(type(name))`)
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
          id: p.id,
          name: p.name,
          sprite_default: p.sprite_default,
          sprite_shiny: p.sprite_shiny,
          is_default: p.is_default,
          form_name: p.form_name || "",
          games: p.games || [], // Array extraído da nova coluna
          types: p.pokemon_type.map((pt: any) => pt.type.name),
        }));
        setPokemonList(formatted);
      }
      
      setLoading(false);
    };
    
    fetchAllData();
  }, []);

  // Motor Lógico de Filtragem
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
    
    // Filtro Persistente de Jogo (Verifica pela API Name ou pela Version Group)
    if (gameFilter !== "all" && isGameFilterLoaded) {
      const selectedGameObj = availableGames.find(g => g.api_name === gameFilter);
      if (selectedGameObj) {
        const isPresentInGame = p.games.includes(selectedGameObj.api_name) || p.games.includes(selectedGameObj.version_group);
        if (!isPresentInGame) return false;
      }
    }
    
    return true;
  });

  return (
    <div className="min-h-screen bg-gray-900 text-white pb-10">
      <Header />
      
      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold mb-2">PokéData Explorer</h1>
            <p className="text-gray-400">Filtre, pesquise e encontre tudo sobre qualquer Pokémon.</p>
          </div>
          
          {/* O FILTRO DE JOGO PERSISTENTE */}
          <div className="bg-purple-900/20 border border-purple-500/30 p-1.5 rounded-xl shadow-lg flex items-center gap-2">
            <div className="bg-purple-500/20 p-2 rounded-lg text-purple-400">
              <Gamepad2 size={20} />
            </div>
            <select 
              className="bg-transparent text-purple-300 font-bold focus:outline-none px-2 py-1 pr-6 cursor-pointer capitalize text-sm appearance-none"
              value={gameFilter}
              onChange={(e) => handleGameFilterChange(e.target.value)}
            >
              <option value="all" className="bg-gray-900 text-white">Versão: Todas Mapeadas</option>
              {availableGames.map(game => (
                <option key={game.api_name} value={game.api_name} className="bg-gray-900 text-white">
                  Jogando: {game.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* BARRA DE FILTROS APRIMORADA */}
        <div className="flex flex-col flex-wrap lg:flex-row gap-4 mb-8 bg-gray-800 p-4 rounded-xl border border-gray-700 shadow-lg">
          
          <div className="flex flex-1 min-w-[250px] gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 text-gray-400" size={20} />
              <input 
                type="text"
                placeholder="Digite ao menos 3 letras..."
                className="w-full pl-10 pr-4 py-2.5 bg-gray-900 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            
            <button
              type="button"
              onClick={() => setIsShiny(!isShiny)}
              className={`px-4 py-2.5 rounded-lg border transition-all flex items-center justify-center ${
                isShiny 
                  ? "bg-yellow-500/20 border-yellow-500 text-yellow-400 shadow-inner" 
                  : "bg-gray-900 border-gray-600 text-gray-400 hover:bg-gray-700 hover:text-white"
              }`}
              title={isShiny ? "Desativar Shiny" : "Ativar Shiny"}
            >
              <Sparkles size={20} className={isShiny ? "animate-pulse" : ""} />
            </button>
          </div>

          <select 
            className="flex-1 md:flex-none px-4 py-2.5 bg-gray-900 border border-gray-600 rounded-lg text-white focus:outline-none font-bold text-blue-400"
            value={formFilter}
            onChange={(e) => setFormFilter(e.target.value)}
          >
            <option value="default">Apenas Formas Padrão</option>
            <option value="regional">Formas Regionais</option>
            <option value="mega">Mega Evoluções</option>
            <option value="gmax">Gigantamax</option>
            <option value="all">Todas as Variações</option>
          </select>

          <select 
            className="flex-1 md:flex-none px-4 py-2.5 bg-gray-900 border border-gray-600 rounded-lg text-white focus:outline-none"
            value={genFilter}
            onChange={(e) => setGenFilter(Number(e.target.value))}
          >
            <option value={0}>Todas Gerações</option>
            {GENERATIONS.map((gen, idx) => <option key={idx} value={idx + 1}>{gen.label}</option>)}
          </select>

          <select 
            className="flex-1 md:flex-none px-4 py-2.5 bg-gray-900 border border-gray-600 rounded-lg text-white focus:outline-none capitalize"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="all">Todos os Tipos</option>
            {availableTypes.map((t) => <option key={t.name} value={t.name}>{t.name}</option>)}
          </select>
          
        </div>

        {/* GRADE DE RESULTADOS */}
        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-10 h-10 text-blue-500 animate-spin" /></div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-4">
            {filteredPokemon.map((p) => {
              const spriteUrl = isShiny ? (p.sprite_shiny || p.sprite_default) : p.sprite_default;
              
              return (
                <Link 
                  key={p.id} 
                  href={`/pokedata/${p.name}`}
                  className="bg-gray-800 border border-gray-700 hover:border-blue-500 hover:bg-gray-700 rounded-xl p-4 flex flex-col items-center transition-all hover:scale-105 relative group"
                >
                  {isShiny && (
                    <Sparkles size={12} className="text-yellow-400/50 absolute top-2 right-2 group-hover:animate-pulse" />
                  )}
                  <img src={spriteUrl} alt={p.name} className="w-20 h-20 rendering-pixelated" loading="lazy" />
                  <span className="text-xs text-gray-400 font-mono mt-2">#{String(p.id).padStart(4, '0')}</span>
                  <span className="font-bold capitalize text-sm text-center truncate w-full">{p.name.replace("-", " ")}</span>
                </Link>
              );
            })}
            {filteredPokemon.length === 0 && (
              <div className="col-span-full text-center py-10 text-gray-500 font-medium text-lg">
                Nenhum Pokémon encontrado com esses filtros.
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}