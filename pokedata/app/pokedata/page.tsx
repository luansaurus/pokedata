"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Header from "../../components/Header";
import { Loader2, Search } from "lucide-react";
import { supabase } from "../../lib/supabase";

interface TypeInfo { name: string; color: string; icon: string; }
interface Pokemon { id: number; name: string; sprite_default: string; types: string[]; }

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
  const [loading, setLoading] = useState(true);

  // Filtros
  const [search, setSearch] = useState("");
  const [genFilter, setGenFilter] = useState<number>(0);
  const [typeFilter, setTypeFilter] = useState<string>("all");

  useEffect(() => {
    const fetchAllData = async () => {
      const { data: types } = await supabase.from("type").select("*").order("name");
      if (types) setAvailableTypes(types);

      // Puxa do seu Supabase (muito mais rápido que a PokéAPI)
      const { data: pokes } = await supabase
        .from("pokemon")
        .select(`id, name, sprite_default, pokemon_type(type(name))`)
        .order("id");

      if (pokes) {
        const formatted = pokes.map((p: any) => ({
          id: p.id,
          name: p.name,
          sprite_default: p.sprite_default,
          types: p.pokemon_type.map((pt: any) => pt.type.name),
        }));
        setPokemonList(formatted);
      }
      setLoading(false);
    };
    fetchAllData();
  }, []);

  // Aplicação dos Filtros
  const filteredPokemon = pokemonList.filter((p) => {
    // Só pesquisa por nome se tiver digitado 3 ou mais letras
    if (search.length >= 3 && !p.name.includes(search.toLowerCase())) return false;
    
    if (genFilter !== 0) {
      const gen = GENERATIONS[genFilter - 1];
      if (p.id < gen.min || p.id > gen.max) return false;
    }
    
    if (typeFilter !== "all" && !p.types.includes(typeFilter)) return false;
    
    return true;
  });

  return (
    <div className="min-h-screen bg-gray-900 text-white pb-10">
      <Header />
      
      <main className="max-w-7xl mx-auto px-6 py-8">
        <h1 className="text-3xl font-bold mb-2">PokéData Explorer</h1>
        <p className="text-gray-400 mb-8">Filtre, pesquise e encontre tudo sobre qualquer Pokémon.</p>

        {/* BARRA DE FILTROS */}
        <div className="flex flex-col md:flex-row gap-4 mb-8 bg-gray-800 p-4 rounded-xl border border-gray-700 shadow-lg">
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

          <select 
            className="md:w-48 px-4 py-2.5 bg-gray-900 border border-gray-600 rounded-lg text-white focus:outline-none"
            value={genFilter}
            onChange={(e) => setGenFilter(Number(e.target.value))}
          >
            <option value={0}>Todas Gerações</option>
            {GENERATIONS.map((gen, idx) => <option key={idx} value={idx + 1}>{gen.label}</option>)}
          </select>

          <select 
            className="md:w-48 px-4 py-2.5 bg-gray-900 border border-gray-600 rounded-lg text-white focus:outline-none capitalize"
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
            {filteredPokemon.map((p) => (
              <Link 
                key={p.id} 
                href={`/pokedata/${p.name}`}
                className="bg-gray-800 border border-gray-700 hover:border-blue-500 hover:bg-gray-700 rounded-xl p-4 flex flex-col items-center transition-all hover:scale-105"
              >
                <img src={p.sprite_default} alt={p.name} className="w-20 h-20 rendering-pixelated" loading="lazy" />
                <span className="text-xs text-gray-400 font-mono mt-2">#{String(p.id).padStart(4, '0')}</span>
                <span className="font-bold capitalize text-sm">{p.name}</span>
              </Link>
            ))}
            {filteredPokemon.length === 0 && (
              <div className="col-span-full text-center py-10 text-gray-500">Nenhum Pokémon encontrado.</div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}