"use client";

import { useEffect, useState, useMemo } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Loader2, MapPin, AlertCircle, Gamepad2, Layers, Pickaxe } from "lucide-react";

interface GameInfo { id: number; api_name: string; title: string; console: string; generation: number; version_group: string; logo?: string; }

interface EncounterData {
  places: string[];
  isDlc: boolean;
  title: string;
  console: string;
  isWild: boolean;
  id: number;
}

export default function PokemonEncounters({ pokemonData, encountersUrl, dbGames, accentColor }: { pokemonData: any, encountersUrl: string, dbGames: GameInfo[], accentColor?: string }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const selectedGameParam = searchParams.get("game");
  
  const [encounters, setEncounters] = useState<Record<string, EncounterData>>({});
  const [loading, setLoading] = useState(true);
  const [evolvesFrom, setEvolvesFrom] = useState<string | null>(null);

  const [activeFilter, setActiveFilter] = useState<string>("all");

  useEffect(() => {
    if (selectedGameParam) setActiveFilter(selectedGameParam);
  }, [selectedGameParam]);

// ... (imports permanecem iguais)

// Substitua o useEffect original por esta versão robusta
useEffect(() => {
  const fetchEncounters = async () => {
    try {
      setLoading(true);
      const grouped: Record<string, EncounterData> = {};

      // 1. Busca os dados de Encontros da API
      const res = await fetch(encountersUrl);
      const data = await res.json();

      // 2. Parser Agressivo
      data.forEach((location: any) => {
        const placeName = location.location_area.name.replace(/-/g, " ");
        
        // Verifica todos os detalhes de versão, mesmo que pareçam incompletos
        location.version_details.forEach((v: any) => {
          const apiName = v.version.name;
          
          // Encontra o jogo no seu banco, ignorando diferenças de nome entre API e DB
          const dbGame = dbGames.find(g => 
            g.api_name === apiName || 
            g.version_group === apiName ||
            apiName.includes(g.api_name)
          );
          
          if (dbGame) {
            if (!grouped[dbGame.api_name]) {
              grouped[dbGame.api_name] = { 
                places: [], 
                isDlc: /disk|mask|dlc|expansion|armor|tundra/i.test(dbGame.title), 
                title: dbGame.title, 
                console: dbGame.console, 
                isWild: true, 
                id: dbGame.id 
              };
            }
            // Adiciona o local se ainda não estiver na lista
            if (!grouped[dbGame.api_name].places.includes(placeName)) {
              grouped[dbGame.api_name].places.push(placeName);
            }
          }
        });
      });

      // 3. Fallback: Se o jogo participa mas não tem locais no endpoint de encounters,
      // ele ainda deve aparecer como "Obtenção Alternativa"
      const allGameIndices = new Set([
        ...pokemonData.game_indices.map((g: any) => g.version.name),
        ...pokemonData.moves.flatMap((m: any) => m.version_group_details.map((vgd: any) => vgd.version_group.name))
      ]);

      dbGames.forEach(game => {
        if ((allGameIndices.has(game.api_name) || allGameIndices.has(game.version_group)) && !grouped[game.api_name]) {
           grouped[game.api_name] = { 
             places: [], 
             isDlc: /disk|mask|dlc|expansion|armor|tundra/i.test(game.title), 
             title: game.title, 
             console: game.console, 
             isWild: false, 
             id: game.id 
           };
        }
      });
      
      setEncounters(grouped);
    } catch (error) {
      console.error("Erro ao buscar encontros:", error);
    } finally {
      setLoading(false);
    }
  };
  
  fetchEncounters();
}, [encountersUrl, dbGames, pokemonData]);

  const handleClearFilter = () => {
    setActiveFilter("all");
    router.push(`?tab=encounters`, { scroll: false });
  };

  const entriesToDisplay = useMemo(() => {
    const entries = Object.values(encounters);
    if (activeFilter !== "all") {
      const filtered = Object.entries(encounters).find(([apiName]) => apiName === activeFilter);
      return filtered ? [filtered[1]] : [];
    }
    // ORDENAÇÃO: Do jogo mais novo (Maior ID no banco) para o mais antigo
    return entries.sort((a, b) => b.id - a.id);
  }, [encounters, activeFilter]);

  if (loading) return <div className="flex justify-center py-10"><Loader2 className="animate-spin text-blue-500 w-8 h-8" /></div>;
  
  if (Object.keys(encounters).length === 0) return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center bg-gray-800/30 rounded-2xl border border-gray-700/50 border-dashed">
      <AlertCircle className="w-12 h-12 text-gray-500 mb-4 opacity-50" />
      <h3 className="text-xl font-bold text-gray-300 mb-2">Sem Dados de Jogos</h3>
      <p className="text-gray-500 text-sm max-w-md">Este Pokémon ainda não foi indexado nas versões mapeadas da PokéAPI ou é exclusivo de eventos não catalogados.</p>
    </div>
  );

  return (
    <div className="animate-fade-in space-y-6">
      
      {Object.keys(encounters).length > 1 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gray-900/50 p-4 rounded-xl border border-gray-700 shadow-md">
          <div>
            <h3 className="text-lg font-bold flex items-center gap-2">
              <MapPin size={18} style={{ color: accentColor }} /> Base de Dados do Habitat
            </h3>
            <p className="text-xs text-gray-400">Presente em {Object.keys(encounters).length} versões registradas.</p>
          </div>
          
          <div className="flex gap-2">
            <select 
              className="px-4 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white font-bold text-sm w-full sm:w-auto" 
              style={{ borderBottomColor: accentColor, borderBottomWidth: '3px' }} 
              value={activeFilter} 
              onChange={(e) => {
                setActiveFilter(e.target.value);
                router.push(`?tab=encounters${e.target.value !== "all" ? `&game=${e.target.value}` : ''}`, { scroll: false });
              }}
            >
              <option value="all">Ver Todos os Jogos</option>
              {Object.entries(encounters).map(([apiName, info]) => (
                <option key={apiName} value={apiName}>
                  {info.isDlc ? "➕ " : ""}{info.title}
                </option>
              ))}
            </select>
            
            {activeFilter !== "all" && (
              <button onClick={handleClearFilter} className="px-3 py-2 bg-gray-800 hover:bg-gray-700 border border-gray-600 rounded-lg text-gray-400 hover:text-white transition-colors">
                Limpar
              </button>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {entriesToDisplay.map((info) => (
          <div key={info.title} className="bg-gray-800/40 border border-gray-700/50 p-5 rounded-2xl shadow-lg hover:border-gray-500 transition-colors group">
            <div className="flex justify-between items-start mb-4 border-b border-gray-700/50 pb-3">
              <div>
                <h4 className="font-black text-lg capitalize flex items-center gap-2" style={{ color: accentColor || "#3B82F6" }}>
                  <Gamepad2 size={18} /> {info.title}
                </h4>
                <span className="text-[10px] uppercase font-bold tracking-widest text-gray-500 mt-1 block">
                  {info.console}
                </span>
              </div>

              {info.isDlc && (
                <span className="bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 px-2 py-1 rounded text-[10px] font-black uppercase tracking-widest flex items-center gap-1 shadow-sm">
                  <Layers size={12} /> DLC
                </span>
              )}
            </div>
            
            {info.places.length > 0 ? (
              <ul className="space-y-2 max-h-60 overflow-y-auto custom-scrollbar pr-2">
                {info.places.map(p => (
                  <li key={p} className="text-sm font-medium text-gray-300 capitalize flex items-start gap-2 p-2 hover:bg-gray-700/30 rounded-lg transition-colors">
                    <MapPin size={14} className="text-gray-500 mt-0.5 shrink-0 group-hover:text-blue-400 transition-colors" /> 
                    {p}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-3 bg-gray-900/50 rounded-lg border border-gray-700/50 border-dashed text-sm text-gray-400">
                <p className="flex items-center gap-2 mb-1 font-bold text-gray-300"><Pickaxe size={14} className="text-yellow-500" /> Método de Obtenção Alternativo</p>
                <p className="pl-5 text-gray-500 text-xs leading-relaxed">
                  {evolvesFrom 
                    ? `Não capturável de forma selvagem nesta versão. Consiga um ${evolvesFrom.replace("-", " ")} e realize o método de evolução correspondente.` 
                    : "Pode ser obtido via Cruzamento (Ovo), revivendo Fósseis, Eventos Especiais ou Troca com NPCs."}
                </p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}