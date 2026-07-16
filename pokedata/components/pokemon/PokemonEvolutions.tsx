"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, ArrowRight, Sparkles } from "lucide-react";
import { supabase } from "../../lib/supabase"; // Precisamos do Supabase para puxar as Megas

export default function PokemonEvolutions({ speciesUrl, accentColor }: { speciesUrl: string, accentColor: string }) {
  const [chain, setChain] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEvolutions = async () => {
      try {
        const speciesRes = await fetch(speciesUrl);
        const speciesData = await speciesRes.json();
        
        const evoRes = await fetch(speciesData.evolution_chain.url);
        const evoData = await evoRes.json();

        const evolutionTree: any[] = [];
        const speciesNames: string[] = []; // Guarda os nomes para buscarmos as formas no BD

        const processNode = (node: any) => {
          const id = node.species.url.split("/")[6];
          speciesNames.push(node.species.name);
          
          let evoMethod = "Básico";
          if (node.evolution_details && node.evolution_details.length > 0) {
            const details = node.evolution_details[0];
            if (details.trigger.name === "level-up") evoMethod = `Lv. ${details.min_level || "Up"}`;
            else if (details.trigger.name === "use-item") evoMethod = `Pedra/Item`;
            else if (details.trigger.name === "trade") evoMethod = "Troca";
          }

          evolutionTree.push({
            id,
            name: node.species.name,
            sprite: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`,
            method: evoMethod,
            forms: [] // Inicialmente vazio, preencheremos com o DB
          });

          node.evolves_to.forEach(processNode);
        };

        processNode(evoData.chain);

        // Agora busca no seu banco de dados se algum desses Pokémon tem Mega Evolução
        const { data: dbForms } = await supabase
          .from("pokemon")
          .select("name, form_name, sprite_default, base_species_id, pokemon!base_species_id(name)")
          .in("pokemon.name", speciesNames) // Pega as formas baseadas nos nomes da cadeia
          .neq("is_default", true); // Só traz quem for forma alternativa

        // Se houver Megas, anexa ao Pokémon correto na árvore
        if (dbForms) {
        evolutionTree.forEach(node => {
            const megas = dbForms.filter(f => {
            // Como o Supabase pode tipar a relação como array, extraímos com segurança:
            const parentName = Array.isArray(f.pokemon) ? f.pokemon[0]?.name : (f.pokemon as any)?.name;
            return parentName === node.name && f.form_name.includes("mega");
            });
            if (megas.length > 0) {
              node.forms = megas.map(m => ({
                name: m.name,
                form_name: m.form_name,
                sprite: m.sprite_default
              }));
            }
          });
        }

        setChain(evolutionTree);
      } catch (error) {
        console.error("Erro na evolução:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchEvolutions();
  }, [speciesUrl]);

  if (loading) return <div className="flex justify-center py-10"><Loader2 className="animate-spin text-blue-500 w-8 h-8" /></div>;

  return (
    <div className="animate-fade-in">
      <h3 className="text-xl font-bold mb-8 text-center">Linha Evolutiva</h3>
      
      <div className="flex flex-col md:flex-row items-center justify-center gap-6 overflow-x-auto pb-6">
        {chain.map((evo, idx) => (
          <div key={evo.name} className="flex flex-col md:flex-row items-center gap-6">
            
            {idx > 0 && (
              <div className="flex flex-col items-center text-gray-400">
                <span className="text-xs font-bold uppercase tracking-wider mb-2 text-center">{evo.method}</span>
                <ArrowRight className="hidden md:block" size={24} style={{ color: accentColor }} />
                <ArrowRight className="block md:hidden rotate-90" size={24} style={{ color: accentColor }} />
              </div>
            )}

            <div className="flex flex-col gap-4">
              {/* Card da Forma Base */}
              <Link href={`/pokedata/${evo.name}`} className="flex flex-col items-center bg-gray-800 border border-gray-700 hover:border-gray-500 rounded-2xl p-4 transition-transform hover:scale-105 shadow-lg w-36">
                <img src={evo.sprite} alt={evo.name} className="w-24 h-24 rendering-pixelated drop-shadow-md" />
                <span className="font-bold capitalize mt-2 text-center leading-tight">{evo.name}</span>
              </Link>

              {/* Se tiver Megas, renderiza embaixo da forma base */}
              {evo.forms.length > 0 && (
                <div className="flex gap-2 justify-center mt-2 border-t border-gray-700 pt-4">
                  {evo.forms.map((mega: any) => (
                    <Link key={mega.name} href={`/pokedata/${mega.name}`} className="flex flex-col items-center group relative">
                      <div className="absolute -top-3 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full p-1 shadow-lg z-10 group-hover:animate-pulse">
                        <Sparkles size={12} className="text-white" />
                      </div>
                      <div className="bg-gray-900 border border-purple-500/50 hover:border-purple-500 rounded-xl p-2 transition-transform hover:scale-110 shadow-lg w-24 flex flex-col items-center">
                        <img src={mega.sprite} alt={mega.name} className="w-16 h-16 rendering-pixelated" />
                        <span className="text-[10px] font-bold uppercase text-purple-400 mt-1 text-center leading-tight">{mega.form_name.replace("-", " ")}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
            
          </div>
        ))}
      </div>
    </div>
  );
}