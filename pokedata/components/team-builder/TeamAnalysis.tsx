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

    const maxStatValue = 150;
    const insights = [];

    // Lógica 1: Ofensiva
    if (avg.atk > avg.spa + 15) {
      insights.push({ title: "Foco Físico", desc: "A equipe causa mais dano físico. Cuidado com inimigos com 'Intimidate' ou alta defesa.", color: "text-red-400", bg: "bg-red-500/10 border-red-500/30", icon: <Sword size={20} className="text-red-400" /> });
    } else if (avg.spa > avg.atk + 15) {
      insights.push({ title: "Foco Especial", desc: "A equipe é voltada para ataques especiais. Vulnerável contra Assault Vest e Light Screen.", color: "text-blue-400", bg: "bg-blue-500/10 border-blue-500/30", icon: <Activity size={20} className="text-blue-400" /> });
    } else {
      insights.push({ title: "Ataque Misto", desc: "Excelente equilíbrio ofensivo. Difícil para o oponente se defender com apenas um tipo de barreira.", color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/30", icon: <Scale size={20} className="text-emerald-400" /> });
    }

    // Lógica 2: Defesa
    if (avg.def > avg.spd + 15) {
      insights.push({ title: "Muralha Física", desc: "Sua equipe aguenta muita porrada física, mas pode ser frágil contra varredores especiais.", color: "text-orange-400", bg: "bg-orange-500/10 border-orange-500/30", icon: <Shield size={20} className="text-orange-400" /> });
    } else if (avg.spd > avg.def + 15) {
      insights.push({ title: "Barreira Especial", desc: "Boa resistência a golpes especiais, mas tome cuidado com atacantes físicos rápidos.", color: "text-purple-400", bg: "bg-purple-500/10 border-purple-500/30", icon: <ShieldHalf size={20} className="text-purple-400" /> });
    }

    // Lógica 3: Velocidade
    if (avg.spe >= 95) {
      insights.push({ title: "Hyper Offense", desc: "Time incrivelmente veloz. Ótimo para controlar o jogo, mas cuidado com Trick Room.", color: "text-poke-yellow", bg: "bg-yellow-500/10 border-yellow-500/30", icon: <Zap size={20} className="text-poke-yellow" /> });
    } else if (avg.spe <= 60) {
      insights.push({ title: "Lento e Pesado", desc: "Sua equipe é lenta. Ideal para estratégias de Trick Room ou times de Stall.", color: "text-stone-400", bg: "bg-stone-500/10 border-stone-500/30", icon: <Scale size={20} className="text-stone-400" /> });
    }

    return { avg, maxStatValue, insights };
  }, [activePokemon]);


  if (loading) {
    return (
      <div className="bg-gray-800 border-4 border-gray-950 rounded-3xl p-8 flex flex-col items-center justify-center shadow-neo">
        <Loader2 className="w-12 h-12 text-[#00E5FF] animate-spin mb-4" />
        <p className="text-white font-black uppercase tracking-widest text-[10px]">Carregando Módulo Tático...</p>
      </div>
    );
  }

  if (activePokemon.length === 0) {
    return (
      <div className="bg-gray-800 border-4 border-gray-950 rounded-3xl p-10 text-center shadow-neo border-dashed">
        <AlertCircle className="w-14 h-14 text-gray-600 mx-auto mb-4" />
        <h3 className="text-white font-black uppercase tracking-widest text-lg">Análise Indisponível</h3>
        <p className="text-gray-400 font-bold text-sm mt-2">Adicione Pokémon ao seu time para ativar os cálculos táticos de cobertura e resistência.</p>
      </div>
    );
  }

  return (
    <div className="bg-gray-800 border-4 border-gray-950 rounded-3xl p-5 sm:p-7 shadow-neo animate-fade-in">
      
      {/* HEADER DAS ABAS */}
      <div className="flex flex-col xl:flex-row justify-between items-center mb-8 gap-5">
        <h2 className="text-xl font-black uppercase tracking-widest text-white flex items-center gap-3">
          <Activity className="text-[#00E5FF]" size={24} /> Painel Tático
        </h2>
        
        <div className="flex bg-gray-900 rounded-2xl p-1.5 border-4 border-gray-950 shadow-inner w-full xl:w-auto overflow-hidden gap-1">
          <button 
            onClick={() => setActiveTab("stats")}
            className={`flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl font-black text-[10px] sm:text-xs uppercase tracking-wider transition-all ${activeTab === "stats" ? "bg-[#00E5FF] text-gray-950 shadow-sm border-2 border-gray-950" : "text-gray-500 hover:text-white border-2 border-transparent"}`}
          >
            <BarChart3 size={16} /> <span className="hidden sm:inline">Stats</span>
          </button>
          
          <button 
            onClick={() => setActiveTab("defense")}
            className={`flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl font-black text-[10px] sm:text-xs uppercase tracking-wider transition-all ${activeTab === "defense" ? "bg-blue-500 text-white shadow-sm border-2 border-gray-950" : "text-gray-500 hover:text-white border-2 border-transparent"}`}
          >
            <Shield size={16} /> <span className="hidden sm:inline">Defesa</span>
          </button>

          {/* Adicionado Botão de Offense (Ataque) que estava ausente na UI anterior! */}
          <button 
            onClick={() => setActiveTab("offense")}
            className={`flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl font-black text-[10px] sm:text-xs uppercase tracking-wider transition-all ${activeTab === "offense" ? "bg-poke-red text-white shadow-sm border-2 border-gray-950" : "text-gray-500 hover:text-white border-2 border-transparent"}`}
          >
            <Sword size={16} /> <span className="hidden sm:inline">Ataque</span>
          </button>
        </div>
      </div>

      {/* RENDERIZAÇÃO CONDICIONAL DAS ABAS */}
      {activeTab === "stats" && statsAnalysis && (
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Média de Status */}
          <div className="flex-1 bg-gray-900 rounded-2xl p-5 border-4 border-gray-950 shadow-inner">
            <h3 className="text-[10px] font-black text-gray-500 mb-5 uppercase tracking-widest border-b-4 border-gray-950/40 pb-3">Média de Base Stats</h3>
            <div className="space-y-4">
              {[
                { label: "HP", value: statsAnalysis.avg.hp, color: "bg-emerald-500" },
                { label: "Atk", value: statsAnalysis.avg.atk, color: "bg-red-500" },
                { label: "Def", value: statsAnalysis.avg.def, color: "bg-orange-500" },
                { label: "SpA", value: statsAnalysis.avg.spa, color: "bg-blue-500" },
                { label: "SpD", value: statsAnalysis.avg.spd, color: "bg-purple-500" },
                { label: "Spe", value: statsAnalysis.avg.spe, color: "bg-pink-500" },
              ].map((stat) => (
                <div key={stat.label} className="flex items-center gap-3">
                  <span className="w-10 font-black uppercase text-[10px] text-gray-400">{stat.label}</span>
                  <span className="w-8 text-right font-pixel text-xs text-white">{stat.value}</span>
                  <div className="flex-1 h-3.5 bg-gray-950 rounded-full border-2 border-gray-800 overflow-hidden shadow-inner">
                    <div 
                      className={`h-full ${stat.color} border-r-2 border-gray-950`} 
                      style={{ width: `${Math.min((stat.value / statsAnalysis.maxStatValue) * 100, 100)}%` }} 
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Insights da Equipe */}
          <div className="flex-[1.5] space-y-4">
             <h3 className="text-[10px] font-black text-gray-500 mb-2 uppercase tracking-widest px-2">Análise Inteligente</h3>
             {statsAnalysis.insights.map((insight, idx) => (
               <div key={idx} className={`flex items-start gap-4 p-4 rounded-2xl border-4 border-gray-950 shadow-neo bg-gray-900`}>
                 <div className={`mt-0.5 bg-gray-950 p-2 rounded-xl border-2 border-gray-800 shadow-inner`}>
                    {insight.icon}
                 </div>
                 <div>
                   <h4 className={`font-black text-sm uppercase tracking-wider ${insight.color}`}>{insight.title}</h4>
                   <p className="text-gray-300 text-xs mt-1.5 leading-relaxed font-bold">{insight.desc}</p>
                 </div>
               </div>
             ))}
          </div>
        </div>
      )}

      {activeTab === "defense" && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
          {defensiveAnalysis.map((result) => {
            const hasWeaknessWarning = result.weak >= 3;
            const tInfo = typeChart[result.type];
            return (
              <div key={result.type} className={`bg-gray-900 border-4 rounded-2xl flex flex-col transition-all shadow-neo overflow-hidden ${hasWeaknessWarning ? "border-red-500" : "border-gray-950"}`}>
                <div className={`flex items-center justify-center py-3 border-b-4 border-gray-950 ${hasWeaknessWarning ? "bg-red-950/50" : "bg-gray-800"}`}>
                  {tInfo?.icon && <img src={tInfo.icon} alt={result.type} title={result.type.toUpperCase()} className="w-6 h-6 drop-shadow-md rendering-pixelated" />}
                </div>
                <div className="flex w-full divide-x-4 divide-gray-950 flex-1">
                  <div className="flex-1 flex flex-col items-center justify-center py-2 bg-emerald-900/10 hover:bg-emerald-900/30 transition-colors" title="Resistências e Imunidades">
                    <span className={`font-pixel text-sm mb-1 ${result.resist + result.immune > 0 ? "text-emerald-400" : "text-gray-600"}`}>{result.resist + result.immune}</span>
                    <ChevronUp size="16" className={result.resist + result.immune > 0 ? "text-emerald-500" : "text-gray-700"} strokeWidth={4} />
                  </div>
                  <div className={`flex-1 flex flex-col items-center justify-center py-2 transition-colors ${hasWeaknessWarning ? "bg-red-500 text-white" : "bg-red-900/10 hover:bg-red-900/20"}`} title="Fraquezas">
                    <span className={`font-pixel text-sm mb-1 ${hasWeaknessWarning ? "text-white" : (result.weak > 0 ? "text-red-400" : "text-gray-600")}`}>{result.weak}</span>
                    <ChevronDown size="16" className={hasWeaknessWarning ? "text-white" : (result.weak > 0 ? "text-red-500" : "text-gray-700")} strokeWidth={4} />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {activeTab === "offense" && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
          {offensiveAnalysis.map((result) => {
            const tInfo = typeChart[result.type];
            return (
              <div key={result.type} className={`bg-gray-900 border-4 rounded-2xl flex flex-col transition-all shadow-neo overflow-hidden ${result.coverage ? "border-[#00E5FF]" : "border-gray-950"}`}>
                <div className={`flex items-center justify-center py-3 border-b-4 border-gray-950 ${result.coverage ? "bg-[#00E5FF]/20" : "bg-gray-800"}`}>
                  {tInfo?.icon && <img src={tInfo.icon} alt={result.type} title={result.type.toUpperCase()} className={`w-6 h-6 drop-shadow-md rendering-pixelated ${!result.coverage ? "grayscale opacity-20" : ""}`} />}
                </div>
                <div className={`flex flex-col items-center justify-center py-3 flex-1 ${result.coverage ? "bg-gray-900" : "bg-gray-950/50"}`}>
                  {result.coverage ? (
                    <>
                      <div className="flex items-center gap-1.5 text-[#00E5FF] text-[10px] font-black uppercase tracking-wider mb-1">
                        <CheckCircle2 size={14} strokeWidth={3} /> <span>Cobre</span>
                      </div>
                      <span className="font-pixel text-[10px] text-gray-300 mt-1">{result.hitsSuperEffective} Ef.</span>
                    </>
                  ) : (
                    <>
                      <XCircle size={16} className="text-gray-700 mb-1.5" strokeWidth={3} />
                      <span className="text-gray-600 text-[8px] font-black uppercase tracking-widest text-center leading-tight">Zero<br/>Cobertura</span>
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* DICA DE RODAPÉ DINÂMICA */}
      <div className="mt-8 pt-5 border-t-4 border-gray-950/30 text-[10px] sm:text-xs text-gray-400 flex items-start gap-3 font-bold uppercase tracking-wider leading-relaxed">
        <AlertCircle className="w-5 h-5 text-poke-yellow shrink-0" />
        {activeTab === "stats" && <p>As estatísticas refletem a média das <span className="text-white">Base Stats</span> da equipe. Valores como Nature e EVs não são somados na média bruta.</p>}
        {activeTab === "defense" && <p>Cartuchos <span className="text-red-400">Vermelhos</span> indicam um ponto cego perigoso (3 ou mais Pokémon fracos ao tipo). Cartuchos escuros significam defesa equilibrada.</p>}
        {activeTab === "offense" && <p>Cartuchos <span className="text-[#00E5FF]">Cianos</span> indicam que você possui um ataque (Move) capaz de causar dano Super Efetivo naquele tipo de defesa.</p>}
      </div>
    </div>
  );
}