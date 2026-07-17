"use client";

import { useEffect, useState } from "react";
import { Loader2, ArrowRight } from "lucide-react";
import { supabase } from "../../lib/supabase";

interface PokemonEvolutionsProps {
  speciesUrl: string;
  activePokemon: string;
  accentColor: string;
  onChangePokemon: (name: string) => void;
}

export default function PokemonEvolutions({ speciesUrl, activePokemon, accentColor, onChangePokemon }: PokemonEvolutionsProps) {
  const [evoStages, setEvoStages] = useState<any[][]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEvoChain = async () => {
      try {
        const resSpecies = await fetch(speciesUrl);
        const speciesData = await resSpecies.json();
        
        const resChain = await fetch(speciesData.evolution_chain.url);
        const chainData = await resChain.json();

        const speciesMap = new Map<number, { name: string, level: number, method: string }>();
        
        // CORREÇÃO: Tipagem explícita adicionada ao parentDetails (any[] | null)
        const extractEvolutions = (node: any, level = 1, parentDetails: any[] | null = null) => {
          const id = parseInt(node.species.url.split("/").filter(Boolean).pop());
          
          let methodText = "";
          if (parentDetails && parentDetails.length > 0) {
            const detail = parentDetails[0];
            if (detail.trigger.name === "use-item") {
              methodText = `${detail.item.name.replace(/-/g, " ")}`;
            } else if (detail.trigger.name === "level-up") {
              if (detail.min_level) methodText = `Nível ${detail.min_level}`;
              else if (detail.min_happiness) methodText = `Alta Amizade`;
              else if (detail.known_move) methodText = `Com golpe: ${detail.known_move.name.replace(/-/g, " ")}`;
              else methodText = `Level Up`;
            } else if (detail.trigger.name === "trade") {
              methodText = detail.held_item ? `Troca com ${detail.held_item.name.replace(/-/g, " ")}` : `Troca`;
            }
          }

          speciesMap.set(id, { name: node.species.name, level, method: methodText });
          if (node.evolves_to && node.evolves_to.length > 0) {
            node.evolves_to.forEach((next: any) => extractEvolutions(next, level + 1, next.evolution_details));
          }
        };
        extractEvolutions(chainData.chain);

        const speciesIds = Array.from(speciesMap.keys());
        const { data: dbPokes } = await supabase.from("pokemon")
          .select("id, name, sprite_default, is_default, form_name, base_species_id")
          .or(`id.in.(${speciesIds.join(",")}),base_species_id.in.(${speciesIds.join(",")})`);

        if (dbPokes) {
          // Filtro blindado: Mantém os normais, permite regionais, mas DELETA os cosméticos "cap", "cosplay", etc.
          const validForms = dbPokes.filter((p: any) => {
            if (p.is_default) return true;
            
            // Se tiver palavras-chave cosméticas na string, bloqueia na hora (mesmo que tenha 'alola' no nome)
            const invalidCosmetics = /cap|cosplay|starter|totem|star|belle|phd|libre|spiky|partner|resolute|pirouette/i;
            if (invalidCosmetics.test(p.form_name)) return false;

            // Se passou pelo bloqueio acima, verifica se é uma regional legítima
            return /alola|galar|hisui|paldea/i.test(p.form_name);
          });
          
          const stages: Record<number, any[]> = {};
          
          validForms.forEach((poke: any) => {
            const baseId = Number(poke.base_species_id || poke.id); 
            const stageInfo = speciesMap.get(baseId);
            
            if (stageInfo) {
              if (!stages[stageInfo.level]) stages[stageInfo.level] = [];
              stages[stageInfo.level].push({
                ...poke,
                evoMethod: stageInfo.method
              });
            }
          });

          Object.values(stages).forEach(list => {
            list.sort((a, b) => {
              if (a.is_default && !b.is_default) return -1;
              if (!a.is_default && b.is_default) return 1;
              return a.name.localeCompare(b.name);
            });
          });

          setEvoStages(Object.values(stages));
        }
      } catch (e) { 
        console.error(e); 
      } finally { 
        setLoading(false); 
      }
    };
    fetchEvoChain();
  }, [speciesUrl]);

  if (loading) return <div className="flex justify-center py-10"><Loader2 className="animate-spin text-blue-500 w-8 h-8" /></div>;

  return (
    <div className="flex flex-col md:flex-row items-center justify-center gap-8 py-6 animate-fade-in overflow-x-auto custom-scrollbar">
      {evoStages.map((stageForms, stageIndex) => (
        <div key={`stage-${stageIndex}`} className="flex items-center gap-8">
          
          <div className="flex flex-col gap-5">
            {stageForms.map((poke) => {
              const isActive = poke.name === activePokemon;
              
              let badge = null;
              if (!poke.is_default && poke.form_name) {
                const region = poke.form_name.match(/alola|galar|hisui|paldea/i)?.[0];
                if (region) badge = <span className="absolute -top-2 -right-2 text-[9px] uppercase bg-blue-500 font-bold text-white px-1.5 py-0.5 rounded shadow-lg z-10">{region}</span>;
              }

              return (
                <div key={poke.name} className="flex flex-col items-center gap-1.5">
                  <button 
                    onClick={() => onChangePokemon(poke.name)}
                    className={`relative p-4 rounded-2xl border transition-all flex flex-col items-center gap-2 group w-36 ${
                      isActive 
                        ? "bg-gray-800 shadow-xl border-2" 
                        : "bg-gray-900/40 border-gray-800 hover:border-gray-500 hover:scale-105"
                    }`}
                    style={isActive ? { borderColor: accentColor } : {}}
                  >
                    {badge}
                    <img src={poke.sprite_default} alt={poke.name} className="w-20 h-20 object-contain drop-shadow-md group-hover:scale-110 transition-transform" loading="lazy" />
                    <span className={`text-sm font-bold capitalize truncate w-full text-center ${isActive ? 'text-white' : 'text-gray-400 group-hover:text-white'}`}>
                      {poke.name.replace("-", " ")}
                    </span>
                  </button>

                  {poke.evoMethod && (
                    <span className="text-[10px] font-black tracking-wider uppercase bg-gray-950/50 text-gray-400 px-2 py-0.5 rounded-md border border-gray-800 text-center max-w-[140px] truncate">
                      {poke.evoMethod}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {stageIndex < evoStages.length - 1 && (
            <ArrowRight className="text-gray-600 hidden md:block animate-pulse shrink-0" size={24} />
          )}
        </div>
      ))}
    </div>
  );
}