"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import Header from "../../../components/Header";
import { supabase } from "../../../lib/supabase";
import { 
  Loader2, AlertCircle, Sparkles, CloudLightning, Sun, ShieldPlus, Snowflake, Search
} from "lucide-react";

import PokemonOverview from "../../../components/pokemon/PokemonOverview";
import PokemonMoves from "../../../components/pokemon/PokemonMoves";
import PokemonEvolutions from "../../../components/pokemon/PokemonEvolutions";
import PokemonEncounters from "../../../components/pokemon/PokemonEncounters";

interface TypeInfo { id: number; name: string; color: string; icon: string; }
interface GameInfo { id: number; api_name: string; title: string; console: string; generation: number; version_group: string; }

export default function PokemonDetailPage({ params }: { params: Promise<{ pokemon: string }> }) {
  const router = useRouter();
  const { pokemon: pokemonQuery } = use(params);
  
  const [data, setData] = useState<any>(null);
  const [dbTypes, setDbTypes] = useState<TypeInfo[]>([]);
  const [dbGames, setDbGames] = useState<GameInfo[]>([]);
  const [forms, setForms] = useState<any[]>([]);
  const [allPokemon, setAllPokemon] = useState<{id: number, name: string}[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [activeTab, setActiveTab] = useState<"info" | "moves" | "evolutions" | "encounters">("info");

  // Estados da Pesquisa Rápida
  const [searchQuery, setSearchQuery] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    const fetchPokemonDetails = async () => {
      try {
        const { data: typeData } = await supabase.from("type").select("*");
        if (typeData) setDbTypes(typeData);

        const { data: gameData } = await supabase.from("games").select("*").order("id");
        if (gameData) setDbGames(gameData);

        // Busca todos os Pokémon para o Auto-completar da Pesquisa
        const { data: allPokeData } = await supabase.from("pokemon").select("id, name").eq("is_default", true).order("id");
        if (allPokeData) setAllPokemon(allPokeData);

        const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${pokemonQuery}`);
        if (!res.ok) throw new Error();
        const pokeJson = await res.json();
        setData(pokeJson);

        const { data: dbPoke } = await supabase.from("pokemon").select("id, base_species_id").eq("name", pokemonQuery).single();
        if (dbPoke) {
          const speciesId = dbPoke.base_species_id || dbPoke.id;
          const { data: relatedForms } = await supabase
            .from("pokemon")
            .select("name, form_name, is_default")
            .or(`id.eq.${speciesId},base_species_id.eq.${speciesId}`)
            .order("id");
          
          if (relatedForms) setForms(relatedForms);
        }
      } catch (err) {
        setError(true);
      } finally {
        setLoading(false);
      }
    };
    fetchPokemonDetails();
  }, [pokemonQuery]);

  const accentColor = data && dbTypes.length > 0 
    ? dbTypes.find(t => t.name === data.types[0].type.name)?.color || "#3B82F6" 
    : "#3B82F6";

  const renderFormButton = (form: any) => {
    const isCurrent = form.name === pokemonQuery;
    let label = form.is_default ? "Padrão" : form.form_name.replace("-", " ");
    let icon = null;
    let baseClass = "bg-gray-900 border-gray-700 text-gray-400 hover:border-gray-500 hover:text-white";

    if (!form.is_default) {
      if (form.form_name.includes("mega")) {
        label = form.form_name.replace("mega", "Mega").replace("-x", " X").replace("-y", " Y");
        icon = <Sparkles size={16} className={isCurrent ? "text-white" : "text-purple-400"} />;
        if (isCurrent) baseClass = "bg-gradient-to-r from-purple-600 to-pink-600 border-transparent text-white shadow-lg shadow-purple-500/30";
      } else if (form.form_name.includes("gmax")) {
        label = "Gigantamax";
        icon = <CloudLightning size={16} className={isCurrent ? "text-white" : "text-red-400"} />;
        if (isCurrent) baseClass = "bg-gradient-to-r from-red-600 to-rose-600 border-transparent text-white shadow-lg shadow-red-500/30";
      } else if (form.form_name.includes("alola")) {
        label = "Alola";
        icon = <Sun size={16} className={isCurrent ? "text-white" : "text-yellow-400"} />;
        if (isCurrent) baseClass = "bg-gradient-to-r from-yellow-500 to-orange-500 border-transparent text-white shadow-lg shadow-yellow-500/30";
      } else if (form.form_name.includes("galar")) {
        label = "Galar";
        icon = <ShieldPlus size={16} className={isCurrent ? "text-white" : "text-blue-400"} />;
        if (isCurrent) baseClass = "bg-gradient-to-r from-blue-600 to-cyan-600 border-transparent text-white shadow-lg shadow-blue-500/30";
      } else if (form.form_name.includes("hisui")) {
        label = "Hisui";
        icon = <Snowflake size={16} className={isCurrent ? "text-white" : "text-teal-400"} />;
        if (isCurrent) baseClass = "bg-gradient-to-r from-teal-600 to-emerald-600 border-transparent text-white shadow-lg shadow-teal-500/30";
      }
    }

    if (form.is_default && isCurrent) {
      baseClass = "bg-gray-700 text-white shadow-md border-transparent";
    }

    return (
      <button
        key={form.name}
        onClick={() => router.push(`/pokedata/${form.name}`)}
        className={`px-5 py-2.5 rounded-xl text-sm font-black uppercase tracking-wider transition-all border flex items-center gap-2 ${baseClass}`}
        style={form.is_default && isCurrent ? { borderColor: accentColor, borderWidth: '2px' } : {}}
      >
        {icon} {label}
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white pb-10">
      <Header />
      <main className="max-w-5xl mx-auto px-6 py-8">
        
        {/* NOVA BARRA DE PESQUISA RÁPIDA */}
        <div className="relative mb-6 z-50 animate-fade-in">
          <div className="relative">
            <Search className="absolute left-4 top-3.5 text-gray-400" size={20} />
            <input 
              type="text"
              placeholder="Pesquisar outro Pokémon (min. 3 letras)..."
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-xl pl-12 pr-4 py-3 focus:outline-none focus:border-blue-500 shadow-lg transition-colors"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowDropdown(true);
              }}
              onFocus={() => setShowDropdown(true)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 200)} // Delay permite clicar nos itens do menu
            />
          </div>
          
          {/* MENU DROPDOWN DE AUTOCOMPLETAR */}
          {showDropdown && searchQuery.length >= 3 && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-gray-800 border border-gray-700 rounded-xl shadow-2xl max-h-60 overflow-y-auto custom-scrollbar">
              {allPokemon.filter(p => p.name.includes(searchQuery.toLowerCase())).slice(0, 10).length > 0 ? (
                allPokemon.filter(p => p.name.includes(searchQuery.toLowerCase())).slice(0, 10).map(p => (
                  <button 
                    key={p.id}
                    onClick={() => {
                      setShowDropdown(false);
                      setSearchQuery("");
                      router.push(`/pokedata/${p.name}`);
                    }}
                    className="w-full text-left px-4 py-3 hover:bg-gray-700 transition-colors flex items-center justify-between border-b border-gray-700/50 last:border-0"
                  >
                    <span className="font-bold capitalize">{p.name.replace("-", " ")}</span>
                    <span className="text-xs text-gray-500 font-mono">#{String(p.id).padStart(4, '0')}</span>
                  </button>
                ))
              ) : (
                <div className="px-4 py-3 text-gray-500 italic">Nenhum Pokémon encontrado.</div>
              )}
            </div>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-12 h-12 text-blue-500 animate-spin" /></div>
        ) : error ? (
          <div className="bg-red-500/10 border border-red-500/30 p-8 rounded-2xl text-center">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold">Pokémon não encontrado!</h2>
          </div>
        ) : (
          <div className="bg-gray-800 rounded-3xl overflow-hidden border border-gray-700 shadow-xl">
            
            <div className="flex flex-col md:flex-row items-center gap-8 p-8 border-b border-gray-700 bg-gray-800/50 relative">
              <img 
                src={data.sprites.other["official-artwork"].front_default || data.sprites.front_default} 
                alt={data.name} 
                className="w-48 h-48 object-contain drop-shadow-2xl"
              />
              <div className="text-center md:text-left flex-1">
                <span className="text-gray-400 font-mono text-xl tracking-widest">#{String(data.id).padStart(4, '0')}</span>
                <h1 className="text-5xl font-black capitalize mb-4">{data.name.replace("-", " ")}</h1>
                
                <div className="flex flex-wrap justify-center md:justify-start gap-2 mb-6">
                  {data.types.map((t: any) => {
                    const typeInfo = dbTypes.find(dbT => dbT.name === t.type.name);
                    return (
                      <span key={t.type.name} className="flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-bold uppercase text-white shadow-md border border-white/20" style={{ backgroundColor: typeInfo?.color || "#4B5563" }}>
                        {typeInfo?.icon && <img src={typeInfo.icon} alt={t.type.name} className="w-4 h-4" />}
                        {t.type.name}
                      </span>
                    );
                  })}
                </div>

                {forms.length > 1 && (
                  <div className="flex flex-wrap gap-2 justify-center md:justify-start">
                    {forms.map(form => renderFormButton(form))}
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex border-b border-gray-700 bg-gray-900/50 overflow-x-auto custom-scrollbar">
              {[{ id: "info", label: "Visão Geral" }, { id: "moves", label: "Moveset" }, { id: "evolutions", label: "Cadeia Evolutiva" }, { id: "encounters", label: "Onde Encontrar" }].map(tab => (
                <button 
                  key={tab.id} onClick={() => setActiveTab(tab.id as any)}
                  className={`px-6 py-4 font-bold whitespace-nowrap transition-colors border-b-2 ${activeTab === tab.id ? "border-blue-500 text-blue-400" : "border-transparent text-gray-400 hover:text-white"}`}
                  style={activeTab === tab.id ? { borderColor: accentColor, color: accentColor } : {}}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="p-8">
              {activeTab === "info" && <PokemonOverview pokemonData={data} dbGames={dbGames} dbTypes={dbTypes} accentColor={accentColor} />}
              {activeTab === "moves" && <PokemonMoves movesData={data.moves} accentColor={accentColor} />}
              {activeTab === "evolutions" && <PokemonEvolutions speciesUrl={data.species.url} accentColor={accentColor} />}
              {activeTab === "encounters" && <PokemonEncounters encountersUrl={data.location_area_encounters} accentColor={accentColor} />}
            </div>
            
          </div>
        )}
      </main>
    </div>
  );
}