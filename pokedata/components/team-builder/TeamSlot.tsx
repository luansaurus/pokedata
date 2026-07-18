"use client";
import { useState, useEffect } from "react";
import { Sparkles, Loader2, PenLine, Trash2 } from "lucide-react";
import { supabase } from "../../lib/supabase";

// Mapeamento de ícones e cores para carregamento instantâneo
const TYPE_DATA: Record<string, { icon: string, color: string }> = {
  normal: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/normal.svg", color: "#A8A77A" },
  fire: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/fire.svg", color: "#EE8130" },
  water: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/water.svg", color: "#6390F0" },
  electric: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/electric.svg", color: "#F7D02C" },
  grass: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/grass.svg", color: "#7AC74C" },
  ice: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/ice.svg", color: "#96D9D6" },
  fighting: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/fighting.svg", color: "#C22E28" },
  poison: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/poison.svg", color: "#A33EA1" },
  ground: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/ground.svg", color: "#E2BF65" },
  flying: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/flying.svg", color: "#A98FF3" },
  psychic: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/psychic.svg", color: "#F95587" },
  bug: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/bug.svg", color: "#A6B91A" },
  rock: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/rock.svg", color: "#B6A136" },
  ghost: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/ghost.svg", color: "#735797" },
  dragon: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/dragon.svg", color: "#6F35FC" },
  dark: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/dark.svg", color: "#705848" },
  steel: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/steel.svg", color: "#B7B7CE" },
  fairy: { icon: "https://raw.githubusercontent.com/partywhale/pokemon-type-icons/fcbe6978c61c359680bc07636c3f9bdc0f346b43/icons/fairy.svg", color: "#D685AD" }
};

const getNatureMod = (nature: string, stat: string) => {
  const map: Record<string, { up: string, down: string }> = {
    lonely: { up: 'atk', down: 'def' }, brave: { up: 'atk', down: 'spe' }, adamant: { up: 'atk', down: 'spa' }, naughty: { up: 'atk', down: 'spd' },
    bold: { up: 'def', down: 'atk' }, relaxed: { up: 'def', down: 'spe' }, impish: { up: 'def', down: 'spa' }, lax: { up: 'def', down: 'spd' },
    timid: { up: 'spe', down: 'atk' }, hasty: { up: 'spe', down: 'def' }, jolly: { up: 'spe', down: 'spa' }, naive: { up: 'spe', down: 'spd' },
    modest: { up: 'spa', down: 'atk' }, mild: { up: 'spa', down: 'def' }, quiet: { up: 'spa', down: 'spe' }, rash: { up: 'spa', down: 'spd' },
    calm: { up: 'spd', down: 'atk' }, gentle: { up: 'spd', down: 'def' }, sassy: { up: 'spd', down: 'spe' }, careful: { up: 'spd', down: 'spa' },
  };
  if (!nature) return 0;
  const n = map[nature.toLowerCase()];
  if (!n) return 0;
  return n.up === stat ? 1 : n.down === stat ? -1 : 0;
};

interface TeamSlotProps {
  pokemon: any;
  onEdit: () => void;
  onRemove: (e: React.MouseEvent) => void;
  onUpdate: (updatedPokemon: any) => void;
}

export default function TeamSlot({ pokemon, onEdit, onRemove, onUpdate }: TeamSlotProps) {
  const [dynamicSprite, setDynamicSprite] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<any>(null);

  const activeForm = pokemon.build?.activeForm || pokemon.active_form || "base";
  const isShiny = pokemon.is_shiny || false;
  const nature = typeof pokemon.nature === 'object' ? pokemon.nature.name : (pokemon.nature || "Hardy");
  
  const baseStats = {
    hp: pokemon.base_hp ?? pokemon.hp ?? pokemon.stats?.hp ?? "--",
    atk: pokemon.base_atk ?? pokemon.atk ?? pokemon.stats?.atk ?? "--",
    def: pokemon.base_def ?? pokemon.def ?? pokemon.stats?.def ?? "--",
    spa: pokemon.base_spa ?? pokemon.spa ?? pokemon.stats?.spa ?? "--",
    spd: pokemon.base_spd ?? pokemon.spd ?? pokemon.stats?.spd ?? "--",
    spe: pokemon.base_spe ?? pokemon.spe ?? pokemon.stats?.spe ?? "--",
  };
  const stats = formData?.stats || baseStats;

  // Tratamento robusto para garantir que a tipagem base apareça sempre
  const rawTypes = pokemon.types || pokemon.pokemon_type || [];
  const baseTypes = rawTypes.map((t: any) => {
    if (!t) return "";
    if (typeof t === "string") return t;
    return t.type?.name || t.name || "";
  }).filter(Boolean);

  useEffect(() => {
    let isMounted = true;

    const fetchFormAndAbilityData = async () => {
      setLoading(true);
      try {
        let formName = pokemon.name.toLowerCase();
        if (activeForm !== "base") {
          formName = `${pokemon.name}-${activeForm}`;
          if (activeForm === "mega" && (pokemon.name === "charizard" || pokemon.name === "mewtwo")) 
            formName = `${pokemon.name}-mega-x`;
        }
        
        const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${formName}`);
        if (!res.ok) return;
        const data = await res.json();
        
        if (isMounted) {
          // Processamento de sprites e atributos visuais
          if (activeForm !== "base") {
            const url = isShiny 
              ? (data.sprites.other["official-artwork"].front_shiny || data.sprites.front_shiny)
              : (data.sprites.other["official-artwork"].front_default || data.sprites.front_default);
            
            setDynamicSprite(url);
            setFormData({
              types: data.types.map((t: any) => t.type.name),
              stats: {
                hp: data.stats[0].base_stat, atk: data.stats[1].base_stat, def: data.stats[2].base_stat,
                spa: data.stats[3].base_stat, spd: data.stats[4].base_stat, spe: data.stats[5].base_stat
              }
            });
          } else {
            setDynamicSprite(null);
            setFormData(null);
          }

          // SINCRONIZAÇÃO AUTOMÁTICA DA HABILIDADE COM O BANCO DE DADOS
          const apiAbilityName = data.abilities[0]?.ability?.name;
          if (apiAbilityName) {
            const formattedName = apiAbilityName.replace(/-/g, " ");
            const { data: dbAbility } = await supabase
              .from("ability")
              .select("id, name")
              .ilike("name", formattedName)
              .maybeSingle();

            const currentAbilityId = pokemon.ability?.id || pokemon.ability_id;
            if (dbAbility && dbAbility.id !== currentAbilityId) {
              onUpdate({
                ...pokemon,
                ability_id: dbAbility.id,
                ability: { id: dbAbility.id, name: dbAbility.name }
              });
            }
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchFormAndAbilityData();
    return () => { isMounted = false; };
  }, [activeForm, isShiny, pokemon.name]);

  const sprite = dynamicSprite || (isShiny ? (pokemon.sprite_shiny || pokemon.sprite_default) : pokemon.sprite_default);
  const currentTypes = (activeForm !== "base" && formData) ? formData.types : baseTypes;

  const handleToggleMega = (e: React.MouseEvent) => {
    e.stopPropagation();
    const newForm = activeForm === "mega" ? "base" : "mega";
    onUpdate({ ...pokemon, active_form: newForm, build: { ...pokemon.build, activeForm: newForm } });
  };

  const handleToggleShiny = (e: React.MouseEvent) => {
    e.stopPropagation();
    onUpdate({ ...pokemon, is_shiny: !isShiny });
  };

  const renderTypeIcons = (typesArray: string[]) => {
    return typesArray.map((t: string) => {
      const typeInfo = TYPE_DATA[t.toLowerCase()];
      if (!typeInfo) return null;
      return (
        <div key={t} className="w-5 h-5 rounded-full p-1 flex items-center justify-center border border-black/50 shadow-inner" style={{ backgroundColor: typeInfo.color }} title={t}>
          <img src={typeInfo.icon} alt={t} className="w-full h-full drop-shadow" />
        </div>
      );
    });
  };

  const renderStat = (label: string, key: string, val: any) => {
    const mod = getNatureMod(nature, key);
    return (
      <span className="text-gray-500 flex items-center gap-0.5 justify-center">
        {label}: <span className={`font-bold ${mod === 1 ? 'text-red-400' : mod === -1 ? 'text-blue-400' : 'text-white'}`}>{val}</span>
        {mod === 1 && <span className="text-[7px] text-red-400 -ml-0.5">▲</span>}
        {mod === -1 && <span className="text-[7px] text-blue-400 -ml-0.5">▼</span>}
      </span>
    );
  };

  return (
    <div className="flex flex-col items-center justify-between w-full h-full p-2 sm:p-3 bg-gray-800/40 rounded-2xl border border-gray-700 relative overflow-hidden transition-all shadow-lg">
      
      {/* Botões Interativos no Topo */}
      <div className="absolute top-2 left-2 flex gap-1 z-10">
        {pokemon.has_mega && (
          <button onClick={handleToggleMega} className={`p-1 rounded-full transition-all ${activeForm === "mega" ? "bg-cyan-500/20 scale-110" : "hover:bg-gray-700"}`} title="Alternar Mega Evolução">
            <img src="https://archives.bulbagarden.net/media/upload/c/cd/Mega_Evolution_key_stone_icon.png" className={`w-4 h-4 drop-shadow-md transition-all ${activeForm === "mega" ? "opacity-100" : "opacity-40 grayscale"}`} alt="Mega" />
          </button>
        )}
      </div>
      <div className="absolute top-2 right-2 flex gap-1 z-10">
        <button onClick={handleToggleShiny} className={`p-1 rounded-full transition-all ${isShiny ? "bg-yellow-500/20 scale-110" : "hover:bg-gray-700"}`} title="Alternar Shiny">
          <Sparkles size={14} className={`drop-shadow-md transition-all ${isShiny ? "text-yellow-400" : "text-gray-500"}`} fill="currentColor" />
        </button>
      </div>
      
      {/* Sprite do Pokémon */}
      {loading ? (
        <Loader2 className="w-12 h-12 text-gray-600 animate-spin my-4" />
      ) : (
        <img src={sprite} alt={pokemon.name} className="w-16 h-16 sm:w-20 sm:h-20 object-contain rendering-pixelated drop-shadow-lg my-1 transition-transform hover:scale-105" />
      )}
      
      {/* Container de Informações */}
      <div className="text-center w-full mt-auto flex flex-col items-center">
        <p className="text-[11px] sm:text-xs font-black text-white truncate capitalize mb-0.5">
          {pokemon.name.replace(/-/g, " ")}
        </p>

        {/* Tipos em Ícones */}
        <div className="flex justify-center gap-1 mb-1.5 mt-0.5">
          {renderTypeIcons(currentTypes)}
        </div>

        {/* Habilidade Ativa Selecionada */}
        <div className="h-[14px] flex items-center justify-center mb-1.5 w-full">
          {pokemon.ability ? (
            <span className="text-[7px] sm:text-[8px] bg-blue-900/30 text-blue-300 border border-blue-700/50 px-1.5 py-0.5 rounded capitalize tracking-wide truncate max-w-full font-bold">
              {pokemon.ability.name || pokemon.ability}
            </span>
          ) : (
            <span className="text-[7px] sm:text-[8px] text-gray-600 border border-transparent px-1.5 py-0.5">Sem Habilidade</span>
          )}
        </div>

        {/* Stats com setas */}
        <div className="grid grid-cols-3 gap-x-1 gap-y-0.5 text-[7px] sm:text-[8px] bg-gray-950/50 p-1 sm:p-1.5 rounded-lg border border-gray-700/50 w-full">
          {renderStat("HP", "hp", stats.hp)}
          {renderStat("Atk", "atk", stats.atk)}
          {renderStat("Def", "def", stats.def)}
          {renderStat("SpA", "spa", stats.spa)}
          {renderStat("SpD", "spd", stats.spd)}
          {renderStat("Spe", "spe", stats.spe)}
        </div>
        
        {/* Rodapé de Ações Bloqueado contra Cliques Acidentais */}
        <div className="flex justify-between items-center w-full mt-2 pt-2 border-t border-gray-700/50 px-1">
          <button onClick={onEdit} className="text-gray-400 hover:text-blue-400 flex items-center gap-1 text-[10px] font-bold bg-gray-900 hover:bg-gray-800 px-2 py-1 rounded transition-colors shadow-sm">
            <PenLine size={12} /> Editar
          </button>
          <div className="flex items-center gap-2">
            <p className="text-[8px] sm:text-[9px] font-bold text-gray-400 capitalize bg-gray-900 px-1.5 py-0.5 rounded border border-gray-800">{nature}</p>
            <button onClick={onRemove} className="text-gray-500 hover:text-red-400 transition-colors p-1 bg-gray-900 hover:bg-red-500/20 rounded shadow-sm">
              <Trash2 size={12} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}