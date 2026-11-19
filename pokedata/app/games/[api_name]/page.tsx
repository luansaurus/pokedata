"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabase";
import { Loader2, ArrowLeft, Gamepad2, Search } from "lucide-react";
import Header from "../../../components/Header";
import Link from "next/link";

// Nosso dicionário para formatar nomes das Pokedexes (Reaproveitado)
const pokedexNamesMapping: Record<string, string> = {
  "kanto": "Kanto",
  "original-johto": "Johto (Original)",
  "updated-johto": "Johto (Updated)",
  "letsgo-kanto": "Kanto (Let's Go)",
  "hoenn": "Hoenn (Original)",
  "updated-hoenn": "Hoenn (Updated)",
  "original-sinnoh": "Sinnoh (Original)",
  "extended-sinnoh": "Sinnoh (Platinum Extended)",
  "original-unova": "Unova (Original)",
  "updated-unova": "Unova (B2W2)",
  "kalos-central": "Kalos Central",
  "kalos-coastal": "Kalos Coastal",
  "kalos-mountain": "Kalos Mountain",
  "original-alola": "Alola (Original)",
  "updated-alola": "Alola (Ultra)",
  "galar": "Galar",
  "isle-of-armor": "Isle of Armor (DLC)",
  "crown-tundra": "Crown Tundra (DLC)",
  "hisui": "Hisui",
  "paldea": "Paldea (Base)",
  "kitakami": "Kitakami (The Teal Mask)",
  "blueberry": "Blueberry Academy (The Indigo Disk)",
  "lumiose-city": "Lumiose City",
  "hyperspace": "Hyperspace Dex"
};

export default function GameDetailPage() {
  const params = useParams();
  const router = useRouter();
  const apiName = params.api_name as string;

  const [loading, setLoading] = useState(true);
  const [game, setGame] = useState<any>(null);
  
  // Abas das Pokédexes
  const [pokedexes, setPokedexes] = useState<{id: string, name: string}[]>([]);
  const [activePokedexId, setActivePokedexId] = useState<string | null>(null);
  
  // Lista de Pokémon da Pokedex ativa
  const [pokemonList, setPokemonList] = useState<any[]>([]);
  const [loadingPokemon, setLoadingPokemon] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // 1. Carrega o Jogo e suas Pokedexes
  useEffect(() => {
    const fetchGameAndPokedexes = async () => {
      // Busca o jogo
      const { data: gameData, error: gameError } = await supabase
        .from("games")
        .select("*")
        .eq("api_name", apiName)
        .single();

      if (gameError || !gameData) {
        router.push("/games");
        return;
      }
      setGame(gameData);

      // Determina quais version_groups buscar (para englobar DLCs se existirem)
      let targetVersions = [gameData.version_group];
      const { data: groupData } = await supabase
        .from("game_group")
        .select("versions")
        .contains("versions", [gameData.version_group])
        .maybeSingle();

      if (groupData && groupData.versions) {
        targetVersions = groupData.versions;
      }

      // Busca as Pokedexes ligadas a essas versões
      const { data: pdxData } = await supabase
        .from("game_pokedexes")
        .select("id, name")
        .in("version_group_name", targetVersions)
        .order("pokedex_api_id", { ascending: true });

      if (pdxData && pdxData.length > 0) {
        const formattedPdx = pdxData.map((p) => {
          const rawDbName = String(p.name || "").toLowerCase().trim();
          const friendlyName = pokedexNamesMapping[rawDbName] || rawDbName.replace(/-/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
          return { id: p.id, name: friendlyName };
        });
        
        setPokedexes(formattedPdx);
        setActivePokedexId(formattedPdx[0].id); // Seta a primeira aba como ativa
      } else {
        setLoading(false);
      }
    };

    fetchGameAndPokedexes();
  }, [apiName, router]);

  // 2. Carrega os Pokémon da Pokedex Ativa
  useEffect(() => {
    if (!activePokedexId) return;

    const fetchPokemon = async () => {
      setLoadingPokemon(true);
      
      // Busca as entradas na tabela relacional
      const { data: entries } = await supabase
        .from("game_pokedex_pokemon")
        .select("entry_number, pokemon:pokemon_id(name, sprite_default, sprite_shiny, pokemon_type(type(color)))")
        .eq("pokedex_id", activePokedexId)
        .order("entry_number", { ascending: true });

      if (entries) {
        const formattedList = entries
          .filter(e => e.pokemon) 
          .map(e => {
            // Isola o objeto do Pokémon e casta como 'any' para evitar o erro 'never' do TypeScript
            const pokeData = Array.isArray(e.pokemon) ? e.pokemon[0] : e.pokemon;
            const poke = pokeData as any;
            
            return {
              entry: e.entry_number,
              name: poke?.name || "Desconhecido",
              sprite: poke?.sprite_default || null,
              types: poke?.pokemon_type || []
            };
          });
        setPokemonList(formattedList);
      }
      
      setLoadingPokemon(false);
      setLoading(false);
    };

    fetchPokemon();
  }, [activePokedexId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-poke-darker flex flex-col items-center justify-center gap-4">
        <Loader2 className="w-12 h-12 text-[#00E5FF] animate-spin" />
      </div>
    );
  }

  // Filtragem da busca
  const filteredPokemon = pokemonList.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    String(p.entry).includes(searchQuery)
  );

  return (
    <div className="min-h-screen bg-poke-darker font-sans pb-20">
      <Header />
      
      <main className="max-w-6xl mx-auto px-4 py-8">
        
        {/* BOTÃO VOLTAR E HEADER DO JOGO */}
        <div className="mb-8">
          <Link 
            href="/games" 
            className="inline-flex items-center gap-2 text-gray-400 hover:text-white text-[11px] font-black uppercase tracking-widest transition-colors bg-gray-950 border-2 border-gray-900 px-4 py-2 rounded-xl shadow-inner hover:bg-gray-800 active:translate-y-0.5 mb-6"
          >
            <ArrowLeft size={16} /> Voltar para Jogos
          </Link>
          
          <div className="bg-gray-800 border-4 border-gray-950 p-6 md:p-8 rounded-3xl shadow-neo flex flex-col md:flex-row items-center gap-6 md:gap-8">
            <div className="w-32 h-32 md:w-40 md:h-40 bg-gray-950 border-4 border-gray-900 rounded-2xl flex items-center justify-center shrink-0 shadow-inner relative overflow-hidden">
               <div className="absolute inset-0 bg-[linear-gradient(rgba(0,0,0,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.05)_1px,transparent_1px)] bg-[size:8px_8px] pointer-events-none opacity-50" />
               {game?.logo ? (
                 <img referrerPolicy="no-referrer"src={game.logo} alt={game.title} className="max-w-[80%] max-h-[80%] object-contain drop-shadow-lg" />
               ) : (
                 <Gamepad2 size={48} className="text-gray-700" />
               )}
            </div>
            
            <div className="text-center md:text-left flex-1">
              <h1 className="text-3xl md:text-4xl font-black uppercase text-white tracking-widest mb-3">
                {game?.title}
              </h1>
              <div className="flex flex-wrap justify-center md:justify-start gap-3">
                <span className="text-[10px] font-black uppercase tracking-widest bg-gray-950 text-gray-300 px-3 py-1.5 rounded-lg border-2 border-gray-900">
                  {game?.console}
                </span>
                <span className="text-[10px] font-black uppercase tracking-widest bg-[#00E5FF]/10 text-[#00E5FF] px-3 py-1.5 rounded-lg border-2 border-[#00E5FF]/20">
                  Geração {game?.generation}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* NAVEGADOR DE POKÉDEXES (ABAS) */}
        {pokedexes.length > 0 ? (
          <>
            <div className="flex flex-wrap gap-2 mb-6">
              {pokedexes.map((pdx) => (
                <button
                  key={pdx.id}
                  onClick={() => setActivePokedexId(pdx.id)}
                  className={`px-5 py-3 rounded-xl border-4 font-black uppercase text-xs tracking-widest transition-all shadow-neo active:translate-y-1 active:shadow-none
                    ${activePokedexId === pdx.id 
                      ? "bg-[#00E5FF] border-gray-950 text-gray-950" 
                      : "bg-gray-800 border-gray-950 text-gray-400 hover:text-white"
                    }`}
                >
                  {pdx.name}
                </button>
              ))}
            </div>

            {/* CAIXA DE PESQUISA */}
            <div className="mb-6 relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
              <input 
                type="text" 
                placeholder="BUSCAR NESTA POKÉDEX..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-gray-950 border-4 border-gray-950 rounded-2xl py-4 pl-12 pr-4 text-white uppercase tracking-widest font-black text-xs shadow-inner outline-none focus:border-[#00E5FF] transition-colors"
              />
            </div>

            {/* GRADE DA POKÉDEX */}
            <div className="bg-gray-800 border-4 border-gray-950 rounded-3xl p-4 sm:p-6 shadow-neo">
              {loadingPokemon ? (
                <div className="flex flex-col items-center justify-center py-20 gap-4">
                  <Loader2 className="w-10 h-10 text-[#00E5FF] animate-spin" />
                  <span className="font-black uppercase tracking-widest text-gray-500 text-xs">Carregando Pokédex...</span>
                </div>
              ) : filteredPokemon.length === 0 ? (
                <div className="text-center py-16 font-black uppercase tracking-widest text-gray-500 text-xs">
                  Nenhum Pokémon encontrado.
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3 sm:gap-4">
                  {filteredPokemon.map((poke) => (
                    <Link
                      key={`${poke.entry}-${poke.name}`}
                      href={`/pokedata/${poke.name}`}
                      className="bg-gray-950 border-2 border-gray-900 rounded-2xl p-2 flex flex-col items-center gap-2 hover:-translate-y-1 hover:border-[#00E5FF] hover:shadow-[4px_4px_0px_rgba(0,0,0,1)] transition-all group"
                      title={poke.name.replace(/-/g, ' ').toUpperCase()}
                    >
                      <div className="w-full aspect-square bg-gray-900 rounded-xl flex items-center justify-center relative overflow-hidden shadow-inner group-hover:bg-gray-800 transition-colors">
                        <span className="absolute top-1 left-1.5 text-[8px] font-black text-gray-500">
                          #{String(poke.entry).padStart(3, '0')}
                        </span>
                        {poke.sprite && (
                          <img referrerPolicy="no-referrer"
                            src={poke.sprite} 
                            alt={poke.name} 
                            loading="lazy"
                            className="w-3/4 h-3/4 object-contain rendering-pixelated drop-shadow-md group-hover:scale-110 transition-transform" 
                          />
                        )}
                      </div>
                      <span className="text-[9px] font-black uppercase tracking-widest text-gray-400 group-hover:text-white truncate w-full text-center px-1">
                        {poke.name.replace(/-/g, ' ')}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="bg-gray-800 border-4 border-gray-950 rounded-3xl p-10 shadow-neo text-center">
            <span className="font-black uppercase tracking-widest text-gray-500">
              Nenhuma Pokédex mapeada para este jogo ainda.
            </span>
          </div>
        )}
      </main>
    </div>
  );
}