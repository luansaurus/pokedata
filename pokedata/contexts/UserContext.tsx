"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { supabase } from "../lib/supabase";

interface TypeInfo { name: string; color: string; icon: string; }
interface FavoritePokemon { id: number; name: string; sprite_default: string; sprite_shiny: string; types: TypeInfo[]; }

// 1. CORRIGIDO: Adicionado 'id' e 'is_admin' na interface
interface TrainerProfile { 
  id: string;
  trainer_name: string; 
  favorite_pokemon_shiny: boolean; 
  is_admin: boolean;
}

interface UserContextType {
  profile: TrainerProfile | null;
  pokemon: FavoritePokemon | null;
  color1: string;
  color2: string;
  updateFavorite: (pokemonId: number, isShiny: boolean) => Promise<void>;
  loading: boolean;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<TrainerProfile | null>(null);
  const [pokemon, setPokemon] = useState<FavoritePokemon | null>(null);
  const [loading, setLoading] = useState(true);

  // Cores derivadas do estado
  const color1 = pokemon?.types[0]?.color || "#3B82F6";
  const color2 = pokemon?.types[1]?.color || color1;

  const fetchUserData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }

    // 2. CORRIGIDO: O select agora puxa o 'id' e o 'is_admin' do banco
    const { data: profileData } = await supabase
      .from("profiles")
      .select("id, trainer_name, favorite_pokemon_id, favorite_pokemon_shiny, is_admin")
      .eq("id", user.id).single();

    if (profileData) {
      // 3. CORRIGIDO: Salvando no estado as informações novas
      setProfile({ 
        id: profileData.id,
        trainer_name: profileData.trainer_name, 
        favorite_pokemon_shiny: profileData.favorite_pokemon_shiny,
        is_admin: profileData.is_admin || false
      });
      
      if (profileData.favorite_pokemon_id) {
        const { data: pokeData } = await supabase
          .from("pokemon")
          .select(`id, name, sprite_default, sprite_shiny, pokemon_type ( type ( name, color, icon ) )`)
          .eq("id", profileData.favorite_pokemon_id).single();

        if (pokeData) {
          setPokemon({
            id: pokeData.id,
            name: pokeData.name,
            sprite_default: pokeData.sprite_default,
            sprite_shiny: pokeData.sprite_shiny,
            types: (pokeData.pokemon_type as any[]).map((pt) => pt.type as TypeInfo),
          });
        }
      }
    }
    setLoading(false);
  };

  useEffect(() => { fetchUserData(); }, []);

  // Função para o Modal de Troca de Pokémon usar
  const updateFavorite = async (pokemonId: number, isShiny: boolean) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    
    // Atualiza o banco
    await supabase.from("profiles").update({ favorite_pokemon_id: pokemonId, favorite_pokemon_shiny: isShiny }).eq("id", user.id);
    // Recarrega o contexto para atualizar a tela instantaneamente
    await fetchUserData();
  };

  return (
    <UserContext.Provider value={{ profile, pokemon, color1, color2, updateFavorite, loading }}>
      {children}
    </UserContext.Provider>
  );
}

export const useUser = () => {
  const context = useContext(UserContext);
  if (context === undefined) throw new Error("useUser deve ser usado dentro de um UserProvider");
  return context;
};