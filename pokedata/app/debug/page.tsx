"use client";
import { useEffect, useState } from "react";

export default function DebugPage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    const checkGames = async () => {
      // Endpoint que lista todos os grupos de versão
      const res = await fetch("https://pokeapi.co/api/v2/version-group/?limit=100");
      const json = await res.json();
      setData(json.results);
      console.log(json.results); // Verifique o console do navegador (F12)
    };
    checkGames();
  }, []);

  return (
    <div className="p-10 bg-gray-900 text-white">
      <h1 className="text-2xl mb-4">Nomes na PokéAPI:</h1>
      <pre>{JSON.stringify(data, null, 2)}</pre>
    </div>
  );
}