"use client";

import { useState, useEffect } from "react";
import Header from "../../components/Header";
import { supabase } from "../../lib/supabase";
import { Gamepad2, Dices, Save, Swords, PenLine, Plus, Trash2, ArrowLeft, Loader2, AlertTriangle, CheckCircle2 } from "lucide-react";
import { useUser } from "../../contexts/UserContext";

import TeamSlot from "../../components/team-builder/TeamSlot";
import PokemonSelectorModal from "../../components/team-builder/PokemonSelectorModal";
import PokemonEditorModal from "../../components/team-builder/PokemonEditorModal";
import TeamRandomizerModal from "../../components/team-builder/TeamRandomizerModal";
import TeamAnalysis from "../../components/team-builder/TeamAnalysis";

interface GameInfo { id: number; api_name: string; title: string; }

export default function TeamBuilderPage() {
  const { profile } = useUser();
  
  const [viewMode, setViewMode] = useState<"dashboard" | "editor">("dashboard");
  const [userTeams, setUserTeams] = useState<any[]>([]);
  const [loadingTeams, setLoadingTeams] = useState(true);

  const [currentTeamId, setCurrentTeamId] = useState<string | null>(null);
  const [dbGames, setDbGames] = useState<GameInfo[]>([]);
  const [selectedFormat, setSelectedFormat] = useState<string>("");
  const [teamName, setTeamName] = useState("Meu Time Competitivo");
  const [isFormatLoaded, setIsFormatLoaded] = useState(false);
  const [teamMembers, setTeamMembers] = useState<any[]>([null, null, null, null, null, null]);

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
  id, name, format,
  team_pokemon (
    id, level, nature, is_shiny, active_form, ability_id,
    ev_hp, ev_atk, ev_def, ev_spa, ev_spd, ev_spe,
    iv_hp, iv_atk, iv_def, iv_spa, iv_spd, iv_spe,
    team_pokemon_moves ( 
      slot, 
      move:move_id ( 
        id, name, effect_short, effect_full,  power, accuracy, pp, damage_class, 
        type ( name, color, icon ) 
      ) 
    ),
    ability:ability_id ( id, name ),
    pokemon:pokemon_id ( 
      id, name, sprite_default, sprite_shiny, has_mega, has_gmax,
      base_hp, base_atk, base_def, base_spa, base_spd, base_spe,
      pokemon_type ( type ( name ) )
    )
  )
`)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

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

  // --- FUNÇÃO NUCLEAR: SALVA UM POKÉMON INDIVIDUALMENTE NO BANCO ---
  const syncSinglePokemonToDB = async (pokeToSave: any, tId: string) => {
    const payload = {
      team_id: tId,
      pokemon_id: pokeToSave.pokemon_id,
      level: pokeToSave.level || 50,
      nature: typeof pokeToSave.nature === 'object' ? pokeToSave.nature.name : (pokeToSave.nature || 'Hardy'),
      is_shiny: pokeToSave.is_shiny || false,
      active_form: pokeToSave.build?.activeForm || pokeToSave.active_form || 'base',
      ability_id: pokeToSave.ability?.id || pokeToSave.ability_id || null, 
      ev_hp: pokeToSave.ev_hp ?? pokeToSave.evs?.hp ?? 0, 
      ev_atk: pokeToSave.ev_atk ?? pokeToSave.evs?.atk ?? 0, 
      ev_def: pokeToSave.ev_def ?? pokeToSave.evs?.def ?? 0, 
      ev_spa: pokeToSave.ev_spa ?? pokeToSave.evs?.spa ?? 0, 
      ev_spd: pokeToSave.ev_spd ?? pokeToSave.evs?.spd ?? 0, 
      ev_spe: pokeToSave.ev_spe ?? pokeToSave.evs?.spe ?? 0,
      iv_hp: pokeToSave.iv_hp ?? pokeToSave.ivs?.hp ?? 31, 
      iv_atk: pokeToSave.iv_atk ?? pokeToSave.ivs?.atk ?? 31, 
      iv_def: pokeToSave.iv_def ?? pokeToSave.ivs?.def ?? 31, 
      iv_spa: pokeToSave.iv_spa ?? pokeToSave.ivs?.spa ?? 31, 
      iv_spd: pokeToSave.iv_spd ?? pokeToSave.ivs?.spd ?? 31, 
      iv_spe: pokeToSave.iv_spe ?? pokeToSave.ivs?.spe ?? 31
    };

    let teamPokemonId = pokeToSave.id;

    // Se já tem ID, faz UPDATE. Se não, INSERT e pega o ID gerado.
    if (teamPokemonId) {
      const { error } = await supabase.from('team_pokemon').update(payload).eq('id', teamPokemonId);
      if (error) throw error;
    } else {
      const { data, error } = await supabase.from('team_pokemon').insert(payload).select().single();
      if (error) throw error;
      teamPokemonId = data.id;
      pokeToSave.id = teamPokemonId; // Salva o ID localmente!
    }

    // Gerencia os Golpes (Deleta os antigos e insere os novos baseados nos slots)
    await supabase.from('team_pokemon_moves').delete().eq('team_pokemon_id', teamPokemonId);
    
    const movesToInsert: any[] = [];
    pokeToSave.moves?.forEach((move: any, moveIdx: number) => {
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

  // --- BOTÃO DE SALVAR GERAL (CABECALHO) ---
  const handleSaveTeam = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return showNotification("Você precisa estar logado para salvar.", "error");
    if (!teamName.trim()) return showNotification("Dê um nome ao seu time!", "error");

    try {
      let teamId = currentTeamId;

      // Cria ou Atualiza o Título do Time
      if (teamId) {
        await supabase.from('teams').update({ name: teamName, format: selectedFormat, updated_at: new Date().toISOString() }).eq('id', teamId);
      } else {
        const { data, error } = await supabase.from('teams').insert({ user_id: user.id, name: teamName, format: selectedFormat }).select().single();
        if (error) throw error;
        teamId = data.id;
        setCurrentTeamId(data.id);
      }

      // Passa garantindo que todos os Pokémon adicionados recebam um "Save" individual 
      const validMembers = teamMembers.filter((m) => m !== null);
      const updatedMembers = await Promise.all(
        validMembers.map(m => syncSinglePokemonToDB(m, teamId!))
      );

      // Re-injeta os membros salvos no array principal para garantir que possuem ID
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

  // --- EDITAR TIME CARREGADO ---
  const handleEditTeam = (team: any) => {
    setCurrentTeamId(team.id);
    setTeamName(team.name);
    setSelectedFormat(team.format || dbGames[0]?.api_name);
    
    const loadedMembers: any[] = [null, null, null, null, null, null]; 
    
    team.team_pokemon.forEach((member: any, index: number) => {
      if (index < 6 && member.pokemon) {
        const loadedMoves: any[] = [null, null, null, null];
        // Dentro de handleEditTeam, ajuste o loadedMoves:
member.team_pokemon_moves?.forEach((m: any) => {
  if (m.slot >= 1 && m.slot <= 4 && m.move) {
     loadedMoves[m.slot - 1] = {
        id: m.move.id, 
        name: m.move.name, 
        damage_class: m.move.damage_class, 
        power: m.move.power,             
        accuracy: m.move.accuracy,       
        pp: m.move.pp,                   
        effect_short: m.move.effect_short,   
        effect_full: m.move.effect_full, 
        type: {                          
            name: m.move.type?.name,
            color: m.move.type?.color,
            icon: m.move.type?.icon
        }
     };
  }
});

        const mappedTypes = member.pokemon.pokemon_type?.map((pt: any) => pt.type?.name) || [];

        loadedMembers[index] = {
          id: member.id, // O ID CRÍTICO DO BANCO DE DADOS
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
          build: { activeForm: member.active_form },
          moves: loadedMoves,
          ability: member.ability ? { id: member.ability.id, name: member.ability.name } : null,
          nature: member.nature,
          level: member.level,
          ev_hp: member.ev_hp, ev_atk: member.ev_atk, ev_def: member.ev_def, ev_spa: member.ev_spa, ev_spd: member.ev_spd, ev_spe: member.ev_spe,
          iv_hp: member.iv_hp, iv_atk: member.iv_atk, iv_def: member.iv_def, iv_spa: member.iv_spa, iv_spd: member.iv_spd, iv_spe: member.iv_spe,
          evs: { hp: member.ev_hp, atk: member.ev_atk, def: member.ev_def, spa: member.ev_spa, spd: member.ev_spd, spe: member.ev_spe },
          ivs: { hp: member.iv_hp, atk: member.iv_atk, def: member.iv_def, spa: member.iv_spa, spd: member.iv_spd, spe: member.iv_spe }
        };
      }
    });

    setTeamMembers(loadedMembers);
    setViewMode("editor");
  };

  const handleCreateNewTeam = () => {
    setCurrentTeamId(null);
    setTeamName("Novo Time");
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

  // --- REMOVER POKÉMON AGORA DELETA NO BANCO ---
  const handleRemovePokemon = async (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const pokeToRemove = teamMembers[index];
    
    // Se o Pokémon tem ID, significa que ele está salvo no banco. Apaga de lá!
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
      // Nota: id ficará vazio até salvar, o que aciona INSERT depois
      pokemon_id: pokemon.id,
      name: pokemon.name,
      sprite_default: pokemon.sprite_default,
      sprite_shiny: pokemon.sprite_shiny,
      has_mega: pokemon.has_mega,
      has_gmax: pokemon.has_gmax,
      base_hp: pokemon.base_hp, base_atk: pokemon.base_atk, base_def: pokemon.base_def,
      base_spa: pokemon.base_spa, base_spd: pokemon.base_spd, base_spe: pokemon.base_spe,
      types: pokemon.pokemon_type?.map((pt: any) => pt.type?.name) || pokemon.types || [],
      is_shiny: false,
      active_form: "base",
      moves: [null, null, null, null],
      ability: null,
      nature: "Hardy",
      item: null,
      tera_type: null,
      level: 50,
      ev_hp: 0, ev_atk: 0, ev_def: 0, ev_spa: 0, ev_spd: 0, ev_spe: 0,
      iv_hp: 31, iv_atk: 31, iv_def: 31, iv_spa: 31, iv_spd: 31, iv_spe: 31,
      evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
      ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 }
    };
    setTeamMembers(newTeam);
    setIsSelectorOpen(false);
    setActiveSlotIndex(null);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white pb-10 relative">
      <Header />
      
      {notification && (
        <div className={`fixed top-24 right-6 z-[100] px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 animate-fade-in ${notification.type === 'error' ? 'bg-red-500 text-white' : 'bg-green-500 text-white'}`}>
          {notification.type === 'error' ? <AlertTriangle size={20} /> : <CheckCircle2 size={20} />}
          <span className="font-bold">{notification.message}</span>
        </div>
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
                  <div key={team.id} className="bg-gray-800 border border-gray-700 hover:border-blue-500 rounded-2xl p-5 shadow-lg transition-all group cursor-pointer" onClick={() => handleEditTeam(team)}>
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="font-bold text-lg text-white group-hover:text-blue-400 transition-colors">{team.name}</h3>
                        <span className="text-xs font-mono bg-gray-900 px-2 py-1 rounded text-gray-400 mt-1 inline-block capitalize">{team.format ? team.format.replace(/-/g, " ") : "Formato Livre"}</span>
                      </div>
                      <button className="text-gray-500 hover:text-red-500 p-1.5 bg-gray-900 hover:bg-red-500/20 rounded-lg transition-colors" onClick={(e) => { e.stopPropagation(); setTeamToDelete(team.id); }}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                    
                    <div className="bg-gray-900/50 rounded-xl p-3 grid grid-cols-6 gap-2 h-16 items-center">
                      {[0, 1, 2, 3, 4, 5].map(i => {
                        const member = team.team_pokemon[i];
                        return (
                          <div key={i} className="aspect-square bg-gray-800 rounded-lg flex items-center justify-center border border-gray-700/50 relative">
                            {member?.is_shiny && <span className="absolute top-0.5 right-0.5 text-[8px]">✨</span>}
                            {member?.pokemon?.sprite_default ? (
                              <img src={member.is_shiny ? (member.pokemon.sprite_shiny || member.pokemon.sprite_default) : member.pokemon.sprite_default} alt="Sprite" className="w-full h-full object-contain rendering-pixelated" />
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
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4 border-b border-gray-800 pb-6">
              <div className="flex-1">
                <button onClick={() => setViewMode("dashboard")} className="text-gray-400 hover:text-white flex items-center gap-2 mb-4 text-sm font-bold transition-colors">
                  <ArrowLeft size={16} /> Voltar aos Times
                </button>
                <div className="flex items-center gap-2 mt-2">
                  <PenLine size={16} className="text-gray-500" />
                  <input type="text" value={teamName} onChange={(e) => setTeamName(e.target.value)} className="bg-transparent text-3xl font-bold text-gray-300 focus:outline-none focus:text-white border-b border-transparent focus:border-blue-500 transition-colors placeholder-gray-600 w-full max-w-sm" placeholder="Nome do Time..." />
                </div>
              </div>
              
              <div className="flex items-center gap-3 flex-wrap">
                {isFormatLoaded && (
                  <div className="bg-blue-900/20 border border-blue-500/30 p-1.5 rounded-xl shadow-lg flex items-center gap-2">
                    <div className="bg-blue-500/20 p-2 rounded-lg text-blue-400"><Gamepad2 size={20} /></div>
                    <select className="bg-transparent text-blue-300 font-bold focus:outline-none px-2 py-1 pr-6 cursor-pointer text-sm outline-none" value={selectedFormat} onChange={(e) => handleFormatChange(e.target.value)}>
                      {dbGames.map(game => (
                        <option key={game.api_name} value={game.api_name} className="bg-gray-900 text-white">Formato: {game.title}</option>
                      ))}
                    </select>
                  </div>
                )}
                <button onClick={handleSaveTeam} className="bg-blue-600 hover:bg-blue-500 text-white px-5 py-2.5 rounded-xl font-bold transition-colors shadow-lg flex items-center gap-2">
                  <Save size={18} /> Salvar Time
                </button>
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

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                            // Se for uma alteração rápida (Shiny, Mega), atualiza local.
                            // Se quiser salvar direto no banco as alterações de botão na interface:
                            // if (currentTeamId) updated = await syncSinglePokemonToDB(updated, currentTeamId);
                            const newTeam = [...teamMembers];
                            newTeam[index] = updated;
                            setTeamMembers(newTeam);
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
                    
                    // Se o time for novo e a pessoa abrir o Modal pra editar, a gente Auto-salva o cabeçalho do time!
                    if (!tId) {
                       const { data: { user } } = await supabase.auth.getUser();
                       const { data, error } = await supabase.from('teams')
                          .insert({ user_id: user?.id, name: teamName, format: selectedFormat })
                          .select().single();
                       if (!error && data) {
                          tId = data.id;
                          setCurrentTeamId(data.id);
                       }
                    }

                    // Salva O POKÉMON no banco e atualiza a interface
                    if (tId) {
                      const savedPoke = await syncSinglePokemonToDB(updatedPokemon, tId);
                      const newTeam = [...teamMembers];
                      newTeam[activeSlotIndex!] = savedPoke;
                      setTeamMembers(newTeam);
                    } else {
                      // Fallback se algo bizarro acontecer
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