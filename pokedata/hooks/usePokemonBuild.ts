import { useState, useMemo, useEffect } from 'react';

export const usePokemonBuild = (pokemon: any) => {
  const initialBuild = pokemon.build || {};
  const [level, setLevel] = useState(initialBuild.level || 50);
  const [evs, setEvs] = useState(initialBuild.evs || { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 });
  const [ivs, setIvs] = useState(initialBuild.ivs || { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 });
  const [nature, setNature] = useState(initialBuild.nature || { name: "Serious", plus: "none", minus: "none" });

  const totalEvs = useMemo(() => Object.values(evs as object).reduce((a: number, b: number) => a + b, 0), [evs]);
  const remainingEvs = 510 - totalEvs;

  const handleEvChange = (stat: string, value: number) => {
    let numValue = Math.min(252, Math.max(0, value));
    const currentTotal = totalEvs - (evs as any)[stat];
    if (currentTotal + numValue > 510) numValue = 510 - currentTotal;
    setEvs((prev: any) => ({ ...prev, [stat]: numValue }));
  };
  // Adicione isso dentro da função usePokemonBuild:
useEffect(() => {
    // Sincroniza o estado interno com a nova prop pokemon que chegou
    if (pokemon.evs) setEvs(pokemon.evs);
    else if (pokemon.ev_hp !== undefined) {
        setEvs({ 
            hp: pokemon.ev_hp, atk: pokemon.ev_atk, def: pokemon.ev_def, 
            spa: pokemon.ev_spa, spd: pokemon.ev_spd, spe: pokemon.ev_spe 
        });
    }
    
    if (pokemon.ivs) setIvs(pokemon.ivs);
    else if (pokemon.iv_hp !== undefined) {
        setIvs({ 
            hp: pokemon.iv_hp, atk: pokemon.iv_atk, def: pokemon.iv_def, 
            spa: pokemon.iv_spa, spd: pokemon.iv_spd, spe: pokemon.iv_spe 
        });
    }
    
    if (pokemon.level) setLevel(pokemon.level);
}, [pokemon]); // <--- A dependência principal

  const calculateStat = (statKey: string) => {
    const base = pokemon[`base_${statKey}`] || 80; 
    const iv = ivs[statKey as keyof typeof ivs];
    const ev = evs[statKey as keyof typeof evs];
    
    if (statKey === "hp") return Math.floor(((2 * base + iv + Math.floor(ev / 4)) * level) / 100) + level + 10;
    
    let stat = Math.floor(((2 * base + iv + Math.floor(ev / 4)) * level) / 100) + 5;
    if (nature.plus === statKey) stat = Math.floor(stat * 1.1);
    if (nature.minus === statKey) stat = Math.floor(stat * 0.9);
    return stat;
  };

  return { level, setLevel, evs, setEvs: handleEvChange, ivs, setIvs, nature, setNature, calculateStat, remainingEvs };
};