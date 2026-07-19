"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import { useUser } from "../../contexts/UserContext";
import { Loader2, Save, User, Sparkles } from "lucide-react";

export default function ProfilePage() {
  const { profile, pokemon } = useUser();
  const [trainerName, setTrainerName] = useState("");
  const [isShiny, setIsShiny] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (profile) {
      setTrainerName(profile.trainer_name || "");
      setIsShiny(profile.favorite_pokemon_shiny || false);
    }
  }, [profile]);

  const handleSave = async () => {
    // Usamos 'any' no profile para contornar a falta do campo 'id' no tipo TrainerProfile
    const profileAny = profile as any;
    const profileId = profileAny?.id || profileAny?.user_id; // Tenta 'id' ou 'user_id'

    if (!profileId) return;

    setLoading(true);
    const { error } = await supabase
      .from("profiles")
      .update({ 
        trainer_name: trainerName,
        favorite_pokemon_shiny: isShiny 
      })
      .eq("id", profileId);

    if (!error) {
      window.location.reload(); 
      router.push("/dashboard");
    }
    setLoading(false);
  };

  // Tratamento seguro para cores
  const pokeAny = pokemon as any;
  const color1 = pokeAny?.color1 || pokeAny?.type1_color || "#4B5563";
  const color2 = pokeAny?.color2 || pokeAny?.type2_color || color1;

  return (
    <div className="min-h-screen bg-gray-950 p-4 md:p-8 flex justify-center items-center">
      <div className="max-w-md w-full bg-gray-800 border-4 border-gray-950 rounded-3xl shadow-neo p-8">
        <h2 className="text-2xl font-black uppercase tracking-widest text-white mb-6">Editar Perfil</h2>
        
        <div className="mb-6">
          <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Nome do Treinador</label>
          <div className="relative">
            <User className="absolute left-3 top-3.5 text-gray-500" size={18} />
            <input 
              type="text" 
              className="w-full pl-10 p-4 bg-gray-950 border-4 border-gray-950 rounded-2xl text-white font-bold text-sm outline-none focus:border-[#00E5FF] shadow-inner"
              value={trainerName}
              onChange={(e) => setTrainerName(e.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center justify-between mb-8 p-4 bg-gray-950 border-4 border-gray-950 rounded-2xl">
          <span className="font-black text-xs uppercase tracking-widest text-white">Versão Shiny</span>
          <button 
            onClick={() => setIsShiny(!isShiny)}
            className={`p-3 rounded-xl border-4 border-gray-950 transition-all ${isShiny ? "bg-yellow-400 text-gray-950" : "bg-gray-700 text-gray-400"}`}
          >
            <Sparkles size={20} />
          </button>
        </div>

        <button
          onClick={handleSave}
          disabled={loading}
          style={{ background: `linear-gradient(135deg, ${color1}, ${color2})` }}
          className="w-full py-4 rounded-2xl border-4 border-gray-950 font-black text-white uppercase tracking-widest hover:scale-[1.01] transition-all shadow-neo active:translate-y-1 flex items-center justify-center gap-2"
        >
          {loading ? <Loader2 className="animate-spin" /> : <><Save size={20} /> Salvar Alterações</>}
        </button>
      </div>
    </div>
  );
}