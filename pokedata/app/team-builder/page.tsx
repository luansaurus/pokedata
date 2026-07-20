"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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
  const router = useRouter();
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

  const [isThemeDropdownOpen, setIsThemeDropdownOpen] = useState(false);
  const [isFormatDropdownOpen, setIsFormatDropdownOpen] = useState(false);

  const [activeSlotIndex, setActiveSlotIndex] = useState<number | null>(null);
  const [isSelectorOpen, setIsSelectorOpen] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isRandomizerOpen, setIsRandomizerOpen] = useState(false);
  const [teamToDelete, setTeamToDelete] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ message: string, type: 'success' | 'error' } | null>(null);

  // CONTROLE DE ALTERAÇÕES NÃO SALVAS
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showUnsavedModal, setShowUnsavedModal] = useState(false);
  const [pendingAction, setPendingAction] = useState<string | null>(null);

  const showNotification = (message: string, type: 'success' | 'error') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3500);
  };

  // Previne recarregar a página / fechar aba nativamente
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
      setHasUnsavedChanges(false); 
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
    setHasUnsavedChanges(false); 
    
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
    setHasUnsavedChanges(false);
    setViewMode("editor");
  };

  const handleFormatChange = (val: string) => {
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
      ability: null, nature: NATURES[0], item: null, tera_type: null, level: 50,
      evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }, ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
      build: { activeForm: "base", isShiny: false, level: 50, nature: NATURES[0], moves: [null, null, null, null], evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }, ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 } }
    };
    setTeamMembers(newTeam);
    setIsSelectorOpen(false);
    setActiveSlotIndex(null);
    setHasUnsavedChanges(true);
  };

  // Função centralizada para processar as navegações (Header e Botão Voltar)
  const processNavigation = (action: string) => {
    if (hasUnsavedChanges) {
      setPendingAction(action);
      setShowUnsavedModal(true);
    } else {
      executeAction(action);
    }
  };

  const executeAction = async (action: string) => {
    if (action === "dashboard") {
      setViewMode("dashboard");
    } else if (action === "logout") {
      await supabase.auth.signOut();
      router.push("/login");
    } else {
      router.push(action);
    }
  };

  const confirmDiscardChanges = () => {
    setHasUnsavedChanges(false);
    setShowUnsavedModal(false);
    if (pendingAction) {
      executeAction(pendingAction);
      setPendingAction(null);
    }
  };

  const selectedGameObj = dbGames.find(g => g.api_name === selectedFormat);

  return (
    <div className="min-h-screen bg-gray-900 text-white pb-10 relative font-sans">
      {/* Passando o processNavigation para o Header */}
      <Header onNavigate={processNavigation} />
      
      {notification && (
        <div className={`fixed top-24 right-6 z-[100] px-6 py-4 rounded-2xl shadow-neo border-4 border-gray-950 flex items-center gap-3 animate-fade-in ${notification.type === 'error' ? 'bg-red-500 text-white' : 'bg-[#00E5FF] text-gray-950'}`}>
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

      {teamToDelete && (
        <div className="fixed inset-0 z-50 bg-gray-950/80 flex items-center justify-center p-4 animate-fade-in backdrop-blur-sm">
          <div className="bg-gray-800 border-4 border-gray-950 p-8 rounded-3xl max-w-sm w-full text-center shadow-neo">
            <div className="bg-red-500 border-4 border-gray-950 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
              <Trash2 className="w-10 h-10 text-white" />
            </div>
            <h3 className="text-2xl font-black uppercase tracking-widest text-white mb-2">Excluir Time?</h3>
            <p className="text-gray-400 text-sm mb-8 font-bold">Essa ação não pode ser desfeita.</p>
            <div className="flex gap-3">
              <button onClick={() => setTeamToDelete(null)} className="flex-1 py-3 bg-gray-700 border-4 border-gray-950 text-white font-black uppercase tracking-wider rounded-xl hover:bg-gray-600 transition-all shadow-neo active:translate-y-1 active:shadow-none">Cancelar</button>
              <button onClick={confirmDeleteTeam} className="flex-1 py-3 bg-red-600 border-4 border-gray-950 text-white font-black uppercase tracking-wider rounded-xl hover:bg-red-500 transition-all shadow-neo active:translate-y-1 active:shadow-none">Excluir</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Alterações Não Salvas */}
      {showUnsavedModal && (
        <div className="fixed inset-0 z-[100] bg-gray-950/80 flex items-center justify-center p-4 animate-fade-in backdrop-blur-sm">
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

      <main className="max-w-7xl mx-auto px-4 py-8 animate-fade-in">
        {viewMode === "dashboard" ? (
          <div className="space-y-8">
            <div className="bg-gray-800 border-4 border-gray-950 p-6 rounded-3xl shadow-neo flex flex-col md:flex-row justify-between items-center gap-4">
              <div>
                <h1 className="text-3xl font-black uppercase tracking-widest text-white flex items-center gap-3">
                  <Swords className="text-[#00E5FF]" size={32} /> Meus Times
                </h1>
                <p className="text-gray-400 font-bold text-sm">Gerencie suas estratégias competitivas.</p>
              </div>
              <button onClick={handleCreateNewTeam} className="bg-blue-600 hover:bg-blue-500 border-4 border-gray-950 text-white px-6 py-3 rounded-xl font-black uppercase tracking-wider transition-all shadow-neo active:translate-y-1 active:shadow-none flex items-center gap-2 w-full md:w-auto justify-center">
                <Plus size={20} /> Criar Novo
              </button>
            </div>

            {loadingTeams ? (
              <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#00E5FF] w-12 h-12" /></div>
            ) : userTeams.length === 0 ? (
              <div className="text-center py-20 bg-gray-800 border-4 border-gray-950 border-dashed rounded-3xl shadow-neo">
                <Swords className="w-16 h-16 text-gray-600 mx-auto mb-4 opacity-50" />
                <h2 className="text-xl font-black uppercase tracking-widest text-gray-400">Nenhum time criado.</h2>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {userTeams.map(team => (
                  <div 
                    key={team.id} 
                    className="bg-gray-800 border-4 rounded-3xl p-5 shadow-neo transition-transform hover:-translate-y-1 cursor-pointer group flex flex-col relative overflow-hidden" 
                    style={{ borderColor: TYPE_COLORS[team.theme_color || 'normal'] }} 
                    onClick={() => handleEditTeam(team)}
                  >
                    <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundColor: TYPE_COLORS[team.theme_color || 'normal'] }} />
                    
                    <div className="flex justify-between items-start mb-4 relative z-10">
                      <div>
                        <h3 className="font-black text-xl text-white uppercase tracking-widest truncate max-w-[200px]">{team.name}</h3>
                        <span className="text-[10px] font-black uppercase tracking-widest bg-gray-950 px-2 py-1 rounded-lg text-[#00E5FF] mt-1 inline-block border-2 border-gray-800 shadow-inner">
                          {team.format ? team.format.replace(/-/g, " ") : "Formato Livre"}
                        </span>
                      </div>
                      <button className="text-gray-500 hover:text-white p-2 bg-gray-950 border-2 border-gray-800 hover:bg-red-600 hover:border-gray-950 rounded-xl transition-all shadow-sm active:translate-y-0.5 active:shadow-none" onClick={(e) => { e.stopPropagation(); setTeamToDelete(team.id); }}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                    
                    {team.description && (
                      <p className="text-xs text-gray-400 mb-4 line-clamp-2 font-bold relative z-10 bg-gray-950/40 p-2 rounded-lg border border-gray-800">"{team.description}"</p>
                    )}

                    <div className="bg-gray-950 rounded-2xl p-3 grid grid-cols-6 gap-1.5 h-16 items-center relative z-10 border-4 border-gray-900 shadow-inner mt-auto">
                      {[0, 1, 2, 3, 4, 5].map(i => {
                        const member = team.team_pokemon[i];
                        return (
                          <div key={i} className="aspect-square bg-gray-800 rounded-lg flex items-center justify-center border-2 border-gray-700 relative overflow-hidden">
                            {member && <Sparkles size={10} className={`absolute top-0.5 right-0.5 z-10 ${member.is_shiny ? "text-poke-yellow" : "text-gray-600 opacity-30"}`} fill={member.is_shiny ? "currentColor" : "none"} />}
                            
                            {member?.active_form === 'mega' && (
                              <div className="absolute top-0.5 left-0.5 bg-gray-950 rounded-full p-px border border-purple-500 z-10 shadow-sm">
                                <img src="https://archives.bulbagarden.net/media/upload/c/cd/Mega_Evolution_key_stone_icon.png" className="w-2.5 h-2.5 rendering-pixelated" alt="Mega" />
                              </div>
                            )}
                            {member?.active_form === 'gmax' && (
                              <div className="absolute top-0.5 left-0.5 bg-gray-950 rounded-full p-px border border-red-500 z-10 shadow-sm">
                                <img src="https://images-wixmp-ed30a86b8c4ca887773594c2.wixmp.com/f/e8ddc4da-23dd-4502-b65b-378c9cfe5efa/dffv4gc-26ecc0c6-34dd-49ec-a93a-7360dd5a95fc.png/v1/fill/w_1280,h_1280/gigantamax_icon_by_jormxdos_dffv4gc-fullview.png?token=eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1cm46YXBwOjdlMGQxODg5ODIyNjQzNzNhNWYwZDQxNWVhMGQyNmUwIiwiaXNzIjoidXJuOmFwcDo3ZTBkMTg4OTgyMjY0MzczYTVmMGQ0MTVlYTBkMjZlMCIsIm9iaiI6W1t7ImhlaWdodCI6Ijw9MTI4MCIsInBhdGgiOiIvZi9lOGRkYzRkYS0yM2RkLTQ1MDItYjY1Yi0zNzhjOWNmZTVlZmEvZGZmdjRnYy0yNmVjYzBjNi0zNGRkLTQ5ZWMtYTkzYS03MzYwZGQ1YTk1ZmMucG5nIiwid2lkdGgiOiI8PTEyODAifV1dLCJhdWQiOlsidXJuOnNlcnZpY2U6aW1hZ2Uub3BlcmF0aW9ucyJdfQ.upz_uLqCRF7S-DJzDuL5PH6jled4GkiHebFWE0-fMSM" className="w-2.5 h-2.5 rendering-pixelated" alt="Gmax" />
                              </div>
                            )}
                            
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
          </div>
        ) : (
          <div className="space-y-8">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 border-4 border-gray-950 bg-gray-800 p-6 rounded-3xl shadow-neo">
              
              <div className="flex-1 w-full flex flex-col gap-5">
                <button 
                  onClick={() => processNavigation("dashboard")} 
                  className="text-gray-400 hover:text-white flex items-center gap-2 text-[11px] font-black uppercase tracking-widest transition-colors w-max bg-gray-950 border-2 border-gray-900 px-4 py-2 rounded-xl shadow-inner hover:bg-gray-900 active:translate-y-0.5"
                >
                  <ArrowLeft size={16} /> Voltar aos Times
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
                  )}

                  <button onClick={handleSaveTeam} className="bg-blue-600 hover:bg-blue-500 border-4 border-gray-950 text-white px-6 py-3 rounded-2xl font-black uppercase tracking-wider transition-all shadow-neo active:translate-y-1 active:shadow-none flex items-center gap-2 w-full lg:w-auto justify-center">
                    <Save size={18} /> Salvar Time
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
                               } catch(e) { console.error(e); }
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
              <TeamRandomizerModal selectedFormat={selectedFormat} currentTeam={teamMembers} onClose={() => setIsRandomizerOpen(false)} onApply={(newTeam:any) => { setTeamMembers(newTeam); setHasUnsavedChanges(true); setIsRandomizerOpen(false); }} />
            )}
          </div>
        )}
      </main>
    </div>
  );
}