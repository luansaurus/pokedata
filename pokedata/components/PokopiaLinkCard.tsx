import { ExternalLink, Sparkles } from "lucide-react";

interface Props {
  themeColor?: string;
}

export default function PokopiaLinkCard({ themeColor = "#3B82F6" }: Props) {
  return (
    <a
      href="https://pokopiahabitats.com"
      target="_blank"
      rel="noopener noreferrer"
      className="bg-gray-800 border-4 border-gray-950 rounded-3xl p-6 shadow-neo hover:-translate-y-1 transition-all cursor-pointer hover:border-[#00E5FF] group flex flex-col justify-between"
    >
      <div>
        {/* Cabeçalho do Card */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gray-950 rounded-lg shadow-inner group-hover:bg-gray-900 transition-colors">
              <Sparkles size={24} style={{ color: themeColor }} />
            </div>
            <h3 className="font-black text-[11px] uppercase tracking-widest text-gray-400">Guia Externo</h3>
          </div>
          <ExternalLink size={18} className="text-gray-600 group-hover:text-[#00E5FF] transition-colors" strokeWidth={3} />
        </div>
        
        {/* Título Principal */}
        <p className="text-2xl font-black uppercase tracking-widest text-white mb-2 leading-tight">
          Pokopia Habitats
        </p>
      </div>
      
      {/* Descrição no Rodapé */}
      <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest leading-tight">
        Habitats, DIY e mais do Pokopia.
      </p>
    </a>
  );
}