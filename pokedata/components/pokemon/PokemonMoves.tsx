"use client";

import { useEffect, useMemo, useState } from "react";

interface PokemonMovesProps {
  movesData: any[];
  accentColor: string;
}

export default function PokemonMoves({ movesData, accentColor }: PokemonMovesProps) {
  // 1. Extrair todas as versões disponíveis e ordená-par para achar a mais recente
  const availableVersions = useMemo(() => {
    const versionMap = new Map<string, { name: string, id: number }>();
    
    movesData.forEach(m => {
      m.version_group_details.forEach((v: any) => {
        const urlParts = v.version_group.url.split("/");
        const id = parseInt(urlParts[urlParts.length - 2]);
        if (!versionMap.has(v.version_group.name)) {
          versionMap.set(v.version_group.name, { name: v.version_group.name, id });
        }
      });
    });

    // Ordena pelo ID mais alto (Jogos mais recentes primeiro)
    return Array.from(versionMap.values()).sort((a, b) => b.id - a.id);
  }, [movesData]);

  const [selectedVersion, setSelectedVersion] = useState(availableVersions[0]?.name || "");
  useEffect(() => {
    if (availableVersions.length > 0) {
      setSelectedVersion(availableVersions[0].name);
    }
  }, [availableVersions]);
  
  // 2. Filtra os golpes com base na versão selecionada e agrupa pelo método de aprendizado
  const groupedMoves = useMemo(() => {
    const groups: Record<string, any[]> = {
      "level-up": [],
      "machine": [],
      "egg": [],
      "tutor": []
    };
    

    movesData.forEach(m => {
      const detailInVersion = m.version_group_details.find((v: any) => v.version_group.name === selectedVersion);
      if (detailInVersion) {
        const method = detailInVersion.move_learn_method.name;
        if (!groups[method]) groups[method] = [];
        
        groups[method].push({
          name: m.move.name,
          level: detailInVersion.level_learned_at,
          url: m.move.url
        });
      }
    });

    // Ordena os golpes de level-up do menor para o maior nível
    groups["level-up"].sort((a, b) => a.level - b.level);
    
    // Ordena alfabeticamente os outros
    ["machine", "egg", "tutor"].forEach(method => {
      if (groups[method]) groups[method].sort((a, b) => a.name.localeCompare(b.name));
    });

    return groups;
  }, [movesData, selectedVersion]);

  const renderMoveGrid = (moves: any[], showLevel = false) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
      {moves.map(m => (
        <div key={m.name} className="bg-gray-900 border border-gray-700 p-3 rounded-lg flex justify-between items-center">
          <span className="font-bold capitalize text-gray-200">{m.name.replace("-", " ")}</span>
          {showLevel && <span className="text-xs font-black bg-gray-800 px-2 py-1 rounded text-gray-400">Lv. {m.level}</span>}
        </div>
      ))}
      {moves.length === 0 && <span className="text-gray-500 text-sm italic col-span-full">Nenhum golpe aprendido por este método.</span>}
    </div>
  );

  return (
    <div className="animate-fade-in space-y-8">
      {/* Filtro de Geração/Jogo */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gray-900/50 p-4 rounded-xl border border-gray-700">
        <div>
          <h3 className="text-lg font-bold">Filtrar por Jogo</h3>
          <p className="text-xs text-gray-400">Golpes variam drasticamente entre as gerações.</p>
        </div>
        <select 
          className="px-4 py-2.5 bg-gray-800 border border-gray-600 rounded-lg text-white focus:outline-none capitalize font-bold"
          style={{ borderBottomColor: accentColor, borderBottomWidth: '2px' }}
          value={selectedVersion}
          onChange={(e) => setSelectedVersion(e.target.value)}
        >
          {availableVersions.map(v => (
            <option key={v.name} value={v.name}>{v.name.replace("-", " ")}</option>
          ))}
        </select>
      </div>

      <div className="space-y-8">
        <div>
          <h4 className="text-xl font-bold mb-4 flex items-center gap-2 border-b border-gray-700 pb-2">
            Por Nível (Level Up)
          </h4>
          {renderMoveGrid(groupedMoves["level-up"], true)}
        </div>

        <div>
          <h4 className="text-xl font-bold mb-4 flex items-center gap-2 border-b border-gray-700 pb-2">
            Por Máquina (TMs/HMs)
          </h4>
          {renderMoveGrid(groupedMoves["machine"])}
        </div>

        <div>
          <h4 className="text-xl font-bold mb-4 flex items-center gap-2 border-b border-gray-700 pb-2">
            Cruzamento (Egg Moves)
          </h4>
          {renderMoveGrid(groupedMoves["egg"])}
        </div>
      </div>
    </div>
  );
}