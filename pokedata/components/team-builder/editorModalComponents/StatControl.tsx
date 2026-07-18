export default function StatControl({ stat, ev, iv, onEvChange, onIvChange }: any) {
  return (
    <div className="bg-gray-800 p-3 rounded-xl border border-gray-700">
      <div className="flex justify-between text-xs font-bold text-gray-400 uppercase mb-2">
        <span>{stat}</span>
        <span className="text-white">{ev}</span>
      </div>
      <input 
        type="range" min="0" max="252" value={ev} 
        onChange={(e) => onEvChange(parseInt(e.target.value))}
        className="w-full h-2 mb-2 accent-blue-500"
      />
      <div className="flex gap-1">
        <button onClick={() => onEvChange(0)} className="bg-gray-900 px-2 py-1 rounded text-[10px]">0</button>
        <button onClick={() => onEvChange(ev + 6)} className="bg-blue-600 px-2 py-1 rounded text-[10px]">+6</button>
        <button onClick={() => onEvChange(252)} className="bg-green-600 px-2 py-1 rounded text-[10px]">Max</button>
        <input 
          type="number" value={iv} onChange={(e) => onIvChange(parseInt(e.target.value))}
          className="w-12 bg-gray-950 text-center rounded text-xs ml-auto"
        />
      </div>
    </div>
  );
}