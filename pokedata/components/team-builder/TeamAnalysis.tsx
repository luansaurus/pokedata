"use client";
import { useState, useEffect, useMemo } from "react";
import { Shield, Sword, AlertCircle, CheckCircle2, Loader2, XCircle, BarChart3, Activity, Zap, Scale, ShieldHalf, ChevronDown, ChevronUp } from "lucide-react";
import { supabase } from "../../lib/supabase";

interface TeamAnalysisProps {
  currentTeam: any[];
}

export default function TeamAnalysis({ currentTeam }: TeamAnalysisProps) {
  const [activeTab, setActiveTab] = useState<"defense" | "offense" | "stats">("defense");
  
  const [typeChart, setTypeChart] = useState<Record<string, any>>({});
  const [typesList, setTypesList] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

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

  const getMatchup = (attacker: string, defender: string) => {
    const atkInfo = typeChart[attacker];
    if (!atkInfo) return 1;
    
    if (atkInfo.double.includes(defender)) return 2;
    if (atkInfo.half.includes(defender)) return 0.5;
    if (atkInfo.zero.includes(defender)) return 0;
    
    return 1;
  };

  // --- CÁLCULO DEFENSIVO ---
  const defensiveAnalysis = useMemo(() => {
    if (typesList.length === 0) return [];
    
    const analysis = typesList.map(attackType => {
      let weak = 0;
      let resist = 0;
      let immune = 0;

      activePokemon.forEach(poke => {
        const rawTypes = poke.types || poke.pokemon_type || [];
        const types = rawTypes.map((t: any) => typeof t === 'string' ? t : (t.type?.name || t.name));
        
        if (types.length === 0) return; 
        
        let multiplier = 1;
        types.forEach((defType: string) => {
          multiplier *= getMatchup(attackType, defType.toLowerCase());
        });

        if (multiplier > 1) weak++;
        else if (multiplier === 0) immune++;
        else if (multiplier < 1) resist++;
      });

      return { type: attackType, weak, resist, immune };
    });

    return analysis.sort((a, b) => {
      if (a.weak !== b.weak) return a.weak - b.weak;
      const aSafeties = a.resist + a.immune;
      const bSafeties = b.resist + b.immune;
      return bSafeties - aSafeties;
    });
  }, [activePokemon, typesList, typeChart]);

  // --- CÁLCULO OFENSIVO ---
  const offensiveAnalysis = useMemo(() => {
    if (typesList.length === 0) return [];

    const moveTypes = new Set<string>();
    
    activePokemon.forEach(poke => {
      poke.moves?.forEach((m: any) => {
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

    return analysis.sort((a, b) => {
      return b.hitsSuperEffective - a.hitsSuperEffective;
    });
  }, [activePokemon, typesList, typeChart]);

  // --- ANÁLISE ESTATÍSTICA (INSIGHTS) ---
  const statsAnalysis = useMemo(() => {
    if (activePokemon.length === 0) return null;

    let totalHp = 0, totalAtk = 0, totalDef = 0, totalSpa = 0, totalSpd = 0, totalSpe = 0;
    
    activePokemon.forEach(p => {
      // Pega os stats da forma atual se tiver formData ou fallback pro base
      totalHp += p.base_hp || 0;
      totalAtk += p.base_atk || 0;
      totalDef += p.base_def || 0;
      totalSpa += p.base_spa || 0;
      totalSpd += p.base_spd || 0;
      totalSpe += p.base_spe || 0;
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

    const maxStatValue = 150; // Para a barra de progresso visual
    const insights = [];

    // Lógica 1: Ofensiva
    if (avg.atk > avg.spa + 15) {
      insights.push({ title: "Foco Físico", desc: "A equipe causa mais dano físico. Cuidado com inimigos com 'Intimidate' ou alta defesa.", color: "text-red-400", bg: "bg-red-500/10", icon: <Sword size={20} className="text-red-400" /> });
    } else if (avg.spa > avg.atk + 15) {
      insights.push({ title: "Foco Especial", desc: "A equipe é voltada para ataques especiais. Vulnerável contra Assault Vest e Light Screen.", color: "text-blue-400", bg: "bg-blue-500/10", icon: <Activity size={20} className="text-blue-400" /> });
    } else {
      insights.push({ title: "Ataque Misto", desc: "Excelente equilíbrio ofensivo. Difícil para o oponente se defender com apenas um tipo de barreira.", color: "text-emerald-400", bg: "bg-emerald-500/10", icon: <Scale size={20} className="text-emerald-400" /> });
    }

    // Lógica 2: Defesa
    if (avg.def > avg.spd + 15) {
      insights.push({ title: "Muralha Física", desc: "Sua equipe aguenta muita porrada física, mas pode ser frágil contra varredores especiais.", color: "text-orange-400", bg: "bg-orange-500/10", icon: <Shield size={20} className="text-orange-400" /> });
    } else if (avg.spd > avg.def + 15) {
      insights.push({ title: "Barreira Especial", desc: "Boa resistência a golpes especiais, mas tome cuidado com atacantes físicos rápidos.", color: "text-purple-400", bg: "bg-purple-500/10", icon: <ShieldHalf size={20} className="text-purple-400" /> });
    }

    // Lógica 3: Velocidade
    if (avg.spe >= 95) {
      insights.push({ title: "Hyper Offense (Rápido)", desc: "Time incrivelmente veloz. Ótimo para controlar o jogo, mas cuidado com Trick Room.", color: "text-yellow-400", bg: "bg-yellow-500/10", icon: <Zap size={20} className="text-yellow-400" /> });
    } else if (avg.spe <= 60) {
      insights.push({ title: "Lento e Pesado", desc: "Sua equipe é lenta. Ideal para estratégias de Trick Room ou times de Stall.", color: "text-stone-400", bg: "bg-stone-500/10", icon: <Scale size={20} className="text-stone-400" /> });
    }

    return { avg, maxStatValue, insights };
  }, [activePokemon]);


  if (loading) {
    return (
      <div className="bg-gray-900 border border-gray-800 rounded-3xl p-8 flex flex-col items-center justify-center mt-6">
        <Loader2 className="w-10 h-10 text-emerald-500 animate-spin mb-4" />
        <p className="text-gray-400 font-bold text-sm">Carregando dados de tipagem...</p>
      </div>
    );
  }

  if (activePokemon.length === 0) {
    return (
      <div className="bg-gray-900 border border-gray-800 rounded-3xl p-8 text-center mt-6 shadow-xl">
        <AlertCircle className="w-12 h-12 text-gray-600 mx-auto mb-3" />
        <h3 className="text-gray-400 font-bold">Análise Indisponível</h3>
        <p className="text-gray-600 text-sm mt-1">Adicione Pokémon ao seu time para ver a análise de cobertura e estatísticas.</p>
      </div>
    );
  }

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-3xl p-4 sm:p-6 mt-6 shadow-xl animate-fade-in">
      
      {/* HEADER DAS ABAS */}
      <div className="flex flex-col xl:flex-row justify-between items-center mb-6 gap-4">
        <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
          <Activity className="text-emerald-500" /> Painel Tático
        </h2>
        
        <div className="flex bg-gray-950 rounded-xl p-1 border border-gray-800 w-full xl:w-auto overflow-hidden">
          <button 
            onClick={() => setActiveTab("stats")}
            className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg font-bold text-xs sm:text-sm transition-all ${activeTab === "stats" ? "bg-gray-800 text-white shadow" : "text-gray-500 hover:text-gray-300"}`}
          >
            <BarChart3 size={16} /> <span className="hidden sm:inline">Stats</span>
          </button>
          <button 
            onClick={() => setActiveTab("defense")}
            className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg font-bold text-xs sm:text-sm transition-all ${activeTab === "defense" ? "bg-blue-600/30 text-blue-400 shadow" : "text-gray-500 hover:text-gray-300"}`}
          >
            <Shield size={16} /> Def
          </button>
        </div>
      </div>

      {/* RENDERIZAÇÃO CONDICIONAL DAS ABAS */}
      {activeTab === "stats" && statsAnalysis && (
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Média de Status */}
          <div className="flex-1 bg-gray-950 rounded-2xl p-4 border border-gray-800/50">
            <h3 className="text-sm font-bold text-gray-400 mb-4 uppercase tracking-wider">Média de Base Stats</h3>
            <div className="space-y-3">
              {[
                { label: "HP", value: statsAnalysis.avg.hp, color: "bg-emerald-500" },
                { label: "Attack", value: statsAnalysis.avg.atk, color: "bg-red-500" },
                { label: "Defense", value: statsAnalysis.avg.def, color: "bg-orange-500" },
                { label: "Sp. Atk", value: statsAnalysis.avg.spa, color: "bg-blue-500" },
                { label: "Sp. Def", value: statsAnalysis.avg.spd, color: "bg-purple-500" },
                { label: "Speed", value: statsAnalysis.avg.spe, color: "bg-pink-500" },
              ].map((stat) => (
                <div key={stat.label} className="flex items-center gap-3 text-xs">
                  <span className="w-14 font-bold text-gray-500">{stat.label}</span>
                  <span className="w-8 text-right font-mono text-white">{stat.value}</span>
                  <div className="flex-1 h-2.5 bg-gray-900 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full ${stat.color}`} 
                      style={{ width: `${Math.min((stat.value / statsAnalysis.maxStatValue) * 100, 100)}%` }} 
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Insights da Equipe */}
          <div className="flex-[1.5] space-y-3">
             <h3 className="text-sm font-bold text-gray-400 mb-2 uppercase tracking-wider">Insights da Equipe</h3>
             {statsAnalysis.insights.map((insight, idx) => (
               <div key={idx} className={`flex items-start gap-3 p-3 rounded-xl border border-gray-800/50 ${insight.bg}`}>
                 <div className="mt-0.5">{insight.icon}</div>
                 <div>
                   <h4 className={`font-black text-sm ${insight.color}`}>{insight.title}</h4>
                   <p className="text-gray-400 text-xs mt-0.5 leading-relaxed">{insight.desc}</p>
                 </div>
               </div>
             ))}
          </div>
        </div>
      )}

      {activeTab === "defense" && (
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
          {defensiveAnalysis.map((result) => {
            const hasWeaknessWarning = result.weak >= 3;
            const tInfo = typeChart[result.type];
            return (
              <div key={result.type} className={`bg-gray-900 border overflow-hidden rounded-2xl flex flex-col transition-all shadow-sm hover:shadow-md ${hasWeaknessWarning ? "border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.1)]" : "border-gray-800"}`}>
                <div className="flex items-center justify-center py-2.5 bg-gray-950/50 border-b border-gray-800/50">
                  {tInfo?.icon && <img src={tInfo.icon} alt={result.type} title={result.type.toUpperCase()} className="w-5 h-5 sm:w-6 sm:h-6 drop-shadow-md cursor-help hover:scale-110 transition-transform" />}
                </div>
                <div className="flex w-full divide-x divide-gray-800/50">
                  <div className="flex-1 flex flex-col items-center justify-center py-2 bg-emerald-950/10" title="Resistências e Imunidades">
                    <span className={`font-black text-sm sm:text-base ${result.resist + result.immune > 0 ? "text-emerald-500" : "text-gray-600"}`}>{result.resist + result.immune}</span>
                    <ChevronUp size= "20" className="text-green-500"/>
                  </div>
                  <div className={`flex-1 flex flex-col items-center justify-center py-2 ${hasWeaknessWarning ? "bg-red-950/30" : "bg-red-950/10"}`} title="Fraquezas">
                    <span className={`font-black text-sm sm:text-base ${result.weak > 0 ? "text-red-400" : "text-gray-600"}`}>{result.weak}</span>
                    <ChevronDown size="20" className="text-red-500"/>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {activeTab === "offense" && (
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
          {offensiveAnalysis.map((result) => {
            const tInfo = typeChart[result.type];
            return (
              <div key={result.type} className={`bg-gray-900 border overflow-hidden rounded-2xl flex flex-col transition-all shadow-sm ${result.coverage ? "border-emerald-500/30" : "border-gray-800"}`}>
                <div className={`flex items-center justify-center py-2.5 border-b border-gray-800/50 ${result.coverage ? "bg-emerald-950/20" : "bg-gray-950/50"}`}>
                  {tInfo?.icon && <img src={tInfo.icon} alt={result.type} title={result.type.toUpperCase()} className={`w-5 h-5 sm:w-6 sm:h-6 drop-shadow-md cursor-help transition-all ${!result.coverage ? "grayscale opacity-30" : "hover:scale-110"}`} />}
                </div>
                <div className={`flex flex-col items-center justify-center py-2 flex-1 ${result.coverage ? "bg-emerald-950/10" : "bg-gray-950/30"}`}>
                  {result.coverage ? (
                    <>
                      <div className="flex items-center gap-1 text-emerald-400 text-[9px] sm:text-[10px] font-bold">
                        <CheckCircle2 size={12} className="sm:w-3.5 sm:h-3.5" /> <span>Cobre</span>
                      </div>
                      <span className="text-[8px] text-gray-400 mt-1">{result.hitsSuperEffective} Efetivo(s)</span>
                    </>
                  ) : (
                    <>
                      <XCircle size={14} className="text-gray-600 mb-1" />
                      <span className="text-gray-500 text-[7px] sm:text-[8px] font-bold uppercase tracking-wider">Sem Cobertura</span>
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* DICA DE RODAPÉ DINÂMICA */}
      <div className="mt-6 pt-4 border-t border-gray-800 text-[11px] sm:text-sm text-gray-400 flex items-start gap-2">
        <AlertCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-500 shrink-0 mt-0.5" />
        {activeTab === "stats" && <p>As estatísticas mostram uma média das Base Stats originais dos Pokémon. Não reflete bônus de EVs, Natures ou Itens.</p>}
        {activeTab === "defense" && <p>Cards contornados em <span className="text-red-400 font-bold">vermelho</span> indicam que metade (ou mais) da sua equipe é fraca contra este tipo. Considere adicionar resistências!</p>}
        {activeTab === "offense" && <p>Uma boa cobertura ofensiva garante que você consiga bater <span className="text-emerald-400 font-bold">Super Efetivo</span> na maior variedade de tipagens possível.</p>}
      </div>
    </div>
  );
}