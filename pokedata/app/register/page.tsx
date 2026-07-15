"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase";
import { Sparkles, Loader2, CheckCircle2, AlertCircle } from "lucide-react";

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
  
  // Estados de controle da requisição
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

      const { data: pokeData } = await supabase
        .from("pokemon")
        .select(`
          id, name, sprite_default, sprite_shiny,
          pokemon_type ( type ( name ) )
        `)
        .order("id")
        .limit(1500);

      if (pokeData) {
        const formattedPokemon = pokeData.map((p: any) => ({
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

  // Função para lidar com o cadastro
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

    // Criar o usuário na autenticação do Supabase
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        // Passamos os dados extras nos metadados. O nosso trigger do Postgres vai ler daqui automaticamente.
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
      // Sucesso! Informa o usuário sobre o e-mail de confirmação enviado.
      setSuccessMsg(
        "Conta criada com sucesso! Enviamos um e-mail de confirmação. Por favor, verifique sua caixa de entrada (e a pasta de spam) para validar sua conta."
      );
      // Limpa os campos do formulário
      setTrainerName("");
      setEmail("");
      setPassword("");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-900 px-4 py-8 transition-colors duration-700">
      <div 
        className="max-w-2xl w-full bg-gray-800 rounded-2xl shadow-2xl p-8 border-t-8 transition-all duration-700" 
        style={{ borderColor: color1 }}
      >
        <div className="text-center mb-6">
          <h2 className="text-3xl font-bold text-white mb-2">Seu Parceiro Inicial</h2>
          <p className="text-gray-400 text-sm">Escolha seu Pokémon favorito para personalizar seu perfil.</p>
        </div>

        {/* FEEDBACK DE SUCESSO (Mensagem em tela) */}
        {successMsg && (
          <div className="mb-6 p-4 bg-green-500/15 border border-green-500/30 rounded-xl flex gap-3 text-green-400 text-sm animate-fade-in">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* FEEDBACK DE ERRO (Mensagem em tela) */}
        {errorMsg && (
          <div className="mb-6 p-4 bg-red-500/15 border border-red-500/30 rounded-xl flex gap-3 text-red-400 text-sm animate-fade-in">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Barra de Filtros e Shiny Toggle */}
        <div className="flex flex-wrap items-center gap-4 mb-4">
          <select 
            className="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm focus:outline-none"
            value={genFilter}
            onChange={(e) => setGenFilter(Number(e.target.value))}
          >
            <option value={0}>Todas as Gerações</option>
            {GENERATIONS.map((gen, idx) => (
              <option key={idx} value={idx + 1}>{gen.label}</option>
            ))}
          </select>

          <select 
            className="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm focus:outline-none"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="all">Todos os Tipos</option>
            {availableTypes.map((t) => (
              <option key={t.name} value={t.name} className="capitalize">{t.name}</option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setIsShiny(!isShiny)}
            className={`p-2 rounded-lg border transition-all ${
              isShiny ? "bg-yellow-500/20 border-yellow-500 text-yellow-400" : "bg-gray-700 border-gray-600 text-gray-400 hover:bg-gray-600"
            }`}
            title="Alternar versão Shiny"
          >
            <Sparkles size={20} />
          </button>
        </div>

        {/* Grade de Seleção de Pokémon */}
        <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2 max-h-60 overflow-y-auto p-2 bg-gray-900/50 rounded-xl mb-6 custom-scrollbar">
          {filteredPokemon.map((p) => {
            const isSelected = selectedPokemonId === p.id;
            const spriteUrl = isShiny ? (p.sprite_shiny || p.sprite_default) : p.sprite_default;
            
            return (
              <div
                key={p.id}
                onClick={() => setSelectedPokemonId(p.id)}
                className={`cursor-pointer rounded-lg border-2 p-1 transition-all ${
                  isSelected ? "bg-gray-700 shadow-lg scale-105" : "border-transparent hover:border-gray-600 hover:bg-gray-800"
                }`}
                style={isSelected ? { borderColor: color1 } : {}}
              >
                <img src={spriteUrl} alt={p.name} className="w-full h-auto object-contain rendering-pixelated" loading="lazy" />
              </div>
            );
          })}
          {filteredPokemon.length === 0 && (
            <div className="col-span-full text-center py-8 text-gray-500">Nenhum Pokémon encontrado.</div>
          )}
        </div>

        {/* Formulário de Cadastro */}
        <form onSubmit={handleRegister} className="space-y-4 max-w-md mx-auto">
          {selectedPokemonId && selectedPokemonTypes.length > 0 && (
            <div className="flex justify-center gap-3 mb-2 animate-fade-in">
              {selectedPokemonTypes.map((t) => (
                <div key={t.name} className="flex items-center gap-2 px-3 py-1 rounded-full bg-gray-900 border border-gray-700">
                  <img src={t.icon} alt={t.name} className="w-4 h-4" />
                  <span className="text-xs font-bold text-white uppercase" style={{ color: t.color }}>{t.name}</span>
                </div>
              ))}
            </div>
          )}
          
          <div>
            <input 
              type="text" 
              required
              placeholder="Nome do Treinador" 
              className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none" 
              value={trainerName}
              onChange={(e) => setTrainerName(e.target.value)}
            />
          </div>
          <div>
            <input 
              type="email" 
              required
              placeholder="E-mail" 
              className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <input 
              type="password" 
              required
              placeholder="Senha" 
              className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={!selectedPokemonId || isLoading}
            style={selectedPokemonId ? buttonStyle : { background: defaultColor }}
            className={`w-full py-3 rounded-lg text-white font-bold text-lg transition-all shadow-lg flex items-center justify-center gap-2 ${
              selectedPokemonId && !isLoading ? "hover:scale-[1.02] active:scale-95" : "opacity-50 cursor-not-allowed"
            }`}
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Registrando treinador...</span>
              </>
            ) : selectedPokemonId ? (
              "Começar Jornada"
            ) : (
              "Escolha um Pokémon"
            )}
          </button>
        </form>
        
        <p className="mt-6 text-center text-sm text-gray-400">
          Já é um mestre? <Link href="/login" className="font-bold hover:underline" style={{ color: color1 !== defaultColor ? color1 : "white" }}>Faça login</Link>
        </p>
      </div>
    </div>
  );
}