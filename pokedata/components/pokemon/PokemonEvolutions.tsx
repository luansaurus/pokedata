"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, ArrowRight } from "lucide-react";
import { supabase } from "../../lib/supabase";

interface EvolutionNode {
  id: number;
  name: string;
  sprite: string;
  method: string;
  triggerItem?: string;
  itemSprite?: string;
  megas: any[];
  gmax: any[];
}

interface PokemonEvolutionsProps {
  speciesUrl: string;
  activePokemon: string;
  accentColor: string;
}

// 1. Mapeador de Regiões
const getRegion = (name: string) => {
  if (name.includes('-alola')) return 'alola';
  if (name.includes('-galar')) return 'galar';
  if (name.includes('-hisui')) return 'hisui';
  if (name.includes('-paldea')) return 'paldea';
  
  const galarExclusives = ['perrserker', 'sirfetchd', 'mrrime', 'cursola', 'obstagoon', 'runerigus'];
  if (galarExclusives.includes(name)) return 'galar';
  
  const hisuiExclusives = ['sneasler', 'overqwil'];
  if (hisuiExclusives.includes(name)) return 'hisui';
  
  const paldeaExclusives = ['clodsire'];
  if (paldeaExclusives.includes(name)) return 'paldea';
  
  return 'default';
};

export default function PokemonEvolutions({ speciesUrl, activePokemon, accentColor }: PokemonEvolutionsProps) {
  const [stages, setStages] = useState<EvolutionNode[][]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEvolutionTree = async () => {
      try {
        const speciesRes = await fetch(speciesUrl);
        const speciesData = await speciesRes.json();
        
        const evoRes = await fetch(speciesData.evolution_chain.url);
        const evoData = await evoRes.json();

        const temporaryStages: EvolutionNode[][] = [[], [], []];
        const allSpeciesNames: string[] = [];
        const neededItems: string[] = [];

        const activeRegion = getRegion(activePokemon);

        const extractSpecies = (node: any) => {
          allSpeciesNames.push(node.species.name);
          node.evolves_to.forEach((c: any) => extractSpecies(c));
        };
        extractSpecies(evoData.chain);

        const { data: baseSpecies } = await supabase
          .from("pokemon")
          .select("id, name")
          .in("name", allSpeciesNames)
          .eq("is_default", true);

        const baseIds = baseSpecies?.map(s => s.id) || [];

        let dbForms: any[] = [];
        if (baseIds.length > 0) {
          const { data } = await supabase
            .from("pokemon")
            .select("id, name, form_name, sprite_default, is_default, base_species_id")
            .or(`id.in.(${baseIds.join(',')}),base_species_id.in.(${baseIds.join(',')})`);
          if (data) dbForms = data;
        }

        const parseNode = (node: any, currentStageIndex: number) => {
          if (!node) return;
          const speciesName = node.species.name;
          const parentBase = baseSpecies?.find(p => p.name === speciesName);
          
          const speciesForms = dbForms.filter(f => f.base_species_id === parentBase?.id || f.id === parentBase?.id);
          
          let matchingForm: any = speciesForms.find(f => f.name.includes(`-${activeRegion}`) || getRegion(f.name) === activeRegion);
          
          if (!matchingForm) matchingForm = speciesForms.find(f => f.form_name === 'default' || f.is_default || f.name === speciesName);
          if (!matchingForm) matchingForm = { name: speciesName, sprite_default: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${node.species.url.split("/")[6]}.png` };

          const formRegion = getRegion(matchingForm.name);

          // 2. A MÁGICA DA PODA (PRUNING)
          if (currentStageIndex > 0) {
            if (activeRegion !== 'default') {
              // Se estamos vendo um Pokémon Regional, ele só evolui na própria região
              if (formRegion !== activeRegion) return;
            } else {
              if (formRegion !== 'default') {
                // Se estamos no Pokémon Kanto (default), ele PODE evoluir para regional (Ex: Pikachu -> Alolan Raichu)
                // MAS APENAS SE o Pokémon Kanto NÃO tiver sua própria versão regional (Ex: Meowth tem Alola Meowth, então bloqueia)
                const rootSpeciesName = allSpeciesNames[0];
                const rootBase = baseSpecies?.find(p => p.name === rootSpeciesName);
                const rootForms = dbForms.filter(f => f.base_species_id === rootBase?.id || f.id === rootBase?.id);
                const rootHasRegionForm = rootForms.some(f => getRegion(f.name) === formRegion);
                
                if (rootHasRegionForm) return; // Corta o ramo da árvore
              }
            }
          }

          let evoMethod = "";
          let triggerItemName = "";

          // 3. PRIORIDADE PARA USO DE ITENS (Resolve Leafeon e Glaceon da Gen 8+)
          if (node.evolution_details && node.evolution_details.length > 0) {
            const d = node.evolution_details[0];

            // 1. Condições de Item ou Troca
            if (d.trigger.name === "use-item") {
              triggerItemName = d.item.name;
            } else if (d.trigger.name === "trade") {
              evoMethod = "Troca";
              if (d.held_item) {
                triggerItemName = d.held_item.name;
                evoMethod = "Troca segurando";
              }
            } 
            // 2. Condições Especiais (Mamoswine, Girafarig, etc)
            else if (d.known_move) {
              evoMethod = `Aprender ${d.known_move.name.replace("-", " ")}`;
            } else if (d.location) {
              evoMethod = `Em ${d.location.name.replace("-", " ")}`;
            } else if (d.min_affection !== null || d.min_happiness !== null) {
              evoMethod = "Alta Amizade";
            } else if (d.relative_physical_stats !== null) {
              evoMethod = "Stats específicos";
            } else if (d.turn_upside_down) {
              evoMethod = "Girar console";
            } else if (d.min_level) {
              evoMethod = `Lv. ${d.min_level}`;
            } else {
              evoMethod = "Evolução Especial";
            }
          }

          if (triggerItemName) neededItems.push(triggerItemName);

          const isDefaultForm = formRegion === 'default';

          const parsedPokemon: EvolutionNode = {
            id: parseInt(node.species.url.split("/")[6]),
            name: matchingForm.name,
            sprite: matchingForm.sprite_default || `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${node.species.url.split("/")[6]}.png`,
            method: evoMethod,
            triggerItem: triggerItemName,
            // 4. MEGAS E GMAX APENAS PARA FORMAS BASE (Resolve o problema do Meowth de Galar)
            megas: isDefaultForm ? speciesForms.filter(f => f.form_name.includes("mega")) : [],
            gmax: isDefaultForm ? speciesForms.filter(f => f.form_name.includes("gmax")) : []
          };

          if (temporaryStages[currentStageIndex]) temporaryStages[currentStageIndex].push(parsedPokemon);

          node.evolves_to.forEach((childNode: any) => parseNode(childNode, currentStageIndex + 1));
        };

        parseNode(evoData.chain, 0);

        if (neededItems.length > 0) {
          const { data: dbItems } = await supabase.from("item").select("name, sprite").in("name", neededItems);
          temporaryStages.forEach(col => col.forEach(n => {
            if (n.triggerItem) {
              const matchedItem = dbItems?.find(i => i.name === n.triggerItem);
              if (matchedItem) n.itemSprite = matchedItem.sprite;
            }
          }));
        }

        setStages(temporaryStages.filter(column => column.length > 0));
      } catch (error) { console.error("Erro na árvore evolutiva:", error); } finally { setLoading(false); }
    };

    fetchEvolutionTree();
  }, [speciesUrl, activePokemon]);

  if (loading) return <div className="flex flex-col items-center justify-center py-10 gap-2"><Loader2 className="animate-spin text-blue-500 w-8 h-8" /></div>;

  return (
    <div className="animate-fade-in space-y-6">
      <h3 className="text-xl font-bold mb-8 text-center border-b border-gray-700 pb-2">Árvore Evolutiva Dinâmica</h3>
      
      <div className="flex flex-col md:flex-row items-center justify-center gap-4 md:gap-8 overflow-x-auto pb-4">
        {stages.map((columnData, stageIdx) => (
          <div key={stageIdx} className="flex flex-col md:flex-row items-center gap-4 md:gap-8">
            
            {stageIdx > 0 && (
              <div className="flex flex-col items-center text-gray-500">
                <ArrowRight className="hidden md:block" size={24} style={{ color: accentColor }} />
                <ArrowRight className="block md:hidden rotate-90" size={24} style={{ color: accentColor }} />
              </div>
            )}

            <div className="flex flex-col gap-6 justify-center">
              {columnData.map(poke => (
                <div key={poke.name} className="flex flex-col items-center bg-gray-900/40 p-4 rounded-2xl border border-gray-700/60 shadow-md">
                  
                  {stageIdx > 0 && (
                    <div className="flex flex-col items-center mb-3">
                      {poke.itemSprite && (
                        <div className="bg-gray-800/80 p-1.5 rounded-full border border-gray-600 mb-1 shadow-lg relative group">
                          <img src={poke.itemSprite} alt="Item" className="w-6 h-6 rendering-pixelated" />
                          <div className="absolute bottom-full mb-2 hidden group-hover:block bg-black text-white text-[10px] px-2 py-1 rounded whitespace-nowrap z-10 border border-gray-700">
                            {poke.triggerItem?.replace("-", " ")}
                          </div>
                        </div>
                      )}
                      {poke.method && (
                        <span className="text-[10px] font-black uppercase tracking-wider text-center text-gray-300 max-w-[130px] bg-black/40 px-2 py-0.5 rounded border border-gray-700 shadow-inner mt-1">
                          {poke.method}
                        </span>
                      )}
                    </div>
                  )}
                  <Link 
                    href={`/pokedata/${poke.name}?tab=evolutions`} 
                    scroll={false} 
                    className="flex flex-col items-center bg-gray-800  border border-gray-700 hover:border-gray-500 rounded-xl p-3 transition-transform hover:scale-105 shadow-inner w-32">
                    <img src={poke.sprite} alt={poke.name} className="w-20 h-20 rendering-pixelated drop-shadow-md" />
                    <span className="font-bold capitalize mt-1.5 text-xs text-center truncate w-full">{poke.name.replace("-", " ")}</span>
                  </Link>

                  {poke.megas.length > 0 && (
                    <div className="flex flex-col items-center mt-3 pt-3 border-t border-gray-800 w-full">
                      <div className="flex gap-2 justify-center flex-wrap">
                        {poke.megas.map(mega => (
                          <Link key={mega.name} href={`/pokedata/${mega.name}?tab=evolutions`} className="bg-gray-950/60 border border-purple-500/40 hover:border-purple-400 p-2 rounded-xl w-24 flex flex-col items-center group relative transition-transform hover:scale-105 shadow">
                            <div className="absolute -top-2.5 bg-gray-900 rounded-full p-0.5 border border-purple-500/30 shadow">
                              <img src="https://archives.bulbagarden.net/media/upload/c/cd/Mega_Evolution_key_stone_icon.png" alt="Mega" className="w-3.5 h-3.5" />
                            </div>
                            <img src={mega.sprite_default} alt={mega.name} className="w-14 h-14 rendering-pixelated drop-shadow" />
                            <span className="text-[9px] font-black uppercase text-purple-400 text-center leading-tight truncate w-full mt-1">
                              {mega.form_name.replace("mega-", "").replace("-", " ")}
                            </span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {poke.gmax.length > 0 && (
                    <div className="flex flex-col items-center mt-3 pt-3 border-t border-gray-800 w-full">
                      <div className="flex gap-2 justify-center flex-wrap">
                        {poke.gmax.map(gmax => (
                          <Link key={gmax.name} href={`/pokedata/${gmax.name}?tab=evolutions`} className="bg-gray-950/60 border border-rose-500/40 hover:border-rose-400 p-2 rounded-xl w-24 flex flex-col items-center group relative transition-transform hover:scale-105 shadow">
                            <div className="absolute -top-2.5 bg-gray-900 rounded-full p-0.5 border border-rose-500/30 shadow flex items-center justify-center">
                              <img src="https://images-wixmp-ed30a86b8c4ca887773594c2.wixmp.com/f/e8ddc4da-23dd-4502-b65b-378c9cfe5efa/dffv4gc-26ecc0c6-34dd-49ec-a93a-7360dd5a95fc.png/v1/fill/w_894,h_894/gigantamax_icon_by_jormxdos_dffv4gc-pre.png?token=eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1cm46YXBwOjdlMGQxODg5ODIyNjQzNzNhNWYwZDQxNWVhMGQyNmUwIiwiaXNzIjoidXJuOmFwcDo3ZTBkMTg4OTgyMjY0MzczYTVmMGQ0MTVlYTBkMjZlMCIsIm9iaiI6W1t7ImhlaWdodCI6Ijw9MTI4MCIsInBhdGgiOiIvZi9lOGRkYzRkYS0yM2RkLTQ1MDItYjY1Yi0zNzhjOWNmZTVlZmEvZGZmdjRnYy0yNmVjYzBjNi0zNGRkLTQ5ZWMtYTkzYS03MzYwZGQ1YTk1ZmMucG5nIiwid2lkdGgiOiI8PTEyODAifV1dLCJhdWQiOlsidXJuOnNlcnZpY2U6aW1hZ2Uub3BlcmF0aW9ucyJdfQ.upz_uLqCRF7S-DJzDuL5PH6jled4GkiHebFWE0-fMSM" alt="Gigantamax" className="w-3.5 h-3.5" />
        
                            </div>
                            <img src={gmax.sprite_default} alt={gmax.name} className="w-14 h-14 rendering-pixelated drop-shadow" />
                            <span className="text-[9px] font-black uppercase text-rose-400 text-center leading-tight truncate w-full mt-1">G-Max</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                </div>
              ))}
            </div>

          </div>
        ))}
      </div>
    </div>
  );
}