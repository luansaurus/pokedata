"use client";

import { useState, useEffect, useRef } from "react";
import Header from "../../components/Header";
import { supabase } from "../../lib/supabase";
import { Gamepad2, Dices, Save, Swords, PenLine, Plus, Trash2, ArrowLeft, Loader2, AlertTriangle, CheckCircle2, Sparkles, Palette, AlignLeft, ChevronDown } from "lucide-react";
import { useUser } from "../../contexts/UserContext";

import TeamSlot from "../../components/team-builder/TeamSlot";
import PokemonSelectorModal from "../../components/team-builder/PokemonSelectorModal";
import PokemonEditorModal from "../../components/team-builder/PokemonEditorModal";
import TeamRandomizerModal from "../../components/team-builder/TeamRandomizerModal";
import TeamAnalysis from "../../components/team-builder/TeamAnalysis";

interface GameInfo { id: number; api_name: string; title: string; }

const NATURES = [
  { name: "Hardy", plus: "none", minus: "none" }, { name: "Docile", plus: "none", minus: "none" },
  { name: "Serious", plus: "none", minus: "none" }, { name: "Bashful", plus: "none", minus: "none" }, { name: "Quirky", plus: "none", minus: "none" },
  { name: "Lonely", plus: "atk", minus: "def" }, { name: "Brave", plus: "atk", minus: "spe" }, { name: "Adamant", plus: "atk", minus: "spa" }, { name: "Naughty", plus: "atk", minus: "spd" },
  { name: "Bold", plus: "def", minus: "atk" }, { name: "Relaxed", plus: "def", minus: "spe" }, { name: "Impish", plus: "def", minus: "spa" }, { name: "Lax", plus: "def", minus: "spd" },
  { name: "Modest", plus: "spa", minus: "atk" }, { name: "Mild", plus: "spa", minus: "def" }, { name: "Quiet", plus: "spa", minus: "spe" }, { name: "Rash", plus: "spa", minus: "spd" },
  { name: "Calm", plus: "spd", minus: "atk" }, { name: "Gentle", plus: "spd", minus: "def" }, { name: "Sassy", plus: "spd", minus: "spe" }, { name: "Careful", plus: "spd", minus: "spa" },
  { name: "Timid", plus: "spe", minus: "atk" }, { name: "Hasty", plus: "spe", minus: "def" }, { name: "Jolly", plus: "spe", minus: "spa" }, { name: "Naive", plus: "spe", minus: "spd" }
];

const TYPE_COLORS: Record<string, string> = {
  normal: "#A8A77A", fire: "#EE8130", water: "#6390F0", electric: "#F7D02C",
  grass: "#7AC74C", ice: "#96D9D6", fighting: "#C22E28", poison: "#A33EA1",
  ground: "#E2BF65", flying: "#A98FF3", psychic: "#F95587", bug: "#A6B91A",
  rock: "#B6A136", ghost: "#735797", dragon: "#6F35FC", dark: "#705848",
  steel: "#B7B7CE", fairy: "#D685AD"
};

export default function TeamBuilderPage() {
  const { profile } = useUser();
  
  const [viewMode, setViewMode] = useState<"dashboard" | "editor">("dashboard");
  const [userTeams, setUserTeams] = useState<any[]>([]);
  const [loadingTeams, setLoadingTeams] = useState(true);

  const [currentTeamId, setCurrentTeamId] = useState<string | null>(null);
  const [dbGames, setDbGames] = useState<GameInfo[]>([]);
  const [selectedFormat, setSelectedFormat] = useState<string>("");
  const [teamName, setTeamName] = useState("Meu Time Competitivo");
  const [teamDescription, setTeamDescription] = useState("");
  const [themeColor, setThemeColor] = useState("normal");
  const [isFormatLoaded, setIsFormatLoaded] = useState(false);
  const [teamMembers, setTeamMembers] = useState<any[]>([null, null, null, null, null, null]);

  // Estados dos Menus Customizados
  const [isThemeDropdownOpen, setIsThemeDropdownOpen] = useState(false);
  const [isFormatDropdownOpen, setIsFormatDropdownOpen] = useState(false);

  const [activeSlotIndex, setActiveSlotIndex] = useState<number | null>(null);
  const [isSelectorOpen, setIsSelectorOpen] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isRandomizerOpen, setIsRandomizerOpen] = useState(false);
  const [teamToDelete, setTeamToDelete] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ message: string, type: 'success' | 'error' } | null>(null);

  const showNotification = (message: string, type: 'success' | 'error') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3500);
  };

  useEffect(() => {
    const fetchUserTeams = async () => {
      setLoadingTeams(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoadingTeams(false); return; }
      
      const { data, error } = await supabase
        .from("teams")
        .select(`
          id, name, format, theme_color, description,
          team_pokemon (
            id, level, nature, is_shiny, active_form, ability_id, created_at,
            ev_hp, ev_atk, ev_def, ev_spa, ev_spd, ev_spe,
            iv_hp, iv_atk, iv_def, iv_spa, iv_spd, iv_spe,
            team_pokemon_moves ( slot, move:move_id ( id, name, effect_short, power, accuracy, pp, damage_class, type ( name, color, icon ) ) ),
            ability:ability_id ( id, name, effect_short ),
            pokemon:pokemon_id ( 
              id, name, sprite_default, sprite_shiny, has_mega, has_gmax,
              base_hp, base_atk, base_def, base_spa, base_spd, base_spe,
              pokemon_type ( type ( name ) )
            )
          )
        `)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .order("created_at", { foreignTable: "team_pokemon", ascending: true });

      if (error) console.error("Erro ao buscar times:", error);
      else if (data) setUserTeams(data);
      
      setLoadingTeams(false);
    };
    fetchUserTeams();
  }, [viewMode]);

  useEffect(() => {
    const fetchGames = async () => {
      const { data } = await supabase.from("games").select("id, api_name, title").order("id", { ascending: false });
      if (data) {
        setDbGames(data);
        const savedFormat = localStorage.getItem("team_builder_format");
        if (savedFormat && data.find(g => g.api_name === savedFormat)) setSelectedFormat(savedFormat);
        else setSelectedFormat(data[0].api_name);
        setIsFormatLoaded(true);
      }
    };
    fetchGames();
  }, []);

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
    if (!user) return showNotification("Você precisa estar logado para salvar.", "error");
    if (!teamName.trim()) return showNotification("Dê um nome ao seu time!", "error");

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

      const newTeamMembers = [...teamMembers];
      updatedMembers.forEach(savedPoke => {
         const idx = newTeamMembers.findIndex(m => m !== null && m.pokemon_id === savedPoke.pokemon_id);
         if (idx !== -1) newTeamMembers[idx] = savedPoke;
      });
      
      setTeamMembers(newTeamMembers);
      showNotification("Equipe salva com sucesso!", "success");
      setViewMode("dashboard");
    } catch (err) {
      console.error(err);
      showNotification("Erro ao salvar a equipe. Verifique o console.", "error");
    }
  };

  const confirmDeleteTeam = async () => {
    if (!teamToDelete) return;
    const { error } = await supabase.from('teams').delete().eq('id', teamToDelete);
    if (!error) {
      setUserTeams(userTeams.filter(t => t.id !== teamToDelete));
      showNotification("Time excluído permanentemente.", "success");
    } else {
      showNotification("Não foi possível excluir o time.", "error");
    }
    setTeamToDelete(null);
  };

  const handleEditTeam = (team: any) => {
    setCurrentTeamId(team.id);
    setTeamName(team.name);
    setTeamDescription(team.description || "");
    setSelectedFormat(team.format || dbGames[0]?.api_name);
    setThemeColor(team.theme_color || "normal");
    
    const loadedMembers: any[] = [null, null, null, null, null, null]; 
    
    team.team_pokemon.forEach((member: any, index: number) => {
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
          nature: natureObj,
          level: member.level,
          moves: loadedMoves,
          ev_hp: member.ev_hp, ev_atk: member.ev_atk, ev_def: member.ev_def, ev_spa: member.ev_spa, ev_spd: member.ev_spd, ev_spe: member.ev_spe,
          iv_hp: member.iv_hp, iv_atk: member.iv_atk, iv_def: member.iv_def, iv_spa: member.iv_spa, iv_spd: member.iv_spd, iv_spe: member.iv_spe,
          build: { 
            activeForm: member.active_form, isShiny: member.is_shiny, level: member.level, nature: natureObj, moves: loadedMoves,
            evs: { hp: member.ev_hp, atk: member.ev_atk, def: member.ev_def, spa: member.ev_spa, spd: member.ev_spd, spe: member.ev_spe },
            ivs: { hp: member.iv_hp, atk: member.iv_atk, def: member.iv_def, spa: member.iv_spa, spd: member.iv_spd, spe: member.iv_spe }
          }
        };
      }
    });

    setTeamMembers(loadedMembers);
    setViewMode("editor");
  };

  const handleCreateNewTeam = () => {
    setCurrentTeamId(null);
    setTeamName("Novo Time");
    setTeamDescription("");
    setThemeColor("normal");
    setTeamMembers([null, null, null, null, null, null]);
    setViewMode("editor");
  };

  const handleFormatChange = (val: string) => {
    setSelectedFormat(val);
    localStorage.setItem("team_builder_format", val);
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
      ability: null, nature: NATURES[0], item: null, tera_type: null, level: 50,
      evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }, ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
      build: { activeForm: "base", isShiny: false, level: 50, nature: NATURES[0], moves: [null, null, null, null], evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }, ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 } }
    };
    setTeamMembers(newTeam);
    setIsSelectorOpen(false);
    setActiveSlotIndex(null);
  };

  const selectedGameObj = dbGames.find(g => g.api_name === selectedFormat);

  return (
    <div className="min-h-screen bg-gray-900 text-white pb-10 relative">
      <Header />
      
      {notification && (
        <div className={`fixed top-24 right-6 z-[100] px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 animate-fade-in ${notification.type === 'error' ? 'bg-red-500 text-white' : 'bg-green-500 text-white'}`}>
          {notification.type === 'error' ? <AlertTriangle size={20} /> : <CheckCircle2 size={20} />}
          <span className="font-bold">{notification.message}</span>
        </div>
      )}

      {/* Camada invisível para fechar os dropdowns ao clicar fora */}
      {(isThemeDropdownOpen || isFormatDropdownOpen) && (
        <div 
          className="fixed inset-0 z-30" 
          onClick={() => { setIsThemeDropdownOpen(false); setIsFormatDropdownOpen(false); }} 
        />
      )}

      {teamToDelete && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-gray-900 border border-red-500/50 p-8 rounded-3xl max-w-sm w-full text-center shadow-2xl">
            <div className="bg-red-500/20 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
              <Trash2 className="w-10 h-10 text-red-500" />
            </div>
            <h3 className="text-2xl font-bold text-white mb-2">Excluir Time?</h3>
            <p className="text-gray-400 text-sm mb-8">Essa ação não pode ser desfeita.</p>
            <div className="flex gap-3">
              <button onClick={() => setTeamToDelete(null)} className="flex-1 py-3 bg-gray-800 text-white font-bold rounded-xl hover:bg-gray-700 transition-colors">Cancelar</button>
              <button onClick={confirmDeleteTeam} className="flex-1 py-3 bg-red-600 text-white font-bold rounded-xl hover:bg-red-500 transition-colors shadow-lg">Sim, Excluir</button>
            </div>
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-6 py-8 animate-fade-in">
        {viewMode === "dashboard" ? (
          <>
            <div className="flex justify-between items-end border-b border-gray-800 pb-6 mb-8">
              <div>
                <h1 className="text-3xl font-bold mb-2 flex items-center gap-3"><Swords className="text-blue-500" size={32} /> Meus Times</h1>
                <p className="text-gray-400">Gerencie suas equipes para diferentes formatos.</p>
              </div>
              <button onClick={handleCreateNewTeam} className="bg-blue-600 hover:bg-blue-500 text-white px-5 py-3 rounded-xl font-bold transition-colors shadow-lg flex items-center gap-2">
                <Plus size={20} /> Criar Novo Time
              </button>
            </div>

            {loadingTeams ? (
              <div className="flex justify-center py-20"><Loader2 className="animate-spin text-blue-500 w-10 h-10" /></div>
            ) : userTeams.length === 0 ? (
              <div className="text-center py-20 bg-gray-800/30 rounded-3xl border border-dashed border-gray-700">
                <Swords className="w-16 h-16 text-gray-600 mx-auto mb-4 opacity-50" />
                <h2 className="text-xl font-bold text-gray-300">Nenhum time criado ainda.</h2>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {userTeams.map(team => (
                  <div 
                    key={team.id} 
                    className="bg-gray-800 border-4 rounded-3xl p-5 shadow-lg transition-all group cursor-pointer hover:-translate-y-1 relative overflow-hidden" 
                    style={{ borderColor: TYPE_COLORS[team.theme_color || 'normal'] }} 
                    onClick={() => handleEditTeam(team)}
                  >
                    <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundColor: TYPE_COLORS[team.theme_color || 'normal'] }} />
                    
                    <div className="flex justify-between items-start mb-4 relative z-10">
                      <div>
                        <h3 className="font-bold text-lg text-white group-hover:text-blue-400 transition-colors">{team.name}</h3>
                        <span className="text-xs font-mono bg-gray-950 px-2 py-1 rounded text-gray-300 mt-1 inline-block capitalize border border-gray-700">{team.format ? team.format.replace(/-/g, " ") : "Formato Livre"}</span>
                      </div>
                      <button className="text-gray-500 hover:text-red-500 p-1.5 bg-gray-900 hover:bg-red-500/20 rounded-lg transition-colors border border-gray-700" onClick={(e) => { e.stopPropagation(); setTeamToDelete(team.id); }}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                    
                    {team.description && (
                       <p className="text-xs text-gray-400 mb-4 line-clamp-2 italic relative z-10 bg-gray-900/50 p-2 rounded-lg border border-gray-700/50">"{team.description}"</p>
                    )}

                    <div className="bg-gray-900/80 rounded-xl p-3 grid grid-cols-6 gap-2 h-16 items-center relative z-10 border border-gray-700">
                      {[0, 1, 2, 3, 4, 5].map(i => {
                        const member = team.team_pokemon[i];
                        return (
                          <div key={i} className="aspect-square bg-gray-800 rounded-lg flex items-center justify-center border border-gray-700/50 relative overflow-hidden">
                            {member && <Sparkles size={10} className={`absolute top-1 right-1 z-10 ${member.is_shiny ? "text-yellow-400" : "text-gray-600 opacity-30"}`} fill={member.is_shiny ? "currentColor" : "none"} />}
                            {member?.active_form === 'mega' && <img src="https://archives.bulbagarden.net/media/upload/c/cd/Mega_Evolution_key_stone_icon.png" className="absolute top-1 left-1 w-3.5 h-3.5 opacity-90 drop-shadow-md z-10" alt="Mega" />}
                            
                            {member?.pokemon?.sprite_default ? (
                              <img src={member.is_shiny ? (member.pokemon.sprite_shiny || member.pokemon.sprite_default) : member.pokemon.sprite_default} alt="Sprite" className="w-full h-full object-contain rendering-pixelated drop-shadow-md" />
                            ) : (<span className="text-gray-600 text-[10px]">+</span>)}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="flex flex-col lg:flex-row lg:items-start justify-between mb-8 gap-6 border-b border-gray-800 pb-6 bg-gray-800/30 p-6 rounded-3xl border shadow-lg">
              
              <div className="flex-1 w-full flex flex-col gap-4">
                <button onClick={() => setViewMode("dashboard")} className="text-gray-400 hover:text-white flex items-center gap-2 text-sm font-bold transition-colors w-max bg-gray-900 px-3 py-1.5 rounded-lg border border-gray-700">
                  <ArrowLeft size={16} /> Voltar aos Times
                </button>
                
                <div className="flex flex-col gap-3 w-full max-w-2xl">
                  <div className="flex items-center gap-3 bg-gray-900 border border-gray-700 rounded-xl px-4 py-2 focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500 transition-all shadow-inner">
                    <PenLine size={20} className="text-gray-500 shrink-0" />
                    <input 
                      type="text" 
                      value={teamName} 
                      onChange={(e) => setTeamName(e.target.value)} 
                      className="bg-transparent text-2xl sm:text-3xl font-black text-white w-full outline-none placeholder-gray-600" 
                      placeholder="Digite o Nome do Time..." 
                    />
                  </div>
                  
                  <div className="flex items-start gap-3 bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500 transition-all shadow-inner">
                    <AlignLeft size={20} className="text-gray-500 mt-0.5 shrink-0" />
                    <textarea 
                      value={teamDescription} 
                      onChange={(e) => setTeamDescription(e.target.value)} 
                      className="bg-transparent text-sm text-gray-300 w-full outline-none placeholder-gray-600 resize-none h-16 custom-scrollbar leading-relaxed" 
                      placeholder="Adicione anotações, estratégias ou detalhes do time... (Opcional)" 
                    />
                  </div>
                </div>
              </div>
              
              <div className="flex flex-col items-start lg:items-end gap-3 w-full lg:w-auto shrink-0 mt-4 lg:mt-12">
                <div className="flex flex-wrap items-center gap-3 w-full justify-start lg:justify-end">
                  
                  {/* DROPDOWN CUSTOMIZADO: TEMA/COR */}
                  <div className="relative z-40">
                    <button 
                      onClick={() => { setIsThemeDropdownOpen(!isThemeDropdownOpen); setIsFormatDropdownOpen(false); }}
                      className="flex items-center bg-gray-900 border border-gray-700 hover:border-gray-500 rounded-xl px-4 py-2.5 shadow-inner transition-all w-40 justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <Palette size={16} className="text-gray-500" />
                        <div className="w-3 h-3 rounded-full shadow-sm" style={{ backgroundColor: TYPE_COLORS[themeColor] }} />
                        <span className="text-sm font-bold text-white capitalize">{themeColor}</span>
                      </div>
                      <ChevronDown size={14} className="text-gray-500" />
                    </button>

                    {isThemeDropdownOpen && (
                      <div className="absolute top-full left-0 mt-2 w-64 bg-gray-900 border border-gray-700 rounded-xl shadow-2xl p-2 grid grid-cols-2 gap-1 animate-fade-in origin-top-left">
                        {Object.keys(TYPE_COLORS).map(type => (
                          <button 
                            key={type} 
                            onClick={() => { setThemeColor(type); setIsThemeDropdownOpen(false); }}
                            className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${themeColor === type ? "bg-gray-800 ring-1 ring-gray-600" : "hover:bg-gray-800"}`}
                          >
                            <div className="w-3 h-3 rounded-full shadow-sm" style={{ backgroundColor: TYPE_COLORS[type] }} />
                            <span className="text-xs font-bold text-gray-300 capitalize">{type}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* DROPDOWN CUSTOMIZADO: FORMATO */}
                  {isFormatLoaded && (
                    <div className="relative z-40">
                      <button 
                        onClick={() => { setIsFormatDropdownOpen(!isFormatDropdownOpen); setIsThemeDropdownOpen(false); }}
                        className="flex items-center bg-blue-900/20 hover:bg-blue-900/40 border border-blue-500/30 hover:border-blue-500/50 rounded-xl px-4 py-2.5 shadow-inner transition-all gap-3"
                      >
                        <Gamepad2 size={18} className="text-blue-400" />
                        <span className="text-sm font-bold text-blue-300 truncate max-w-[150px]">
                          {selectedGameObj?.title || "Selecionar Formato"}
                        </span>
                        <ChevronDown size={14} className="text-blue-400/50" />
                      </button>

                      {isFormatDropdownOpen && (
                        <div className="absolute top-full right-0 mt-2 w-72 bg-gray-900 border border-gray-700 rounded-xl shadow-2xl p-2 max-h-72 overflow-y-auto custom-scrollbar animate-fade-in origin-top-right">
                          <div className="text-xs font-bold text-gray-500 px-3 py-2 uppercase tracking-wider">Formatos e Jogos</div>
                          {dbGames.map(game => (
                            <button 
                              key={game.api_name} 
                              onClick={() => { handleFormatChange(game.api_name); setIsFormatDropdownOpen(false); }}
                              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors mb-1 ${selectedFormat === game.api_name ? "bg-blue-600 text-white font-bold" : "text-gray-300 hover:bg-gray-800"}`}
                            >
                              {game.title}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Botão Salvar Principal */}
                  <button onClick={handleSaveTeam} className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2.5 rounded-xl font-black transition-colors shadow-[0_0_15px_rgba(37,99,235,0.3)] hover:shadow-[0_0_20px_rgba(37,99,235,0.5)] flex items-center gap-2 w-full lg:w-auto justify-center">
                    <Save size={18} /> Salvar Time
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-4">
                <div className="flex justify-between items-center bg-gray-800 p-4 rounded-xl border border-gray-700 shadow-md">
                  <h2 className="font-bold text-lg flex items-center gap-2">
                    Membros da Equipe <span className="text-xs bg-gray-700 text-gray-300 px-2 py-0.5 rounded-full">{teamMembers.filter(m => m !== null).length} / 6</span>
                  </h2>
                  <button onClick={() => setIsRandomizerOpen(true)} className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg font-bold transition-colors text-sm shadow-lg">
                    <Dices size={16} /> Randomizar
                  </button>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-3 gap-4">
                  {teamMembers.map((member, index) => (
                    <div 
                      key={index} 
                      className={`relative min-h-[160px] border-2 rounded-2xl flex flex-col items-center justify-center transition-all group shadow-sm overflow-hidden ${
                        member ? "border-gray-700 bg-gray-800" : "border-dashed border-gray-700 bg-gray-900/40 text-gray-500 hover:text-white hover:border-gray-500 hover:bg-gray-800/50 cursor-pointer"
                      }`}
                    >
                      {member ? (
                        <TeamSlot 
                          pokemon={member} 
                          onEdit={() => handleSlotClick(index)}
                          onRemove={(e: any) => handleRemovePokemon(index, e)}
                          onUpdate={async (updated: any) => {
                            const optimisticTeam = [...teamMembers];
                            optimisticTeam[index] = updated;
                            setTeamMembers(optimisticTeam);

                            if (currentTeamId) {
                               try {
                                   const savedPoke = await syncSinglePokemonToDB(updated, currentTeamId);
                                   setTeamMembers(prev => {
                                      const newTeam = [...prev];
                                      newTeam[index] = savedPoke;
                                      return newTeam;
                                   });
                               } catch(e) { console.error(e); }
                            }
                          }}
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center" onClick={() => handleSlotClick(index)}>
                          <Plus size={32} className="mb-2 group-hover:scale-125 transition-transform" />
                          <span className="font-bold text-sm tracking-wider uppercase">Adicionar</span>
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
                    let tId = currentTeamId;
                    
                    if (!tId) {
                       const { data: { user } } = await supabase.auth.getUser();
                       const teamPayload = { 
                          name: teamName, 
                          format: selectedFormat, 
                          theme_color: themeColor,
                          description: teamDescription
                       };
                       const { data, error } = await supabase.from('teams')
                          .insert({ user_id: user?.id, ...teamPayload })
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
              <TeamRandomizerModal selectedFormat={selectedFormat} currentTeam={teamMembers} onClose={() => setIsRandomizerOpen(false)} onApply={(newTeam:any) => { setTeamMembers(newTeam); setIsRandomizerOpen(false); }} />
            )}
          </>
        )}
      </main>
    </div>
  );
}