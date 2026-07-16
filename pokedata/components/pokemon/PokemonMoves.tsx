"use client";

import { useEffect, useState, useMemo } from "react";
import { supabase } from "../../lib/supabase";
import { Loader2, Swords, Activity, Sparkles } from "lucide-react";

interface GameInfo { id: number; api_name: string; title: string; console: string; generation: number; version_group: string; }

interface PokemonMovesProps { movesData: any[]; dbGames: GameInfo[]; accentColor: string; }

export default function PokemonMoves({ movesData, dbGames, accentColor }: PokemonMovesProps) {
  const [dbMoves, setDbMoves] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);

  const availableVersions = useMemo(() => {
    const versionMap = new Map<string, { name: string }>();
    
    movesData.forEach(m => {
      m.version_group_details.forEach((v: any) => {
        const gameExistsInDB = dbGames.find(g => g.version_group === v.version_group.name);
        if (gameExistsInDB) {
          if (!versionMap.has(v.version_group.name)) {
            versionMap.set(v.version_group.name, { name: v.version_group.name });
          }
        }
      });
    });

    return Array.from(versionMap.values()).sort((a, b) => {
      const gameA = dbGames.find(g => g.version_group === a.name);
      const gameB = dbGames.find(g => g.version_group === b.name);
      const genA = gameA?.generation || 0;
      const genB = gameB?.generation || 0;
      if (genB !== genA) return genB - genA;
      const idA = gameA?.id || 0;
      const idB = gameB?.id || 0;
      return idB - idA;
    });
  }, [movesData, dbGames]);

  const [selectedVersion, setSelectedVersion] = useState("");

  // NOVO: Lê do LocalStorage para manter o filtro ativo
  useEffect(() => { 
    if (availableVersions.length > 0) {
      const savedVersion = localStorage.getItem("pokedex_move_version");
      
      // Se tiver uma versão salva e ela ainda for válida para a nova forma, a mantém.
      if (savedVersion && availableVersions.some(v => v.name === savedVersion)) {
        setSelectedVersion(savedVersion);
      } else {
        // Fallback: Pega a mais recente se não tiver salvo ou se o jogo não servir pra essa forma
        setSelectedVersion(availableVersions[0].name); 
      }
    }
  }, [availableVersions]);

  // NOVO: Salva a preferência no LocalStorage ao trocar no dropdown
  const handleVersionChange = (val: string) => {
    setSelectedVersion(val);
    localStorage.setItem("pokedex_move_version", val);
  };

  useEffect(() => {
    const fetchMoveDetails = async () => {
      setLoading(true);
      try {
        const moveNames = movesData.map((m: any) => m.move.name);
        const { data } = await supabase.from("move").select(`*, type ( name, color, icon )`).in("name", moveNames);
        if (data) {
          const movesMap: Record<string, any> = {};
          data.forEach(m => { movesMap[m.name] = m; });
          setDbMoves(movesMap);
        }
      } catch (err) { console.error(err); } finally { setLoading(false); }
    };
    if (movesData.length > 0) fetchMoveDetails();
  }, [movesData]);

  const groupedMoves = useMemo(() => {
    const groups: Record<string, any[]> = { "level-up": [], "machine": [], "egg": [], "tutor": [] };
    movesData.forEach(m => {
      const detail = m.version_group_details.find((v: any) => v.version_group.name === selectedVersion);
      if (detail) {
        const method = detail.move_learn_method.name;
        const dbDetail = dbMoves[m.move.name];
        if (groups[method]) groups[method].push({
          name: m.move.name, level: detail.level_learned_at, power: dbDetail?.power ?? "--", accuracy: dbDetail?.accuracy ?? "--",
          pp: dbDetail?.pp ?? "--", damage_class: dbDetail?.damage_class ?? "status", type: dbDetail?.type ?? { name: "normal", color: "#9CA3AF" }
        });
      }
    });
    groups["level-up"].sort((a, b) => a.level - b.level);
    ["machine", "egg", "tutor"].forEach(method => groups[method].sort((a, b) => a.name.localeCompare(b.name)));
    return groups;
  }, [movesData, selectedVersion, dbMoves]);

  const renderMoveGrid = (moves: any[], showLevel = false) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {moves.map((m, idx) => (
        <div key={`${m.name}-${idx}`} className="rounded-xl p-3 flex flex-col justify-between border border-white/10 shadow-lg text-white" style={{ backgroundColor: `${m.type.color || "#4B5563"}cc` }}>
          <div className="flex justify-between items-start mb-2">
            <div className="flex items-center gap-2">
              {m.type.icon && <div className="w-5 h-5 bg-black/30 rounded-full flex items-center justify-center p-1"><img src={m.type.icon} alt={m.type.name} className="w-3.5 h-3.5 drop-shadow-md" /></div>}
              <span className="font-black text-[15px] capitalize tracking-tight drop-shadow-md">{m.name.replace("-", " ")}</span>
            </div>
            {showLevel && <span className="text-[11px] font-black bg-black/40 px-1.5 py-0.5 rounded shadow-inner">Lv. {m.level}</span>}
          </div>
          <div className="grid grid-cols-4 gap-1 bg-black/25 p-2 rounded-lg text-center font-bold items-center shadow-inner">
            <div><span className="text-white/60 text-[9px] uppercase block mb-0.5">Poder</span><span className="text-xs">{m.power}</span></div>
            <div><span className="text-white/60 text-[9px] uppercase block mb-0.5">Prec.</span><span className="text-xs">{m.accuracy === "--" ? "--" : `${m.accuracy}%`}</span></div>
            <div><span className="text-white/60 text-[9px] uppercase block mb-0.5">PP</span><span className="text-xs">{m.pp}</span></div>
            <div className="flex justify-center">
              <span className={`text-[9px] uppercase font-black tracking-wider px-1.5 py-0.5 rounded shadow ${m.damage_class === "physical" ? "bg-red-500 text-white" : m.damage_class === "special" ? "bg-blue-500 text-white" : "bg-gray-500 text-white"}`}>
                {m.damage_class === "physical" ? "Físico" : m.damage_class === "special" ? "Esp." : "Status"}
              </span>
            </div>
          </div>
        </div>
      ))}
      {moves.length === 0 && <span className="text-gray-500 text-sm italic col-span-full">Nenhum golpe aprendido.</span>}
    </div>
  );

  if (loading) return <div className="flex flex-col items-center justify-center py-20 gap-4"><Loader2 className="animate-spin text-blue-500 w-10 h-10" /></div>;

  return (
    <div className="animate-fade-in space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gray-900/50 p-4 rounded-xl border border-gray-700 shadow-md">
        <div><h3 className="text-lg font-bold">Histórico de Aprendizado</h3><p className="text-xs text-gray-400">Filtrando a biblioteca de golpes.</p></div>
        
        {availableVersions.length > 0 ? (
          <select 
            className="px-4 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white font-bold text-sm" 
            style={{ borderBottomColor: accentColor, borderBottomWidth: '3px' }} 
            value={selectedVersion} 
            onChange={(e) => handleVersionChange(e.target.value)}
          >
            {availableVersions.map(v => {
              const dbGame = dbGames.find(g => g.version_group === v.name);
              return <option key={v.name} value={v.name}>{dbGame!.title}</option>;
            })}
          </select>
        ) : (
          <span className="px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-gray-500 font-bold text-sm">Sem dados de golpes mapeados</span>
        )}

      </div>
      <div className="space-y-8">
        <div><h4 className="text-lg font-black mb-4 flex items-center gap-2 border-b border-gray-700 pb-2 text-gray-100"><Activity size={18} className="text-green-500" /> Level Up</h4>{renderMoveGrid(groupedMoves["level-up"], true)}</div>
        <div><h4 className="text-lg font-black mb-4 flex items-center gap-2 border-b border-gray-700 pb-2 text-gray-100"><Swords size={18} className="text-blue-500" /> TMs / HMs (Máquinas)</h4>{renderMoveGrid(groupedMoves["machine"])}</div>
        <div><h4 className="text-lg font-black mb-4 flex items-center gap-2 border-b border-gray-700 pb-2 text-gray-100"><Sparkles size={18} className="text-purple-500" /> Egg Moves (Cruzamento)</h4>{renderMoveGrid(groupedMoves["egg"])}</div>
      </div>
    </div>
  );
}