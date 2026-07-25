import { supabase } from "./supabase";

export interface ScoredMove {
  id: number; name: string; effect_short: string | null; effect_full?: string | null;
  level: number; power: number | string; accuracy: number | string; pp: number | string;
  damage_class: string; type: { name: string; color?: string; icon?: string };
}

export async function fetchValidMovesForPokemon(pokemonName: string, selectedFormat: string): Promise<Record<string, ScoredMove[]>> {
  const { data: gameData } = await supabase.from("games").select("version_group").eq("api_name", selectedFormat).maybeSingle();

  let targetVersion = gameData?.version_group;
  const isChampionsFormat = targetVersion === "champions";

  const cleanName = pokemonName.toLowerCase().replace(/ /g, "-");
  const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${cleanName}`);
  if (!res.ok) throw new Error("API Falhou");
  const pokeJson = await res.json();

  const validMovesMap = new Map();
  pokeJson.moves.forEach((m: any) => {
    let detail = m.version_group_details.find((v: any) => v.version_group.name === targetVersion);
    if (!detail && !isChampionsFormat) {
      detail = m.version_group_details.find((v: any) => v.version_group.name === "scarlet-violet");
      if (!detail && m.version_group_details.length > 0) detail = m.version_group_details[m.version_group_details.length - 1];
    }
    if (detail) {
      validMovesMap.set(m.move.name, { method: detail.move_learn_method.name, level: detail.level_learned_at });
    }
  });

  const { data: allDbMoves, error: dbError } = await supabase.from("move").select(`*, type ( name, color, icon )`);
  if (dbError || !allDbMoves) throw new Error("DB falhou");

  const groups: Record<string, ScoredMove[]> = {};
  allDbMoves.forEach((dbMove: any) => {
    const apiName = dbMove.name.toLowerCase().replace(/ /g, "-");
    const learnInfo = validMovesMap.get(apiName);
    if (learnInfo) {
      const method = learnInfo.method;
      if (!groups[method]) groups[method] = [];
      groups[method].push({
        id: dbMove.id, name: dbMove.name, effect_short: dbMove.effect_short, effect_full: dbMove.effect_full,
        level: learnInfo.level, power: dbMove.power ?? "--", accuracy: dbMove.accuracy ?? "--",
        pp: dbMove.pp ?? "--", damage_class: dbMove.damage_class ?? "status",
        type: dbMove.type ?? { name: "normal", color: "#9CA3AF" }
      });
    }
  });

  return groups;
}

// Escolhe um moveset razoável: prioriza STAB, poder x precisão, e diversidade de tipo (cobertura)
export function pickBestMoveset(groupedMoves: Record<string, ScoredMove[]>, pokemonTypes: string[]): ScoredMove[] {
  const allMoves: ScoredMove[] = Object.values(groupedMoves).flat();

  const seen = new Set<string>();
  const uniqueMoves = allMoves.filter((m) => {
    if (seen.has(m.name)) return false;
    seen.add(m.name);
    return true;
  });

  const normalizedTypes = pokemonTypes.map((t) => t.toLowerCase());

  const scored = uniqueMoves.map((m) => {
    const isDamaging = m.damage_class !== "status" && typeof m.power === "number" && m.power > 0;
    const power = typeof m.power === "number" ? m.power : 0;
    const accuracy = typeof m.accuracy === "number" ? m.accuracy : 100;
    const isStab = normalizedTypes.includes(m.type.name.toLowerCase());

    let score = isDamaging ? power * (accuracy / 100) : 35; // status recebe score base baixo
    if (isStab) score *= 1.5;

    return { move: m, score, isDamaging };
  });

  scored.sort((a, b) => b.score - a.score);

  const picked: typeof scored = [];
  const usedTypes = new Set<string>();

  for (const candidate of scored) {
    if (picked.length >= 4) break;
    const type = candidate.move.type.name.toLowerCase();
    if (usedTypes.has(type) && candidate.isDamaging) continue; // evita duplicar tipo quando dá
    picked.push(candidate);
    if (candidate.isDamaging) usedTypes.add(type);
  }

  if (picked.length < 4) {
    for (const candidate of scored) {
      if (picked.length >= 4) break;
      if (picked.includes(candidate)) continue;
      picked.push(candidate);
    }
  }

  return picked.slice(0, 4).map((p) => p.move);
}