"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import { Loader2, BarChart2, Layers, Swords, ChevronDown, ChevronUp, FlaskConical, AlertTriangle } from "lucide-react";
import Header from "../../components/Header";

type ReportTab = "collection" | "type_synergy" | "stats_average";

// Tipos padrão para o cruzamento de tipagens
const ALL_TYPES = [
  "normal", "fire", "water", "grass", "electric", "ice", "fighting", "poison", 
  "ground", "flying", "psychic", "bug", "rock", "ghost", "dragon", "dark", "steel", "fairy"
];

export default function ReportsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ReportTab>("type_synergy");
  const [loading, setLoading] = useState(true);

  // Estados Globais de Dados
  const [allPokemon, setAllPokemon] = useState<any[]>([]);
  
  // Estados Específicos do Relatório de Tipos
  const [selectedType, setSelectedType] = useState<string>("electric");
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);
useEffect(() => {
    const fetchGlobalData = async () => {
      setLoading(true);
      
      let allData: any[] = [];
      let start = 0;
      const step = 1000;

      // Busca em Lotes (Bypassa o limite de 1000 linhas do Supabase)
      while (true) {
        const { data, error } = await supabase
          .from("pokemon")
          .select("id, name, sprite_default, is_default, form_name, pokemon_type(type(name, color))")
          .order("id", { ascending: true })
          .range(start, start + step - 1);

        if (error) {
          console.error("Erro ao buscar dados globais:", error);
          break;
        }

        if (data && data.length > 0) {
          allData.push(...data);
          start += step;
          // Se vieram menos de 1000, significa que chegamos na última página
          if (data.length < step) break;
        } else {
          break;
        }
      }

      // Formata os dados garantindo que tudo fique em letras minúsculas (à prova de falhas de digitação no banco)
      const formatted = allData.map(p => ({
        ...p,
        types: p.pokemon_type?.map((pt: any) => pt.type?.name?.toLowerCase().trim()) || [],
        typeColors: p.pokemon_type?.map((pt: any) => pt.type?.color) || []
      }));
      
      setAllPokemon(formatted);
      setLoading(false);
    };

    fetchGlobalData();
  }, []);

  // ==========================================
  // LÓGICA DO RELATÓRIO 1: SINERGIA DE TIPOS
  // ==========================================
  const typeReport = useMemo(() => {
    if (!selectedType || allPokemon.length === 0) return null;

    const hasSelectedType = allPokemon.filter(p => p.types.includes(selectedType));
    const puros = hasSelectedType.filter(p => p.types.length === 1);
    
    // Agrupa as combinações
    const agrupamentoGeral: Record<string, any[]> = {};
    hasSelectedType.forEach(p => {
      if (p.types.length > 1) {
        const outroTipo = p.types.find((t: string) => t !== selectedType);
        if (outroTipo) {
          if (!agrupamentoGeral[outroTipo]) agrupamentoGeral[outroTipo] = [];
          agrupamentoGeral[outroTipo].push(p);
        }
      }
    });

    const combinacoesPadrao: Record<string, any[]> = {};
    const combinacoesAlternativas: Record<string, any[]> = {};

    // Verifica se a combinação é "Real" ou "Restrita"
    Object.entries(agrupamentoGeral).forEach(([tipo, pokes]) => {
      // Se tiver pelo menos um Pokémon na forma base (is_default === true)
      const hasBaseForm = pokes.some(p => p.is_default);
      
      if (hasBaseForm) {
        combinacoesPadrao[tipo] = pokes;
      } else {
        // Se TODOS os Pokémon dessa tipagem forem formas alternativas/temporárias
        combinacoesAlternativas[tipo] = pokes;
      }
    });

    // Inéditas são as que não caíram em nenhum dos dois grupos
    const combinacoesIneditas = ALL_TYPES.filter(t => 
      t !== selectedType && !agrupamentoGeral[t]
    );

    return {
      total: hasSelectedType.length,
      puros,
      combinacoesPadrao,
      combinacoesAlternativas,
      combinacoesIneditas
    };
  }, [allPokemon, selectedType]);

  const toggleExpand = (category: string) => {
    setExpandedCategory(prev => prev === category ? null : category);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-poke-darker flex flex-col items-center justify-center gap-4">
        <Loader2 className="w-12 h-12 text-[#00E5FF] animate-spin" />
        <span className="font-black uppercase tracking-widest text-gray-500 text-xs">Processando Big Data...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-poke-darker font-sans pb-20">
      <Header />

      <main className="max-w-6xl mx-auto px-4 py-8">
        
        {/* HEADER DA PÁGINA */}
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-gray-800 border-4 border-gray-950 p-6 sm:p-8 rounded-3xl shadow-neo mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black uppercase text-white tracking-widest flex items-center gap-3">
              <FlaskConical className="text-[#00E5FF]" size={32} /> Laboratório de Dados
            </h1>
            <p className="text-gray-400 font-bold text-xs sm:text-sm uppercase tracking-widest mt-2">
              Explore relatórios dinâmicos e curiosidades da Pokédex.
            </p>
          </div>
        </div>

        {/* NAVEGADOR DE RELATÓRIOS (ABAS) */}
        <div className="flex flex-wrap gap-3 mb-8 bg-gray-950 p-3 rounded-2xl border-4 border-gray-950 shadow-inner">
          <button
            onClick={() => setActiveTab("type_synergy")}
            className={`flex items-center gap-2 px-5 py-3 rounded-xl border-4 font-black uppercase tracking-widest text-xs transition-all flex-1 justify-center min-w-[200px]
              ${activeTab === "type_synergy" ? "bg-[#00E5FF] border-gray-950 text-gray-950 shadow-neo active:translate-y-1 active:shadow-none" : "bg-gray-800 border-gray-900 text-gray-500 hover:text-white"}`}
          >
            <Layers size={18} /> Sinergia de Tipos
          </button>
          
          <button
            onClick={() => setActiveTab("stats_average")}
            className={`flex items-center gap-2 px-5 py-3 rounded-xl border-4 font-black uppercase tracking-widest text-xs transition-all flex-1 justify-center min-w-[200px]
              ${activeTab === "stats_average" ? "bg-yellow-400 border-gray-950 text-gray-950 shadow-neo active:translate-y-1 active:shadow-none" : "bg-gray-800 border-gray-900 text-gray-500 hover:text-white"}`}
          >
            <Swords size={18} /> Médias de Status
          </button>

          <button
            onClick={() => setActiveTab("collection")}
            className={`flex items-center gap-2 px-5 py-3 rounded-xl border-4 font-black uppercase tracking-widest text-xs transition-all flex-1 justify-center min-w-[200px]
              ${activeTab === "collection" ? "bg-[#FF0055] border-gray-950 text-white shadow-neo active:translate-y-1 active:shadow-none" : "bg-gray-800 border-gray-900 text-gray-500 hover:text-white"}`}
          >
            <BarChart2 size={18} /> Minha Coleção
          </button>
        </div>

        {/* ============================================================== */}
        {/* CONTEÚDO DA ABA 1: SINERGIA DE TIPOS */}
        {/* ============================================================== */}
        {activeTab === "type_synergy" && typeReport && (
          <div className="space-y-6 animate-fade-in">
            
            {/* SELETOR DE TIPO */}
            <div className="bg-gray-800 border-4 border-gray-950 rounded-3xl p-6 shadow-neo flex flex-col sm:flex-row items-center gap-4 justify-between">
              <div>
                <h2 className="text-xl font-black uppercase text-white tracking-widest mb-1">Análise de Tipagem</h2>
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                  Selecione um tipo base para ver seus cruzamentos.
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <select
                  value={selectedType}
                  onChange={(e) => { setSelectedType(e.target.value); setExpandedCategory(null); }}
                  className="w-full bg-gray-950 border-4 border-gray-950 rounded-xl p-3 text-xs font-black text-[#00E5FF] uppercase tracking-wider shadow-inner outline-none focus:border-[#00E5FF] transition-colors appearance-none cursor-pointer"
                >
                  {ALL_TYPES.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500">▼</div>
              </div>
            </div>

            {/* ESTATÍSTICA MACRO */}
            <div className="bg-emerald-500 border-4 border-gray-950 rounded-3xl p-6 shadow-neo flex items-center justify-between">
              <span className="font-black text-gray-950 uppercase tracking-widest">
                Total catalogado com o tipo {selectedType}
              </span>
              <span className="text-4xl font-pixel text-gray-950">{typeReport.total}</span>
            </div>

            {/* 1. PUROS */}
            <div className="bg-gray-800 border-4 border-gray-950 rounded-3xl overflow-hidden shadow-neo">
              <button onClick={() => toggleExpand('puros')} className="w-full flex items-center justify-between p-6 hover:bg-gray-700 transition-colors">
                <div className="flex items-center gap-4">
                  <span className="text-2xl font-pixel text-white">{typeReport.puros.length}</span>
                  <span className="font-black uppercase tracking-widest text-gray-300">Monotipo (Puros)</span>
                </div>
                {expandedCategory === 'puros' ? <ChevronUp className="text-[#00E5FF]" /> : <ChevronDown className="text-gray-500" />}
              </button>
              
              {expandedCategory === 'puros' && (
                <div className="p-6 border-t-4 border-gray-950 bg-gray-900 grid grid-cols-3 sm:grid-cols-5 md:grid-cols-8 gap-3 animate-slide-down">
                  {typeReport.puros.map(p => (
                    <div key={p.id} className="bg-gray-950 border-2 border-gray-800 rounded-xl p-2 flex flex-col items-center gap-1">
                      <img referrerPolicy="no-referrer"src={p.sprite_default} alt={p.name} className="w-12 h-12 object-contain rendering-pixelated" />
                      <span className="text-[8px] font-black uppercase text-gray-400 truncate w-full text-center">{p.name.replace(/-/g, ' ')}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 2. COMBINAÇÕES PADRÃO */}
            <div className="bg-gray-800 border-4 border-gray-950 rounded-3xl overflow-hidden shadow-neo">
              <button onClick={() => toggleExpand('padrao')} className="w-full flex items-center justify-between p-6 hover:bg-gray-700 transition-colors">
                <div className="flex items-center gap-4">
                  <span className="text-2xl font-pixel text-emerald-400">{Object.keys(typeReport.combinacoesPadrao).length}</span>
                  <div className="text-left">
                    <span className="font-black uppercase tracking-widest text-white block">Combinações Padrão</span>
                    <span className="text-[9px] font-bold uppercase tracking-widest text-emerald-500">Existentes em formas base</span>
                  </div>
                </div>
                {expandedCategory === 'padrao' ? <ChevronUp className="text-[#00E5FF]" /> : <ChevronDown className="text-gray-500" />}
              </button>
              
              {expandedCategory === 'padrao' && (
                <div className="p-6 border-t-4 border-gray-950 bg-gray-900 flex flex-col gap-6 animate-slide-down">
                  {Object.entries(typeReport.combinacoesPadrao)
                    .sort((a, b) => b[1].length - a[1].length)
                    .map(([tipo2, pokemons]) => (
                    <div key={tipo2} className="bg-gray-800 border-2 border-gray-950 rounded-2xl p-4">
                      <div className="flex justify-between items-center mb-4 border-b-2 border-gray-700 pb-2">
                        <span className="font-black uppercase tracking-widest text-emerald-400">{selectedType} + {tipo2}</span>
                        <span className="text-[10px] font-black bg-gray-950 px-2 py-1 rounded text-white border border-gray-900">{pokemons.length} Pokémon</span>
                      </div>
                      <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-10 gap-2">
                        {pokemons.map(p => (
                          <div key={p.id} className="bg-gray-950 border border-gray-800 rounded-lg p-1 flex flex-col items-center" title={p.form_name || p.name}>
                            <img referrerPolicy="no-referrer"src={p.sprite_default} alt={p.name} className="w-10 h-10 object-contain rendering-pixelated" />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 3. COMBINAÇÕES RESTRITAS / ALTERNATIVAS */}
            <div className="bg-gray-800 border-4 border-gray-950 rounded-3xl overflow-hidden shadow-neo">
              <button onClick={() => toggleExpand('alternativas')} className="w-full flex items-center justify-between p-6 hover:bg-gray-700 transition-colors">
                <div className="flex items-center gap-4">
                  <span className="text-2xl font-pixel text-orange-400">{Object.keys(typeReport.combinacoesAlternativas).length}</span>
                  <div className="text-left">
                    <span className="font-black uppercase tracking-widest text-white block flex items-center gap-2">
                      Combinações Restritas <AlertTriangle size={14} className="text-orange-400" strokeWidth={3} />
                    </span>
                    <span className="text-[9px] font-bold uppercase tracking-widest text-orange-400">Só Megas, Formas Regionais ou Temporárias</span>
                  </div>
                </div>
                {expandedCategory === 'alternativas' ? <ChevronUp className="text-[#00E5FF]" /> : <ChevronDown className="text-gray-500" />}
              </button>
              
              {expandedCategory === 'alternativas' && (
                <div className="p-6 border-t-4 border-gray-950 bg-gray-900 flex flex-col gap-6 animate-slide-down">
                  {Object.keys(typeReport.combinacoesAlternativas).length === 0 ? (
                    <span className="font-black uppercase tracking-widest text-gray-500 text-xs">
                      Não existem combinações exclusivas de formas alternativas para este tipo.
                    </span>
                  ) : (
                    Object.entries(typeReport.combinacoesAlternativas)
                      .sort((a, b) => b[1].length - a[1].length)
                      .map(([tipo2, pokemons]) => (
                      <div key={tipo2} className="bg-orange-950/20 border-2 border-orange-900/50 rounded-2xl p-4">
                        <div className="flex justify-between items-center mb-4 border-b-2 border-orange-900/50 pb-2">
                          <span className="font-black uppercase tracking-widest text-orange-400">{selectedType} + {tipo2}</span>
                          <span className="text-[10px] font-black bg-gray-950 px-2 py-1 rounded text-orange-400 border border-orange-900/50">{pokemons.length} Pokémon</span>
                        </div>
                        <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-10 gap-2">
                          {pokemons.map(p => (
                            <div key={p.id} className="bg-gray-950 border border-orange-900/50 rounded-lg p-1 flex flex-col items-center" title={p.form_name || p.name}>
                              <img referrerPolicy="no-referrer"src={p.sprite_default} alt={p.name} className="w-10 h-10 object-contain rendering-pixelated" />
                              <span className="text-[7px] text-orange-400 font-bold uppercase text-center mt-1 leading-tight truncate w-full px-1">
                                {p.form_name ? p.form_name.replace(/-/g, ' ') : 'Alternativo'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* 4. COMBINAÇÕES INÉDITAS */}
            <div className="bg-gray-800 border-4 border-gray-950 rounded-3xl overflow-hidden shadow-neo">
              <button onClick={() => toggleExpand('ineditas')} className="w-full flex items-center justify-between p-6 hover:bg-gray-700 transition-colors">
                <div className="flex items-center gap-4">
                  <span className="text-2xl font-pixel text-[#FF0055]">{typeReport.combinacoesIneditas.length}</span>
                  <div className="text-left">
                    <span className="font-black uppercase tracking-widest text-gray-300 block">Combinações Inéditas</span>
                    <span className="text-[9px] font-bold uppercase tracking-widest text-gray-500">Nunca lançadas na franquia</span>
                  </div>
                </div>
                {expandedCategory === 'ineditas' ? <ChevronUp className="text-[#00E5FF]" /> : <ChevronDown className="text-gray-500" />}
              </button>
              
              {expandedCategory === 'ineditas' && (
                <div className="p-6 border-t-4 border-gray-950 bg-gray-900 animate-slide-down">
                  {typeReport.combinacoesIneditas.length === 0 ? (
                    <span className="font-black uppercase tracking-widest text-emerald-400 text-xs">
                      Incrível! O tipo {selectedType} já possui todas as combinações de tipos possíveis.
                    </span>
                  ) : (
                    <div className="flex flex-wrap gap-3">
                      {typeReport.combinacoesIneditas.map(t => (
                        <div key={t} className="bg-gray-950 border-2 border-dashed border-gray-700 rounded-xl px-4 py-3 flex items-center gap-2">
                          <span className="font-black uppercase tracking-widest text-gray-500 line-through decoration-[#FF0055] decoration-2">
                            {selectedType} + {t}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

          </div>
        )}

        {/* ============================================================== */}
        {/* ABA 2: MÉDIAS (EM BREVE / MOCKUP) */}
        {/* ============================================================== */}
        {activeTab === "stats_average" && (
          <div className="bg-gray-800 border-4 border-gray-950 rounded-3xl p-10 shadow-neo text-center animate-fade-in flex flex-col items-center justify-center gap-4">
            <Swords size={48} className="text-yellow-400 opacity-50" />
            <h2 className="text-xl font-black uppercase text-white tracking-widest">Módulo de Status</h2>
            <p className="text-xs font-bold uppercase tracking-widest text-gray-500 max-w-md">
              Esta aba calculará a média de HP, Ataque, Defesa e Velocidade de cada tipagem.<br/><br/>
              (Basta garantir que as colunas de base stats estejam populadas na sua tabela de Pokémon no banco de dados para ativarmos este módulo!)
            </p>
          </div>
        )}

        {/* ============================================================== */}
        {/* ABA 3: COLEÇÃO (MOCKUP) */}
        {/* ============================================================== */}
        {activeTab === "collection" && (
          <div className="bg-gray-800 border-4 border-gray-950 rounded-3xl p-10 shadow-neo text-center animate-fade-in flex flex-col items-center justify-center gap-4">
            <BarChart2 size={48} className="text-[#FF0055] opacity-50" />
            <h2 className="text-xl font-black uppercase text-white tracking-widest">Progresso Pessoal</h2>
            <p className="text-xs font-bold uppercase tracking-widest text-gray-500 max-w-md">
              Aqui fica o relatório das suas caixas (Capturados vs Faltantes). <br />
              Em breve, as métricas da sua conta serão conectadas a esta aba.
            </p>
          </div>
        )}

      </main>
    </div>
  );
}