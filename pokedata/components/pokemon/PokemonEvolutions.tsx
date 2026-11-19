"use client";

import { useEffect, useState } from "react";
import { Loader2, ArrowRight } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { pokeFetch } from "../../lib/pokeapi";

interface PokemonEvolutionsProps {
  speciesUrl: string;
  activePokemon: string;
  accentColor: string;
  onChangePokemon: (name: string) => void;
  compactMode?: boolean;
}

const ITEM_SPRITE_URL_BASE = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/";
const MEGA_ICON_URL = "https://archives.bulbagarden.net/media/upload/c/cd/Mega_Evolution_key_stone_icon.png";
const GMAX_ICON_URL = "https://images-wixmp-ed30a86b8c4ca887773594c2.wixmp.com/f/e8ddc4da-23dd-4502-b65b-378c9cfe5efa/dffv4gc-26ecc0c6-34dd-49ec-a93a-7360dd5a95fc.png/v1/fill/w_1280,h_1280/gigantamax_icon_by_jormxdos_dffv4gc-fullview.png?token=eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1cm46YXBwOjdlMGQxODg5ODIyNjQzNzNhNWYwZDQxNWVhMGQyNmUwIiwiaXNzIjoidXJuOmFwcDo3ZTBkMTg4OTgyMjY0MzczYTVmMGQ0MTVlYTBkMjZlMCIsIm9iaiI6W1t7ImhlaWdodCI6Ijw9MTI4MCIsInBhdGgiOiIvZi9lOGRkYzRkYS0yM2RkLTQ1MDItYjY1Yi0zNzhjOWNmZTVlZmEvZGZmdjRnYy0yNmVjYzBjNi0zNGRkLTQ5ZWMtYTkzYS03MzYwZGQ1YTk1ZmMucG5nIiwid2lkdGgiOiI8PTEyODAifV1dLCJhdWQiOlsidXJuOnNlcnZpY2U6aW1hZ2Uub3BlcmF0aW9ucyJdfQ.upz_uLqCRF7S-DJzDuL5PH6jled4GkiHebFWE0-fMSM";

interface MethodInfo {
  trigger: string;
  text: string;
  itemApiName?: string;
  alternatives?: MethodInfo[];
}

// Assinatura "essencial" da condição, ignorando qual palavra específica a API usa
// pra vínculo (amizade/afeto/beleza) — evita mostrar duas vezes a mesma exigência
// só porque a API registrou como min_happiness numa geração e min_affection noutra.
function conditionSignature(detail: any): string {
  const keys: string[] = [];
  if (detail.min_level) keys.push(`level:${detail.min_level}`);
  if (detail.min_happiness || detail.min_affection || detail.min_beauty) keys.push("bond-high");
  if (detail.known_move) keys.push(`move:${detail.known_move.name}`);
  if (detail.known_move_type) keys.push(`movetype:${detail.known_move_type.name}`);
  if (detail.location) keys.push(`loc:${detail.location.name}`);
  if (detail.held_item) keys.push(`held:${detail.held_item.name}`);
  if (detail.item) keys.push(`item:${detail.item.name}`);
  if (detail.time_of_day) keys.push(`time:${detail.time_of_day}`);
  if (detail.trigger?.name) keys.push(`trig:${detail.trigger.name}`);
  if (detail.gender) keys.push(`gender:${detail.gender}`);
  return keys.sort().join("|");
}

function describeEvolutionDetail(detail: any): MethodInfo | null {
  const trigger = detail.trigger?.name;

  if (trigger === "use-item" && detail.item) {
    return { trigger: "item", text: detail.item.name.replace(/-/g, " "), itemApiName: detail.item.name };
  }
  if (trigger === "trade") {
    return detail.held_item
      ? { trigger: "trade-item", text: `Troca: ${detail.held_item.name.replace(/-/g, " ")}`, itemApiName: detail.held_item.name }
      : { trigger: "trade", text: "Troca" };
  }
  if (trigger === "level-up") {
    const parts: string[] = [];
    if (detail.min_level) parts.push(`Nível ${detail.min_level}`);
    if (detail.min_happiness) parts.push("Amizade alta");
    if (detail.min_affection) parts.push("Afeto alto");
    if (detail.min_beauty) parts.push("Beleza alta");
    if (detail.known_move) parts.push(`Sabe: ${detail.known_move.name.replace(/-/g, " ")}`);
    if (detail.known_move_type) parts.push(`Sabe golpe tipo ${detail.known_move_type.name}`);
    if (detail.location) parts.push(`Em: ${detail.location.name.replace(/-/g, " ")}`);
    if (detail.held_item) parts.push(`Com: ${detail.held_item.name.replace(/-/g, " ")}`);
    if (detail.time_of_day === "day") parts.push("De dia");
    if (detail.time_of_day === "night") parts.push("De noite");
    if (detail.needs_overworld_rain) parts.push("Chovendo");
    if (detail.turn_upside_down) parts.push("Console de cabeça pra baixo");
    if (detail.relative_physical_stats === 1) parts.push("Atk > Def");
    if (detail.relative_physical_stats === -1) parts.push("Def > Atk");
    if (detail.relative_physical_stats === 0) parts.push("Atk = Def");
    if (detail.party_type) parts.push(`Com ${detail.party_type.name} no time`);
    if (detail.party_species) parts.push(`Com ${detail.party_species.name} no time`);
    if (detail.gender === 1) parts.push("Fêmea");
    if (detail.gender === 2) parts.push("Macho");
    if (parts.length === 0) parts.push("Level Up");
    return { trigger: "level", text: parts.join(" · ") };
  }
  if (trigger === "shed") return { trigger: "special", text: "Nível 20, espaço na Box e uma Poké Ball" };
  if (trigger === "spin") return { trigger: "special", text: "Girar com o item segurado" };
  if (trigger === "tower-of-darkness") return { trigger: "special", text: "Torre da Escuridão (Legends: Arceus)" };
  if (trigger === "tower-of-waters") return { trigger: "special", text: "Torre das Águas (Legends: Arceus)" };
  if (trigger === "three-critical-hits") return { trigger: "special", text: "3 acertos críticos em uma batalha" };
  if (trigger === "take-damage") {
    const loc = detail.location ? ` em ${detail.location.name.replace(/-/g, " ")}` : "";
    return { trigger: "special", text: `Sofrer dano acumulado${loc} e sobreviver` };
  }
  if (trigger === "agile-style-move" || trigger === "strong-style-move") {
    return { trigger: "special", text: "Usar golpe em estilo específico 20 vezes (Legends: Arceus)" };
  }
  if (trigger === "recoil-damage") return { trigger: "special", text: "Sofrer dano de recuo repetidamente" };
  if (trigger === "other") return { trigger: "special", text: "Condição especial (ver guia do jogo)" };
  return null;
}

function extractRegion(formName: string | null): string | null {
  if (!formName) return null;
  if (/alola/i.test(formName)) return "alola";
  if (/galar/i.test(formName)) return "galar";
  if (/hisui/i.test(formName)) return "hisui";
  if (/paldea/i.test(formName)) return "paldea";
  return null;
}

function fanAngle(index: number, total: number): number {
  if (total <= 1) return 0;
  const spread = Math.min(15 * (total - 1), 45);
  const step = spread / (total - 1);
  return -spread / 2 + step * index;
}

export default function PokemonEvolutions({ speciesUrl, activePokemon, accentColor, onChangePokemon, compactMode = false }: PokemonEvolutionsProps) {
  const [roots, setRoots] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const fetchEvoChain = async () => {
      try {
        setLoading(true);
        setFailed(false);

        const speciesData = await pokeFetch(speciesUrl);
        const chainData = await pokeFetch(speciesData.evolution_chain.url);

        // guardamos a lista de condições BRUTAS (dedup por assinatura), não mais um único
        // "método principal + alternativas" pré-mesclado — a divisão por variante acontece depois
        const speciesMap = new Map<number, { name: string; parentSpeciesId: number | null; rawDetails: any[] }>();

        const extractEvolutions = (node: any, parentDetails: any[] | null = null, parentSpeciesId: number | null = null) => {
          const id = parseInt(node.species.url.split("/").filter(Boolean).pop());

          const seenSignatures = new Set<string>();
          const uniqueDetails: any[] = [];
          (parentDetails || []).forEach((d: any) => {
            const sig = conditionSignature(d);
            if (!seenSignatures.has(sig)) {
              seenSignatures.add(sig);
              uniqueDetails.push(d);
            }
          });

          speciesMap.set(id, { name: node.species.name, parentSpeciesId, rawDetails: uniqueDetails });
          if (node.evolves_to && node.evolves_to.length > 0) {
            node.evolves_to.forEach((next: any) => extractEvolutions(next, next.evolution_details, id));
          }
        };
        extractEvolutions(chainData.chain);

        const speciesIds = Array.from(speciesMap.keys());

        const { data: dbPokes } = await supabase.from("pokemon")
          .select("id, name, sprite_default, is_default, form_name, base_species_id")
          .or(`id.in.(${speciesIds.join(",")}),base_species_id.in.(${speciesIds.join(",")})`);

        if (!dbPokes) { setLoading(false); return; }

        const dbPokeIds = dbPokes.map((p: any) => p.id);
        const { data: overrides } = await supabase
          .from("evolution_overrides")
          .select("*")
          .in("from_pokemon_id", dbPokeIds)
          .in("to_species_id", speciesIds);

        const blockedSet = new Set<string>();
        const textOverrideMap = new Map<string, MethodInfo>();
        overrides?.forEach((o: any) => {
          const key = `${o.from_pokemon_id}-${o.to_species_id}`;
          if (o.is_blocked) {
            blockedSet.add(key);
          } else if (o.primary_text) {
            textOverrideMap.set(key, {
              trigger: o.primary_trigger || "special",
              text: o.primary_text,
              itemApiName: o.primary_item_api_name || undefined,
              alternatives: (o.alternative_texts || []).map((t: string) => ({ trigger: "special", text: t })),
            });
          }
        });

        const altFormsByParent = new Map<number, any[]>();
        dbPokes.forEach((p: any) => {
          if (!p.is_default && p.form_name && /mega|gmax|gigantamax/i.test(p.form_name)) {
            const parentId = p.base_species_id;
            if (!altFormsByParent.has(parentId)) altFormsByParent.set(parentId, []);
            altFormsByParent.get(parentId)!.push(p);
          }
        });

        const validForms = dbPokes.filter((p: any) => {
          if (p.is_default) return true;
          if (/mega|gmax|gigantamax/i.test(p.form_name)) return false;
          const invalidCosmetics = /cap|cosplay|starter|totem|star|belle|phd|libre|spiky|partner|resolute|pirouette/i;
          if (invalidCosmetics.test(p.form_name)) return false;
          return /alola|galar|hisui|paldea/i.test(p.form_name);
        });

        const formsBySpecies = new Map<number, any[]>();
        validForms.forEach((p: any) => {
          const baseId = Number(p.base_species_id || p.id);
          const enriched = { ...p, baseId, altForms: altFormsByParent.get(p.id) || [], children: [] as any[], evoMethodDetails: null as MethodInfo | null };
          if (!formsBySpecies.has(baseId)) formsBySpecies.set(baseId, []);
          formsBySpecies.get(baseId)!.push(enriched);
        });

        const childSpeciesMap = new Map<number, number[]>();
        speciesMap.forEach((info, id) => {
          if (info.parentSpeciesId != null) {
            if (!childSpeciesMap.has(info.parentSpeciesId)) childSpeciesMap.set(info.parentSpeciesId, []);
            childSpeciesMap.get(info.parentSpeciesId)!.push(id);
          }
        });

const resolveChildrenFor = (poke: any) => {
  const childSpeciesIds = childSpeciesMap.get(poke.baseId) || [];
  const children: any[] = [];
  const parentRegion = extractRegion(poke.is_default ? null : poke.form_name);

  // Se a ESPÉCIE do pai tem mais de uma variante (ex: Zigzagoon normal + Galar),
  // cada variante deve seguir só pro filho da mesma "linhagem" regional.
  // Se a espécie do pai é única (ex: Pikachu não tem forma regional própria),
  // a ramificação é livre — todas as formas do filho são candidatas (Pikachu -> Raichu/Raichu-Alola).
  const parentSpeciesFormsCount = (formsBySpecies.get(poke.baseId) || []).length;

  childSpeciesIds.forEach((childSpeciesId) => {
    const childForms = formsBySpecies.get(childSpeciesId) || [];
    const childInfo = speciesMap.get(childSpeciesId);
    const rawDetails = childInfo?.rawDetails || [];
    const described = rawDetails.map((d) => ({ raw: d, method: describeEvolutionDetail(d) })).filter((x) => x.method) as { raw: any; method: MethodInfo }[];

    let candidateForms: any[];
    if (parentSpeciesFormsCount > 1) {
      const regionMatches = childForms.filter((c) => extractRegion(c.is_default ? null : c.form_name) === parentRegion);
      candidateForms = regionMatches.length > 0 ? regionMatches : childForms.filter((c) => c.is_default);
    } else {
      candidateForms = childForms;
    }

    candidateForms.forEach((childPoke) => {
      const edgeKey = `${poke.id}-${childSpeciesId}`;
      if (blockedSet.has(edgeKey)) return;

      const override = textOverrideMap.get(edgeKey);
      if (override) {
        childPoke.evoMethodDetails = override;
      } else if (described.length > 0) {
        if (candidateForms.length > 1 && described.length > 1) {
          const childVariantRegion = extractRegion(childPoke.is_default ? null : childPoke.form_name);
          const nightEntry = described.find((d) => d.raw.time_of_day === "night");
          const nonNightEntries = described.filter((d) => d.raw.time_of_day !== "night");

          if (childVariantRegion === "alola" && nightEntry) {
            childPoke.evoMethodDetails = { ...nightEntry.method, alternatives: [] };
          } else {
            const primary = nonNightEntries[0] || described[0];
            childPoke.evoMethodDetails = { ...primary.method, alternatives: nonNightEntries.slice(1).map((d) => d.method) };
          }
        } else {
          childPoke.evoMethodDetails = { ...described[0].method, alternatives: described.slice(1).map((d) => d.method) };
        }
      }

      children.push(childPoke);
    });
  });
  return children;
};

        formsBySpecies.forEach((list) => {
          list.forEach((poke) => {
            poke.children = resolveChildrenFor(poke);
          });
        });

        const rootSpeciesIds = Array.from(speciesMap.entries())
          .filter(([, info]) => info.parentSpeciesId == null)
          .map(([id]) => id);

        const rootPokes = rootSpeciesIds.flatMap((id) => formsBySpecies.get(id) || []);
        setRoots(rootPokes);
      } catch (e) {
        console.error(e);
        setFailed(true);
      } finally {
        setLoading(false);
      }
    };
    fetchEvoChain();
  }, [speciesUrl, reloadKey]);

  if (loading) return <div className="flex justify-center py-10"><Loader2 className="animate-spin text-poke-red w-10 h-10" /></div>;

  if (failed) {
    return (
      <div className="flex flex-col items-center gap-3 py-10 text-center">
        <p className="text-sm font-black uppercase tracking-wider text-gray-600">Não foi possível carregar a cadeia evolutiva.</p>
        <button onClick={() => setReloadKey((k) => k + 1)} className="btn-neo bg-gray-900 text-white px-5 py-2 rounded-xl text-xs">Tentar novamente</button>
      </div>
    );
  }

  return (
    <div className={`flex flex-col items-center gap-8 py-6 animate-fade-in overflow-x-auto custom-scrollbar ${compactMode ? 'scale-90 origin-top' : ''}`}>
      {roots.map((root) => (
        <EvoNode
          key={root.name}
          poke={root}
          depth={0}
          activePokemon={activePokemon}
          accentColor={accentColor}
          onChangePokemon={onChangePokemon}
        />
      ))}
    </div>
  );
}

function EvoNode({ poke, depth, activePokemon, accentColor, onChangePokemon }: any) {
  const isActive = poke.name === activePokemon;

  let regionBadgeIcon = null;
  let regionLabel = "";

  if (!poke.is_default && poke.form_name) {
    if (/alola/i.test(poke.form_name)) { regionLabel = "Alolan Form"; regionBadgeIcon = "https://archives.bulbagarden.net/media/upload/0/04/Black_clover_HOME.png"; }
    else if (/galar/i.test(poke.form_name)) { regionLabel = "Galarian Form"; regionBadgeIcon = "https://archives.bulbagarden.net/media/upload/6/6e/Galar_symbol_HOME.png"; }
    else if (/hisui/i.test(poke.form_name)) { regionLabel = "Hisuian Form"; regionBadgeIcon = "https://archives.bulbagarden.net/media/upload/6/6e/Arceus_mark_HOME.png"; }
    else if (/paldea/i.test(poke.form_name)) { regionLabel = "Paldean Form"; regionBadgeIcon = "https://archives.bulbagarden.net/media/upload/f/fe/Paldea_icon_HOME.png"; }
  }

  const hasMethod = poke.evoMethodDetails;
  const children = poke.children || [];

  return (
    <div className="flex flex-row items-center gap-2">
      <div className="flex flex-col items-center gap-2 shrink-0">

        <div className="min-h-[3rem] w-full flex flex-col items-center justify-center mb-1">
          {hasMethod ? (
            <>
              <span className="text-[9px] font-pixel bg-gray-950 text-white px-2 py-1.5 rounded-lg border-2 border-gray-700 shadow-inner text-center w-[130px] min-h-[40px] flex justify-center items-center gap-1.5 leading-[1.1]">
                {poke.evoMethodDetails.itemApiName && (
                  <div className="w-6 h-6 shrink-0 flex items-center justify-center bg-gray-800 rounded-full border border-gray-700 shadow-inner p-0.5">
                    <img
                      src={`${ITEM_SPRITE_URL_BASE}${poke.evoMethodDetails.itemApiName}.png`}
                      alt={poke.evoMethodDetails.text}
                      className="w-5 h-5 object-contain rendering-pixelated"
                    />
                  </div>
                )}
                <span className="capitalize break-words">{poke.evoMethodDetails.text}</span>
              </span>
              {poke.evoMethodDetails.alternatives?.length > 0 && (
                <span className="text-[8px] text-gray-400 font-bold mt-1 text-center w-[130px] capitalize">
                  Ou: {poke.evoMethodDetails.alternatives.map((a: MethodInfo) => a.text).join(" / ")}
                </span>
              )}
            </>
          ) : (
            <div className="h-10 w-full invisible" aria-hidden="true" />
          )}
        </div>

        <button
          onClick={() => onChangePokemon(poke.name)}
          className={`relative p-3 rounded-2xl border-4 transition-all flex flex-col items-center justify-center gap-2 group w-32 h-36 outline-none ${
            isActive ? "bg-gray-800 text-white shadow-none translate-y-1" : "bg-gray-200 border-gray-950 hover:bg-white shadow-neo"
          }`}
          style={isActive ? { borderColor: accentColor } : {}}
        >
          {/* Bolinha de região no canto — indicador discreto, não ocupa mais espaço vertical */}
          {regionBadgeIcon && (
            <div
              title={regionLabel}
              className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-gray-950 border-2 border-white shadow-md flex items-center justify-center overflow-hidden"
            >
              <img referrerPolicy="no-referrer"src={regionBadgeIcon} alt={regionLabel} className="w-4 h-4 object-contain" />
            </div>
          )}

          <div className={`w-16 h-16 rounded-full flex items-center justify-center border-2 border-gray-950 shadow-inner transition-colors ${isActive ? "bg-gray-900" : "bg-gray-300 group-hover:bg-gray-200"}`}>
            <img referrerPolicy="no-referrer"src={poke.sprite_default} alt={poke.name} className="w-14 h-14 object-contain drop-shadow-md group-hover:scale-110 transition-transform rendering-pixelated" loading="lazy" />
          </div>
          <span className={`text-[9px] font-black uppercase tracking-wider w-full text-center px-1 py-0.5 rounded leading-[1.1] line-clamp-2 break-words ${isActive ? "text-white" : "text-gray-950"}`}>
            {poke.name.replace(/-/g, " ")}
          </span>
        </button>

        {poke.altForms.length > 0 && (
          <div className="flex gap-1.5 -mt-1">
            {poke.altForms.map((alt: any) => {
              const isAltActive = alt.name === activePokemon;
              const isGmax = /gmax|gigantamax/i.test(alt.form_name);
              const mechanicIcon = isGmax ? GMAX_ICON_URL : MEGA_ICON_URL;
              return (
                <button
                  key={alt.name}
                  onClick={() => onChangePokemon(alt.name)}
                  title={alt.name.replace(/-/g, " ")}
                  className={`relative w-9 h-9 rounded-full border-2 flex items-center justify-center shadow-neo transition-all overflow-visible ${
                    isAltActive
                      ? isGmax ? "border-poke-red bg-red-900 scale-110" : "border-purple-500 bg-purple-900 scale-110"
                      : "border-gray-950 bg-gray-800 hover:scale-105"
                  }`}
                >
                  <img referrerPolicy="no-referrer"src={alt.sprite_default} alt={alt.name} className="w-7 h-7 object-contain rendering-pixelated" />
                  <img
                    src={mechanicIcon}
                    alt={isGmax ? "Gigantamax" : "Mega Evolution"}
                    className="absolute -top-1 -right-1 w-4 h-4 rounded-full border border-gray-950 bg-white object-contain shadow"
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {children.length > 0 && (
        <div className="flex flex-col gap-6">
          {children.map((child: any, i: number) => (
            <div key={child.name} className="flex items-center gap-2">
              <ArrowRight
                className="text-gray-950 drop-shadow-md shrink-0"
                size={26}
                strokeWidth={3}
                style={{ transform: `rotate(${fanAngle(i, children.length)}deg)` }}
              />
              <EvoNode
                poke={child}
                depth={depth + 1}
                activePokemon={activePokemon}
                accentColor={accentColor}
                onChangePokemon={onChangePokemon}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}