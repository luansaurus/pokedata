"use client";

import { useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { supabase } from "../lib/supabase";
import { useUser } from "../contexts/UserContext";
import {
  Backpack,
  BookText,
  Archive,
  Settings,
  LogOut,
  LogIn,
  UserPlus,
  User,
  Map,
  Gamepad2,
  BookSearch,
  Crown,
  MoreHorizontal,
  X,
  Library,
  BarChart2,
  ChevronDown,
} from "lucide-react";

interface HeaderProps {
  onNavigate?: (pathOrAction: string) => void;
}

export default function Header({ onNavigate }: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { profile, pokemon, color1, loading } = useUser();
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  const profileAny = profile as any;
  const isLoggedIn = !!profile;

  const spriteUrl =
    profileAny?.favorite_pokemon_shiny && pokemon?.sprite_shiny
      ? pokemon.sprite_shiny
      : pokemon?.sprite_default;

  // Fixos na barra (mobile e desktop) — os mais usados no dia a dia
  const primaryLinks = [
    { name: "Painel", path: "/dashboard", icon: <BookSearch size={22} strokeWidth={2.5} className="text-poke-yellow" /> },
    { name: "Pokédex", path: "/pokedata", icon: <BookText size={22} strokeWidth={2.5} className="text-poke-red" /> },
    { name: "Times", path: "/team-builder", icon: <Gamepad2 size={22} strokeWidth={2.5} className="text-poke-blue" /> },
    { name: "Caixas", path: "/home-organizer", icon: <Archive size={22} strokeWidth={2.5} className="text-emerald-400" /> },
  ];

  // Escondidos no menu "Mais" (Mobile e Desktop)
  const secondaryLinks = [
    { name: "Jogos", path: "/games", icon: <Library size={22} strokeWidth={2.5} className="text-[#00E5FF]" /> },
    { name: "Relatórios", path: "/reports", icon: <BarChart2 size={22} strokeWidth={2.5} className="text-[#FF0055]" /> },
    { name: "Champions", path: "/champions", icon: <Crown size={22} strokeWidth={2.5} className="text-orange-400" /> },
    { name: "Playthrough", path: "/playthrough", icon: <Map size={22} strokeWidth={2.5} className="text-[#00FFAA]" /> },
    { name: "Bolsa", path: "/geral", icon: <Backpack size={22} strokeWidth={2.5} className="text-yellow-400" /> },
  ];

  const isSecondaryActive = secondaryLinks.some((l) => l.path === pathname);

  const handleLogout = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (onNavigate) {
      onNavigate("logout");
    } else {
      await supabase.auth.signOut();
      router.push("/login");
    }
  };

  const handleLinkClick = (e: React.MouseEvent, path: string) => {
    setIsMoreOpen(false);
    if (onNavigate) {
      e.preventDefault();
      onNavigate(path);
    }
  };

  return (
    <header className="bg-gray-900 border-b-4 border-gray-950 relative z-40">
      <div className="h-1.5 w-full" style={{ backgroundColor: color1 || "#EE1515" }}></div>

      <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-between">
        {/* AVATAR E NOME */}
        <div className="flex items-center gap-3">
          <Link
            href={isLoggedIn ? "/profile" : "/login"}
            onClick={(e) => handleLinkClick(e, isLoggedIn ? "/profile" : "/login")}
            className="w-10 h-10 bg-gray-800 border-2 border-gray-950 rounded-lg flex items-center justify-center overflow-hidden shrink-0 hover:scale-110 hover:border-[#00E5FF] transition-all cursor-pointer shadow-inner"
            title={isLoggedIn ? "Editar Perfil" : "Entrar ou Criar Conta"}
          >
            {spriteUrl ? (
              <img referrerPolicy="no-referrer"src={spriteUrl} className="w-8 h-8 rendering-pixelated drop-shadow-md" alt="fav" />
            ) : (
              <User size={20} strokeWidth={3} className="text-gray-500" />
            )}
          </Link>
          <div>
            <p className="text-[8px] uppercase font-black text-gray-500">
              {isLoggedIn ? "Treinador" : "Modo Livre"}
            </p>
            <p className="text-lg font-black tracking-tight truncate w-24 text-white">
              {isLoggedIn ? profileAny?.trainer_name || "Treinador" : "Visitante"}
            </p>
          </div>
        </div>

        {/* AÇÕES DE TOPO - MOBILE */}
        <div className="flex items-center gap-2 md:hidden">
          {!loading &&
            (isLoggedIn ? (
              <>
                {profileAny?.is_admin && (
                  <Link
                    href="/admin"
                    onClick={(e) => handleLinkClick(e, "/admin")}
                    className="flex items-center justify-center w-10 h-10 bg-gray-800 border-2 border-gray-950 rounded-lg shadow-inner hover:border-gray-500 active:scale-95 transition-all shrink-0"
                    title="Administração"
                  >
                    <Settings size={20} strokeWidth={2.5} className="text-gray-400" />
                  </Link>
                )}

                <button
                  onClick={handleLogout}
                  className="flex items-center justify-center w-10 h-10 bg-gray-800 border-2 border-gray-950 rounded-lg shadow-inner hover:border-red-500 active:scale-95 transition-all shrink-0"
                  title="Sair"
                >
                  <LogOut size={20} strokeWidth={2.5} className="text-poke-red" />
                </button>
              </>
            ) : (
              <Link
                href="/login"
                onClick={(e) => handleLinkClick(e, "/login")}
                className="flex items-center gap-1.5 px-3 py-2 bg-[#00E5FF] text-gray-950 border-2 border-gray-950 rounded-lg shadow-neo text-[10px] font-black uppercase tracking-wider active:translate-y-0.5 transition-all shrink-0"
              >
                <LogIn size={14} strokeWidth={3} /> Entrar
              </Link>
            ))}
        </div>

        {/* NAVEGAÇÃO PRINCIPAL */}
        <nav className="fixed md:static bottom-0 left-0 right-0 bg-gray-900 md:bg-transparent border-t-4 md:border-t-0 border-gray-950 p-2 md:p-0 flex justify-around md:justify-end md:gap-2 z-50">
          {primaryLinks.map((item) => (
            <Link
              key={item.name}
              href={item.path}
              onClick={(e) => handleLinkClick(e, item.path)}
              className={`flex flex-col md:flex-row items-center justify-center gap-1 md:gap-2 px-2 sm:px-3 py-2 md:py-1.5 rounded-xl transition-all min-w-[56px] sm:min-w-[64px] md:min-w-0 ${
                pathname === item.path
                  ? "bg-gray-800 border-2 border-gray-950 shadow-neo text-white translate-y-[-4px] md:translate-y-0"
                  : "text-gray-400 hover:text-white hover:bg-gray-800/50 border-2 border-transparent"
              }`}
            >
              <div className="flex items-center justify-center">{item.icon}</div>
              <span className="text-[8px] sm:text-[9px] md:text-xs font-black uppercase tracking-wider mt-0.5 md:mt-0">
                {item.name}
              </span>
            </Link>
          ))}

          {/* BOTÃO "MAIS" — MOBILE */}
          <button
            onClick={() => setIsMoreOpen(true)}
            className={`md:hidden flex flex-col items-center justify-center gap-1 px-2 sm:px-3 py-2 rounded-xl transition-all min-w-[56px] sm:min-w-[64px] ${
              isSecondaryActive
                ? "bg-gray-800 border-2 border-gray-950 shadow-neo text-white translate-y-[-4px]"
                : "text-gray-400 hover:text-white hover:bg-gray-800/50 border-2 border-transparent"
            }`}
          >
            <MoreHorizontal size={22} strokeWidth={2.5} className="text-gray-300" />
            <span className="text-[8px] sm:text-[9px] font-black uppercase tracking-wider mt-0.5">Mais</span>
          </button>

          {/* BOTÃO "MAIS" COM DROPDOWN — DESKTOP */}
          <div className="hidden md:flex relative">
            <button
              onClick={() => setIsMoreOpen(!isMoreOpen)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl transition-all active:translate-y-0.5 ${
                isSecondaryActive
                  ? "bg-gray-800 border-2 border-gray-950 shadow-neo text-white"
                  : "text-gray-400 hover:text-white hover:bg-gray-800/50 border-2 border-transparent"
              }`}
            >
              <MoreHorizontal size={18} strokeWidth={3} />
              <span className="text-xs font-black uppercase tracking-wider">Mais</span>
              <ChevronDown
                size={14}
                strokeWidth={3}
                className={`transition-transform duration-300 ${isMoreOpen ? "rotate-180" : ""}`}
              />
            </button>

            {isMoreOpen && (
              <div className="fixed inset-0 z-40 hidden md:block" onClick={() => setIsMoreOpen(false)} />
            )}

            {isMoreOpen && (
              <div className="absolute top-full right-0 mt-3 w-52 bg-gray-900 border-4 border-gray-950 rounded-2xl shadow-neo flex flex-col p-2 gap-1 animate-slide-down z-50">
                {secondaryLinks.map((item) => (
                  <Link
                    key={item.name}
                    href={item.path}
                    onClick={(e) => handleLinkClick(e, item.path)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border-2 transition-all ${
                      pathname === item.path
                        ? "bg-gray-800 border-[#00E5FF] text-white shadow-inner"
                        : "border-transparent text-gray-400 hover:text-white hover:bg-gray-800 hover:border-gray-700"
                    }`}
                  >
                    <div className="w-6 flex justify-center">{item.icon}</div>
                    <span className="text-[10px] font-black uppercase tracking-wider">{item.name}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* AÇÕES DE CONTA - DESKTOP */}
          {!loading &&
            (isLoggedIn ? (
              <>
                {profileAny?.is_admin && (
                  <Link
                    href="/admin"
                    onClick={(e) => handleLinkClick(e, "/admin")}
                    className="hidden md:flex items-center px-4 py-1.5 ml-2 bg-gray-800 text-gray-400 border-2 border-gray-950 shadow-neo text-xs font-black uppercase tracking-wider hover:bg-gray-700 hover:text-white transition-all active:translate-y-0.5 rounded-xl"
                  >
                    <Settings size={16} strokeWidth={3} className="mr-2" /> Admin
                  </Link>
                )}

                <button
                  onClick={handleLogout}
                  className="hidden md:flex items-center px-4 py-1.5 ml-2 bg-poke-red text-white border-2 border-gray-950 shadow-neo text-xs font-black uppercase tracking-wider hover:bg-red-600 transition-all active:translate-y-0.5 rounded-xl"
                >
                  <LogOut size={16} strokeWidth={3} className="mr-2" /> Sair
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={(e) => handleLinkClick(e, "/login")}
                  className="hidden md:flex items-center px-4 py-1.5 ml-2 bg-gray-800 text-white border-2 border-gray-950 shadow-neo text-xs font-black uppercase tracking-wider hover:bg-gray-700 transition-all active:translate-y-0.5 rounded-xl"
                >
                  <LogIn size={16} strokeWidth={3} className="mr-2 text-[#00E5FF]" /> Entrar
                </Link>
                <Link
                  href="/register"
                  onClick={(e) => handleLinkClick(e, "/register")}
                  className="hidden md:flex items-center px-4 py-1.5 bg-[#00E5FF] text-gray-950 border-2 border-gray-950 shadow-neo text-xs font-black uppercase tracking-wider hover:bg-cyan-400 transition-all active:translate-y-0.5 rounded-xl"
                >
                  <UserPlus size={16} strokeWidth={3} className="mr-2" /> Criar Conta
                </Link>
              </>
            ))}
        </nav>
      </div>

      {/* SHEET "MAIS" — MOBILE ONLY */}
      {isMoreOpen && (
        <div className="fixed inset-0 z-[60] md:hidden">
          <div
            className="absolute inset-0 bg-gray-950/80 backdrop-blur-sm animate-fade-in"
            onClick={() => setIsMoreOpen(false)}
          />
          <div className="absolute bottom-0 left-0 right-0 bg-gray-900 border-t-4 border-gray-950 rounded-t-3xl p-5 pb-8 shadow-neo animate-fade-in">
            <div className="flex justify-between items-center mb-5">
              <h3 className="text-white font-black uppercase tracking-widest text-sm">Mais opções</h3>
              <button
                onClick={() => setIsMoreOpen(false)}
                className="p-2 bg-gray-800 border-2 border-gray-950 rounded-xl text-gray-400 hover:text-white active:scale-95 transition-all"
              >
                <X size={18} strokeWidth={3} />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {secondaryLinks.map((item) => (
                <Link
                  key={item.name}
                  href={item.path}
                  onClick={(e) => handleLinkClick(e, item.path)}
                  className={`flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border-2 transition-all ${
                    pathname === item.path
                      ? "bg-gray-800 border-[#00E5FF] shadow-neo text-white"
                      : "bg-gray-800 border-gray-950 text-gray-400 hover:text-white hover:border-gray-700"
                  }`}
                >
                  {item.icon}
                  <span className="text-[10px] font-black uppercase tracking-wider text-center">{item.name}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}