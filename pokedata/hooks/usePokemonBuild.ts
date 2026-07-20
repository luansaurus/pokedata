import { useState, useMemo, useEffect } from 'react';

export const usePokemonBuild = (pokemon: any) => {
  
  // 1. LER DIRETAMENTE DO BANCO NA INICIALIZAÇÃO
  const [level, setLevel] = useState(pokemon.level || 50);

  const [evs, setEvs] = useState(() => {
    if (pokemon.evs) return pokemon.evs;
    return {
      hp: pokemon.ev_hp || 0,
      atk: pokemon.ev_atk || 0,
      def: pokemon.ev_def || 0,
      spa: pokemon.ev_spa || 0,
      spd: pokemon.ev_spd || 0,
      spe: pokemon.ev_spe || 0
    };
  });

  const [ivs, setIvs] = useState(() => {
    if (pokemon.ivs) return pokemon.ivs;
    return {
      hp: pokemon.iv_hp ?? 31,
      atk: pokemon.iv_atk ?? 31,
      def: pokemon.iv_def ?? 31,
      spa: pokemon.iv_spa ?? 31,
      spd: pokemon.iv_spd ?? 31,
      spe: pokemon.iv_spe ?? 31
    };
  });

  const [nature, setNature] = useState(() => {
    if (typeof pokemon.nature === 'string') return { name: pokemon.nature, plus: "none", minus: "none" };
    return pokemon.nature || { name: "Hardy", plus: "none", minus: "none" };
  });

  // 2. CÁLCULO DE EVS RESTANTES
  const totalEvs = useMemo(() => Object.values(evs as object).reduce((a: number, b: number) => a + b, 0), [evs]);
  const remainingEvs = 510 - totalEvs;

  const handleEvChange = (stat: string, value: number) => {
    let numValue = Math.min(252, Math.max(0, value));
    const currentTotal = totalEvs - (evs as any)[stat];
    if (currentTotal + numValue > 510) numValue = 510 - currentTotal;
    setEvs((prev: any) => ({ ...prev, [stat]: numValue }));
  };

  // 3. ATUALIZAÇÃO SEGURA (Caso o Pokémon mude sem fechar o modal)
  useEffect(() => {
    if (pokemon.ev_hp !== undefined && !pokemon.evs) {
      setEvs({ hp: pokemon.ev_hp || 0, atk: pokemon.ev_atk || 0, def: pokemon.ev_def || 0, spa: pokemon.ev_spa || 0, spd: pokemon.ev_spd || 0, spe: pokemon.ev_spe || 0 });
    }
    if (pokemon.iv_hp !== undefined && !pokemon.ivs) {
      setIvs({ hp: pokemon.iv_hp ?? 31, atk: pokemon.iv_atk ?? 31, def: pokemon.iv_def ?? 31, spa: pokemon.iv_spa ?? 31, spd: pokemon.iv_spd ?? 31, spe: pokemon.iv_spe ?? 31 });
    }
    if (pokemon.level) setLevel(pokemon.level);
    if (pokemon.nature) {
      setNature(typeof pokemon.nature === 'string' ? { name: pokemon.nature, plus: "none", minus: "none" } : pokemon.nature);
    }
  }, [pokemon]);

  // 4. CÁLCULO DO STAT FINAL
  const calculateStat = (statKey: string, actualBaseStat: number) => {
    // Garante que se o componente visual passar a baseStat da mega evolução, ele usa, senão cai pro fallback da base
    const base = actualBaseStat || pokemon[`base_${statKey}`] || 80; 
    const iv = Number(ivs[statKey as keyof typeof ivs]) || 0;
    const ev = Number(evs[statKey as keyof typeof evs]) || 0;
    const lvl = Number(level) || 50;
    
    if (statKey === "hp") {
      if (base === 1) return 1; // Shedinja rule
      return Math.floor(((2 * base + iv + Math.floor(ev / 4)) * lvl) / 100) + lvl + 10;
    }
    
    let stat = Math.floor(((2 * base + iv + Math.floor(ev / 4)) * lvl) / 100) + 5;
    
    // Multiplicador da Natureza
    if (nature && nature.plus === statKey) stat = Math.floor(stat * 1.1);
    if (nature && nature.minus === statKey) stat = Math.floor(stat * 0.9);
    
    return stat;
  };

  return { level, setLevel, evs, setEvs: handleEvChange, ivs, setIvs, nature, setNature, calculateStat, remainingEvs };
};