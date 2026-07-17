"use client";
import { useState } from "react";
import { Search, Loader2 } from "lucide-react";

export default function DebugPage() {
  const [searchTerm, setSearchTerm] = useState("raichu");
  const [pokemonData, setPokemonData] = useState<any>(null);
  const [encountersData, setEncountersData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const fetchDebugData = async () => {
    if (!searchTerm) return;
    setLoading(true);
    setPokemonData(null);
    setEncountersData(null);
    
    try {
      // 1. Busca os dados base do Pokémon
      const pokeRes = await fetch(`https://pokeapi.co/api/v2/pokemon/${searchTerm.toLowerCase()}`);
      if (!pokeRes.ok) throw new Error("Pokémon não encontrado na API");
      const pokeJson = await pokeRes.json();
      setPokemonData(pokeJson);

      // 2. Busca estritamente os encontros na natureza
      const encRes = await fetch(`https://pokeapi.co/api/v2/pokemon/${searchTerm.toLowerCase()}/encounters`);
      const encJson = await encRes.json();
      setEncountersData(encJson);
    } catch (e: any) {
      setPokemonData({ error: e.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 text-green-400 p-8 font-mono">
      <div className="max-w-7xl mx-auto space-y-6">
        
        <h1 className="text-3xl font-bold text-white border-b border-gray-800 pb-4">PokéAPI Inspector</h1>
        
        <div className="flex gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-3 text-gray-500" size={20} />
            <input 
              type="text"
              placeholder="Nome ou ID na API (ex: raichu, pikachu-alola-cap)"
              className="w-full pl-10 pr-4 py-2.5 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-green-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && fetchDebugData()}
            />
          </div>
          <button 
            onClick={fetchDebugData}
            className="px-6 py-2.5 bg-green-600 hover:bg-green-500 text-white font-bold rounded-lg transition-colors flex items-center gap-2"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : "Inspecionar"}
          </button>
        </div>

        {pokemonData && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* PAINEL DE ENCOUNTERS */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden flex flex-col h-[70vh]">
              <div className="bg-gray-800 px-4 py-2 text-white font-bold border-b border-gray-700">
                1. Endpoint: /encounters
              </div>
              <div className="p-4 overflow-y-auto flex-1 custom-scrollbar">
                <pre className="text-xs whitespace-pre-wrap word-break">
                  {JSON.stringify(encountersData, null, 2)}
                </pre>
              </div>
            </div>

            {/* PAINEL DE DADOS BASE */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden flex flex-col h-[70vh]">
              <div className="bg-gray-800 px-4 py-2 text-white font-bold border-b border-gray-700">
                2. Endpoint: /pokemon/{searchTerm.toLowerCase()}
              </div>
              <div className="p-4 overflow-y-auto flex-1 custom-scrollbar">
                <pre className="text-xs text-blue-400 whitespace-pre-wrap word-break">
                  {JSON.stringify(pokemonData, null, 2)}
                </pre>
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
}