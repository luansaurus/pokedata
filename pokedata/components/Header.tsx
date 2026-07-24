"use client";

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
  User, 
  Gamepad2,
  BookSearch,
  Crown
} from "lucide-react";

interface HeaderProps {
  onNavigate?: (pathOrAction: string) => void;
}

export default function Header({ onNavigate }: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { profile, pokemon, color1 } = useUser();
  
  const profileAny = profile as any;

  const spriteUrl = profileAny?.favorite_pokemon_shiny && pokemon?.sprite_shiny 
    ? pokemon.sprite_shiny 
    : pokemon?.sprite_default;

  // Removido o Admin daqui para não inchar a barra inferior no mobile
  const navLinks = [
    { name: "Painel", path: "/dashboard", icon: <BookSearch size={22} strokeWidth={2.5} className="text-poke-yellow" /> },
    { name: "Pokédex", path: "/pokedata", icon: <BookText size={22} strokeWidth={2.5} className="text-poke-red" />},
    { name: "Times", path: "/team-builder", icon: <Gamepad2 size={22} strokeWidth={2.5} className="text-poke-blue" /> },
    { name: "Champions", path: "/champions", icon: <Crown size={22} strokeWidth={2.5} className="text-orange-400" /> },
    { name: "Caixas", path: "/home-organizer", icon: <Archive size={22} strokeWidth={2.5} className="text-emerald-400" /> },
    { name: "Bolsa", path: "/geral", icon: <Backpack size={22} strokeWidth={2.5} className="text-orange-400" /> }
  ];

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
    if (onNavigate) {
      e.preventDefault();
      onNavigate(path);
    }
  };

  return (
    <header className="bg-gray-900 border-b-4 border-gray-950 relative z-40">
      <div className="h-1.5 w-full" style={{ backgroundColor: color1 || '#EE1515' }}></div>
      
      <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-between">
        
        {/* AVATAR E NOME */}
        <div className="flex items-center gap-3">
          <Link 
            href="/profile" 
            onClick={(e) => handleLinkClick(e, "/profile")}
            className="w-10 h-10 bg-gray-800 border-2 border-gray-950 rounded-lg flex items-center justify-center overflow-hidden shrink-0 hover:scale-110 hover:border-[#00E5FF] transition-all cursor-pointer shadow-inner"
            title="Editar Perfil"
          >
            {spriteUrl ? (
                <img src={spriteUrl} className="w-8 h-8 rendering-pixelated drop-shadow-md" alt="fav" />
            ) : (
                <User size={20} strokeWidth={3} className="text-gray-500" />
            )}
          </Link>
          <div>
            <p className="text-[8px] uppercase font-black text-gray-500">Treinador</p>
            <p className="text-lg font-black tracking-tight truncate w-24 text-white">
              {profileAny?.trainer_name || "Treinador"}
            </p>
          </div>
        </div>

        {/* AÇÕES DE TOPO - MOBILE (Admin + Sair) */}
        <div className="flex items-center gap-2 md:hidden">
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
        </div>

        {/* NAVEGAÇÃO PRINCIPAL */}
        <nav className="fixed md:static bottom-0 left-0 right-0 bg-gray-900 md:bg-transparent border-t-4 md:border-t-0 border-gray-950 p-2 md:p-0 flex justify-around md:justify-end md:gap-2 z-50">
          {navLinks.map((item) => (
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
              <div className="flex items-center justify-center">
                {item.icon}
              </div>
              <span className="text-[8px] sm:text-[9px] md:text-xs font-black uppercase tracking-wider mt-0.5 md:mt-0">
                {item.name}
              </span>
            </Link>
          ))}
          
          {/* BOTÃO DE ADMIN - DESKTOP */}
          {profileAny?.is_admin && (
            <Link 
              href="/admin"
              onClick={(e) => handleLinkClick(e, "/admin")}
              className="hidden md:flex items-center px-4 py-1.5 ml-2 bg-gray-800 text-gray-400 border-2 border-gray-950 shadow-neo text-xs font-black uppercase tracking-wider hover:bg-gray-700 hover:text-white transition-all active:translate-y-0.5 rounded-xl"
            >
              <Settings size={16} strokeWidth={3} className="mr-2" /> Admin
            </Link>
          )}

          {/* BOTÃO DE SAIR - DESKTOP */}
          <button 
            onClick={handleLogout} 
            className="hidden md:flex items-center px-4 py-1.5 ml-2 bg-poke-red text-white border-2 border-gray-950 shadow-neo text-xs font-black uppercase tracking-wider hover:bg-red-600 transition-all active:translate-y-0.5 rounded-xl"
          >
            <LogOut size={16} strokeWidth={3} className="mr-2" /> Sair
          </button>
        </nav>
      </div>
    </header>
  );
}