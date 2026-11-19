"use client";

import { useEffect, useState } from "react";
import {
  Gamepad2, Dices, Save, PenLine, Plus, ArrowLeft, X,
  AlertTriangle, CheckCircle2, Palette, AlignLeft, ChevronDown, Lock, Loader2
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import { NATURES, TYPE_COLORS } from "../../lib/teamBuilderConstants";

import TeamSlot from "./TeamSlot";
import PokemonSelectorModal from "./PokemonSelectorModal";
import PokemonEditorModal from "./PokemonEditorModal";
import TeamRandomizerModal from "./TeamRandomizerModal";
import TeamAnalysis from "./TeamAnalysis";
import AuthPromptModal from "../AuthPromptModal";

interface GameInfo { id: number; api_name: string; title: string; supports_mega: boolean; supports_gmax: boolean; }

interface TeamEditorProps {
  variant?: "page" | "modal";
  initialTeam?: any | null;
  lockedFormat?: string;
  onClose: () => void;
  onSaved?: () => void;
  onUnsavedChange?: (hasChanges: boolean) => void;
}

export default function TeamEditor({
  variant = "page",
  initialTeam = null,
  lockedFormat,
  onClose,
  onSaved,
  onUnsavedChange,
}: TeamEditorProps) {
  const [currentTeamId, setCurrentTeamId] = useState<string | null>(null);
  const [dbGames, setDbGames] = useState<GameInfo[]>([]);
  const [selectedFormat, setSelectedFormat] = useState<string>(lockedFormat || "");
  const [teamName, setTeamName] = useState("Novo Time");
  const [teamDescription, setTeamDescription] = useState("");
  const [themeColor, setThemeColor] = useState("normal");
  const [isFormatLoaded, setIsFormatLoaded] = useState(false);
  const [teamMembers, setTeamMembers] = useState<any[]>([null, null, null, null, null, null]);

  const [isThemeDropdownOpen, setIsThemeDropdownOpen] = useState(false);
  const [isFormatDropdownOpen, setIsFormatDropdownOpen] = useState(false);

  const [activeSlotIndex, setActiveSlotIndex] = useState<number | null>(null);
  const [isSelectorOpen, setIsSelectorOpen] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isRandomizerOpen, setIsRandomizerOpen] = useState(false);
  const [notification, setNotification] = useState<{ message: string, type: 'success' | 'error' } | null>(null);

  const [hasUnsavedChanges, setHasUnsavedChangesState] = useState(false);
  const [showUnsavedModal, setShowUnsavedModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Controla os estados de feedback visual da persistência
  const [isSaving, setIsSaving] = useState<'idle' | 'saving' | 'saved'>('idle');

  const setHasUnsavedChanges = (v: boolean) => {
    setHasUnsavedChangesState(v);
    onUnsavedChange?.(v);
  };

  const showNotification = (message: string, type: 'success' | 'error') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3500);
  };

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  useEffect(() => {
    const fetchGames = async () => {
      const { data } = await supabase.from("games").select("id, api_name, title, supports_mega, supports_gmax").order("id", { ascending: false });
      if (data) {
        setDbGames(data);
        if (lockedFormat) {
          setSelectedFormat(lockedFormat);
        } else {
          const savedFormat = localStorage.getItem("team_builder_format");
          if (savedFormat && data.find(g => g.api_name === savedFormat)) setSelectedFormat(savedFormat);
          else setSelectedFormat(data[0]?.api_name || "");
        }
        setIsFormatLoaded(true);
      }
    };
    fetchGames();
  }, [lockedFormat]);

  useEffect(() => {
    if (initialTeam) {
      setCurrentTeamId(initialTeam.id);
      setTeamName(initialTeam.name);
      setTeamDescription(initialTeam.description || "");
      setSelectedFormat(lockedFormat || initialTeam.format || "");
      setThemeColor(initialTeam.theme_color || "normal");
      setHasUnsavedChanges(false);

      const loadedMembers: any[] = [null, null, null, null, null, null];

      initialTeam.team_pokemon?.forEach((member: any, index: number) => {
        if (index < 6 && member.pokemon) {
          const loadedMoves: any[] = [null, null, null, null];
          member.team_pokemon_moves?.forEach((m: any) => {
            if (m.slot >= 1 && m.slot <= 4 && m.move) {
              loadedMoves[m.slot - 1] = {
                id: m.move.id, name: m.move.name, damage_class: m.move.damage_class,
                power: m.move.power, accuracy: m.move.accuracy, pp: m.move.pp, effect_short: m.move.effect_short,
                type: { name: m.move.type?.name, color: m.move.type?.color, icon: m.move.type?.icon }
              };
            }
          });

          const mappedTypes = member.pokemon.pokemon_type?.map((pt: any) => pt.type?.name) || [];
          const natureObj = NATURES.find(n => n.name === member.nature) || { name: member.nature || "Hardy", plus: "none", minus: "none" };

          loadedMembers[index] = {
            id: member.id,
            pokemon_id: member.pokemon.id,
            name: member.pokemon.name,
            sprite_default: member.pokemon.sprite_default,
            sprite_shiny: member.pokemon.sprite_shiny,
            has_mega: member.pokemon.has_mega,
            has_gmax: member.pokemon.has_gmax,
            base_hp: member.pokemon.base_hp, base_atk: member.pokemon.base_atk, base_def: member.pokemon.base_def,
            base_spa: member.pokemon.base_spa, base_spd: member.pokemon.base_spd, base_spe: member.pokemon.base_spe,
            types: mappedTypes,
            is_shiny: member.is_shiny,
            active_form: member.active_form,
            ability: member.ability ? { id: member.ability.id, name: member.ability.name, effect_short: member.ability.effect_short } : null,
            ability_id: member.ability_id,
            held_item: member.held_item,
            nature: natureObj,
            level: member.level,
            moves: loadedMoves,
            ev_hp: member.ev_hp, ev_atk: member.ev_atk, ev_def: member.ev_def, ev_spa: member.ev_spa, ev_spd: member.ev_spd, ev_spe: member.ev_spe,
            iv_hp: member.iv_hp, iv_atk: member.iv_atk, iv_def: member.iv_def, iv_spa: member.iv_spa, iv_spd: member.iv_spd, iv_spe: member.iv_spe,
            build: {
              activeForm: member.active_form, isShiny: member.is_shiny, level: member.level, nature: natureObj, moves: loadedMoves,
              heldItem: member.held_item,
              evs: { hp: member.ev_hp, atk: member.ev_atk, def: member.ev_def, spa: member.ev_spa, spd: member.ev_spd, spe: member.ev_spe },
              ivs: { hp: member.iv_hp, atk: member.iv_atk, def: member.iv_def, spa: member.iv_spa, spd: member.iv_spd, spe: member.iv_spe }
            }
          };
        }
      });

      setTeamMembers(loadedMembers);
    } else {
      setCurrentTeamId(null);
      setTeamName(lockedFormat === "champions" ? "Meu Time Champions" : "Novo Time");
      setTeamDescription("");
      setThemeColor("normal");
      setTeamMembers([null, null, null, null, null, null]);
      setHasUnsavedChanges(false);
      if (lockedFormat) setSelectedFormat(lockedFormat);
    }
  }, [initialTeam, lockedFormat]);

  const syncSinglePokemonToDB = async (pokeToSave: any, tId: string) => {
    const finalEvs = pokeToSave.build?.evs || pokeToSave.evs || pokeToSave;
    const finalIvs = pokeToSave.build?.ivs || pokeToSave.ivs || pokeToSave;
    const finalMoves = pokeToSave.build?.moves || pokeToSave.moves || [];

    let natureString = "Hardy";
    const sourceNature = pokeToSave.build?.nature || pokeToSave.nature;
    if (typeof sourceNature === 'object') natureString = sourceNature.name;
    else if (typeof sourceNature === 'string') natureString = sourceNature;

    const payload = {
      team_id: tId,
      pokemon_id: pokeToSave.pokemon_id,
      level: pokeToSave.build?.level ?? pokeToSave.level ?? 50,
      nature: natureString,
      is_shiny: pokeToSave.build?.isShiny ?? pokeToSave.is_shiny ?? false,
      active_form: pokeToSave.build?.activeForm ?? pokeToSave.active_form ?? 'base',
      ability_id: pokeToSave.ability?.id || pokeToSave.ability_id || null,
      held_item: pokeToSave.build?.heldItem ?? pokeToSave.held_item ?? null,
      ev_hp: finalEvs.hp ?? finalEvs.ev_hp ?? 0, ev_atk: finalEvs.atk ?? finalEvs.ev_atk ?? 0, ev_def: finalEvs.def ?? finalEvs.ev_def ?? 0,
      ev_spa: finalEvs.spa ?? finalEvs.ev_spa ?? 0, ev_spd: finalEvs.spd ?? finalEvs.ev_spd ?? 0, ev_spe: finalEvs.spe ?? finalEvs.ev_spe ?? 0,
      iv_hp: finalIvs.hp ?? finalIvs.iv_hp ?? 31, iv_atk: finalIvs.atk ?? finalIvs.iv_atk ?? 31, iv_def: finalIvs.def ?? finalIvs.iv_def ?? 31,
      iv_spa: finalIvs.spa ?? finalIvs.iv_spa ?? 31, iv_spd: finalIvs.spd ?? finalIvs.iv_spd ?? 31, iv_spe: finalIvs.spe ?? finalIvs.iv_spe ?? 31
    };

    let teamPokemonId = pokeToSave.id;

    if (teamPokemonId) {
      const { error } = await supabase.from('team_pokemon').update(payload).eq('id', teamPokemonId);
      if (error) throw error;
    } else {
      const { data, error } = await supabase.from('team_pokemon').insert(payload).select().single();
      if (error) throw error;
      teamPokemonId = data.id;
      pokeToSave.id = teamPokemonId;
    }

    await supabase.from('team_pokemon_moves').delete().eq('team_pokemon_id', teamPokemonId);

    const movesToInsert: any[] = [];
    finalMoves.forEach((move: any, moveIdx: number) => {
      const moveId = typeof move === 'object' ? (move?.id || move?.move_id) : move;
      if (moveId) {
        movesToInsert.push({ team_pokemon_id: teamPokemonId, move_id: moveId, slot: moveIdx + 1 });
      }
    });

    if (movesToInsert.length > 0) {
      const { error: movesError } = await supabase.from('team_pokemon_moves').insert(movesToInsert);
      if (movesError) throw movesError;
    }

    return pokeToSave;
  };

  const handleSaveTeam = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    if (!teamName.trim()) return showNotification("Dê um nome ao seu time!", "error");

    setIsSaving('saving');

    try {
      let teamId = currentTeamId;

      const teamPayload = {
        name: teamName,
        format: selectedFormat,
        theme_color: themeColor,
        description: teamDescription,
        updated_at: new Date().toISOString()
      };

      if (teamId) {
        await supabase.from('teams').update(teamPayload).eq('id', teamId);
      } else {
        const { data, error } = await supabase.from('teams').insert({ user_id: user.id, ...teamPayload }).select().single();
        if (error) throw error;
        teamId = data.id;
        setCurrentTeamId(data.id);
      }

      const validMembers = teamMembers.filter((m) => m !== null);
      const updatedMembers = await Promise.all(
        validMembers.map(m => syncSinglePokemonToDB(m, teamId!))
      );

      const keptIds = updatedMembers.map(m => m.id).filter(Boolean);
      if (keptIds.length > 0) {
        await supabase.from('team_pokemon').delete().eq('team_id', teamId).not('id', 'in', `(${keptIds.join(',')})`);
      } else {
        await supabase.from('team_pokemon').delete().eq('team_id', teamId);
      }

      setHasUnsavedChanges(false);
      setIsSaving('saved');
      showNotification("Equipe salva com sucesso!", "success");
      onSaved?.();
      
      setTimeout(() => {
        onClose();
        setIsSaving('idle');
      }, 1000);

    } catch (err) {
      console.error(err);
      setIsSaving('idle');
      showNotification("Erro ao salvar a equipe. Verifique o console.", "error");
    }
  };

  const isFormatLocked = !!lockedFormat || (!!initialTeam && initialTeam.format === "champions");

  const handleFormatChange = (val: string) => {
    if (isFormatLocked) return;
    setSelectedFormat(val);
    localStorage.setItem("team_builder_format", val);
    setHasUnsavedChanges(true);
  };

  const handleSlotClick = (index: number) => {
    setActiveSlotIndex(index);
    if (teamMembers[index] === null) setIsSelectorOpen(true);
    else setIsEditorOpen(true);
  };

  const handleRemovePokemon = async (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const pokeToRemove = teamMembers[index];
    if (pokeToRemove?.id) {
      await supabase.from('team_pokemon').delete().eq('id', pokeToRemove.id);
    }
    const newTeam = [...teamMembers];
    newTeam[index] = null;
    setTeamMembers(newTeam);
    setHasUnsavedChanges(true);
  };

  const handleSelectPokemon = (pokemon: any) => {
    if (activeSlotIndex === null) return;
    const newTeam = [...teamMembers];
    newTeam[activeSlotIndex] = {
      pokemon_id: pokemon.id, name: pokemon.name,
      sprite_default: pokemon.sprite_default, sprite_shiny: pokemon.sprite_shiny,
      has_mega: pokemon.has_mega, has_gmax: pokemon.has_gmax,
      base_hp: pokemon.base_hp, base_atk: pokemon.base_atk, base_def: pokemon.base_def,
      base_spa: pokemon.base_spa, base_spd: pokemon.base_spd, base_spe: pokemon.base_spe,
      types: pokemon.pokemon_type?.map((pt: any) => pt.type?.name) || pokemon.types || [],
      is_shiny: false, active_form: "base", moves: [null, null, null, null],
      ability: null, held_item: null, nature: NATURES[0], level: 50,
      evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }, ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
      build: { activeForm: "base", isShiny: false, level: 50, nature: NATURES[0], moves: [null, null, null, null], heldItem: null, evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }, ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 } }
    };
    setTeamMembers(newTeam);
    setIsSelectorOpen(false);
    setActiveSlotIndex(null);
    setHasUnsavedChanges(true);
  };

  const requestClose = () => {
    if (hasUnsavedChanges) setShowUnsavedModal(true);
    else onClose();
  };

  const confirmDiscardChanges = () => {
    setHasUnsavedChanges(false);
    setShowUnsavedModal(false);
    onClose();
  };

  const selectedGameObj = dbGames.find(g => g.api_name === selectedFormat);

  const content = (
    <div className="space-y-8">
      {notification && (
        <div className={`fixed top-24 right-6 z-[110] px-6 py-4 rounded-2xl shadow-neo border-4 border-gray-950 flex items-center gap-3 animate-fade-in ${notification.type === 'error' ? 'bg-red-500 text-white' : 'bg-[#00E5FF] text-gray-950'}`}>
          {notification.type === 'error' ? <AlertTriangle size={20} /> : <CheckCircle2 size={20} />}
          <span className="font-black uppercase tracking-wider text-sm">{notification.message}</span>
        </div>
      )}

      {(isThemeDropdownOpen || isFormatDropdownOpen) && (
        <div
          className="fixed inset-0 z-30"
          onClick={() => { setIsThemeDropdownOpen(false); setIsFormatDropdownOpen(false); }}
        />
      )}

      {showUnsavedModal && (
        <div className="fixed inset-0 z-[120] bg-gray-950/80 flex items-center justify-center p-4 animate-fade-in backdrop-blur-sm">
          <div className="bg-gray-800 border-4 border-gray-950 p-8 rounded-3xl max-w-sm w-full text-center shadow-neo">
            <div className="bg-yellow-500 border-4 border-gray-950 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
              <AlertTriangle className="w-10 h-10 text-gray-950" />
            </div>
            <h3 className="text-2xl font-black uppercase tracking-widest text-white mb-2">Atenção!</h3>
            <p className="text-gray-400 text-sm mb-8 font-bold">Você tem alterações não salvas no time. Deseja sair e descartá-las?</p>
            <div className="flex flex-col gap-3">
              <button onClick={() => setShowUnsavedModal(false)} className="w-full py-3 bg-blue-600 border-4 border-gray-950 text-white font-black uppercase tracking-wider rounded-xl hover:bg-blue-500 transition-all shadow-neo active:translate-y-1 active:shadow-none">
                Continuar Editando
              </button>
              <button onClick={confirmDiscardChanges} className="w-full py-3 bg-gray-700 border-4 border-gray-950 text-red-400 font-black uppercase tracking-wider rounded-xl hover:bg-gray-600 transition-all shadow-neo active:translate-y-1 active:shadow-none">
                Sair sem Salvar
              </button>
            </div>
          </div>
        </div>
      )}

      <AuthPromptModal
        open={showAuthModal}
        title="Salve sua Equipe"
        message="Crie uma conta gratuita para salvar este time na nuvem e acessá-lo de qualquer dispositivo."
        onClose={() => setShowAuthModal(false)}
      />

      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 border-4 border-gray-950 bg-gray-800 p-6 rounded-3xl shadow-neo">

        <div className="flex-1 w-full flex flex-col gap-5">
          <button
            onClick={requestClose}
            className="text-gray-400 hover:text-white flex items-center gap-2 text-[11px] font-black uppercase tracking-widest transition-colors w-max bg-gray-950 border-2 border-gray-900 px-4 py-2 rounded-xl shadow-inner hover:bg-gray-900 active:translate-y-0.5"
          >
            {variant === "modal" ? <X size={16} /> : <ArrowLeft size={16} />}
            {variant === "modal" ? "Fechar" : "Voltar aos Times"}
          </button>

          <div className="flex flex-col gap-4 w-full max-w-2xl">
            <div className="flex items-center gap-3 bg-gray-900 border-4 border-gray-950 rounded-2xl px-4 py-3 focus-within:border-[#00E5FF] transition-all shadow-inner relative">
              <PenLine size={20} className="text-gray-500 shrink-0" />
              <input
                type="text"
                value={teamName}
                onChange={(e) => { setTeamName(e.target.value); setHasUnsavedChanges(true); }}
                className="bg-transparent text-xl md:text-2xl font-black uppercase tracking-wider text-white w-full outline-none placeholder-gray-600"
                placeholder="NOME DO TIME..."
              />
            </div>

            <div className="flex items-start gap-3 bg-gray-900 border-4 border-gray-950 rounded-2xl px-4 py-3 focus-within:border-[#00E5FF] transition-all shadow-inner relative">
              <AlignLeft size={20} className="text-gray-500 mt-0.5 shrink-0" />
              <textarea
                value={teamDescription}
                onChange={(e) => { setTeamDescription(e.target.value); setHasUnsavedChanges(true); }}
                className="bg-transparent text-sm font-bold text-gray-300 w-full outline-none placeholder-gray-600 resize-none h-16 custom-scrollbar leading-relaxed"
                placeholder="Anotações, estratégias ou detalhes..."
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col items-start lg:items-end gap-4 w-full lg:w-auto shrink-0 mt-4 lg:mt-12">
          <div className="flex flex-wrap items-center gap-3 w-full justify-start lg:justify-end">

            <div className="relative z-40">
              <button
                onClick={() => { setIsThemeDropdownOpen(!isThemeDropdownOpen); setIsFormatDropdownOpen(false); }}
                className="flex items-center bg-gray-900 border-4 border-gray-950 rounded-2xl px-4 py-3 shadow-neo transition-all active:translate-y-1 active:shadow-none w-44 justify-between"
              >
                <div className="flex items-center gap-2">
                  <Palette size={16} className="text-gray-500" />
                  <div className="w-3.5 h-3.5 rounded-full border-2 border-gray-950 shadow-inner" style={{ backgroundColor: TYPE_COLORS[themeColor] }} />
                  <span className="text-[11px] font-black uppercase tracking-widest text-white">{themeColor}</span>
                </div>
                <ChevronDown size={14} className="text-gray-500" />
              </button>

              {isThemeDropdownOpen && (
                <div className="absolute top-full left-0 mt-2 w-64 bg-gray-900 border-4 border-gray-950 rounded-2xl shadow-neo p-2 grid grid-cols-2 gap-1 animate-fade-in origin-top-left">
                  {Object.keys(TYPE_COLORS).map(type => (
                    <button
                      key={type}
                      onClick={() => { setThemeColor(type); setHasUnsavedChanges(true); setIsThemeDropdownOpen(false); }}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl transition-colors border-2 ${themeColor === type ? "bg-gray-800 border-gray-700" : "border-transparent hover:bg-gray-800"}`}
                    >
                      <div className="w-3.5 h-3.5 rounded-full border border-gray-950 shadow-inner" style={{ backgroundColor: TYPE_COLORS[type] }} />
                      <span className="text-[10px] font-black uppercase tracking-widest text-gray-300">{type}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {isFormatLoaded && (
              isFormatLocked ? (
                <div className="flex items-center bg-gray-900 border-4 border-gray-950 rounded-2xl px-4 py-3 shadow-neo gap-3 opacity-90">
                  <Lock size={16} className="text-poke-yellow" />
                  <span className="text-[11px] font-black uppercase tracking-widest text-white truncate max-w-[150px]">
                    {selectedGameObj?.title || selectedFormat}
                  </span>
                </div>
              ) : (
                <div className="relative z-40">
                  <button
                    onClick={() => { setIsFormatDropdownOpen(!isFormatDropdownOpen); setIsThemeDropdownOpen(false); }}
                    className="flex items-center bg-gray-900 border-4 border-gray-950 rounded-2xl px-4 py-3 shadow-neo transition-all active:translate-y-1 active:shadow-none gap-3"
                  >
                    <Gamepad2 size={18} className="text-[#00E5FF]" />
                    <span className="text-[11px] font-black uppercase tracking-widest text-white truncate max-w-[150px]">
                      {selectedGameObj?.title || "FORMATO"}
                    </span>
                    <ChevronDown size={14} className="text-gray-500" />
                  </button>

                  {isFormatDropdownOpen && (
                    <div className="absolute top-full right-0 mt-2 w-72 bg-gray-900 border-4 border-gray-950 rounded-2xl shadow-neo p-2 max-h-72 overflow-y-auto custom-scrollbar animate-fade-in origin-top-right">
                      <div className="text-[10px] font-black text-gray-500 px-3 py-2 uppercase tracking-widest border-b-2 border-gray-800 mb-2">Formatos</div>
                      {dbGames.map(game => (
                        <button
                          key={game.api_name}
                          onClick={() => { handleFormatChange(game.api_name); setIsFormatDropdownOpen(false); }}
                          className={`w-full text-left px-3 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider transition-colors mb-1 ${selectedFormat === game.api_name ? "bg-[#00E5FF] text-gray-950 shadow-inner" : "text-gray-300 hover:bg-gray-800"}`}
                        >
                          {game.title}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            )}

            {/* BOTÃO DE SALVAR INTERATIVO E ANIMADO */}
            <button 
              onClick={handleSaveTeam} 
              disabled={isSaving !== 'idle'}
              className={`border-4 border-gray-950 px-6 py-3 rounded-2xl font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 w-full lg:w-auto min-w-[160px] ${
                isSaving === 'saving'
                  ? "bg-gray-700 text-gray-400 cursor-not-allowed transform-none shadow-none"
                  : isSaving === 'saved'
                  ? "bg-emerald-600 text-white transform-none shadow-[3px_3px_0px_0px_#000]"
                  : "bg-blue-600 text-white hover:bg-blue-500 shadow-neo active:translate-y-1 active:shadow-none"
              }`}
            >
              {isSaving === 'saving' && (
                <>
                  <Loader2 size={18} className="animate-spin" /> Salvando...
                </>
              )}
              {isSaving === 'saved' && (
                <>
                  <CheckCircle2 size={18} className="animate-bounce" /> Equipe Salva!
                </>
              )}
              {isSaving === 'idle' && (
                <>
                  <Save size={18} /> Salvar Time
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        <div className="xl:col-span-2 space-y-4">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-gray-800 p-5 rounded-3xl border-4 border-gray-950 shadow-neo">
            <h2 className="font-black text-xl uppercase tracking-widest flex items-center gap-2 text-white">
              Equipe <span className="text-[11px] bg-gray-950 border-2 border-gray-900 text-[#00E5FF] px-2 py-1 rounded-lg shadow-inner">{teamMembers.filter(m => m !== null).length} / 6</span>
            </h2>
            <button onClick={() => setIsRandomizerOpen(true)} className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 border-4 border-gray-950 text-white px-5 py-2.5 rounded-xl font-black uppercase tracking-wider transition-all shadow-neo active:translate-y-1 active:shadow-none text-sm w-full sm:w-auto">
              <Dices size={18} /> Randomizar
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5" style={{ willChange: 'transform' }}>
            {teamMembers.map((member, index) => (
              <div
                key={index}
                className={`relative min-h-[220px] border-4 rounded-3xl flex flex-col items-center justify-center transition-all group shadow-neo overflow-hidden ${
                  member ? "border-gray-950 bg-gray-800" : "border-dashed border-gray-800 bg-gray-900 text-gray-600 hover:text-white hover:border-gray-500 hover:bg-gray-800 cursor-pointer hover:-translate-y-1 hover:shadow-none"
                }`}
              >
                {member ? (
                  <TeamSlot
                    pokemon={member}
                    mechanicsEnabled={{ mega: selectedGameObj?.supports_mega ?? false, gmax: selectedGameObj?.supports_gmax ?? false }}
                    selectedFormat={selectedFormat}
                    onEdit={() => handleSlotClick(index)}
                    onRemove={(e: any) => handleRemovePokemon(index, e)}
                    onUpdate={async (updated: any) => {
                      const optimisticTeam = [...teamMembers];
                      optimisticTeam[index] = updated;
                      setTeamMembers(optimisticTeam);
                      setHasUnsavedChanges(true);

                      if (currentTeamId) {
                        try {
                          const savedPoke = await syncSinglePokemonToDB(updated, currentTeamId);
                          setTeamMembers(prev => {
                            const newTeam = [...prev];
                            newTeam[index] = savedPoke;
                            return newTeam;
                          });
                        } catch (e) { console.error(e); }
                      }
                    }}
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center" onClick={() => handleSlotClick(index)}>
                    <div className="bg-gray-800 p-4 rounded-full mb-3 group-hover:bg-blue-600 group-hover:text-white transition-colors border-2 border-transparent group-hover:border-gray-950">
                      <Plus size={32} />
                    </div>
                    <span className="font-black text-[11px] tracking-widest uppercase">Adicionar Slot</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <TeamAnalysis currentTeam={teamMembers} />
        </div>
      </div>

      {isSelectorOpen && (
        <PokemonSelectorModal selectedFormat={selectedFormat} onClose={() => { setIsSelectorOpen(false); setActiveSlotIndex(null); }} onSelect={handleSelectPokemon} />
      )}

      {isEditorOpen && activeSlotIndex !== null && teamMembers[activeSlotIndex] && (
        <PokemonEditorModal
          pokemon={teamMembers[activeSlotIndex]}
          selectedFormat={selectedFormat}
          onClose={() => { setIsEditorOpen(false); setActiveSlotIndex(null); }}
          onSave={async (updatedPokemon: any) => {
            setHasUnsavedChanges(true);
            const { data: { user } } = await supabase.auth.getUser();

            // Visitante: mantém apenas no estado local até clicar em "Salvar Time"
            if (!user) {
              const newTeam = [...teamMembers];
              newTeam[activeSlotIndex!] = updatedPokemon;
              setTeamMembers(newTeam);
              return;
            }

            let tId = currentTeamId;

            if (!tId) {
              const teamPayload = {
                name: teamName,
                format: selectedFormat,
                theme_color: themeColor,
                description: teamDescription
              };
              const { data, error } = await supabase.from('teams')
                .insert({ user_id: user.id, ...teamPayload })
                .select().single();
              if (!error && data) {
                tId = data.id;
                setCurrentTeamId(data.id);
              }
            }

            if (tId) {
              const savedPoke = await syncSinglePokemonToDB(updatedPokemon, tId);
              const newTeam = [...teamMembers];
              newTeam[activeSlotIndex!] = savedPoke;
              setTeamMembers(newTeam);
            } else {
              const newTeam = [...teamMembers];
              newTeam[activeSlotIndex!] = updatedPokemon;
              setTeamMembers(newTeam);
            }
          }}
        />
      )}

      {isRandomizerOpen && (
        <TeamRandomizerModal selectedFormat={selectedFormat} currentTeam={teamMembers} onClose={() => setIsRandomizerOpen(false)} onApply={(newTeam: any) => { setTeamMembers(newTeam); setHasUnsavedChanges(true); setIsRandomizerOpen(false); }} />
      )}
    </div>
  );

  if (variant === "modal") {
    return (
      <div className="fixed inset-0 z-[90] bg-gray-950/90 backdrop-blur-sm flex items-start justify-center p-3 sm:p-6 overflow-y-auto animate-fade-in">
        <div className="w-full max-w-7xl my-4">
          {content}
        </div>
      </div>
    );
  }

  return content;
}