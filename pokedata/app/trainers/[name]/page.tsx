"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Header from "../../../components/Header";
import { Loader2, ArrowLeft, Gamepad2, Shield, ShieldQuestion, Crown, Backpack } from "lucide-react";
import { supabase } from "../../../lib/supabase";
import { fetchTrainerVariants } from "../../../lib/trainers";
import { TYPE_DATA } from "@/lib/teamBuilderConstants";

export default function TrainerDetailPage() {
  const params = useParams();
  const trainerName = decodeURIComponent(params.name as string);

  const [variants, setVariants] = useState<any[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [typeChart, setTypeChart] = useState<Record<string, any>>({});

  useEffect(() => {
    Promise.all([
      fetchTrainerVariants(trainerName),
      supabase.from("type").select("*"),
    ]).then(([variantsData, typeRes]) => {
      setVariants(variantsData);

      const chart: Record<string, any> = {};
      typeRes.data?.forEach((t: any) => {
        chart[t.name] = { double: t.double_damage_to || [], half: t.half_damage_to || [], zero: t.no_damage_to || [], icon: t.icon };
      });
      setTypeChart(chart);
      setLoading(false);
    });
  }, [trainerName]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-[#00E5FF] animate-spin" />
      </div>
    );
  }

  if (variants.length === 0) {
    return (
      <div className="min-h-screen bg-gray-900 text-white">
        <Header />
        <div className="max-w-2xl mx-auto py-20 text-center">
          <ShieldQuestion className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <p className="text-gray-400 font-black uppercase">Treinador não encontrado.</p>
        </div>
      </div>
    );
  }

  const active = variants[activeIdx];

  const getMatchup = (attacker: string, defender: string) => {
    const info = typeChart[attacker];
    if (!info) return 1;
    if (info.double.includes(defender)) return 2;
    if (info.half.includes(defender)) return 0.5;
    if (info.zero.includes(defender)) return 0;
    return 1;
  };

  const teamTypes = active.trainer_pokemon.flatMap((tp: any) =>
    (tp.pokemon?.pokemon_type || []).map((pt: any) => pt.type?.name).filter(Boolean)
  );
  const uniqueTeamTypes = Array.from(new Set(teamTypes)) as string[];

  const typeAdvice = Object.keys(typeChart)
    .map((attackType) => {
      const superEffectiveAgainst = uniqueTeamTypes.filter((defType) => getMatchup(attackType, defType) >= 2);
      return { attackType, count: superEffectiveAgainst.length };
    })
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  return (
    <div className="min-h-screen bg-gray-900 text-white pb-10 font-sans">
      <Header />
      <main className="max-w-6xl mx-auto px-4 py-8">
        <Link href="/trainers" className="text-gray-400 hover:text-white flex items-center gap-2 text-[11px] font-black uppercase tracking-widest mb-6 w-max border-2 border-transparent hover:border-gray-500 rounded-lg px-2 py-1 transition-all">
          <ArrowLeft size={16} /> Treinadores
        </Link>

        {/* CABEÇALHO DO TREINADOR */}
        <div className="bg-[#00E5FF] border-4 border-gray-950 p-6 rounded-3xl shadow-[6px_6px_0px_rgba(0,0,0,1)] mb-8 flex flex-col sm:flex-row items-center gap-6">
          <div className="bg-gray-900 rounded-2xl w-28 h-28 flex items-center justify-center border-4 border-gray-950 shadow-inner overflow-hidden shrink-0">
            {active.sprite_url ? (
              <img referrerPolicy="no-referrer"src={active.sprite_url} alt={active.name} className="w-full h-full object-contain rendering-pixelated" />
            ) : (
              <ShieldQuestion className="text-gray-600" size={48} />
            )}
          </div>
          <div className="text-center sm:text-left">
            <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-widest text-gray-950 flex items-center justify-center sm:justify-start gap-3">
              {active.title === "Champion" && <Crown className="text-gray-950 fill-poke-yellow" size={32} />}
              {active.name}
            </h1>
            <p className="text-gray-800 font-black uppercase text-sm tracking-widest mt-2 bg-white px-3 py-1 inline-block rounded-lg border-2 border-gray-950 shadow-[2px_2px_0px_rgba(0,0,0,1)]">
              {active.title} · {active.region}
            </p>
          </div>
        </div>

        {/* SELETOR DE JOGO/CONTEXTO (ORDENADO DO MAIS NOVO PARA O MAIS VELHO) */}
        {variants.length > 1 && (
          <div className="bg-gray-800 p-5 rounded-3xl border-4 border-gray-950 shadow-neo mb-8">
            <h3 className="text-sm font-black uppercase tracking-widest text-gray-400 mb-4 flex items-center gap-2">
              <Gamepad2 size={18} /> Aparições nos Jogos
            </h3>
            <div className="flex flex-wrap gap-3">
              {variants.map((v, idx) => {
                const isActive = activeIdx === idx;
                return (
                  <button
                    key={v.id}
                    onClick={() => setActiveIdx(idx)}
                    className={`px-4 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider border-4 transition-all flex items-center gap-2 ${
                      isActive 
                        ? "bg-poke-yellow text-gray-950 border-gray-950 translate-y-1 shadow-none" 
                        : "bg-gray-900 text-white border-gray-950 shadow-[4px_4px_0px_rgba(0,0,0,1)] hover:-translate-y-0.5 hover:bg-gray-700"
                    }`}
                  >
                    {v.games?.title} <span className="opacity-50">|</span> {v.battle_context}
                  </button>
                );
              })}
            </div>
          </div>
        )}

{/* TIME NEO-BRUTALISTA ALINHADO */}
<div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-10 items-stretch">
  {active.trainer_pokemon.map((tp: any) => (
    <div 
      key={tp.id} 
      className={`bg-gray-800 border-4 rounded-2xl p-4 flex flex-col items-center relative ${
        tp.is_ace ? "border-poke-yellow shadow-[6px_6px_0px_#FFCC00]" : "border-gray-950 shadow-neo"
      }`}
    >
      {tp.is_ace && (
        <span className="absolute -top-3 -right-3 bg-poke-yellow text-gray-950 text-[10px] font-black uppercase px-3 py-1 rounded-full border-4 border-gray-950 shadow-[2px_2px_0px_rgba(0,0,0,1)] rotate-12 z-10">
          Ace
        </span>
      )}
      
      {/* Área da Imagem */}
      <div className="bg-gray-900 rounded-full w-16 h-16 flex items-center justify-center border-4 border-gray-950 shadow-inner mb-3 shrink-0">
        <img referrerPolicy="no-referrer"src={tp.pokemon?.sprite_default} alt={tp.pokemon?.name} className="w-12 h-12 object-contain rendering-pixelated" />
      </div>
      
      {/* Nome e Level */}
      <span className="text-xs font-black uppercase text-white text-center truncate w-full shrink-0">{tp.pokemon?.name?.replace(/-/g, " ")}</span>
      <span className="text-[10px] text-gray-400 font-black tracking-widest mt-1 shrink-0">Lv. {tp.level}</span>
      
      {/* Container de Habilidade (Altura fixa para manter o alinhamento) */}
      <div className="w-full h-8 flex items-center justify-center mt-2 shrink-0">
        {tp.ability?.name ? (
          <span className="text-[9px] text-[#00E5FF] font-black uppercase bg-gray-950 border-2 border-gray-950 rounded-lg px-2 py-1 truncate w-full text-center shadow-inner">
            {tp.ability.name}
          </span>
        ) : (
          <span className="text-[9px] text-gray-600 font-black uppercase tracking-wider">—</span>
        )}
      </div>
      
      {/* Container de Item (Altura fixa para manter o alinhamento) */}
      <div className="w-full h-6 flex items-center justify-center mt-1 shrink-0">
        {tp.held_item ? (
          <span className="text-[9px] text-poke-yellow font-black uppercase truncate w-full flex justify-center items-center gap-1.5">
            <Backpack size={12} strokeWidth={2.5} /> {tp.held_item}
          </span>
        ) : (
          <span className="text-[9px] text-gray-600 font-black uppercase tracking-wider">—</span>
        )}
      </div>
      
      {/* GOLPES ESTILIZADOS (Empurrados para o final com mt-auto) */}
      <div className="flex flex-col gap-1.5 mt-4 w-full justify-end">
        {(tp.trainer_pokemon_moves || [])
          .sort((a: any, b: any) => a.slot - b.slot)
          .map((m: any) => {
            const typeName = m.move?.type?.name?.toLowerCase() || "normal";
            const moveTypeInfo = TYPE_DATA[typeName] || TYPE_DATA.normal;

            return (
              <div 
                key={m.slot} 
                style={{ backgroundColor: moveTypeInfo.color }}
                className="flex items-center justify-between border-2 border-gray-950 rounded-lg px-2 py-1 shadow-[2px_2px_0px_rgba(0,0,0,1)]"
              >
                <span className="text-[9px] font-black uppercase text-gray-950 truncate max-w-[85%] pr-1">
                  {m.move?.name?.replace(/-/g, " ")}
                </span>
                <img referrerPolicy="no-referrer"
                  src={moveTypeInfo.icon} 
                  alt={typeName} 
                  className="w-4 h-4 shrink-0 drop-shadow-[1px_1px_0px_rgba(0,0,0,0.5)]" 
                />
              </div>
            );
          })}
        
        {/* Fallback visual caso o pokémon tenha menos de 4 golpes cadastrados */}
        {Array.from({ length: 4 - (tp.trainer_pokemon_moves?.length || 0) }).map((_, i) => (
          <div key={`empty-${i}`} className="h-[22px] border-2 border-gray-900 border-dashed rounded-lg flex items-center justify-center opacity-40">
            <span className="text-[8px] font-black text-gray-500">—</span>
          </div>
        ))}
      </div>

    </div>
  ))}
</div>

        {/* DICAS DE PREPARO */}
        <div className="bg-[#FF0055] border-4 border-gray-950 rounded-3xl p-6 shadow-neo">
          <h3 className="text-lg font-black uppercase tracking-widest text-white flex items-center gap-3 mb-4">
            <Shield className="text-white" size={24} /> Vantagens Táticas
          </h3>
          {typeAdvice.length === 0 ? (
            <p className="text-white text-sm font-black bg-gray-950/20 p-4 rounded-xl border-2 border-gray-950">Time sem pontos fracos claros de tipagem — foque em nível e itens.</p>
          ) : (
            <div className="flex flex-wrap gap-3">
              {typeAdvice.map((adv) => (
                <div key={adv.attackType} className="flex items-center gap-2 bg-white border-4 border-gray-950 rounded-xl px-4 py-2 shadow-[4px_4px_0px_rgba(0,0,0,1)]">
                  {typeChart[adv.attackType]?.icon && <img referrerPolicy="no-referrer"src={typeChart[adv.attackType].icon} className="w-6 h-6 rendering-pixelated" alt={adv.attackType} />}
                  <span className="text-xs font-black uppercase text-gray-950">{adv.attackType}</span>
                  <span className="text-[10px] text-white bg-gray-950 px-2 py-0.5 rounded-md font-black uppercase ml-1">
                    Atinge {adv.count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}