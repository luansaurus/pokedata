"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import {
  Loader2,
  Zap,
  Shield,
  Heart,
  Search,
  Dices,
  ArrowRight,
  Sparkles,
  Gamepad2,
  Play,
  ChevronRight,
  LogIn,
} from "lucide-react";
import Header from "../../components/Header";
import Link from "next/link";
import PokopiaLinkCard from "../../components/PokopiaLinkCard";

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [teamsCount, setTeamsCount] = useState(0);
  const [caughtCount, setCaughtCount] = useState(0);
  const [favoriteName, setFavoriteName] = useState("Nenhum");
  const [themeColor, setThemeColor] = useState("#3B82F6");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<
    { id: number; name: string; sprite_default: string; is_default: boolean; form_name: string | null }[]
  >([]);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);

  // Estado para o último jogo jogado
  const [lastGame, setLastGame] = useState<{ api_name: string; title: string; logo: string } | null>(null);

  // Estados para o Pokémon Aleatório
  const [randomForms, setRandomForms] = useState<any[]>([]);
  const [activeFormIndex, setActiveFormIndex] = useState(0);
  const [isShiny, setIsShiny] = useState(false);
  const [loadingRandom, setLoadingRandom] = useState(false);

  // Função para buscar a espécie aleatória e TODAS as suas formas
  const fetchRandomPokemon = async () => {
    setLoadingRandom(true);
    setIsShiny(false);
    setActiveFormIndex(0);

    // Sorteia um ID de espécie base (1 a 1025)
    const randomId = Math.floor(Math.random() * 1025) + 1;

    const { data, error } = await supabase
      .from("pokemon")
      .select(
        "id, name, sprite_default, sprite_shiny, form_name, is_default, genus, pokedex_text, pokemon_type(type(name, color))"
      )
      .or(`id.eq.${randomId},base_species_id.eq.${randomId}`);

    if (data && !error) {
      // Garante que a forma padrão seja sempre o índice 0
      const sortedData = data.sort((a, b) => {
        if (a.is_default === b.is_default) return 0;
        return a.is_default ? -1 : 1;
      });
      setRandomForms(sortedData);
    }
    setLoadingRandom(false);
  };

  useEffect(() => {
    const fetchDashboardStats = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        setIsLoggedIn(true);

        // 1. Busca quantidade de times
        const { count: tCount } = await supabase
          .from("teams")
          .select("*", { count: "exact", head: true })
          .eq("user_id", user.id);
        if (tCount !== null) setTeamsCount(tCount);

        // 2. Busca quantidade de Pokémon capturados na National Dex
        const { count: cCount, error: cError } = await supabase
          .from("user_box_slots")
          .select("id, user_boxes!inner(user_id, organization_type)", { count: "exact", head: true })
          .eq("is_caught", true)
          .eq("user_boxes.user_id", user.id)
          .eq("user_boxes.organization_type", "national");

        if (cCount !== null && !cError) {
          setCaughtCount(cCount);
        } else if (cError) {
          console.error("Erro ao contar pokémon capturados:", cError);
        }

        // 3. Busca o Pokémon favorito
        const { data: profile } = await supabase
          .from("profiles")
          .select("favorite_pokemon_id")
          .eq("id", user.id)
          .single();

        if (profile?.favorite_pokemon_id) {
          const { data: poke } = await supabase
            .from("pokemon")
            .select("name, pokemon_type(type(color))")
            .eq("id", profile.favorite_pokemon_id)
            .single();

          if (poke) {
            setFavoriteName(poke.name);
            const types = poke.pokemon_type as any[];
            if (types.length > 0) setThemeColor(types[0].type.color);
          }
        }
      } else {
        setIsLoggedIn(false);
      }

      // 4. Busca o último Playthrough acessado (funciona para visitantes também)
      const savedGame = localStorage.getItem("lastPlaythroughGame");
      if (savedGame) {
        const { data: gData } = await supabase
          .from("games")
          .select("api_name, title, logo")
          .eq("api_name", savedGame)
          .single();
        if (gData) setLastGame(gData);
      }

      // 5. Inicia com uma espécie aleatória (funciona para visitantes também)
      await fetchRandomPokemon();

      setLoading(false);
    };

    fetchDashboardStats();
  }, [router]);

  const isValidSearchForm = (isDefault: boolean, formName: string | null) => {
    if (isDefault) return true;
    if (!formName) return true;
    if (/gmax|gigantamax/i.test(formName)) return false;
    const invalidCosmetics = /cap|cosplay|starter|totem|star|belle|phd|libre|spiky|partner|resolute|pirouette/i;
    if (invalidCosmetics.test(formName)) return false;
    return /mega|alola|galar|hisui|paldea/i.test(formName);
  };

  useEffect(() => {
    if (searchQuery.trim().length < 3) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearchLoading(true);
      const q = searchQuery.trim().toLowerCase();

      const isNumeric = /^\d+$/.test(q);
      let query = supabase
        .from("pokemon")
        .select("id, name, sprite_default, is_default, form_name")
        .limit(30);

      if (isNumeric) {
        query = query.eq("id", Number(q));
      } else {
        query = query.ilike("name", `%${q}%`).order("id", { ascending: true });
      }

      const { data } = await query;
      const filtered = (data ?? []).filter((p: any) => isValidSearchForm(p.is_default, p.form_name));
      setSearchResults(filtered.slice(0, 10));
      setSearchLoading(false);
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/pokedata/${searchQuery.trim().toLowerCase().replace(/\s+/g, "-")}`);
      setShowSearchDropdown(false);
    }
  };

  const handleSelectResult = (name: string) => {
    setShowSearchDropdown(false);
    setSearchQuery("");
    router.push(`/pokedata/${name}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-poke-darker flex flex-col items-center justify-center gap-4">
        <Loader2 className="w-12 h-12 text-poke-red animate-spin" />
      </div>
    );
  }

  const activePoke = randomForms[activeFormIndex];

  return (
    <div className="min-h-screen bg-poke-darker font-sans pb-20">
      <Header />

      <main className="max-w-5xl mx-auto px-4 py-6 pokedex-paper rounded-3xl border-4 border-gray-950 shadow-neo">
        {/* BARRA DE PESQUISA */}
        <div className="mb-8 bg-gray-800 p-6 rounded-2xl border-4 border-gray-950 shadow-neo relative z-10">
          <h2 className="text-lg font-black text-white mb-4 uppercase tracking-widest flex items-center gap-2">
            <Search className="text-poke-yellow" /> Pesquisa de Espécie
          </h2>
          <form onSubmit={handleSearch} className="relative flex gap-3">
            <div className="relative flex-1">
              <input
                type="text"
                placeholder="DIGITE O NOME OU NÚMERO..."
                className="w-full px-6 py-4 bg-gray-950 border-4 border-gray-950 rounded-xl text-white outline-none focus:border-[#00E5FF] transition-all font-black uppercase tracking-widest shadow-inner"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setShowSearchDropdown(true)}
                onBlur={() => setTimeout(() => setShowSearchDropdown(false), 200)}
              />

              {showSearchDropdown && searchQuery.trim().length >= 3 && (
                <div className="absolute top-full left-0 mt-2 w-full bg-gray-900 border-4 border-gray-950 rounded-2xl shadow-neo max-h-72 overflow-y-auto custom-scrollbar z-50">
                  {searchLoading ? (
                    <div className="flex items-center justify-center py-6">
                      <Loader2 size={20} className="animate-spin text-[#00E5FF]" />
                    </div>
                  ) : searchResults.length > 0 ? (
                    searchResults.map((p) => (
                      <button
                        key={p.id}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleSelectResult(p.name);
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-gray-700 flex items-center gap-3 border-b-2 border-gray-800 last:border-0"
                      >
                        <img
                          src={p.sprite_default}
                          alt={p.name}
                          className="w-8 h-8 object-contain rendering-pixelated"
                        />
                        <span className="font-black uppercase tracking-wider text-sm text-white flex-1">
                          {p.name.replace(/-/g, " ")}
                        </span>
                        <span className="text-xs text-gray-400 font-pixel">#{String(p.id).padStart(4, "0")}</span>
                      </button>
                    ))
                  ) : (
                    <div className="px-4 py-4 text-center text-gray-500 text-xs font-bold uppercase">
                      Nenhum pokémon encontrado.
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="submit"
              className="px-8 bg-poke-red hover:bg-red-600 text-white font-black uppercase tracking-wider rounded-xl transition-transform active:translate-y-1 active:shadow-none shadow-neo border-4 border-gray-950"
            >
              Buscar
            </button>
          </form>
        </div>

        {/* BANNER DE CONTINUAR JORNADA (Aparece se houver último jogo salvo) */}
        {lastGame && (
          <div className="mb-8 animate-fade-in">
            <h2 className="text-xs font-black uppercase tracking-widest text-gray-500 mb-3 flex items-center gap-2">
              <Play size={14} className="text-[#00E5FF]" /> Último Jogo Acessado
            </h2>
            <Link href={`/playthrough/${lastGame.api_name}`}>
              <div className="bg-gradient-to-r from-gray-800 to-gray-900 border-4 border-[#00E5FF] rounded-3xl p-5 sm:p-8 shadow-[8px_8px_0px_0px_rgba(0,229,255,1)] hover:translate-x-1 hover:-translate-y-1 hover:shadow-[12px_12px_0px_0px_rgba(0,229,255,1)] transition-all duration-300 group flex items-center justify-between cursor-pointer">
                <div className="flex items-center gap-4 sm:gap-6">
                  {lastGame.logo ? (
                    <img
                      src={lastGame.logo}
                      alt={lastGame.title}
                      className="w-20 sm:w-32 object-contain drop-shadow-md group-hover:scale-110 transition-transform"
                    />
                  ) : (
                    <div className="w-20 h-20 bg-gray-950 rounded-xl flex items-center justify-center border-2 border-gray-800">
                      <Gamepad2 size={32} className="text-gray-600" />
                    </div>
                  )}
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-[#00E5FF] mb-1 drop-shadow">
                      Continuar Jornada
                    </p>
                    <h3 className="text-lg sm:text-2xl font-black uppercase tracking-widest text-white">
                      {lastGame.title}
                    </h3>
                  </div>
                </div>
                <div className="hidden sm:flex bg-gray-950 p-3 rounded-xl border-2 border-gray-800 group-hover:bg-[#00E5FF] group-hover:border-gray-950 transition-colors">
                  <ChevronRight size={24} className="text-gray-500 group-hover:text-gray-950" strokeWidth={3} />
                </div>
              </div>
            </Link>
          </div>
        )}

        {/* CARDS DE ESTATÍSTICA E LINKS (Grid principal) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8 items-stretch">
          <Link
            href="/team-builder"
            className="bg-gray-800 border-4 border-gray-950 rounded-3xl p-6 shadow-neo hover:-translate-y-1 transition-all cursor-pointer hover:border-[#00E5FF] group flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-gray-950 rounded-lg shadow-inner group-hover:bg-gray-900 transition-colors">
                  <Zap size={24} style={{ color: themeColor }} />
                </div>
                <h3 className="font-black text-[11px] uppercase tracking-widest text-gray-400">
                  {isLoggedIn ? "Suas Equipes" : "Team Builder"}
                </h3>
              </div>
              <p className="text-5xl font-pixel text-white mb-2">{isLoggedIn ? teamsCount : "—"}</p>
            </div>
            <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">
              {isLoggedIn ? "Equipes táticas prontas." : "Monte e teste estratégias."}
            </p>
          </Link>

          <Link
            href="/home-organizer"
            className="bg-gray-800 border-4 border-gray-950 rounded-3xl p-6 shadow-neo hover:-translate-y-1 transition-all cursor-pointer hover:border-[#00E5FF] group flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-gray-950 rounded-lg shadow-inner group-hover:bg-gray-900 transition-colors">
                  <Shield size={24} style={{ color: themeColor }} />
                </div>
                <h3 className="font-black text-[11px] uppercase tracking-widest text-gray-400">Pokédex Nacional</h3>
              </div>
              <p className="text-5xl font-pixel text-white mb-2">{isLoggedIn ? caughtCount : "—"}</p>
            </div>
            <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest leading-tight">
              {isLoggedIn ? (
                <>
                  Pokémon capturados.
                  <br />
                  <span className="text-[8px] text-gray-600">(Na caixa de organização &quot;Nacional&quot;)</span>
                </>
              ) : (
                "Organize suas caixas e Living Dex."
              )}
            </p>
          </Link>

          {isLoggedIn ? (
            <Link
              href="/profile"
              className="bg-gray-800 border-4 border-gray-950 rounded-3xl p-6 shadow-neo hover:-translate-y-1 transition-all cursor-pointer hover:border-[#00E5FF] group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-gray-950 rounded-lg shadow-inner group-hover:bg-gray-900 transition-colors">
                    <Heart size={24} style={{ color: themeColor }} />
                  </div>
                  <h3 className="font-black text-[11px] uppercase tracking-widest text-gray-400">Parceiro</h3>
                </div>
                <p className="text-2xl font-black uppercase tracking-widest text-white mb-2" title={favoriteName}>
                  {favoriteName}
                </p>
              </div>
              <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">O guia do seu time.</p>
            </Link>
          ) : (
            <Link
              href="/login"
              className="bg-gray-800 border-4 border-gray-950 rounded-3xl p-6 shadow-neo hover:-translate-y-1 transition-all cursor-pointer hover:border-[#00E5FF] group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-gray-950 rounded-lg shadow-inner group-hover:bg-gray-900 transition-colors">
                    <LogIn size={24} className="text-[#00E5FF]" />
                  </div>
                  <h3 className="font-black text-[11px] uppercase tracking-widest text-gray-400">Sua Conta</h3>
                </div>
                <p className="text-xl font-black uppercase tracking-widest text-white mb-2 group-hover:text-[#00E5FF] transition-colors">
                  Salvar Progresso
                </p>
              </div>
              <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">
                Crie uma conta gratuita para guardar times e capturas.
              </p>
            </Link>
          )}

          {/* NOVO LINK CARD RENDERIZADO DIRETAMENTE NO GRID */}
          <PokopiaLinkCard />
        </div>

        {/* POKÉMON ALEATÓRIO NEO-BRUTALISTA */}
        {activePoke && (
          <div className="bg-gray-800 border-4 border-gray-950 rounded-3xl p-6 shadow-neo flex flex-col md:flex-row items-center gap-8 justify-between animate-fade-in relative overflow-hidden">
            <div className="absolute -right-10 -bottom-10 opacity-5 pointer-events-none rotate-12">
              <Dices size={200} />
            </div>

            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 relative z-10 w-full md:w-auto">
              {/* Box da Imagem + Toggle Shiny */}
              <div className="w-32 h-32 bg-gray-950 border-4 border-gray-900 rounded-2xl flex items-center justify-center shadow-inner shrink-0 relative group">
                <button
                  onClick={() => setIsShiny(!isShiny)}
                  title="Alternar Versão Shiny"
                  className={`absolute top-2 right-2 p-1.5 rounded-lg border-2 transition-all active:translate-y-0.5 z-20 ${
                    isShiny
                      ? "bg-yellow-400 border-yellow-600 text-gray-950 shadow-neo"
                      : "bg-gray-900 border-gray-700 text-yellow-500 hover:border-yellow-400"
                  }`}
                >
                  <Sparkles size={16} fill={isShiny ? "currentColor" : "none"} />
                </button>

                {loadingRandom ? (
                  <Loader2 size={32} className="text-[#00E5FF] animate-spin" />
                ) : (
                  <img
                    src={isShiny ? activePoke.sprite_shiny : activePoke.sprite_default}
                    alt={activePoke.name}
                    className="w-24 h-24 object-contain rendering-pixelated drop-shadow-xl group-hover:scale-110 transition-transform"
                  />
                )}
              </div>

              {/* Informações do Pokémon */}
              <div className="flex flex-col text-center sm:text-left w-full sm:w-auto">
                <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1 flex items-center justify-center sm:justify-start gap-1.5">
                  <Dices size={14} className="text-[#00E5FF]" /> Descoberta: {activePoke.genus || "Pokémon"}
                </p>

                {loadingRandom ? (
                  <div className="h-8 w-48 bg-gray-900 rounded-lg animate-pulse mb-2 mx-auto sm:mx-0"></div>
                ) : (
                  <h3 className="text-2xl font-black uppercase tracking-widest text-white mb-2">
                    {activePoke.name.replace(/-/g, " ")}
                  </h3>
                )}

                {/* Tipos */}
                <div className="flex gap-2 justify-center sm:justify-start mb-3">
                  {!loadingRandom &&
                    activePoke.pokemon_type?.map((t: any) => (
                      <span
                        key={t.type.name}
                        className="text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded border-2 border-gray-950 shadow-sm text-gray-950"
                        style={{ backgroundColor: t.type.color }}
                      >
                        {t.type.name}
                      </span>
                    ))}
                </div>

                {/* Seleção de Formas */}
                {!loadingRandom && randomForms.length > 1 && (
                  <div className="flex flex-wrap gap-2 justify-center sm:justify-start mb-3">
                    {randomForms.map((form, idx) => (
                      <button
                        key={form.id}
                        onClick={() => setActiveFormIndex(idx)}
                        className={`text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-lg border-2 transition-colors ${
                          idx === activeFormIndex
                            ? "bg-[#00E5FF] border-gray-950 text-gray-950 shadow-neo"
                            : "bg-gray-900 border-gray-800 text-gray-400 hover:text-white"
                        }`}
                      >
                        {form.is_default ? "Padrão" : form.form_name?.replace(/-/g, " ") || "Alternativa"}
                      </button>
                    ))}
                  </div>
                )}

                {/* Descrição Pokedex */}
                {!loadingRandom && (
                  <p className="text-[11px] text-gray-400 font-bold italic line-clamp-3 sm:line-clamp-2 max-w-sm leading-relaxed border-l-2 border-gray-700 pl-3">
                    &quot;{activePoke.pokedex_text || "Nenhuma descrição da Pokédex encontrada para esta espécie."}&quot;
                  </p>
                )}
              </div>
            </div>

            {/* Ações */}
            <div className="flex flex-col sm:flex-row md:flex-col lg:flex-row gap-3 w-full md:w-auto relative z-10">
              <button
                onClick={fetchRandomPokemon}
                disabled={loadingRandom}
                className="px-6 py-3.5 bg-gray-900 border-4 border-gray-950 text-white font-black uppercase tracking-widest text-xs rounded-2xl hover:bg-gray-700 transition-all shadow-neo active:translate-y-1 active:shadow-none flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Dices size={16} /> Sortear Outro
              </button>

              <Link
                href={`/pokedata/${activePoke.name}`}
                className="px-6 py-3.5 bg-[#00E5FF] border-4 border-gray-950 text-gray-950 font-black uppercase tracking-widest text-xs rounded-2xl hover:bg-cyan-400 transition-all shadow-neo active:translate-y-1 active:shadow-none flex items-center justify-center gap-2"
              >
                Detalhes <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}