"use client";

import { useEffect, useState } from "react";
import { Loader2, MapPin } from "lucide-react";

export default function PokemonEncounters({ encountersUrl, accentColor }: { encountersUrl: string, accentColor?: string }) {
  const [encounters, setEncounters] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEncounters = async () => {
      try {
        const res = await fetch(encountersUrl);
        const data = await res.json();

        const grouped: Record<string, string[]> = {};
        data.forEach((location: any) => {
          const placeName = location.location_area.name.replace(/-/g, " ");
          location.version_details.forEach((v: any) => {
            const gameName = v.version.name.replace(/-/g, " ");
            if (!grouped[gameName]) grouped[gameName] = [];
            if (!grouped[gameName].includes(placeName)) grouped[gameName].push(placeName);
          });
        });
        setEncounters(grouped);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchEncounters();
  }, [encountersUrl]);

  if (loading) return <div className="flex justify-center py-10"><Loader2 className="animate-spin text-blue-500 w-8 h-8" /></div>;
  if (Object.keys(encounters).length === 0) return <p className="text-gray-500 italic text-center py-8">Não encontrado na natureza. Pode ser exclusivo de eventos, evolução ou trocas.</p>;

  return (
    <div className="animate-fade-in grid grid-cols-1 md:grid-cols-2 gap-4">
      {Object.entries(encounters).map(([game, places]) => (
        <div key={game} className="bg-gray-900 border border-gray-700 p-4 rounded-xl">
          <h4 className="font-bold capitalize mb-3 border-b border-gray-800 pb-2 flex items-center gap-2" style={{ color: accentColor || "#3B82F6" }}>
            <MapPin size={16} /> Pokémon {game}
        </h4>
          <ul className="space-y-2">
            {places.map(p => (
              <li key={p} className="text-sm text-gray-300 capitalize flex items-start gap-2">
                <span className="text-gray-600 mt-0.5">•</span> {p}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}