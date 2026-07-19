"use client";

import { useEffect, useState } from "react";
import { Loader2, ArrowRight } from "lucide-react";
import { supabase } from "../../lib/supabase";

interface PokemonEvolutionsProps {
  speciesUrl: string;
  activePokemon: string;
  accentColor: string;
  onChangePokemon: (name: string) => void;
  compactMode?: boolean;
}

const ITEM_SPRITE_URL_BASE = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/";

export default function PokemonEvolutions({ speciesUrl, activePokemon, accentColor, onChangePokemon, compactMode = false }: PokemonEvolutionsProps) {
  const [evoStages, setEvoStages] = useState<any[][]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEvoChain = async () => {
      try {
        const resSpecies = await fetch(speciesUrl);
        const speciesData = await resSpecies.json();
        
        const resChain = await fetch(speciesData.evolution_chain.url);
        const chainData = await resChain.json();

        const speciesMap = new Map<number, { name: string, level: number, method: any }>();
        
        const extractEvolutions = (node: any, level = 1, parentDetails: any[] | null = null) => {
          const id = parseInt(node.species.url.split("/").filter(Boolean).pop());
          
          let methodObj = null;
          if (parentDetails && parentDetails.length > 0) {
            const detail = parentDetails[0];
            
            if (detail.trigger.name === "use-item") {
              methodObj = { 
                trigger: 'item', 
                text: `${detail.item.name.replace(/-/g, " ")}`,
                itemApiName: detail.item.name 
              };
            } else if (detail.trigger.name === "level-up") {
              if (detail.min_level) methodObj = { trigger: 'level', text: `Nível ${detail.min_level}` };
              else if (detail.min_happiness) methodObj = { trigger: 'happiness', text: `Amizade` };
              else if (detail.known_move) methodObj = { trigger: 'move', text: `Ataque: ${detail.known_move.name.replace(/-/g, " ")}` };
              else methodObj = { trigger: 'level', text: `Level Up` };
            } else if (detail.trigger.name === "trade") {
              methodObj = detail.held_item 
                ? { trigger: 'trade-item', text: `Troca: ${detail.held_item.name.replace(/-/g, " ")}`, itemApiName: detail.held_item.name }
                : { trigger: 'trade', text: `Troca` };
            }
          }

          speciesMap.set(id, { name: node.species.name, level, method: methodObj });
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
          const validForms = dbPokes.filter((p: any) => {
            if (p.is_default) return true;
            const invalidCosmetics = /cap|cosplay|starter|totem|star|belle|phd|libre|spiky|partner|resolute|pirouette/i;
            if (invalidCosmetics.test(p.form_name)) return false;
            return /alola|galar|hisui|paldea|mega|gmax|gigantamax/i.test(p.form_name);
          });
          
          const stages: Record<number, any[]> = {};
          
          validForms.forEach((poke: any) => {
            const baseId = Number(poke.base_species_id || poke.id); 
            const stageInfo = speciesMap.get(baseId);
            
            if (stageInfo) {
              if (!stages[stageInfo.level]) stages[stageInfo.level] = [];
              
              let pokeMethod = null;
              if (poke.is_default) {
                pokeMethod = stageInfo.method;
              }

              stages[stageInfo.level].push({
                ...poke,
                evoMethodDetails: pokeMethod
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

  if (loading) return <div className="flex justify-center py-10"><Loader2 className="animate-spin text-poke-red w-10 h-10" /></div>;

  return (
    <div className={`flex flex-col md:flex-row items-center justify-center gap-6 py-6 animate-fade-in overflow-x-auto custom-scrollbar ${compactMode ? 'scale-90 origin-top' : ''}`}>
      {evoStages.map((stageForms, stageIndex) => (
        <div key={`stage-${stageIndex}`} className="flex flex-col md:flex-row items-center gap-6">
          
          {stageIndex > 0 && (
            <div className="flex justify-center items-center h-full rotate-90 md:rotate-0 mt-8 md:mt-0">
               <ArrowRight className="text-gray-950 animate-pulse drop-shadow-md" size={32} strokeWidth={3} />
            </div>
          )}

          <div className="flex flex-row md:flex-col gap-5">
            {stageForms.map((poke) => {
              const isActive = poke.name === activePokemon;
              
              let cardBgClass = "bg-gray-200 border-gray-950 hover:bg-white";
              let cardActiveBgClass = "bg-gray-800 text-white shadow-none translate-y-1";
              let circleClass = "bg-gray-300 group-hover:bg-gray-200";
              let circleActiveClass = "bg-gray-900";
              let nameTagClass = "text-gray-950";

              let variantLabel = "Forma Alternativa";
              let variantIcon = null;

              if (!poke.is_default && poke.form_name) {
                if (/mega/i.test(poke.form_name)) {
                  cardBgClass = "bg-purple-200 border-gray-950 hover:bg-purple-100";
                  cardActiveBgClass = "bg-purple-900 text-white shadow-none translate-y-1";
                  circleClass = "bg-purple-300 group-hover:bg-purple-200";
                  circleActiveClass = "bg-purple-950";
                  variantLabel = "Mega Evolution";
                  variantIcon = "https://archives.bulbagarden.net/media/upload/c/cd/Mega_Evolution_key_stone_icon.png";
                } 
                else if (/gmax|gigantamax/i.test(poke.form_name)) {
                  cardBgClass = "bg-red-200 border-gray-950 hover:bg-red-100";
                  cardActiveBgClass = "bg-red-900 text-white shadow-none translate-y-1";
                  circleClass = "bg-red-300 group-hover:bg-red-200";
                  circleActiveClass = "bg-red-950";
                  variantLabel = "Gigantamax";
                  variantIcon = "https://images-wixmp-ed30a86b8c4ca887773594c2.wixmp.com/f/e8ddc4da-23dd-4502-b65b-378c9cfe5efa/dffv4gc-26ecc0c6-34dd-49ec-a93a-7360dd5a95fc.png/v1/fill/w_1280,h_1280/gigantamax_icon_by_jormxdos_dffv4gc-fullview.png?token=eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1cm46YXBwOjdlMGQxODg5ODIyNjQzNzNhNWYwZDQxNWVhMGQyNmUwIiwiaXNzIjoidXJuOmFwcDo3ZTBkMTg4OTgyMjY0MzczYTVmMGQ0MTVlYTBkMjZlMCIsIm9iaiI6W1t7ImhlaWdodCI6Ijw9MTI4MCIsInBhdGgiOiIvZi9lOGRkYzRkYS0yM2RkLTQ1MDItYjY1Yi0zNzhjOWNmZTVlZmEvZGZmdjRnYy0yNmVjYzBjNi0zNGRkLTQ5ZWMtYTkzYS03MzYwZGQ1YTk1ZmMucG5nIiwid2lkdGgiOiI8PTEyODAifV1dLCJhdWQiOlsidXJuOnNlcnZpY2U6aW1hZ2Uub3BlcmF0aW9ucyJdfQ.upz_uLqCRF7S-DJzDuL5PH6jled4GkiHebFWE0-fMSM";
                } 
                else {
                  if (/alola/i.test(poke.form_name)) {
                    variantLabel = "Alolan Form";
                    variantIcon = "https://archives.bulbagarden.net/media/upload/0/04/Black_clover_HOME.png";
                  } else if (/galar/i.test(poke.form_name)) {
                    variantLabel = "Galarian Form";
                    variantIcon = "https://archives.bulbagarden.net/media/upload/6/6e/Galar_symbol_HOME.png";
                  } else if (/hisui/i.test(poke.form_name)) {
                    variantLabel = "Hisuian Form";
                    variantIcon = "https://archives.bulbagarden.net/media/upload/6/6e/Arceus_mark_HOME.png";
                  } else if (/paldea/i.test(poke.form_name)) {
                    variantLabel = "Paldean Form";
                    variantIcon = "https://archives.bulbagarden.net/media/upload/f/fe/Paldea_icon_HOME.png";
                  }
                }
              }

              const hasMethod = poke.evoMethodDetails;
              const isFirstStage = stageIndex === 0;

              return (
                <div key={poke.name} className="flex flex-col items-center gap-2">
                  
                  {/* Container Flexível para os Dados de Evolução / Variante */}
                  <div className="min-h-[3rem] w-full flex items-center justify-center mb-1">
                    {hasMethod ? (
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
                    ) : !isFirstStage && !poke.is_default ? (
                        <span className="text-[8px] font-black uppercase text-gray-300 bg-gray-900 px-2 py-1.5 rounded-lg border-2 border-gray-800 shadow-inner w-[130px] min-h-[40px] flex justify-center items-center gap-2 leading-[1.1]">
                          {variantIcon && <img src={variantIcon} alt={variantLabel} className="w-5 h-5 object-contain rendering-pixelated drop-shadow-md" />}
                          <span className="break-words text-left">{variantLabel}</span>
                        </span>
                    ) : (
                      <div className="h-10 w-full invisible" aria-hidden="true" />
                    )}
                  </div>

                  {/* Card do Pokémon */}
                  <button 
                    onClick={() => onChangePokemon(poke.name)}
                    className={`relative p-3 rounded-2xl border-4 transition-all flex flex-col items-center justify-center gap-2 group w-32 h-36 outline-none ${
                      isActive ? cardActiveBgClass : `${cardBgClass} shadow-neo`
                    }`}
                    style={isActive ? { borderColor: accentColor } : {}}
                  >
                    
                    <div className={`w-16 h-16 rounded-full flex items-center justify-center border-2 border-gray-950 shadow-inner transition-colors ${isActive ? circleActiveClass : circleClass}`}>
                      <img src={poke.sprite_default} alt={poke.name} className="w-14 h-14 object-contain drop-shadow-md group-hover:scale-110 transition-transform rendering-pixelated" loading="lazy" />
                    </div>

                    <span className={`text-[10px] font-black uppercase tracking-wider truncate w-full text-center px-1 py-0.5 rounded leading-tight ${isActive ? 'text-white' : nameTagClass}`}>
                      {poke.name.replace("-", " ")}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
          
        </div>
      ))}
    </div>
  );
}