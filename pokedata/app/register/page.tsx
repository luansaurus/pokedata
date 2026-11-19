"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase";
import { Sparkles, Loader2, CheckCircle2, AlertCircle, ChevronDown, User, Mail, Lock } from "lucide-react";


interface Pokemon {
  id: number;
  name: string;
  sprite_default: string;
  sprite_shiny: string;
  types: string[];
}

interface TypeInfo {
  name: string;
  color: string;
  icon: string;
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

export default function RegisterPage() {
  const [trainerName, setTrainerName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [pokemonList, setPokemonList] = useState<Pokemon[]>([]);
  const [availableTypes, setAvailableTypes] = useState<TypeInfo[]>([]);
  
  const [selectedPokemonId, setSelectedPokemonId] = useState<number | null>(null);
  const [selectedPokemonTypes, setSelectedPokemonTypes] = useState<TypeInfo[]>([]);
  const [isShiny, setIsShiny] = useState(false);
  
  const [genFilter, setGenFilter] = useState<number>(0);
  const [typeFilter, setTypeFilter] = useState<string>("all");

  useEffect(() => {
    const fetchInitialData = async () => {
      const { data: typesData } = await supabase.from("type").select("name, color, icon").order("name");
      if (typesData) setAvailableTypes(typesData);

      // BUSCA EM LOTES PARA BURLAR O LIMITE DO SUPABASE
      let allPokes: any[] = [];
      let from = 0;
      let hasMore = true;

      while (hasMore) {
        const { data: pokeData, error } = await supabase
          .from("pokemon")
          .select(`id, name, sprite_default, sprite_shiny, pokemon_type ( type ( name ) )`)
          .order("id")
          .range(from, from + 999);

        if (error) break;
        if (pokeData && pokeData.length > 0) {
          allPokes = [...allPokes, ...pokeData];
          from += 1000;
          if (pokeData.length < 1000) hasMore = false;
        } else {
          hasMore = false;
        }
      }

      if (allPokes.length > 0) {
        const formattedPokemon = allPokes.map((p: any) => ({
          id: p.id,
          name: p.name,
          sprite_default: p.sprite_default,
          sprite_shiny: p.sprite_shiny,
          types: p.pokemon_type.map((pt: any) => pt.type.name),
        }));
        setPokemonList(formattedPokemon);
      }
    };
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (selectedPokemonId) {
      const selected = pokemonList.find((p) => p.id === selectedPokemonId);
      if (selected) {
        const typesObjects = selected.types.map(
          (tName) => availableTypes.find((t) => t.name === tName) as TypeInfo
        );
        setSelectedPokemonTypes(typesObjects);
      }
    } else {
      setSelectedPokemonTypes([]);
    }
  }, [selectedPokemonId, pokemonList, availableTypes]);

  const filteredPokemon = pokemonList.filter((p) => {
    if (genFilter !== 0) {
      const gen = GENERATIONS[genFilter - 1];
      if (p.id < gen.min || p.id > gen.max) return false;
    }
    if (typeFilter !== "all" && !p.types.includes(typeFilter)) {
      return false;
    }
    return true;
  });

  const defaultColor = "#4B5563";
  const color1 = selectedPokemonTypes[0]?.color || defaultColor;
  const color2 = selectedPokemonTypes[1]?.color || color1;

  const buttonStyle = { background: `linear-gradient(135deg, ${color1}, ${color2})` };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    if (!selectedPokemonId) {
      setErrorMsg("Por favor, selecione seu parceiro inicial!");
      setIsLoading(false);
      return;
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          trainer_name: trainerName,
          favorite_pokemon_id: selectedPokemonId,
          favorite_pokemon_shiny: isShiny
        }
      }
    });

    setIsLoading(false);

    if (error) {
      setErrorMsg(error.message);
    } else if (data.user) {
      setSuccessMsg(
        "Conta criada com sucesso! Enviamos um e-mail de confirmação. Por favor, verifique sua caixa de entrada (e a pasta de spam) para validar sua conta."
      );
      setTrainerName("");
      setEmail("");
      setPassword("");
    }
  };

return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950 p-4 animate-fade-in">
      <div 
        className="max-w-2xl w-full bg-gray-800 border-4 border-gray-950 rounded-3xl shadow-neo p-8 transition-colors duration-700"
        style={{ borderTop: `8px solid ${color1 !== defaultColor ? color1 : '#4B5563'}` }}
      >
        
        <div className="text-center mb-8">
          <h2 className="text-2xl font-black uppercase tracking-widest text-white mb-2">Novo Treinador</h2>
          <p className="text-gray-400 font-bold text-xs uppercase tracking-widest">Escolha seu parceiro inicial e comece sua jornada.</p>
        </div>

        {/* Mensagens de feedback (Mantidas mas com estilo aplicado) */}
        {(successMsg || errorMsg) && (
          <div className={`mb-6 p-4 border-4 border-gray-950 rounded-xl flex gap-3 text-xs font-black uppercase tracking-widest ${successMsg ? "bg-emerald-500 text-gray-950" : "bg-red-600 text-white"}`}>
            {successMsg ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
            <span>{successMsg || errorMsg}</span>
          </div>
        )}

        {/* Filtros */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <select className="col-span-2 md:col-span-1 p-3 bg-gray-950 border-4 border-gray-950 rounded-xl font-black text-[10px] uppercase text-white outline-none" value={genFilter} onChange={(e) => setGenFilter(Number(e.target.value))}>
            <option value={0}>Todas Gerações</option>
            {GENERATIONS.map((gen, idx) => <option key={idx} value={idx + 1}>{gen.label}</option>)}
          </select>
          
          <select className="p-3 bg-gray-950 border-4 border-gray-950 rounded-xl font-black text-[10px] uppercase text-white outline-none" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="all">Todos Tipos</option>
            {availableTypes.map((t) => <option key={t.name} value={t.name}>{t.name}</option>)}
          </select>

          <button
            onClick={() => setIsShiny(!isShiny)}
            className={`flex items-center justify-center p-3 rounded-xl border-4 border-gray-950 transition-all ${isShiny ? "bg-yellow-400 text-gray-950" : "bg-gray-950 text-gray-500"}`}
          >
            <Sparkles size={18} />
          </button>
        </div>

        {/* Grid de Seleção de Pokemon */}
        <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 gap-2 max-h-48 overflow-y-auto p-4 bg-gray-950 rounded-2xl border-4 border-gray-900 mb-6 custom-scrollbar">
          {filteredPokemon.map((p) => {
            const isSelected = selectedPokemonId === p.id;
            const spriteUrl = isShiny ? (p.sprite_shiny || p.sprite_default) : p.sprite_default;
            return (
              <div
                key={p.id}
                onClick={() => setSelectedPokemonId(p.id)}
                className={`cursor-pointer rounded-lg border-2 p-1 transition-all ${isSelected ? "bg-gray-700 shadow-neo scale-110" : "hover:bg-gray-800"}`}
                style={isSelected ? { borderColor: color1 } : {}}
              >
                <img referrerPolicy="no-referrer"src={spriteUrl} alt={p.name} className="w-full rendering-pixelated" />
              </div>
            );
          })}
        </div>

        {/* Campos de Input */}
        <form onSubmit={handleRegister} className="space-y-4">
          <div className="relative">
            <User className="absolute left-3 top-4 text-gray-500" size={18} />
            <input type="text" required placeholder="NOME DO TREINADOR" className="w-full pl-10 p-4 bg-gray-950 border-4 border-gray-950 rounded-2xl font-black text-white outline-none focus:border-[#00E5FF] shadow-inner" value={trainerName} onChange={(e) => setTrainerName(e.target.value)} />
          </div>
          <div className="relative">
            <Mail className="absolute left-3 top-4 text-gray-500" size={18} />
            <input type="email" required placeholder="E-MAIL" className="w-full pl-10 p-4 bg-gray-950 border-4 border-gray-950 rounded-2xl font-black text-white outline-none focus:border-[#00E5FF] shadow-inner" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="relative">
            <Lock className="absolute left-3 top-4 text-gray-500" size={18} />
            <input type="password" required placeholder="SENHA" className="w-full pl-10 p-4 bg-gray-950 border-4 border-gray-950 rounded-2xl font-black text-white outline-none focus:border-[#00E5FF] shadow-inner" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>

          <button
            type="submit"
            disabled={!selectedPokemonId || isLoading}
            style={selectedPokemonId ? { background: `linear-gradient(135deg, ${color1}, ${color2})` } : { background: '#4B5563' }}
            className="w-full py-4 rounded-2xl border-4 border-gray-950 font-black text-white uppercase tracking-widest hover:scale-[1.01] transition-all shadow-neo active:translate-y-1 active:shadow-none"
          >
            {isLoading ? <Loader2 className="animate-spin mx-auto" /> : "COMEÇAR JORNADA"}
          </button>
        </form>
      </div>
    </div>
  );
}