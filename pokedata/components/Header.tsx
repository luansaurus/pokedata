"use client";

import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { supabase } from "../lib/supabase";
import { useUser } from "../contexts/UserContext";
import { FaUserCircle, FaSignOutAlt, FaTrophy, FaGamepad, FaBriefcase, FaDatabase, FaCogs } from "react-icons/fa";

const ITEMS = {
  pokedex: "https://archives.bulbagarden.net/media/upload/thumb/1/10/0479Rotom-Pok%C3%A9dex.png/250px-0479Rotom-Pok%C3%A9dex.png",
};

// Adicionamos a prop onNavigate para permitir a interceptação da navegação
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

  const navLinks = [
    { name: "Painel", path: "/dashboard", icon: <FaTrophy className="text-poke-yellow" /> },
    { name: "Pokédex", path: "/pokedata", img: ITEMS.pokedex },
    { name: "Times", path: "/team-builder", icon: <FaGamepad className="text-poke-blue" /> },
    { name: "Organizador", path: "/home-organizer", icon: <FaBriefcase className="text-white" /> },
    { name: "Geral", path: "/geral", icon: <FaDatabase className="text-purple-400" /> }
  ];

  if (profileAny?.is_admin) {
    navLinks.push({ name: "Admin", path: "/admin", icon: <FaCogs className="text-orange-500" /> });
  }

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
                <FaUserCircle className="text-gray-500 text-xl" />
            )}
          </Link>
          <div>
            <p className="text-[8px] uppercase font-black text-gray-500">Treinador</p>
            <p className="text-lg font-black tracking-tight truncate w-24 text-white">
              {profileAny?.trainer_name || "Treinador"}
            </p>
          </div>
        </div>
        {/* BOTÃO DE SAIR - só aparece no mobile, no canto oposto ao avatar */}
          <button
            onClick={handleLogout}
            className="md:hidden flex items-center justify-center w-10 h-10 bg-gray-800 border-2 border-gray-950 rounded-lg shadow-inner hover:border-red-500 active:scale-95 transition-all shrink-0"
            title="Sair"
          >
            <FaSignOutAlt className="text-poke-red text-lg" />
          </button>

        {/* NAVEGAÇÃO */}
        <nav className="fixed md:static bottom-0 left-0 right-0 bg-gray-900 md:bg-transparent border-t-2 md:border-t-0 border-gray-800 p-2 flex justify-around md:justify-end md:gap-2 z-50">
          {navLinks.map((item) => (
            <Link 
              key={item.name} 
              href={item.path} 
              onClick={(e) => handleLinkClick(e, item.path)}
              className={`flex flex-col md:flex-row items-center gap-1 md:gap-2 px-3 py-1.5 rounded-xl transition-all ${
                pathname === item.path ? "bg-gray-800 border-2 border-gray-950 shadow-neo text-white" : "text-gray-400 hover:text-white hover:bg-gray-800/50"
              }`}
            >
              {item.img ? (
                <img src={item.img} alt={item.name} className="w-6 h-6 md:w-5 md:h-5 rendering-pixelated" />
              ) : (
                <div className="text-base md:text-sm">{item.icon}</div>
              )}
              <span className="text-[8px] md:text-xs font-black uppercase tracking-wider">{item.name}</span>
            </Link>
          ))}
          
          {/* BOTÃO DE SAIR */}
          <button 
            onClick={handleLogout} 
            className="hidden md:flex items-center px-3 py-1 ml-2 bg-poke-red text-white border-2 border-gray-950 shadow-neo text-[10px] font-black uppercase tracking-wider hover:bg-red-600 transition-all active:translate-y-0.5"
          >
            <FaSignOutAlt className="mr-1" /> Sair
          </button>
        </nav>
      </div>
    </header>
  );
}