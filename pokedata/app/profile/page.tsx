"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase";
import { useUser } from "../../contexts/UserContext";
import { Loader2, Save, User, Sparkles, Search } from "lucide-react";
import Header from "../../components/Header";

export default function ProfilePage() {
  const { profile, pokemon: currentPoke } = useUser();
  
  const [trainerName, setTrainerName] = useState("");
  const [isShiny, setIsShiny] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [pokemonList, setPokemonList] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (profile) {
      const profileAny = profile as any;
      setTrainerName(profileAny.trainer_name || "");
      setIsShiny(profileAny.favorite_pokemon_shiny || false);
      setSelectedId(profileAny.favorite_pokemon_id || null);
    }
    
    const fetchAllPokemon = async () => {
      let allPokes: any[] = [];
      let from = 0;
      let hasMore = true;

      while (hasMore) {
        const { data, error } = await supabase
          .from("pokemon")
          .select("id, name, sprite_default, sprite_shiny")
          .order("id", { ascending: true })
          .range(from, from + 999);

        if (error) break;
        if (data && data.length > 0) {
          allPokes = [...allPokes, ...data];
          from += 1000;
          if (data.length < 1000) hasMore = false;
        } else {
          hasMore = false;
        }
      }
      setPokemonList(allPokes);
    };

    fetchAllPokemon();
  }, [profile]);

  const handleSave = async () => {
    setLoading(true);
    try {
      // Procura diretamente o utilizador da sessão para garantir o ID correto
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        alert("Utilizador não autenticado. Por favor, faça login novamente.");
        setLoading(false);
        return;
      }

      const { error: updateError } = await supabase
        .from("profiles")
        .update({ 
            trainer_name: trainerName,
            favorite_pokemon_shiny: isShiny,
            favorite_pokemon_id: selectedId
        })
        .eq("id", user.id);

      if (updateError) {
        console.error("Erro ao atualizar banco:", updateError);
        alert(`Erro ao salvar: ${updateError.message}`);
      } else {
        // Redireciona forçando um refresh completo para recarregar o UserContext
        window.location.href = "/dashboard";
      }
    } catch (err) {
      console.error("Erro inesperado:", err);
      alert("Ocorreu um erro inesperado ao salvar.");
    } finally {
      setLoading(false);
    }
  };

  const filteredPokemon = pokemonList.filter(p => {
    if (!searchQuery) return true;
    const searchLower = searchQuery.toLowerCase();
    return p.name.toLowerCase().includes(searchLower) || p.id.toString() === searchLower;
  });

  const pokeAny = currentPoke as any;
  const color1 = pokeAny?.color1 || pokeAny?.type1_color || "#4B5563";
  const color2 = pokeAny?.color2 || pokeAny?.type2_color || color1;

  return (
    <div className="min-h-screen bg-gray-950 font-sans pb-20">
      <Header />
      
      <main className="p-4 md:p-8 flex justify-center animate-fade-in">
        <div className="max-w-2xl w-full bg-gray-800 border-4 border-gray-950 rounded-3xl shadow-neo p-8">
          <h2 className="text-2xl font-black uppercase tracking-widest text-white mb-6">Editar Perfil</h2>
          
          <div className="grid md:grid-cols-2 gap-6 mb-8">
            <div>
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Nome do Treinador</label>
              <div className="relative">
                <User className="absolute left-3 top-3.5 text-gray-500" size={18} />
                <input 
                  className="w-full pl-10 p-4 bg-gray-950 border-4 border-gray-950 rounded-2xl text-white font-bold text-sm outline-none focus:border-[#00E5FF] shadow-inner"
                  value={trainerName}
                  onChange={(e) => setTrainerName(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Versão Shiny</label>
              <button 
                type="button"
                onClick={() => setIsShiny(!isShiny)}
                className={`w-full p-4 rounded-2xl border-4 border-gray-950 flex items-center justify-center gap-2 font-black uppercase text-xs transition-all ${isShiny ? "bg-yellow-400 text-gray-950 shadow-neo" : "bg-gray-700 text-gray-400"}`}
              >
                <Sparkles size={16} /> {isShiny ? "Ativado" : "Desativado"}
              </button>
            </div>
          </div>

          <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 ml-1">Mudar Pokémon Favorito</label>
          
          <div className="relative mb-4">
            <Search className="absolute left-3 top-3.5 text-gray-500" size={18} />
            <input 
              type="text" 
              placeholder="BUSCAR POKÉMON (NOME OU Nº)..."
              className="w-full pl-10 p-3 bg-gray-950 border-4 border-gray-950 rounded-xl text-white font-black text-xs uppercase outline-none focus:border-[#00E5FF] shadow-inner transition-colors"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-6 sm:grid-cols-8 gap-2 max-h-48 overflow-y-auto bg-gray-950 p-4 rounded-2xl border-4 border-gray-900 mb-8 custom-scrollbar relative min-h-[150px]">
            {pokemonList.length === 0 ? (
              <div className="absolute inset-0 flex items-center justify-center">
                <Loader2 className="animate-spin text-[#00E5FF]" size={32} />
              </div>
            ) : filteredPokemon.length === 0 ? (
              <div className="col-span-full text-center text-gray-500 text-xs font-bold py-8">
                NENHUM POKÉMON ENCONTRADO
              </div>
            ) : (
              filteredPokemon.map((p) => {
                const isSelected = selectedId === p.id;
                const spriteUrl = isShiny ? (p.sprite_shiny || p.sprite_default) : p.sprite_default;
                return (
                  <div
                    key={p.id}
                    onClick={() => setSelectedId(p.id)}
                    className={`cursor-pointer rounded-lg border-2 p-1 transition-all flex flex-col items-center ${isSelected ? "bg-gray-700 border-[#00E5FF] scale-110 shadow-neo z-10" : "border-transparent hover:bg-gray-800"}`}
                  >
                    <img referrerPolicy="no-referrer"src={spriteUrl} alt={p.name} className="w-full rendering-pixelated" loading="lazy" />
                  </div>
                );
              })
            )}
          </div>

          <button
            onClick={handleSave}
            disabled={loading}
            style={{ background: `linear-gradient(135deg, ${color1}, ${color2})` }}
            className="w-full py-4 rounded-2xl border-4 border-gray-950 font-black text-white uppercase tracking-widest hover:scale-[1.01] transition-all shadow-neo active:translate-y-1 active:shadow-none flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? <Loader2 className="animate-spin mx-auto" /> : <><Save size={20} /> Salvar Alterações</>}
          </button>
        </div>
      </main>
    </div>
  );
}