"use client";
import React, { useState, useEffect } from "react";
import { ArrowUp, ArrowDown, Loader2, Sparkles, Zap, ShieldAlert, Cpu } from "lucide-react";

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
  
  // Guardamos ambas as versões (default e shiny) para trocar instantaneamente
  const [formSprites, setFormSprites] = useState<{ default: string | null, shiny: string | null }>({ default: null, shiny: null });
  // Guardamos as Base Stats da forma ativa
  const [dynamicStats, setDynamicStats] = useState<any>(null);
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
          // Salva os sprites e os Base Stats para cálculo imediato
          setFormSprites({
            default: data.sprites.other["official-artwork"]?.front_default || data.sprites.front_default,
            shiny: data.sprites.other["official-artwork"]?.front_shiny || data.sprites.front_shiny
          });
          
          setDynamicStats({
            hp: data.stats.find((s: any) => s.stat.name === 'hp')?.base_stat,
            atk: data.stats.find((s: any) => s.stat.name === 'attack')?.base_stat,
            def: data.stats.find((s: any) => s.stat.name === 'defense')?.base_stat,
            spa: data.stats.find((s: any) => s.stat.name === 'special-attack')?.base_stat,
            spd: data.stats.find((s: any) => s.stat.name === 'special-defense')?.base_stat,
            spe: data.stats.find((s: any) => s.stat.name === 'speed')?.base_stat,
          });

          // Habilidades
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

          if (setSelectedAbility) {
            if (!selectedAbility) {
              setSelectedAbility(abilitiesWithDetails[0]);
            } else {
              const isValidForForm = abilitiesWithDetails.some(ab => ab.name.toLowerCase() === selectedAbility.name?.toLowerCase());
              if (!isValidForForm && abilitiesWithDetails.length > 0) setSelectedAbility(abilitiesWithDetails[0]); 
            }
          }
        }
      } catch (err) {
        console.error("Erro ao buscar dados:", err);
      } finally {
        if (isMounted) setLoadingSprite(false);
      }
    };
    
    fetchData();
    return () => { isMounted = false; };
  }, [activeForm, pokemon.name]); // isShiny NÃO é dependência

  const sprite = isShiny 
    ? (formSprites.shiny || pokemon.sprite_shiny || pokemon.sprite_default) 
    : (formSprites.default || pokemon.sprite_default);

  return (
    <div className="flex flex-col items-center gap-5 p-5 sm:p-6 bg-gray-800 rounded-3xl border-4 border-gray-950 w-full shadow-neo animate-fade-in">
      
      {/* PAINEL DO SPRITE */}
      <div className="w-full h-44 sm:h-52 flex items-center justify-center bg-gray-300 rounded-2xl border-4 border-gray-950 relative shadow-inner overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(0,0,0,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.05)_1px,transparent_1px)] bg-[size:16px_16px] pointer-events-none" />
        
        {activeForm === "mega" && (
          <div className="absolute top-3 left-3 bg-gray-950 rounded-full p-1 border-2 border-purple-500 shadow-sm z-10">
             <img referrerPolicy="no-referrer"src="https://archives.bulbagarden.net/media/upload/c/cd/Mega_Evolution_key_stone_icon.png" className="w-5 h-5 rendering-pixelated" alt="Mega" />
          </div>
        )}
        
        {loadingSprite ? (
          <Loader2 className="w-12 h-12 text-gray-500 animate-spin" />
        ) : (
          <img referrerPolicy="no-referrer"src={sprite} alt={pokemon.name} className="w-36 h-36 sm:w-44 sm:h-44 object-contain rendering-pixelated drop-shadow-2xl animate-fade-in transition-transform hover:scale-110 relative z-10" />
        )}
      </div>

      {/* BOTÕES DE FORMA */}
      <div className="flex gap-3 w-full">
        <button 
          onClick={toggleShiny} 
          className={`flex-1 py-3 rounded-xl border-4 border-gray-950 font-black text-[11px] uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-neo active:translate-y-1 active:shadow-none ${isShiny ? "bg-poke-yellow text-gray-950" : "bg-gray-400 text-gray-700 hover:bg-gray-300"}`}
        >
          <Sparkles size={16} className={isShiny ? "text-gray-950" : "text-gray-500"} fill={isShiny ? "currentColor" : "none"} /> Shiny
        </button>
        
        {pokemon.has_mega && (
          <button 
            onClick={() => setActiveForm(activeForm === "mega" ? "base" : "mega")} 
            className={`flex-1 py-3 rounded-xl border-4 border-gray-950 font-black text-[11px] uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-neo active:translate-y-1 active:shadow-none ${activeForm === "mega" ? "bg-purple-600 text-white" : "bg-gray-400 text-gray-700 hover:bg-gray-300"}`}
          >
            <img referrerPolicy="no-referrer"src="https://archives.bulbagarden.net/media/upload/c/cd/Mega_Evolution_key_stone_icon.png" className={`w-4 h-4 rendering-pixelated ${activeForm !== "mega" && "grayscale opacity-60"}`} alt="M" /> MEGA
          </button>
        )}
      </div>

      {/* SELETOR DE HABILIDADE */}
      <div className="w-full bg-gray-200 border-4 border-gray-950 rounded-2xl p-4 relative shadow-neo">
        <label className="text-[11px] text-gray-950 font-black uppercase tracking-widest mb-2 flex items-center gap-1.5">
          <Zap size={14} className="text-poke-red" /> Habilidade
        </label>
        
        {loadingSprite ? (
          <div className="h-14 flex items-center justify-center bg-gray-900 border-4 border-gray-950 rounded-xl shadow-inner"><Loader2 className="w-6 h-6 text-[#00E5FF] animate-spin" /></div>
        ) : (
          <>
            <div className="relative">
              <select 
                value={selectedAbility?.name?.toLowerCase() || ""} 
                onChange={(e) => {
                  const selected = abilitiesList.find(a => a.name.toLowerCase() === e.target.value.toLowerCase());
                  if (selected) setSelectedAbility(selected);
                }} 
                className="w-full bg-gray-900 border-4 border-gray-950 rounded-xl p-3.5 text-[#00E5FF] text-xs font-black uppercase tracking-wider outline-none focus:border-[#00E5FF] transition-colors appearance-none cursor-pointer shadow-inner"
              >
                {abilitiesList.map((a, idx) => (
                  <option key={idx} value={a.name.toLowerCase()}>
                    {a.name} {a.is_hidden ? "(Oculta)" : ""}
                  </option>
                ))}
              </select>
            </div>
            
            {selectedAbility && (
              <div className="bg-gray-950 p-3.5 rounded-xl border-4 border-gray-800 shadow-inner mt-3">
                <div className="flex items-center gap-2 mb-2">
                  {selectedAbility.is_hidden ? (
                    <span className="text-[9px] uppercase tracking-widest bg-purple-600 text-white border-2 border-gray-950 px-2 py-0.5 rounded font-black shadow-sm flex items-center gap-1">
                      <ShieldAlert size={10} /> Hidden Ability
                    </span>
                  ) : (
                    <span className="text-[9px] uppercase tracking-widest bg-blue-600 text-white border-2 border-gray-950 px-2 py-0.5 rounded font-black shadow-sm flex items-center gap-1">
                      <Cpu size={10} /> Base Ability
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-gray-300 leading-relaxed font-bold italic">
                  "{selectedAbility.description}"
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {/* LEVEL E NATURE */}
      <div className="flex w-full gap-3">
        <div className="flex flex-col w-1/3">
          <label className="text-[11px] text-gray-400 font-black uppercase tracking-widest mb-1.5 ml-1">Level</label>
          <input 
            type="number" 
            min="1" max="100" 
            value={level} 
            onChange={(e) => setLevel(Number(e.target.value) || 1)} 
            className="bg-gray-900 border-4 border-gray-950 rounded-xl p-3 text-white text-base text-center font-pixel outline-none focus:border-[#00E5FF] transition-colors shadow-inner w-full" 
          />
        </div>
        <div className="flex flex-col w-2/3">
          <label className="text-[11px] text-gray-400 font-black uppercase tracking-widest mb-1.5 ml-1">Nature</label>
          <select 
            value={typeof nature === 'object' ? nature.name : nature} 
            onChange={(e) => { const selected = NATURES.find(n => n.name === e.target.value); if (selected) setNature(selected); }} 
            className="w-full bg-gray-900 border-4 border-gray-950 rounded-xl p-3.5 text-white text-[11px] font-black uppercase tracking-wider outline-none focus:border-[#00E5FF] transition-colors appearance-none cursor-pointer shadow-inner"
          >
            {NATURES.map(n => (
              <option key={n.name} value={n.name}>
                {n.name} {n.plus !== 'none' ? `(+${n.plus.toUpperCase()} -${n.minus.toUpperCase()})` : '(Neutro)'}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* STATS GRID */}
      <div className="grid grid-cols-2 gap-3 w-full mt-2">
        {['hp', 'atk', 'def', 'spa', 'spd', 'spe'].map(stat => {
          const naturePlus = (typeof nature === 'object' ? nature.plus : null) === stat;
          const natureMinus = (typeof nature === 'object' ? nature.minus : null) === stat;
          const textColor = naturePlus ? "text-[#00E5FF]" : natureMinus ? "text-poke-red" : "text-white";
          
          // O Base Stat real, ou da API (Mega Form) ou do objeto Base do Banco
          const actualBaseStat = dynamicStats ? dynamicStats[stat] : pokemon[`base_${stat}`];
          
          return (
            <div key={stat} className="bg-gray-900 px-4 py-3 border-4 border-gray-950 rounded-2xl flex justify-between items-center shadow-neo">
              <span className="uppercase text-gray-500 font-black text-[10px] tracking-widest">{stat}</span>
              <span className={`font-pixel text-sm flex items-center gap-1.5 ${textColor}`}>
                {/* Aqui chamamos calculateStat injetando a Base Stat real, então atualiza NA HORA */}
                {calculateStat(stat, actualBaseStat)} 
                {naturePlus && <ArrowUp size={14} className="text-[#00E5FF]" strokeWidth={4} />} 
                {natureMinus && <ArrowDown size={14} className="text-poke-red" strokeWidth={4} />}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}