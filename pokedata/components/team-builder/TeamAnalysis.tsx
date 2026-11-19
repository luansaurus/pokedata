"use client";
import { useState, useEffect, useMemo } from "react";
import { Shield, Sword, AlertCircle, CheckCircle2, Loader2, XCircle, BarChart3, Activity, Zap, Scale, ShieldHalf, ChevronDown, ChevronUp, Lightbulb, TrendingUp, AlertTriangle } from "lucide-react";
import { supabase } from "../../lib/supabase";

interface TeamAnalysisProps {
  currentTeam: any[];
}

const getNatureMod = (nature: string, stat: string) => {
  const map: Record<string, { up: string, down: string }> = {
    lonely: { up: 'atk', down: 'def' }, brave: { up: 'atk', down: 'spe' }, adamant: { up: 'atk', down: 'spa' }, naughty: { up: 'atk', down: 'spd' },
    bold: { up: 'def', down: 'atk' }, relaxed: { up: 'def', down: 'spe' }, impish: { up: 'def', down: 'spa' }, lax: { up: 'def', down: 'spd' },
    timid: { up: 'spe', down: 'atk' }, hasty: { up: 'spe', down: 'def' }, jolly: { up: 'spe', down: 'spa' }, naive: { up: 'spe', down: 'spd' },
    modest: { up: 'spa', down: 'atk' }, mild: { up: 'spa', down: 'def' }, quiet: { up: 'spa', down: 'spe' }, rash: { up: 'spa', down: 'spd' },
    calm: { up: 'spd', down: 'atk' }, gentle: { up: 'spd', down: 'def' }, sassy: { up: 'spd', down: 'spe' }, careful: { up: 'spd', down: 'spa' },
  };
  if (!nature) return 0;
  const n = map[nature.toLowerCase()];
  if (!n) return 0;
  return n.up === stat ? 1 : n.down === stat ? -1 : 0;
};

const calculateFinalStat = (statKey: string, base: number, ev: number, iv: number, level: number, natureName: string) => {
  if (statKey === "hp") {
    if (base === 1) return 1;
    return Math.floor(((2 * base + iv + Math.floor(ev / 4)) * level) / 100) + level + 10;
  }
  let stat = Math.floor(((2 * base + iv + Math.floor(ev / 4)) * level) / 100) + 5;
  const mod = getNatureMod(natureName, statKey);
  if (mod === 1) stat = Math.floor(stat * 1.1);
  if (mod === -1) stat = Math.floor(stat * 0.9);
  return stat;
};

export default function TeamAnalysis({ currentTeam }: TeamAnalysisProps) {
  const [activeTab, setActiveTab] = useState<"stats" | "defense" | "offense" | "recommendations">("defense");

  const [typeChart, setTypeChart] = useState<Record<string, any>>({});
  const [typesList, setTypesList] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [formTypesCache, setFormTypesCache] = useState<Record<string, string[]>>({});

  useEffect(() => {
    const fetchTypes = async () => {
      setLoading(true);
      const { data, error } = await supabase.from("type").select("*");

      if (data && !error) {
        const chart: Record<string, any> = {};
        const list: string[] = [];

        data.forEach((t) => {
          list.push(t.name);
          chart[t.name] = {
            double: t.double_damage_to || [],
            half: t.half_damage_to || [],
            zero: t.no_damage_to || [],
            color: t.color,
            icon: t.icon
          };
        });

        setTypeChart(chart);
        setTypesList(list);
      }
      setLoading(false);
    };

    fetchTypes();
  }, []);

  const activePokemon = currentTeam.filter(p => p !== null && p.pokemon_id);

  useEffect(() => {
    const toFetch = activePokemon.filter((p) => {
      const form = p.build?.activeForm || p.active_form || "base";
      const key = `${p.pokemon_id}-${form}`;
      return form !== "base" && !formTypesCache[key];
    });

    if (toFetch.length === 0) return;

    let isMounted = true;
    Promise.all(
      toFetch.map(async (p) => {
        const form = p.build?.activeForm || p.active_form || "base";
        const key = `${p.pokemon_id}-${form}`;
        try {
          const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${p.name}-${form}`);
          if (!res.ok) return null;
          const data = await res.json();
          return { key, types: data.types.map((t: any) => t.type.name) };
        } catch {
          return null;
        }
      })
    ).then((results) => {
      if (!isMounted) return;
      const updates: Record<string, string[]> = {};
      results.forEach((r) => { if (r) updates[r.key] = r.types; });
      if (Object.keys(updates).length > 0) {
        setFormTypesCache((prev) => ({ ...prev, ...updates }));
      }
    });

    return () => { isMounted = false; };
  }, [activePokemon.map((p) => `${p.pokemon_id}-${p.build?.activeForm || p.active_form}`).join(",")]);

  const getEffectiveTypes = (poke: any): string[] => {
    const form = poke.build?.activeForm || poke.active_form || "base";
    const key = `${poke.pokemon_id}-${form}`;
    if (form !== "base" && formTypesCache[key]) return formTypesCache[key];

    const rawTypes = poke.types || poke.pokemon_type || [];
    return rawTypes.map((t: any) => typeof t === 'string' ? t : (t.type?.name || t.name)).filter(Boolean);
  };

  const getMatchup = (attacker: string, defender: string) => {
    const atkInfo = typeChart[attacker];
    if (!atkInfo) return 1;
    if (atkInfo.double.includes(defender)) return 2;
    if (atkInfo.half.includes(defender)) return 0.5;
    if (atkInfo.zero.includes(defender)) return 0;
    return 1;
  };

  const defensiveAnalysis = useMemo(() => {
    if (typesList.length === 0) return [];

    const analysis = typesList.map(attackType => {
      let weak = 0;
      let extreme = 0; 
      let resist = 0;
      let immune = 0;
      const weakNames: string[] = [];

      activePokemon.forEach(poke => {
        const types = getEffectiveTypes(poke);
        if (types.length === 0) return;

        let multiplier = 1;
        types.forEach((defType: string) => {
          multiplier *= getMatchup(attackType, defType.toLowerCase());
        });

        if (multiplier >= 4) { weak++; extreme++; weakNames.push(poke.name); }
        else if (multiplier > 1) { weak++; weakNames.push(poke.name); }
        else if (multiplier === 0) immune++;
        else if (multiplier < 1) resist++;
      });

      return { type: attackType, weak, extreme, resist, immune, weakNames };
    });

    return analysis.sort((a, b) => {
      if (a.weak !== b.weak) return b.weak - a.weak;
      const aSafeties = a.resist + a.immune;
      const bSafeties = b.resist + b.immune;
      return bSafeties - aSafeties;
    });
  }, [activePokemon, typesList, typeChart, formTypesCache]);

  const { offensiveAnalysis, incompleteMovesets } = useMemo(() => {
    if (typesList.length === 0) return { offensiveAnalysis: [], incompleteMovesets: 0 };

    const moveTypes = new Set<string>();
    let incomplete = 0;

    activePokemon.forEach(poke => {
      const moves = poke.moves || poke.build?.moves || [];
      const filled = moves.filter((m: any) => m !== null).length;
      if (filled < 4) incomplete++;

      moves.forEach((m: any) => {
        if (!m) return;
        const mType = m.type?.name || (typeof m.type === 'string' ? m.type : null) || m.move?.type?.name;
        const dmgClass = m.damage_class?.name || (typeof m.damage_class === 'string' ? m.damage_class : "");
        if (mType && dmgClass.toLowerCase() !== "status") {
          moveTypes.add(mType.toLowerCase());
        }
      });
    });

    const availableMoveTypes = Array.from(moveTypes);

    const analysis = typesList.map(defenderType => {
      let hitsSuperEffective = 0;
      availableMoveTypes.forEach(moveType => {
        const multiplier = getMatchup(moveType, defenderType);
        if (multiplier > 1) hitsSuperEffective++;
      });
      return { type: defenderType, hitsSuperEffective, coverage: hitsSuperEffective > 0 };
    });

    return {
      offensiveAnalysis: analysis.sort((a, b) => b.hitsSuperEffective - a.hitsSuperEffective),
      incompleteMovesets: incomplete,
    };
  }, [activePokemon, typesList, typeChart]);

  const recommendations = useMemo(() => {
    if (typesList.length === 0) return { weaknessFixes: [], offenseGaps: [] };

    const topWeaknesses = defensiveAnalysis.filter((d) => d.weak > 0).slice(0, 4); // Aumentado para até 4 para dar mais contexto tático
    const weaknessFixes = topWeaknesses.map((w) => {
      const resistantTypes = Array.from(new Set([
        ...(typeChart[w.type]?.half || []),
        ...(typeChart[w.type]?.zero || []),
      ])).slice(0, 4);
      return { attackingType: w.type, weakCount: w.weak, extreme: w.extreme, suggestions: resistantTypes };
    });

    const gaps = offensiveAnalysis.filter((o) => !o.coverage).slice(0, 4);
    const offenseGaps = gaps.map((g) => {
      const goodAttackers = typesList.filter((t) => typeChart[t]?.double?.includes(g.type)).slice(0, 4);
      return { defenderType: g.type, suggestions: goodAttackers };
    });

    return { weaknessFixes, offenseGaps };
  }, [defensiveAnalysis, offensiveAnalysis, typeChart, typesList]);

  const statsAnalysis = useMemo(() => {
    if (activePokemon.length === 0) return null;

    let totalHp = 0, totalAtk = 0, totalDef = 0, totalSpa = 0, totalSpd = 0, totalSpe = 0;

    activePokemon.forEach(p => {
      const nature = typeof p.nature === 'object' ? p.nature.name : (p.nature || "Hardy");
      const level = p.level || 50;
      const evs = p.evs || { hp: p.ev_hp||0, atk: p.ev_atk||0, def: p.ev_def||0, spa: p.ev_spa||0, spd: p.ev_spd||0, spe: p.ev_spe||0 };
      const ivs = p.ivs || { hp: p.iv_hp||31, atk: p.iv_atk||31, def: p.iv_def||31, spa: p.iv_spa||31, spd: p.iv_spd||31, spe: p.iv_spe||31 };

      totalHp += calculateFinalStat("hp", p.base_hp || 0, evs.hp||0, ivs.hp||31, level, nature);
      totalAtk += calculateFinalStat("atk", p.base_atk || 0, evs.atk||0, ivs.atk||31, level, nature);
      totalDef += calculateFinalStat("def", p.base_def || 0, evs.def||0, ivs.def||31, level, nature);
      totalSpa += calculateFinalStat("spa", p.base_spa || 0, evs.spa||0, ivs.spa||31, level, nature);
      totalSpd += calculateFinalStat("spd", p.base_spd || 0, evs.spd||0, ivs.spd||31, level, nature);
      totalSpe += calculateFinalStat("spe", p.base_spe || 0, evs.spe||0, ivs.spe||31, level, nature);
    });

    const count = activePokemon.length;
    const avg = {
      hp: Math.round(totalHp / count),
      atk: Math.round(totalAtk / count),
      def: Math.round(totalDef / count),
      spa: Math.round(totalSpa / count),
      spd: Math.round(totalSpd / count),
      spe: Math.round(totalSpe / count),
    };

    const maxStatValue = 200; 
    const insights = [];

    if (avg.atk > avg.spa + 15) {
      insights.push({ title: "Foco Físico", desc: "A equipe causa mais dano físico. Cuidado com inimigos com 'Intimidate' ou alta defesa.", color: "text-red-400", icon: <Sword size={20} className="text-red-400" /> });
    } else if (avg.spa > avg.atk + 15) {
      insights.push({ title: "Foco Especial", desc: "A equipe é voltada para ataques especiais. Vulnerável contra Assault Vest e Light Screen.", color: "text-blue-400", icon: <Activity size={20} className="text-blue-400" /> });
    } else {
      insights.push({ title: "Ataque Misto", desc: "Excelente equilíbrio ofensivo. Difícil para o oponente se defender com apenas um tipo de barreira.", color: "text-emerald-400", icon: <Scale size={20} className="text-emerald-400" /> });
    }

    if (avg.def > avg.spd + 15) {
      insights.push({ title: "Muralha Física", desc: "Sua equipe aguenta muita porrada física, mas pode ser frágil contra varredores especiais.", color: "text-orange-400", icon: <Shield size={20} className="text-orange-400" /> });
    } else if (avg.spd > avg.def + 15) {
      insights.push({ title: "Barreira Especial", desc: "Boa resistência a golpes especiais, mas tome cuidado com atacantes físicos rápidos.", color: "text-purple-400", icon: <ShieldHalf size={20} className="text-purple-400" /> });
    }

    if (avg.spe >= 140) {
      insights.push({ title: "Hyper Offense", desc: "Time incrivelmente veloz. Ótimo para controlar o jogo, mas cuidado com Trick Room.", color: "text-poke-yellow", icon: <Zap size={20} className="text-poke-yellow" /> });
    } else if (avg.spe <= 90) {
      insights.push({ title: "Lento e Pesado", desc: "Sua equipe é lenta. Ideal para estratégias de Trick Room ou times de Stall.", color: "text-stone-400", icon: <Scale size={20} className="text-stone-400" /> });
    }

    return { avg, maxStatValue, insights };
  }, [activePokemon]);

  if (loading) {
    return (
      <div className="bg-gray-800 border-4 border-gray-950 rounded-3xl p-6 sm:p-8 flex flex-col items-center justify-center shadow-neo">
        <Loader2 className="w-10 h-10 sm:w-12 sm:h-12 text-[#00E5FF] animate-spin mb-4" />
        <p className="text-white font-black uppercase tracking-widest text-[10px]">Carregando Módulo Tático...</p>
      </div>
    );
  }

  if (activePokemon.length === 0) {
    return (
      <div className="bg-gray-800 border-4 border-gray-950 rounded-3xl p-8 sm:p-10 text-center shadow-neo border-dashed">
        <AlertCircle className="w-12 h-12 sm:w-14 sm:h-14 text-gray-600 mx-auto mb-4" />
        <h3 className="text-white font-black uppercase tracking-widest text-base sm:text-lg">Análise Indisponível</h3>
        <p className="text-gray-400 font-bold text-sm mt-2">Adicione Pokémon ao seu time para ativar os cálculos táticos de cobertura e resistência.</p>
      </div>
    );
  }

  const TABS = [
    { id: "stats", label: "Stats", icon: BarChart3, activeClass: "bg-[#00E5FF] text-gray-950" },
    { id: "defense", label: "Defesa", icon: Shield, activeClass: "bg-blue-500 text-white" },
    { id: "offense", label: "Ataque", icon: Sword, activeClass: "bg-poke-red text-white" },
    { id: "recommendations", label: "Dicas", icon: Lightbulb, activeClass: "bg-emerald-500 text-gray-950" },
  ] as const;

  return (
    <div className="bg-gray-800 border-4 border-gray-950 rounded-3xl p-4 sm:p-5 lg:p-7 shadow-neo animate-fade-in w-full relative">

      {/* HEADER DAS ABAS NEO-BRUTALISTA */}
      <div className="flex flex-col gap-4 mb-6 sm:mb-8 w-full">
        <h2 className="text-lg sm:text-xl font-black uppercase tracking-widest text-white flex items-center gap-3">
          <Activity className="text-[#00E5FF]" size={22} /> Painel Tático
        </h2>

        {/* NAVEGAÇÃO DE ABAS 100% NEO-BRUTALISTA */}
        <div className="flex flex-wrap bg-gray-950 p-2 border-4 border-gray-950 shadow-inner gap-2 w-full rounded-2xl">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 min-w-[120px] flex items-center justify-center gap-2 px-3 py-3 rounded-xl font-black text-[10px] sm:text-xs uppercase tracking-widest transition-all border-2 border-gray-950 ${
                  isActive 
                    ? `${tab.activeClass} shadow-[3px_3px_0px_0px_#000] -translate-x-[2px] -translate-y-[2px]` 
                    : "bg-gray-900 text-gray-400 hover:text-white hover:bg-gray-800 border-transparent active:translate-x-0 active:translate-y-0"
                } active:translate-x-[1px] active:translate-y-[1px] active:shadow-none`}
              >
                <Icon size={16} strokeWidth={isActive ? 3 : 2} className="shrink-0" /> 
                <span className="whitespace-nowrap">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ABA STATS */}
      {activeTab === "stats" && statsAnalysis && (
        <div className="flex flex-col lg:flex-row gap-5 sm:gap-6">
          <div className="flex-1 bg-gray-900 rounded-2xl p-4 sm:p-5 border-4 border-gray-950 shadow-inner min-w-0">
            <h3 className="text-[10px] font-black text-gray-500 mb-4 sm:mb-5 uppercase tracking-widest border-b-4 border-gray-950/40 pb-3 truncate">
              Média de Stats Finais
            </h3>
            <div className="space-y-3.5 sm:space-y-4">
              {[
                { label: "HP", value: statsAnalysis.avg.hp, color: "bg-emerald-500" },
                { label: "Atk", value: statsAnalysis.avg.atk, color: "bg-red-500" },
                { label: "Def", value: statsAnalysis.avg.def, color: "bg-orange-500" },
                { label: "SpA", value: statsAnalysis.avg.spa, color: "bg-blue-500" },
                { label: "SpD", value: statsAnalysis.avg.spd, color: "bg-purple-500" },
                { label: "Spe", value: statsAnalysis.avg.spe, color: "bg-pink-500" },
              ].map((stat) => (
                <div key={stat.label} className="flex items-center gap-3">
                  <span className="w-9 sm:w-10 font-black uppercase text-[10px] text-gray-400">{stat.label}</span>
                  <span className="w-8 text-right font-pixel text-xs text-white">{stat.value}</span>
                  <div className="flex-1 h-3.5 bg-gray-950 rounded-full border-2 border-gray-800 overflow-hidden shadow-inner">
                    <div
                      className={`h-full ${stat.color} border-r-2 border-gray-950 transition-all`}
                      style={{ width: `${Math.min((stat.value / statsAnalysis.maxStatValue) * 100, 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex-[1.5] space-y-3 sm:space-y-4 min-w-0">
            <h3 className="text-[10px] font-black text-gray-500 mb-2 uppercase tracking-widest px-2">Análise Inteligente</h3>
            {statsAnalysis.insights.map((insight, idx) => (
              <div key={idx} className="flex items-start gap-3 sm:gap-4 p-3.5 sm:p-4 rounded-2xl border-4 border-gray-950 shadow-neo bg-gray-900">
                <div className="mt-0.5 bg-gray-950 p-2 rounded-xl border-2 border-gray-800 shadow-inner shrink-0">
                  {insight.icon}
                </div>
                <div className="min-w-0">
                  <h4 className={`font-black text-sm uppercase tracking-wider truncate ${insight.color}`}>{insight.title}</h4>
                  <p className="text-gray-300 text-xs mt-1.5 leading-relaxed font-bold break-words">{insight.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ABA DEFESA */}
      {activeTab === "defense" && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
          {defensiveAnalysis.map((result) => {
            const hasWeaknessWarning = result.weak >= 3;
            const hasExtreme = result.extreme > 0;
            const tInfo = typeChart[result.type];
            return (
              <div
                key={result.type}
                title={result.weakNames.length > 0 ? `Fraco: ${result.weakNames.join(", ")}` : undefined}
                className={`bg-gray-900 border-4 rounded-2xl flex flex-col transition-all shadow-neo overflow-hidden relative ${
                  hasExtreme ? "border-red-600 ring-2 ring-red-500/50" : hasWeaknessWarning ? "border-red-500" : "border-gray-950"
                }`}
              >
                {hasExtreme && (
                  <div className="absolute top-1 right-1 bg-red-600 text-white text-[7px] font-black px-1.5 py-0.5 rounded-full border border-gray-950 z-10">4X</div>
                )}
                <div className={`flex items-center justify-center py-2.5 sm:py-3 border-b-4 border-gray-950 ${hasWeaknessWarning ? "bg-red-950/50" : "bg-gray-800"}`}>
                  {tInfo?.icon && <img referrerPolicy="no-referrer"src={tInfo.icon} alt={result.type} title={result.type.toUpperCase()} className="w-5 h-5 sm:w-6 sm:h-6 drop-shadow-md rendering-pixelated" />}
                </div>
                <div className="flex w-full divide-x-4 divide-gray-950 flex-1">
                  <div className="flex-1 flex flex-col items-center justify-center py-2 bg-emerald-900/10 hover:bg-emerald-900/30 transition-colors" title="Resistências e Imunidades">
                    <span className={`font-pixel text-xs sm:text-sm mb-1 ${result.resist + result.immune > 0 ? "text-emerald-400" : "text-gray-600"}`}>{result.resist + result.immune}</span>
                    <ChevronUp size={14} className={result.resist + result.immune > 0 ? "text-emerald-500" : "text-gray-700"} strokeWidth={4} />
                  </div>
                  <div className={`flex-1 flex flex-col items-center justify-center py-2 transition-colors ${hasWeaknessWarning ? "bg-red-500 text-white" : "bg-red-900/10 hover:bg-red-900/20"}`} title="Fraquezas">
                    <span className={`font-pixel text-xs sm:text-sm mb-1 ${hasWeaknessWarning ? "text-white" : (result.weak > 0 ? "text-red-400" : "text-gray-600")}`}>{result.weak}</span>
                    <ChevronDown size={14} className={hasWeaknessWarning ? "text-white" : (result.weak > 0 ? "text-red-500" : "text-gray-700")} strokeWidth={4} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ABA ATAQUE */}
      {activeTab === "offense" && (
        <div className="space-y-4">
          {incompleteMovesets > 0 && (
            <div className="flex items-center gap-3 bg-yellow-950/40 border-2 border-poke-yellow rounded-xl px-4 py-3 text-[10px] sm:text-xs font-black uppercase tracking-wide text-poke-yellow break-words">
              <AlertTriangle size={16} className="shrink-0" />
              <span>{incompleteMovesets} pokémon com moveset incompleto — a cobertura pode estar subestimada.</span>
            </div>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
            {offensiveAnalysis.map((result) => {
              const tInfo = typeChart[result.type];
              return (
                <div key={result.type} className={`bg-gray-900 border-4 rounded-2xl flex flex-col transition-all shadow-neo overflow-hidden ${result.coverage ? "border-[#00E5FF]" : "border-gray-950"}`}>
                  <div className={`flex items-center justify-center py-2.5 sm:py-3 border-b-4 border-gray-950 ${result.coverage ? "bg-[#00E5FF]/20" : "bg-gray-800"}`}>
                    {tInfo?.icon && <img referrerPolicy="no-referrer"src={tInfo.icon} alt={result.type} title={result.type.toUpperCase()} className={`w-5 h-5 sm:w-6 sm:h-6 drop-shadow-md rendering-pixelated ${!result.coverage ? "grayscale opacity-20" : ""}`} />}
                  </div>
                  <div className={`flex flex-col items-center justify-center py-2.5 sm:py-3 flex-1 ${result.coverage ? "bg-gray-900" : "bg-gray-950/50"}`}>
                    {result.coverage ? (
                      <>
                        <div className="flex items-center gap-1.5 text-[#00E5FF] text-[9px] sm:text-[10px] font-black uppercase tracking-wider mb-1">
                          <CheckCircle2 size={13} strokeWidth={3} /> <span>Cobre</span>
                        </div>
                        <span className="font-pixel text-[9px] sm:text-[10px] text-gray-300 mt-1">{result.hitsSuperEffective} Ef.</span>
                      </>
                    ) : (
                      <>
                        <XCircle size={15} className="text-gray-700 mb-1.5" strokeWidth={3} />
                        <span className="text-gray-600 text-[7px] sm:text-[8px] font-black uppercase tracking-widest text-center leading-tight">Zero<br/>Cobertura</span>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ABA RECOMENDAÇÕES (REESTRUTURADA PARA EVITAR CORTES) */}
      {activeTab === "recommendations" && (
        <div className="space-y-8 w-full">
          
          {/* SEÇÃO DEFESA */}
          <div className="space-y-4">
            <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-widest px-1 flex items-center gap-2">
              <Shield size={14} className="shrink-0" /> Reforçar Defesa (Fraquezas Críticas)
            </h3>
            {recommendations.weaknessFixes.length === 0 ? (
              <div className="bg-emerald-950/30 border-4 border-gray-950 rounded-2xl p-4 text-emerald-400 text-xs font-black uppercase tracking-wider flex items-center gap-3 shadow-neo">
                <CheckCircle2 size={18} className="shrink-0" /> <span>Sem fraquezas críticas detectadas. Excelente blindagem!</span>
              </div>
            ) : (
              // Mudado para grid de 1 a 2 colunas para dar espaço total e evitar cortes
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {recommendations.weaknessFixes.map((fix) => (
                  <div key={fix.attackingType} className="bg-gray-900 border-4 border-gray-950 rounded-2xl p-4 shadow-neo flex flex-col gap-3 min-w-0">
                    <div className="flex items-center gap-2 border-b-2 border-gray-800 pb-2 justify-between">
                      <div className="flex items-center gap-2 min-w-0">
                        {typeChart[fix.attackingType]?.icon && (
                          <img referrerPolicy="no-referrer"src={typeChart[fix.attackingType].icon} alt={fix.attackingType} className="w-5 h-5 rendering-pixelated shrink-0" />
                        )}
                        <span className="text-xs font-black uppercase text-white tracking-wider truncate">
                          Dano de {fix.attackingType} {fix.extreme > 0 && <span className="text-red-500">(4X)</span>}
                        </span>
                      </div>
                      <span className="text-[9px] text-gray-400 font-black uppercase bg-gray-950 px-2 py-0.5 rounded border border-gray-800 shrink-0">
                        {fix.weakCount} Vulneráveis
                      </span>
                    </div>
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-1.5 text-emerald-400">
                        <TrendingUp size={14} className="shrink-0" />
                        <span className="text-[9px] font-black uppercase tracking-wider">Considere barreiras do tipo:</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {fix.suggestions.length > 0 ? fix.suggestions.map((s) => (
                          <span key={s} className="flex items-center gap-1.5 bg-gray-950 border-2 border-gray-800 rounded-lg px-2 py-1 shadow-inner">
                            {typeChart[s]?.icon && <img referrerPolicy="no-referrer"src={typeChart[s].icon} alt={s} className="w-3.5 h-3.5 rendering-pixelated" />}
                            <span className="text-[9px] font-black uppercase text-white tracking-wide">{s}</span>
                          </span>
                        )) : <span className="text-[10px] text-gray-600 font-black uppercase">Sem resistências diretas</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SEÇÃO OFENSIVA */}
          <div className="space-y-4">
            <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-widest px-1 flex items-center gap-2">
              <Sword size={14} className="shrink-0" /> Fechar Buracos Ofensivos (Pontos Cegos)
            </h3>
            {recommendations.offenseGaps.length === 0 ? (
              <div className="bg-emerald-950/30 border-4 border-gray-950 rounded-2xl p-4 text-emerald-400 text-xs font-black uppercase tracking-wider flex items-center gap-3 shadow-neo">
                <CheckCircle2 size={18} className="shrink-0" /> <span>Cobertura ofensiva impecável contra todos os tipos!</span>
              </div>
            ) : (
              // Grid simétrico de 1 a 2 colunas para exibição limpa sem sumir da tela
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {recommendations.offenseGaps.map((gap) => (
                  <div key={gap.defenderType} className="bg-gray-900 border-4 border-gray-950 rounded-2xl p-4 shadow-neo flex flex-col gap-3 min-w-0">
                    <div className="flex items-center gap-2 border-b-2 border-gray-800 pb-2">
                      {typeChart[gap.defenderType]?.icon && (
                        <img referrerPolicy="no-referrer"src={typeChart[gap.defenderType].icon} alt={gap.defenderType} className="w-5 h-5 rendering-pixelated shrink-0" />
                      )}
                      <span className="text-xs font-black uppercase text-white tracking-wider truncate">
                        Ponto Cego vs {gap.defenderType}
                      </span>
                    </div>
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-1.5 text-[#00E5FF]">
                        <TrendingUp size={14} className="shrink-0" />
                        <span className="text-[9px] font-black uppercase tracking-wider">Adicione contra-ataques:</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {gap.suggestions.map((s) => (
                          <span key={s} className="flex items-center gap-1.5 bg-gray-950 border-2 border-gray-800 rounded-lg px-2 py-1 shadow-inner">
                            {typeChart[s]?.icon && <img referrerPolicy="no-referrer"src={typeChart[s].icon} alt={s} className="w-3.5 h-3.5 rendering-pixelated" />}
                            <span className="text-[9px] font-black uppercase text-white tracking-wide">{s}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      )}

      {/* DICA DE RODAPÉ */}
      <div className="mt-6 sm:mt-8 pt-4 sm:pt-5 border-t-4 border-gray-950/30 text-[9px] sm:text-[10px] md:text-xs text-gray-400 flex items-start gap-3 font-bold uppercase tracking-wider leading-relaxed break-words">
        <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5 text-poke-yellow shrink-0 mt-0.5" />
        {activeTab === "stats" && <p>Médias calculadas com os stats <span className="text-white">finais reais</span> (nível, nature, EVs e IVs de cada pokémon), não apenas base stats.</p>}
        {activeTab === "defense" && <p>Cartuchos <span className="text-red-400">vermelhos</span> indicam ponto cego perigoso (3+ pokémon fracos). Selo <span className="text-red-500">4X</span> indica fraqueza dupla — dano crítico.</p>}
        {activeTab === "offense" && <p>Cartuchos <span className="text-[#00E5FF]">cianos</span> indicam golpe super efetivo disponível no time contra aquele tipo.</p>}
        {activeTab === "recommendations" && <p>Sugestões baseadas nos maiores pontos fracos do time, tanto defensiva quanto ofensivamente. O layout de grade agora divide as fraquezas para melhor alinhamento.</p>}
      </div>
    </div>
  );
}