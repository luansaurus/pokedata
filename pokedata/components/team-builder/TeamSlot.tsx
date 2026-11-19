"use client";
import { useState, useEffect } from "react";
import { Sparkles, Loader2, PenLine, Trash2, Package, Plus } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { TYPE_DATA } from "../../lib/teamBuilderConstants";

// Importando o modal de itens para usar diretamente no Slot
import ItemSelectorModal from "./ItemSelectorModal";

const GMAX_ICON_URL = "https://images-wixmp-ed30a86b8c4ca887773594c2.wixmp.com/f/e8ddc4da-23dd-4502-b65b-378c9cfe5efa/dffv4gc-26ecc0c6-34dd-49ec-a93a-7360dd5a95fc.png/v1/fill/w_1280,h_1280/gigantamax_icon_by_jormxdos_dffv4gc-fullview.png?token=eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1cm46YXBwOjdlMGQxODg5ODIyNjQzNzNhNWYwZDQxNWVhMGQyNmUwIiwiaXNzIjoidXJuOmFwcDo3ZTBkMTg4OTgyMjY0MzczYTVmMGQ0MTVlYTBkMjZlMCIsIm9iaiI6W1t7ImhlaWdodCI6Ijw9MTI4MCIsInBhdGgiOiIvZi9lOGRkYzRkYS0yM2RkLTQ1MDItYjY1Yi0zNzhjOWNmZTVlZmEvZGZmdjRnYy0yNmVjYzBjNi0zNGRkLTQ5ZWMtYTkzYS03MzYwZGQ1YTk1ZmMucG5nIiwid2lkdGgiOiI8PTEyODAifV1dLCJhdWQiOlsidXJuOnNlcnZpY2U6aW1hZ2Uub3BlcmF0aW9ucyJdfQ.upz_uLqCRF7S-DJzDuL5PH6jled4GkiHebFWE0-fMSM";
const MEGA_ICON_URL = "https://archives.bulbagarden.net/media/upload/c/cd/Mega_Evolution_key_stone_icon.png";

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

const calculateFinalStat = (statKey: string, base: number, ev: number, iv: number, level: number, natureName: string) => {
  if (statKey === "hp") {
    if (base === 1) return 1;
    return Math.floor(((2 * base + iv + Math.floor(ev / 4)) * level) / 100) + level + 10;
  }

  let stat = Math.floor(((2 * base + iv + Math.floor(ev / 4)) * level) / 100) + 5;
  const mod = getNatureMod(natureName, statKey);
  if (mod === 1) stat = Math.floor(stat * 1.1);
  if (mod === -1) stat = Math.floor(stat * 0.9);

  return stat;
};

interface TeamSlotProps {
  pokemon: any;
  mechanicsEnabled?: { mega: boolean; gmax: boolean };
  selectedFormat?: string; // <--- Adicionado para passar o formato para o Modal
  onEdit: () => void;
  onRemove: (e: React.MouseEvent) => void;
  onUpdate: (updatedPokemon: any) => void;
}

export default function TeamSlot({ pokemon, mechanicsEnabled, selectedFormat = "", onEdit, onRemove, onUpdate }: TeamSlotProps) {
  const [dynamicSprite, setDynamicSprite] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<any>(pokemon.formData || null);
  const [localAbility, setLocalAbility] = useState<any>(pokemon.ability || null);
  const [availableMegaForms, setAvailableMegaForms] = useState<string[]>([]);
  const [itemInfo, setItemInfo] = useState<any>(null);
  
  // Estado para controlar a abertura do modal de itens
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);

  const activeForm = pokemon.build?.activeForm || pokemon.active_form || "base";
  const isShiny = pokemon.build?.isShiny ?? pokemon.is_shiny ?? false;

  const nature = typeof pokemon.nature === 'object' ? pokemon.nature.name : (pokemon.nature || "Hardy");
  const level = pokemon.level || 50;

  const evs = pokemon.evs || { hp: pokemon.ev_hp||0, atk: pokemon.ev_atk||0, def: pokemon.ev_def||0, spa: pokemon.ev_spa||0, spd: pokemon.ev_spd||0, spe: pokemon.ev_spe||0 };
  const ivs = pokemon.ivs || { hp: pokemon.iv_hp||31, atk: pokemon.iv_atk||31, def: pokemon.iv_def||31, spa: pokemon.iv_spa||31, spd: pokemon.iv_spd||31, spe: pokemon.iv_spe||31 };

  const heldItemName = pokemon.build?.heldItem ?? pokemon.held_item ?? null;

  const rawTypes = pokemon.types || pokemon.pokemon_type || [];
  const baseTypes = rawTypes.map((t: any) => {
    if (!t) return "";
    if (typeof t === "string") return t;
    return t.type?.name || t.name || "";
  }).filter(Boolean);

  const baseStats = {
    hp: pokemon.base_hp ?? pokemon.hp ?? pokemon.stats?.hp ?? 0,
    atk: pokemon.base_atk ?? pokemon.atk ?? pokemon.stats?.atk ?? 0,
    def: pokemon.base_def ?? pokemon.def ?? pokemon.stats?.def ?? 0,
    spa: pokemon.base_spa ?? pokemon.spa ?? pokemon.stats?.spa ?? 0,
    spd: pokemon.base_spd ?? pokemon.spd ?? pokemon.stats?.spd ?? 0,
    spe: pokemon.base_spe ?? pokemon.spe ?? pokemon.stats?.spe ?? 0,
  };

  const currentTypes = formData?.types || baseTypes;
  const actualBaseStats = formData?.stats || baseStats;

  const gmaxAllowed = (mechanicsEnabled?.gmax ?? true) && pokemon.has_gmax;
  const megaAllowed = (mechanicsEnabled?.mega ?? true) && pokemon.has_mega;

  useEffect(() => {
    if (pokemon.ability) setLocalAbility(pokemon.ability);
  }, [pokemon.ability]);

  useEffect(() => {
    let isMounted = true;
    const fetchMegaVariants = async () => {
      if (!pokemon.has_mega) { setAvailableMegaForms([]); return; }
      const speciesId = pokemon.pokemon_id || pokemon.id;
      const { data } = await supabase
        .from("pokemon")
        .select("form_name")
        .eq("base_species_id", speciesId)
        .ilike("form_name", "%mega%");
      if (isMounted) {
        setAvailableMegaForms((data ?? []).map((f: any) => f.form_name).filter(Boolean));
      }
    };
    fetchMegaVariants();
    return () => { isMounted = false; };
  }, [pokemon.pokemon_id, pokemon.id, pokemon.has_mega]);

  useEffect(() => {
    let isMounted = true;
    if (!heldItemName) { setItemInfo(null); return; }
    supabase
      .from("item")
      .select("name, sprite, effect")
      .ilike("name", heldItemName)
      .maybeSingle()
      .then(({ data }) => { if (isMounted) setItemInfo(data); });
    return () => { isMounted = false; };
  }, [heldItemName]);

  useEffect(() => {
    let isMounted = true;

    const fetchFormAndAbilityData = async () => {
      setLoading(true);
      try {
        let formName = pokemon.name.toLowerCase();

        if (activeForm !== "base") {
          formName = `${pokemon.name}-${activeForm}`;
        }

        const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${formName}`);
        if (!res.ok) throw new Error("Pokémon não encontrado na PokéAPI");
        const data = await res.json();

        if (isMounted) {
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

          const validApiAbilities = data.abilities.map((a: any) => a.ability.name.replace(/-/g, " "));
          const currentAbilityName = localAbility?.name || pokemon.ability?.name;

          const isCurrentValid = currentAbilityName && validApiAbilities.some(
              (name: string) => name.toLowerCase() === currentAbilityName.toLowerCase()
          );

          if (!isCurrentValid) {
            const fallbackAbilityName = validApiAbilities[0];

            if (fallbackAbilityName) {
              setLocalAbility({ name: fallbackAbilityName, effect_short: "Buscando..." });

              const { data: dbAbility } = await supabase
                .from("ability")
                .select("id, name, effect_short")
                .ilike("name", fallbackAbilityName)
                .maybeSingle();

              if (dbAbility) {
                setLocalAbility(dbAbility);
                onUpdate({
                  ...pokemon,
                  ability_id: dbAbility.id,
                  ability: { id: dbAbility.id, name: dbAbility.name, effect_short: dbAbility.effect_short }
                });
              } else {
                onUpdate({ ...pokemon, ability: { name: fallbackAbilityName, effect_short: "Descrição Indisponível" } });
              }
            }
          } else {
             const currentAbilityId = pokemon.ability?.id || pokemon.ability_id;
             if (!localAbility?.effect_short && currentAbilityId) {
                const { data: dbAbility } = await supabase.from("ability").select("effect_short").eq("id", currentAbilityId).maybeSingle();
                if (dbAbility && isMounted) {
                    setLocalAbility((prev: any) => ({ ...prev, effect_short: dbAbility.effect_short }));
                }
             }
          }
        }
      } catch (err) {
        console.error(err);
        if (isMounted) setDynamicSprite(isShiny ? pokemon.sprite_shiny : pokemon.sprite_default);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchFormAndAbilityData();
    return () => { isMounted = false; };
  }, [activeForm, isShiny, pokemon.name]);

  const sprite = dynamicSprite || (isShiny ? (pokemon.sprite_shiny || pokemon.sprite_default) : pokemon.sprite_default);

  const handleSetForm = (e: React.MouseEvent, formName: string) => {
    e.stopPropagation();
    const newForm = activeForm === formName ? "base" : formName;
    onUpdate({
      ...pokemon,
      active_form: newForm,
      build: { ...pokemon.build, activeForm: newForm }
    });
  };

  const handleToggleShiny = (e: React.MouseEvent) => {
    e.stopPropagation();
    const newShiny = !isShiny;
    onUpdate({
        ...pokemon,
        is_shiny: newShiny,
        build: { ...pokemon.build, isShiny: newShiny }
    });
  };

  // Função para salvar o item selecionado via Modal
  const handleSelectItem = (item: any) => {
    onUpdate({
      ...pokemon,
      held_item: item.name,
      build: { ...pokemon.build, heldItem: item.name }
    });
    setIsItemModalOpen(false);
  };

  const renderTypeIcons = (typesArray: string[]) => {
    if (!typesArray || typesArray.length === 0) return null;
    return typesArray.map((t: string) => {
      const typeInfo = TYPE_DATA[t.toLowerCase()];
      if (!typeInfo) return null;
      return (
        <div key={t} className="w-5 h-5 rounded-full p-1 flex items-center justify-center border-2 border-gray-950 shadow-inner" style={{ backgroundColor: typeInfo.color }} title={t}>
          <img referrerPolicy="no-referrer"src={typeInfo.icon} alt={t} className="w-full h-full drop-shadow-sm rendering-pixelated" />
        </div>
      );
    });
  };

  const renderStat = (label: string, key: string, baseStat: number) => {
    const finalStatValue = calculateFinalStat(key, baseStat, evs[key]||0, ivs[key]||31, level, nature);
    const mod = getNatureMod(nature, key);

    return (
      <span className="text-gray-500 flex items-center gap-0.5 justify-center font-bold">
        {label}: <span className={`font-pixel text-[9px] ${mod === 1 ? 'text-red-400' : mod === -1 ? 'text-[#00E5FF]' : 'text-white'}`}>{finalStatValue}</span>
        {mod === 1 && <span className="text-[7px] text-red-400 -ml-0.5">▲</span>}
        {mod === -1 && <span className="text-[7px] text-[#00E5FF] -ml-0.5">▼</span>}
      </span>
    );
  };

  return (
    <>
      <div className="flex flex-col items-center justify-between w-full h-full p-3 bg-gray-800 rounded-2xl border-4 border-gray-950 relative overflow-hidden transition-all shadow-inner">

        {/* Canto Superior Esquerdo - Mega / Gmax */}
        <div className="absolute top-2 left-2 flex gap-1 z-10">
          {megaAllowed && availableMegaForms.length === 1 && (
            <button
              onClick={(e) => handleSetForm(e, availableMegaForms[0])}
              className={`p-1 rounded-full transition-all border-2 ${activeForm === availableMegaForms[0] ? "bg-purple-900 border-purple-500 shadow-neo" : "bg-gray-900 border-gray-800 hover:border-gray-500"}`}
              title="Alternar Mega Evolução"
            >
              <img referrerPolicy="no-referrer"src={MEGA_ICON_URL} className={`w-4 h-4 drop-shadow-md transition-all rendering-pixelated ${activeForm === availableMegaForms[0] ? "opacity-100" : "opacity-40 grayscale"}`} alt="Mega" />
            </button>
          )}

          {megaAllowed && availableMegaForms.length > 1 && availableMegaForms.map((formName) => {
            const suffix = formName.includes("mega-x") ? "X" : formName.includes("mega-y") ? "Y": formName.includes("mega-z") ? "Z" : formName.replace("mega", "").charAt(0).toUpperCase();
            const isActive = activeForm === formName;
            return (
              <button
                key={formName}
                onClick={(e) => handleSetForm(e, formName)}
                className="flex flex-col items-center gap-0.5"
                title={`Mega ${suffix}`}
              >
                <div className={`p-1 rounded-full transition-all border-2 ${isActive ? "bg-purple-900 border-purple-500 shadow-neo" : "bg-gray-900 border-gray-800 hover:border-gray-500"}`}>
                  <img referrerPolicy="no-referrer"src={MEGA_ICON_URL} className={`w-4 h-4 drop-shadow-md transition-all rendering-pixelated ${isActive ? "opacity-100" : "opacity-40 grayscale"}`} alt="Mega" />
                </div>
                <span className={`text-[7px] font-black leading-none ${isActive ? "text-purple-300" : "text-gray-600"}`}>
                  {suffix}
                </span>
              </button>
            );
          })}

          {gmaxAllowed && (
            <button
              onClick={(e) => handleSetForm(e, "gmax")}
              className={`p-1 rounded-full transition-all border-2 ${activeForm === "gmax" ? "bg-red-900 border-poke-red shadow-neo" : "bg-gray-900 border-gray-800 hover:border-gray-500"}`}
              title="Alternar Gigantamax"
            >
              <img referrerPolicy="no-referrer"src={GMAX_ICON_URL} className={`w-4 h-4 drop-shadow-md transition-all rendering-pixelated ${activeForm === "gmax" ? "opacity-100" : "opacity-40 grayscale"}`} alt="Gmax" />
            </button>
          )}
        </div>

        {/* Canto Superior Direito - Shiny */}
        <div className="absolute top-2 right-2 flex gap-1 z-10">
          <button
            onClick={handleToggleShiny}
            className={`p-1.5 rounded-full transition-all border-2 ${isShiny ? "bg-yellow-900/50 border-poke-yellow shadow-neo text-poke-yellow" : "bg-gray-900 border-gray-800 text-gray-600 hover:border-gray-500"}`}
            title="Alternar Shiny"
          >
            <Sparkles size={14} className="drop-shadow-sm" fill={isShiny ? "currentColor" : "none"} />
          </button>
        </div>

        {/* Sprite Central */}
        <div className="flex-1 flex items-center justify-center min-h-[80px]">
          {loading ? (
            <Loader2 className="w-12 h-12 text-gray-600 animate-spin" />
          ) : (
            <img referrerPolicy="no-referrer"src={sprite} alt={pokemon.name} className="w-20 h-20 object-contain rendering-pixelated drop-shadow-xl transition-transform hover:scale-110" />
          )}
        </div>

        {/* Base de Dados e Status */}
        <div className="text-center w-full mt-auto flex flex-col items-center gap-1.5 z-10">

          <div className="flex flex-col items-center gap-1 w-full bg-gray-900 border-2 border-gray-950 rounded-xl p-1 shadow-inner">
            <p className="text-xs font-black text-white truncate uppercase tracking-wider w-full px-1">
              {pokemon.name.replace(/-/g, " ")}{activeForm !== "base" ? ` ${activeForm.replace("mega-", "mega ")}` : ""}
            </p>
            <div className="flex justify-center gap-1.5">
              {renderTypeIcons(currentTypes)}
            </div>
          </div>

          {/* Habilidade */}
          <div className="w-full flex items-center justify-center">
            {localAbility?.name ? (
              <span
                className="text-[9px] font-black uppercase tracking-wider bg-gray-950 text-[#00E5FF] border-2 border-gray-800 px-2 py-1 rounded-lg truncate w-full shadow-inner cursor-help"
                title={localAbility.effect_short || "Descrição Indisponível"}
              >
                {localAbility.name}
              </span>
            ) : (
              <span className="text-[9px] font-black uppercase tracking-wider text-gray-600 bg-gray-950 border-2 border-gray-900 px-2 py-1 rounded-lg w-full">
                {loading ? "Buscando..." : "Sem Habilidade"}
              </span>
            )}
          </div>

          {/* NOVO: Item Equipado Interativo */}
          <div className="w-full flex items-center justify-center">
            {heldItemName ? (
              <button
                onClick={(e) => { e.stopPropagation(); setIsItemModalOpen(true); }}
                className="w-full flex items-center justify-center gap-1.5 bg-gray-950 border-2 border-gray-800 hover:border-poke-yellow hover:bg-gray-900 rounded-lg px-2 py-1 shadow-inner cursor-pointer transition-colors active:translate-y-px"
                title={itemInfo?.effect || heldItemName}
              >
                {itemInfo?.sprite ? (
                  <img referrerPolicy="no-referrer"src={itemInfo.sprite} alt={heldItemName} className="w-4 h-4 object-contain rendering-pixelated shrink-0" />
                ) : (
                  <Package size={11} className="text-poke-yellow shrink-0" />
                )}
                <span className="text-[9px] font-black uppercase tracking-wider text-poke-yellow truncate">
                  {heldItemName.replace(/-/g, " ")}
                </span>
              </button>
            ) : (
              <button
                onClick={(e) => { e.stopPropagation(); setIsItemModalOpen(true); }}
                className="w-full flex items-center justify-center gap-1.5 bg-gray-900 border-2 border-dashed border-gray-700 hover:border-poke-yellow hover:bg-gray-800 rounded-lg px-2 py-1 shadow-inner cursor-pointer transition-colors group active:translate-y-px"
              >
                <Plus size={11} className="text-gray-500 group-hover:text-poke-yellow transition-colors" strokeWidth={3} />
                <span className="text-[9px] font-black uppercase tracking-wider text-gray-500 group-hover:text-poke-yellow truncate transition-colors">
                  Equipar Item
                </span>
              </button>
            )}
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-3 gap-x-1 gap-y-1 text-[8px] bg-gray-950 p-1.5 rounded-xl border-2 border-gray-900 w-full shadow-inner mt-0.5">
            {renderStat("HP", "hp", actualBaseStats.hp)}
            {renderStat("Atk", "atk", actualBaseStats.atk)}
            {renderStat("Def", "def", actualBaseStats.def)}
            {renderStat("SpA", "spa", actualBaseStats.spa)}
            {renderStat("SpD", "spd", actualBaseStats.spd)}
            {renderStat("Spe", "spe", actualBaseStats.spe)}
          </div>

          {/* Botões de Ação Inferiores */}
          <div className="flex justify-between items-center w-full mt-1 gap-2">
            <button
              onClick={onEdit}
              className="flex-1 flex items-center justify-center gap-1.5 text-[10px] font-black uppercase tracking-wider bg-blue-600 text-white border-2 border-gray-950 hover:bg-blue-500 py-1.5 rounded-xl transition-all shadow-neo active:translate-y-0.5 active:shadow-none"
            >
              <PenLine size={12} /> Editar
            </button>

            <p className="text-[9px] font-black text-gray-400 capitalize bg-gray-900 px-2 py-1.5 rounded-xl border-2 border-gray-950 shadow-inner flex items-center justify-center flex-1">
              {nature} LVL {level}
            </p>

            <button
              onClick={onRemove}
              className="text-white hover:text-red-100 flex items-center justify-center p-1.5 bg-red-600 border-2 border-gray-950 hover:bg-red-500 rounded-xl transition-all shadow-neo active:translate-y-0.5 active:shadow-none"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Renderiza o Modal de Seleção de Itens se estiver aberto */}
      {isItemModalOpen && (
        <ItemSelectorModal
          selectedFormat={selectedFormat}
          onClose={() => setIsItemModalOpen(false)}
          onSelect={handleSelectItem}
        />
      )}
    </>
  );
}