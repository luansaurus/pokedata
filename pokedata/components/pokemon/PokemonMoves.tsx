"use client";

import { useEffect, useState, useMemo } from "react";
import { supabase } from "../../lib/supabase";
import { Loader2, Swords, Activity, Sparkles, Lock } from "lucide-react";

interface GameInfo { id: number; api_name: string; title: string; console: string; generation: number; version_group: string; }

interface PokemonMovesProps { 
  pokemonData: any; 
  movesData: any[]; 
  dbGames: GameInfo[]; 
  accentColor: string;
  lockedGame?: string | null; // AQUI: Recebe o jogo bloqueado do Playthrough
}

// Mapa de Exibição Elegante para as Gerações/Grupos de Versão
const VG_DISPLAY: Record<string, string> = {
  "red-blue": "Red & Blue (Gen 1)",
  "yellow": "Yellow (Gen 1)",
  "gold-silver": "Gold & Silver (Gen 2)",
  "crystal": "Crystal (Gen 2)",
  "ruby-sapphire": "Ruby & Sapphire (Gen 3)",
  "emerald": "Emerald (Gen 3)",
  "firered-leafgreen": "FireRed & LeafGreen (Gen 3)",
  "diamond-pearl": "Diamond & Pearl (Gen 4)",
  "platinum": "Platinum (Gen 4)",
  "heartgold-soulsilver": "HeartGold & SoulSilver (Gen 4)",
  "black-white": "Black & White (Gen 5)",
  "black-2-white-2": "Black 2 & White 2 (Gen 5)",
  "x-y": "X & Y (Gen 6)",
  "omega-ruby-alpha-sapphire": "Omega Ruby & Alpha Sapphire (Gen 6)",
  "sun-moon": "Sun & Moon (Gen 7)",
  "ultra-sun-ultra-moon": "Ultra Sun & Ultra Moon (Gen 7)",
  "lets-go-pikachu-lets-go-eevee": "Let's Go Pikachu & Eevee (Gen 7)",
  "sword-shield": "Sword & Shield (Gen 8)",
  "brilliant-diamond-shining-pearl": "Brilliant Diamond & Shining Pearl (Gen 8)",
  "legends-arceus": "Legends: Arceus (Gen 8)",
  "scarlet-violet": "Scarlet & Violet (Gen 9)",
  "legends-za": "Legends: Z-A (Gen 9)"
};

export default function PokemonMoves({ movesData, dbGames, accentColor, pokemonData, lockedGame }: PokemonMovesProps) {
  const [dbMoves, setDbMoves] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [selectedVersion, setSelectedVersion] = useState("");

  // NOVO: Descobre qual é o "version_group" associado ao jogo travado
  const lockedVersionGroup = useMemo(() => {
    if (!lockedGame || !dbGames) return null;
    const game = dbGames.find(g => g.api_name === lockedGame);
    return game ? game.version_group : null;
  }, [lockedGame, dbGames]);
  
  // 1. EXTRAI TODAS AS VERSÕES DIRETAMENTE DOS GOLPES
  const availableVersions = useMemo(() => {
    if (!movesData || dbGames.length === 0) return [];

    const versionGroups = new Set<string>();
    
    movesData.forEach((m: any) => {
      m.version_group_details.forEach((vgd: any) => {
        let vgName = vgd.version_group.name;
        if (vgName === "champions") vgName = "legends-za";
        versionGroups.add(vgName);
      });
    });

    const validVersionsMap = new Map<string, any>();
    
    dbGames.forEach(game => {
      if (versionGroups.has(game.version_group)) {
        if (!validVersionsMap.has(game.version_group)) {
          validVersionsMap.set(game.version_group, {
            id: game.version_group,
            generation: game.generation,
            orderId: game.id
          });
        }
      }
    });

    return Array.from(validVersionsMap.values()).sort((a, b) => {
      if (b.generation !== a.generation) return b.generation - a.generation;
      return b.orderId - a.orderId;
    });
  }, [movesData, dbGames]);

  // NOVO: Lógica de inicialização considerando o travamento
  useEffect(() => { 
    if (availableVersions.length > 0) {
      if (lockedVersionGroup && availableVersions.some(v => v.id === lockedVersionGroup)) {
        // Se vier bloqueado e o Pokémon existir naquela versão, trava nela!
        setSelectedVersion(lockedVersionGroup);
      } else {
        const savedVersion = localStorage.getItem("pokedex_move_version");
        if (savedVersion && availableVersions.some(v => v.id === savedVersion)) {
          setSelectedVersion(savedVersion);
        } else {
          setSelectedVersion(availableVersions[0].id); 
        }
      }
    }
  }, [availableVersions, lockedVersionGroup]);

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

  // 2. LÓGICA DE FALLBACK
  const groupedMoves = useMemo(() => {
    const groups: Record<string, any[]> = { "level-up": [], "machine": [], "egg": [], "tutor": [] };
    
    let targetVersion = selectedVersion;
    if (targetVersion === "legends-za") targetVersion = "champions"; 

    movesData.forEach(m => {
      let detail = m.version_group_details.find((v: any) => v.version_group.name === targetVersion);
      
      if (!detail) {
        detail = m.version_group_details.find((v: any) => v.version_group.name === "scarlet-violet");
      }

      if (!detail && m.version_group_details.length > 0) {
        detail = m.version_group_details[m.version_group_details.length - 1];
      }

      if (detail) {
        const method = detail.move_learn_method.name;
        const dbDetail = dbMoves[m.move.name];
        
        if (!groups[method]) groups[method] = [];

        groups[method].push({
          name: m.move.name, 
          level: detail.level_learned_at, 
          power: dbDetail?.power ?? "--", 
          accuracy: dbDetail?.accuracy ?? "--",
          pp: dbDetail?.pp ?? "--", 
          damage_class: dbDetail?.damage_class ?? "status", 
          type: dbDetail?.type ?? { name: "normal", color: "#9CA3AF" },
          effect_short: dbDetail?.effect_short || dbDetail?.effect_full || "Sem descrição disponível."
        });
      }
    });

    if (groups["level-up"]) groups["level-up"].sort((a, b) => a.level - b.level);
    ["machine", "egg", "tutor"].forEach(method => {
      if (groups[method]) groups[method].sort((a, b) => a.name.localeCompare(b.name));
    });
    
    return groups;
  }, [movesData, selectedVersion, dbMoves]);

  const renderMoveGrid = (moves: any[], showLevel = false) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {moves.map((m, idx) => (
        <div key={`${m.name}-${idx}`} className="rounded-2xl p-4 flex flex-col justify-between border-4 border-gray-950 shadow-neo text-white relative transition-transform hover:-translate-y-1" style={{ backgroundColor: m.type.color || "#4B5563" }}>
          
          <div className="flex justify-between items-start mb-3">
            <div className="flex items-center gap-2">
              {m.type.icon && (
                <div className="w-6 h-6 bg-gray-950/40 rounded-full border-2 border-gray-950 shadow-inner flex items-center justify-center p-1 shrink-0">
                  <img referrerPolicy="no-referrer"src={m.type.icon} alt={m.type.name} className="w-4 h-4 drop-shadow-md" />
                </div>
              )}
              <span className="font-black text-sm uppercase tracking-wider drop-shadow-md leading-tight">
                {m.name.replace(/-/g, " ")}
              </span>
            </div>
            {showLevel && (
              <span className="text-[10px] font-pixel text-white bg-gray-950/40 border-2 border-gray-950 px-2 py-1 rounded-xl shadow-inner whitespace-nowrap">
                Lv. {String(m.level).padStart(2, '0')}
              </span>
            )}
          </div>

          <div className="mb-4">
            <p className="text-xs font-bold text-white/90 leading-relaxed line-clamp-3 bg-gray-950/20 p-2 rounded-lg border border-gray-950/30">
              {m.effect_short}
            </p>
          </div>

          <div className="grid grid-cols-4 gap-1.5 bg-gray-950/40 border-2 border-gray-950 p-2.5 rounded-xl text-center items-center shadow-inner mt-auto relative z-10">
            <div className="flex flex-col items-center">
              <span className="text-white/70 text-[8px] font-black uppercase mb-1">Poder</span>
              <span className="font-pixel text-[10px] text-white drop-shadow">{m.power}</span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-white/70 text-[8px] font-black uppercase mb-1">Prec.</span>
              <span className="font-pixel text-[10px] text-white drop-shadow">{m.accuracy === "--" ? "--" : `${m.accuracy}%`}</span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-white/70 text-[8px] font-black uppercase mb-1">PP</span>
              <span className="font-pixel text-[10px] text-white drop-shadow">{m.pp}</span>
            </div>
            <div className="flex justify-center">
              <span className={`text-[8px] uppercase font-black tracking-wider px-2 py-1 rounded-lg border-2 border-gray-950 shadow-neo ${m.damage_class === "physical" ? "bg-red-500 text-white" : m.damage_class === "special" ? "bg-[#00E5FF] text-gray-950" : "bg-gray-400 text-gray-950"}`}>
                {m.damage_class === "physical" ? "FÍS" : m.damage_class === "special" ? "ESP" : "STA"}
              </span>
            </div>
          </div>

        </div>
      ))}
      {moves.length === 0 && (
        <div className="col-span-full text-center py-6 text-gray-800 bg-white/30 border-4 border-gray-950 border-dashed rounded-2xl font-black uppercase text-sm">
          Nenhum golpe aprendido por este método.
        </div>
      )}
    </div>
  );

  if (loading) return <div className="flex flex-col items-center justify-center py-20 gap-4"><Loader2 className="animate-spin text-poke-red w-12 h-12" /></div>;

  return (
    <div className="animate-fade-in space-y-8">
      
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gray-800 p-5 rounded-2xl border-4 border-gray-950 shadow-neo">
        <div>
          <h3 className="text-lg font-black uppercase tracking-widest text-white drop-shadow-sm flex items-center gap-2">
            Biblioteca de Golpes
          </h3>
          <p className="text-xs text-gray-400 font-bold flex items-center gap-1.5 mt-1">
            {lockedVersionGroup ? (
              <><Lock size={12} className="text-[#00E5FF]" /> Filtrado para o seu Playthrough atual.</>
            ) : (
              "Baseado na geração/jogo selecionado."
            )}
          </p>
        </div>
        
        {availableVersions.length > 0 ? (
          <select 
            disabled={!!lockedVersionGroup} // NOVO: Desabilita a caixa se vier travado
            className={`px-4 py-3 bg-gray-950 border-2 border-gray-700 transition-colors rounded-xl text-white font-black uppercase text-[10px] tracking-wider shadow-inner outline-none appearance-none ${!!lockedVersionGroup ? 'opacity-70 cursor-not-allowed' : 'hover:border-gray-500 cursor-pointer'}`} 
            style={{ borderBottomColor: accentColor, borderBottomWidth: '4px' }} 
            value={selectedVersion} 
            onChange={(e) => handleVersionChange(e.target.value)}
          >
            {availableVersions.map(v => (
              <option key={v.id} value={v.id}>{VG_DISPLAY[v.id] || v.id.replace(/-/g, " ")}</option>
            ))}
          </select>
        ) : (
          <span className="px-4 py-2 bg-gray-900 border-2 border-gray-950 rounded-xl text-gray-600 font-black text-[10px] uppercase">Sem Dados</span>
        )}
      </div>

      <div className="space-y-10">
        {groupedMoves["level-up"] && groupedMoves["level-up"].length > 0 && (
          <div>
            <h4 className="text-sm md:text-base font-black uppercase tracking-widest mb-4 flex items-center gap-2 border-b-4 border-gray-950/20 pb-2 text-gray-900">
              <Activity size={20} className="text-gray-900" /> Level Up
            </h4>
            {renderMoveGrid(groupedMoves["level-up"], true)}
          </div>
        )}
        
        {groupedMoves["machine"] && groupedMoves["machine"].length > 0 && (
          <div>
            <h4 className="text-sm md:text-base font-black uppercase tracking-widest mb-4 flex items-center gap-2 border-b-4 border-gray-950/20 pb-2 text-gray-900">
              <Swords size={20} className="text-gray-900" /> TMs / HMs (Máquinas)
            </h4>
            {renderMoveGrid(groupedMoves["machine"])}
          </div>
        )}

        {groupedMoves["egg"] && groupedMoves["egg"].length > 0 && (
          <div>
            <h4 className="text-sm md:text-base font-black uppercase tracking-widest mb-4 flex items-center gap-2 border-b-4 border-gray-950/20 pb-2 text-gray-900">
              <Sparkles size={20} className="text-gray-900" /> Egg Moves
            </h4>
            {renderMoveGrid(groupedMoves["egg"])}
          </div>
        )}

        {groupedMoves["tutor"] && groupedMoves["tutor"].length > 0 && (
          <div>
            <h4 className="text-sm md:text-base font-black uppercase tracking-widest mb-4 flex items-center gap-2 border-b-4 border-gray-950/20 pb-2 text-gray-900">
              <Swords size={20} className="text-gray-900" /> Tutor de Golpes
            </h4>
            {renderMoveGrid(groupedMoves["tutor"])}
          </div>
        )}
      </div>
    </div>
  );
}