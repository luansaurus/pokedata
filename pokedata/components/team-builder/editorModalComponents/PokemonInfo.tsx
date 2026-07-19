"use client";
import React, { useState, useEffect } from "react";
import { ArrowUp, ArrowDown, Loader2, Sparkles, Zap } from "lucide-react";

const NATURES = [
  { name: "Hardy", plus: "none", minus: "none" }, { name: "Docile", plus: "none", minus: "none" },
  { name: "Serious", plus: "none", minus: "none" }, { name: "Bashful", plus: "none", minus: "none" }, { name: "Quirky", plus: "none", minus: "none" },
  { name: "Lonely", plus: "atk", minus: "def" }, { name: "Brave", plus: "atk", minus: "spe" }, { name: "Adamant", plus: "atk", minus: "spa" }, { name: "Naughty", plus: "atk", minus: "spd" },
  { name: "Bold", plus: "def", minus: "atk" }, { name: "Relaxed", plus: "def", minus: "spe" }, { name: "Impish", plus: "def", minus: "spa" }, { name: "Lax", plus: "def", minus: "spd" },
  { name: "Modest", plus: "spa", minus: "atk" }, { name: "Mild", plus: "spa", minus: "def" }, { name: "Quiet", plus: "spa", minus: "spe" }, { name: "Rash", plus: "spa", minus: "spd" },
  { name: "Calm", plus: "spd", minus: "atk" }, { name: "Gentle", plus: "spd", minus: "def" }, { name: "Sassy", plus: "spd", minus: "spe" }, { name: "Careful", plus: "spd", minus: "spa" },
  { name: "Timid", plus: "spe", minus: "atk" }, { name: "Hasty", plus: "spe", minus: "def" }, { name: "Jolly", plus: "spe", minus: "spa" }, { name: "Naive", plus: "spe", minus: "spd" }
];

export default function PokemonInfo({ 
  pokemon, isShiny, activeForm, toggleShiny, setActiveForm, 
  level, setLevel, nature, setNature, calculateStat,
  selectedAbility, setSelectedAbility 
}: any) {
  
  const [dynamicSprite, setDynamicSprite] = useState<string | null>(null);
  const [loadingSprite, setLoadingSprite] = useState(false);
  const [abilitiesList, setAbilitiesList] = useState<any[]>([]);

  useEffect(() => {
    let isMounted = true;

    const fetchData = async () => {
      setLoadingSprite(true);
      try {
        let formName = pokemon.name.toLowerCase();
        
        if (activeForm !== "base") {
          formName = `${pokemon.name}-${activeForm}`;
          if (activeForm === "mega" && (pokemon.name === "charizard" || pokemon.name === "mewtwo")) {
            formName = `${pokemon.name}-mega-x`;
          }
        }

        const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${formName}`);
        if (!res.ok) throw new Error("Dados não encontrados");
        
        const data = await res.json();
        
        if (isMounted) {
          if (activeForm !== "base") {
            const url = isShiny 
              ? (data.sprites.other["official-artwork"].front_shiny || data.sprites.front_shiny)
              : (data.sprites.other["official-artwork"].front_default || data.sprites.front_default);
            setDynamicSprite(url);
          } else {
            setDynamicSprite(null);
          }

          const abilitiesWithDetails = await Promise.all(
            data.abilities.map(async (a: any) => {
              try {
                const abilityRes = await fetch(a.ability.url);
                const abilityData = await abilityRes.json();
                const effectEntry = abilityData.effect_entries.find((e: any) => e.language.name === "en");
                const shortEffect = effectEntry ? effectEntry.short_effect : "Sem descrição disponível.";
                
                return {
                  id: abilityData.id,
                  name: a.ability.name.replace(/-/g, " "),
                  api_name: a.ability.name,
                  is_hidden: a.is_hidden,
                  description: shortEffect
                };
              } catch (e) {
                return {
                  name: a.ability.name.replace(/-/g, " "),
                  api_name: a.ability.name,
                  is_hidden: a.is_hidden,
                  description: "Descrição indisponível."
                };
              }
            })
          );

          setAbilitiesList(abilitiesWithDetails);

          // CORREÇÃO CRUCIAL: Só muda a habilidade se não houver NENHUMA selecionada
          // ou se a forma mudou (ex: mega evolução) e a habilidade antiga não existe mais na lista
          if (setSelectedAbility) {
            if (!selectedAbility) {
              setSelectedAbility(abilitiesWithDetails[0]);
            } else {
              const isValidForForm = abilitiesWithDetails.some(ab => ab.name.toLowerCase() === selectedAbility.name?.toLowerCase());
              if (!isValidForForm && abilitiesWithDetails.length > 0) {
                 setSelectedAbility(abilitiesWithDetails[0]); 
              } else {
                 const fullAbility = abilitiesWithDetails.find(ab => ab.name.toLowerCase() === selectedAbility.name?.toLowerCase());
                 if (fullAbility && !selectedAbility.description) {
                     setSelectedAbility(fullAbility); // Apenas preenche a descrição faltante
                 }
              }
            }
          }
        }
      } catch (err) {
        console.error("Erro ao buscar a forma/habilidades:", err);
      } finally {
        if (isMounted) setLoadingSprite(false);
      }
    };
    
    fetchData();
    return () => { isMounted = false; };
  }, [activeForm, isShiny, pokemon.name]);

  const sprite = dynamicSprite || (isShiny ? (pokemon.sprite_shiny || pokemon.sprite_default) : pokemon.sprite_default);

  return (
    <div className="flex flex-col items-center gap-4 p-4 bg-gray-950 rounded-xl border border-gray-800 w-full animate-fade-in">
      
      <div className="w-full h-40 sm:h-44 flex items-center justify-center bg-gray-900 rounded-lg border border-gray-800 relative shadow-inner overflow-hidden">
        {activeForm === "mega" && <img src="https://archives.bulbagarden.net/media/upload/c/cd/Mega_Evolution_key_stone_icon.png" className="absolute top-3 left-3 w-6 h-6 opacity-80 drop-shadow-lg" alt="Mega" />}
        {loadingSprite ? (
          <Loader2 className="w-10 h-10 text-gray-500 animate-spin" />
        ) : (
          <img src={sprite} alt={pokemon.name} className="w-32 h-32 sm:w-36 sm:h-36 object-contain rendering-pixelated drop-shadow-2xl animate-fade-in transition-transform hover:scale-105" />
        )}
      </div>

      <div className="flex gap-2 w-full">
        <button onClick={toggleShiny} className={`flex-1 py-2 rounded-lg border font-bold text-[11px] uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 ${isShiny ? "bg-yellow-900/40 border-yellow-500 text-yellow-400 shadow-[0_0_10px_rgba(234,179,8,0.2)]" : "bg-gray-800 border-gray-700 text-gray-400 hover:bg-gray-700"}`}>
          <Sparkles size={14} className={isShiny ? "text-yellow-400" : "text-gray-500"} fill={isShiny ? "currentColor" : "none"} /> Shiny
        </button>
        {pokemon.has_mega && (
          <button onClick={() => setActiveForm(activeForm === "mega" ? "base" : "mega")} className={`flex-1 py-2 rounded-lg border font-bold text-[11px] uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 ${activeForm === "mega" ? "bg-cyan-900/40 border-cyan-500 text-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.2)]" : "bg-gray-800 border-gray-700 text-gray-400 hover:bg-gray-700"}`}>
            <img src="https://archives.bulbagarden.net/media/upload/c/cd/Mega_Evolution_key_stone_icon.png" className={`w-3.5 h-3.5 ${activeForm !== "mega" && "grayscale opacity-60"}`} alt="M" /> MEGA
          </button>
        )}
      </div>

      <div className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 relative">
        <label className="text-[10px] text-gray-500 font-bold uppercase mb-1.5 flex items-center gap-1">
          <Zap size={12} className="text-blue-400" /> Habilidade
        </label>
        
        {loadingSprite ? (
          <div className="h-16 flex items-center justify-center"><Loader2 className="w-5 h-5 text-gray-600 animate-spin" /></div>
        ) : (
          <>
            <select 
              value={selectedAbility?.name?.toLowerCase() || ""} 
              onChange={(e) => {
                const selected = abilitiesList.find(a => a.name.toLowerCase() === e.target.value.toLowerCase());
                if (selected) setSelectedAbility(selected);
              }} 
              className="w-full bg-gray-950 border border-gray-800 rounded-md p-2 text-white text-xs font-bold outline-none focus:border-blue-500 transition-colors appearance-none cursor-pointer capitalize mb-2 shadow-inner"
            >
              {abilitiesList.map((a, idx) => (
                <option key={idx} value={a.name.toLowerCase()}>
                  {a.name} {a.is_hidden ? "(Hidden)" : ""}
                </option>
              ))}
            </select>
            
            {selectedAbility && (
              <div className="bg-gray-950/50 p-2 rounded border border-gray-800/50">
                <div className="flex items-center gap-2 mb-1">
                  {selectedAbility.is_hidden && (
                    <span className="text-[8px] uppercase tracking-wider bg-purple-900/50 text-purple-300 border border-purple-700/50 px-1.5 py-0.5 rounded font-black">
                      Hidden Ability
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-gray-400 leading-snug italic">
                  "{selectedAbility.description}"
                </p>
              </div>
            )}
          </>
        )}
      </div>

      <div className="flex w-full gap-2">
        <div className="flex flex-col w-1/4">
          <label className="text-[10px] text-gray-500 font-bold uppercase mb-1 text-center">Level</label>
          <input type="number" min="1" max="100" value={level} onChange={(e) => setLevel(Number(e.target.value) || 1)} className="bg-gray-900 border border-gray-700 rounded-lg p-2 text-white text-xs text-center font-mono outline-none focus:border-blue-500 transition-colors shadow-inner" />
        </div>
        <div className="flex flex-col w-3/4">
          <label className="text-[10px] text-gray-500 font-bold uppercase mb-1 flex justify-between px-1"><span>Nature</span></label>
          <select value={typeof nature === 'object' ? nature.name : nature} onChange={(e) => { const selected = NATURES.find(n => n.name === e.target.value); if (selected) setNature(selected); }} className="w-full bg-gray-900 border border-gray-700 rounded-lg p-2 text-white text-[11px] font-bold outline-none focus:border-blue-500 transition-colors appearance-none cursor-pointer shadow-inner">
            {NATURES.map(n => <option key={n.name} value={n.name}>{n.name} {n.plus !== 'none' ? `(+${n.plus.toUpperCase()}, -${n.minus.toUpperCase()})` : '(Neutro)'}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 w-full text-xs mt-1 border-t border-gray-800 pt-4">
        {['hp', 'atk', 'def', 'spa', 'spd', 'spe'].map(stat => {
          const isBuffed = nature.plus === stat;
          const isNerfed = nature.minus === stat;
          const textColor = isBuffed ? "text-green-400" : isNerfed ? "text-red-400" : "text-white";
          return (
            <div key={stat} className="bg-gray-900 px-3 py-2 rounded-lg flex justify-between items-center border border-gray-800/50 hover:border-gray-700 transition-colors shadow-sm">
              <span className="uppercase text-gray-500 font-bold text-[10px]">{stat}</span>
              <span className={`font-mono font-bold flex items-center gap-1 text-[13px] ${textColor}`}>
                {calculateStat(stat)} 
                {isBuffed && <ArrowUp size={12} className="text-green-400" />} 
                {isNerfed && <ArrowDown size={12} className="text-red-400" />}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}