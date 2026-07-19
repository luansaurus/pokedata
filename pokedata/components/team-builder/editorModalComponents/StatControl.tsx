// components/team-builder/editorModalComponents/StatControl.tsx
export default function StatControl({ stat, ev, iv, onEvChange, onIvChange }: any) {
  const percentage = (ev / 252) * 100;

  return (
    <div className="bg-gray-900 p-4 rounded-2xl border border-gray-700/50 shadow-inner group">
      <div className="flex justify-between items-center mb-3">
        <span className="font-black text-gray-300 uppercase tracking-wider text-xs">{stat}</span>
        <div className="flex items-center gap-2">
            <span className="text-[10px] text-gray-500 uppercase font-bold">IV</span>
            <input 
                type="number" value={iv} onChange={(e) => onIvChange(Number(e.target.value))}
                className="w-10 bg-gray-950 text-center rounded text-xs font-bold border border-gray-700 p-1"
            />
        </div>
      </div>

      {/* Slider Moderno */}
      <div className="relative h-3 bg-gray-950 rounded-full mb-3 cursor-pointer" onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const val = Math.round((x / rect.width) * 252);
          onEvChange(val);
      }}>
        <div className="absolute h-full bg-blue-600 rounded-full transition-all duration-300" style={{ width: `${percentage}%` }} />
      </div>

      <div className="flex gap-1">
        <button onClick={() => onEvChange(0)} className="flex-1 bg-gray-800 py-1 rounded text-[10px] font-bold hover:bg-gray-700">0</button>
        <button onClick={() => onEvChange(ev + 6)} className="flex-1 bg-blue-900/50 py-1 rounded text-[10px] font-bold hover:bg-blue-800">+6</button>
        <button onClick={() => onEvChange(252)} className="flex-1 bg-blue-600 py-1 rounded text-[10px] font-bold hover:bg-blue-500">252</button>
        <span className="w-10 flex items-center justify-center font-black text-blue-400 text-xs">{ev}</span>
      </div>
    </div>
  );
}