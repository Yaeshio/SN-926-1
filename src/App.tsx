import { Play, Pause, RotateCcw, TrendingUp, Package, Ship, Mountain, Zap } from 'lucide-react';
import MineSimulator from './MineSimulator';
import { useGameLogic } from './useGameLogic';

export default function App() {
  const { state, toggleRunning, reset, upgradeMine, upgradeCrusher, expandPit } = useGameLogic();

  const mineCost = state.mines[0].level * 20000;
  const crusherCost = 30000;
  const pitCost = 15000;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Header */}
      <header className="border-b border-slate-800 px-6 py-3 flex items-center justify-between bg-slate-900/80 backdrop-blur">
        <div className="flex items-center gap-3">
          <Mountain className="text-yellow-400" size={24} />
          <h1 className="text-lg font-bold tracking-wide text-white">鉱山経営シミュレータ</h1>
          <span className="text-xs text-slate-500 border border-slate-700 rounded px-2 py-0.5">PROTO v0.1</span>
        </div>
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <TrendingUp size={16} className="text-green-400" />
            <span className="text-green-400 font-mono font-bold text-lg">
              ¥{state.funds.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Package size={16} className="text-blue-400" />
            <span className="text-blue-300 font-mono text-sm">
              {state.totalShipped.toFixed(1)}t 出荷済
            </span>
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Main simulation canvas */}
        <main className="flex-1 flex flex-col p-4 gap-4 min-w-0">
          {/* Control bar */}
          <div className="flex items-center gap-3">
            <button
              onClick={toggleRunning}
              className={`flex items-center gap-2 px-5 py-2 rounded-lg font-semibold text-sm transition-all ${
                state.running
                  ? 'bg-amber-500 hover:bg-amber-600 text-white'
                  : 'bg-green-500 hover:bg-green-600 text-white'
              }`}
            >
              {state.running ? <Pause size={16} /> : <Play size={16} />}
              {state.running ? '一時停止' : 'シミュレーション開始'}
            </button>
            <button
              onClick={reset}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-200 text-sm font-medium transition-all"
            >
              <RotateCcw size={15} />
              リセット
            </button>
            <div className="ml-auto flex items-center gap-2 text-slate-500 text-xs">
              <span>Tick: {state.tick}</span>
              <span className={`w-2 h-2 rounded-full ${state.running ? 'bg-green-400 animate-pulse' : 'bg-slate-600'}`} />
              <span>{state.running ? '稼働中' : '停止中'}</span>
            </div>
          </div>

          {/* Simulator */}
          <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-2xl">
            <MineSimulator state={state} />
          </div>

          {/* Flow legend */}
          <div className="flex items-center gap-1 text-xs text-slate-500 justify-center">
            {['切羽（チャンク生成）', '→', '破砕機', '→', '貯蔵ピット', '→', '出荷バース（資金獲得）'].map((s, i) => (
              <span key={i} className={s === '→' ? 'text-slate-600' : 'px-2 py-0.5 bg-slate-800 rounded'}>
                {s}
              </span>
            ))}
          </div>
        </main>

        {/* Right panel */}
        <aside className="w-72 border-l border-slate-800 flex flex-col bg-slate-900/60 shrink-0">
          {/* Stats */}
          <div className="p-4 border-b border-slate-800">
            <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3">設備状況</h2>
            <div className="space-y-3">
              <StatCard
                icon={<Mountain size={14} className="text-yellow-400" />}
                label="切羽"
                value={`Lv ${state.mines[0].level}`}
                sub={`生成間隔: ${state.mines[0].chunkInterval}tick`}
                accent="yellow"
              />
              <StatCard
                icon={<Zap size={14} className="text-red-400" />}
                label="破砕機"
                value={state.crushers[0].processing ? '稼働中' : '待機中'}
                sub={`処理速度: ${state.crushers[0].processSpeed}x`}
                accent={state.crushers[0].processing ? 'red' : 'slate'}
              />
              <StatCard
                icon={<Package size={14} className="text-amber-400" />}
                label="貯蔵ピット"
                value={`${state.storagePit.stored}/${state.storagePit.capacity}t`}
                sub={`使用率: ${Math.round((state.storagePit.stored / state.storagePit.capacity) * 100)}%`}
                accent="amber"
              />
              <StatCard
                icon={<Ship size={14} className="text-green-400" />}
                label="出荷バース"
                value={`${state.shippingBerths.filter(b => b.processing).length}/2 稼働`}
                sub={`出荷済: ${state.totalShipped.toFixed(1)}t`}
                accent="green"
              />
            </div>
          </div>

          {/* Upgrades */}
          <div className="p-4 border-b border-slate-800">
            <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3">アップグレード</h2>
            <div className="space-y-2">
              <UpgradeButton
                label="切羽強化"
                sub="生産速度 +20%"
                cost={mineCost}
                funds={state.funds}
                onClick={upgradeMine}
                color="yellow"
              />
              <UpgradeButton
                label="破砕機強化"
                sub="処理速度 +0.5x"
                cost={crusherCost}
                funds={state.funds}
                onClick={upgradeCrusher}
                color="red"
              />
              <UpgradeButton
                label="ピット拡張"
                sub="容量 +10t"
                cost={pitCost}
                funds={state.funds}
                onClick={expandPit}
                color="amber"
              />
            </div>
          </div>

          {/* Activity log */}
          <div className="flex-1 p-4 overflow-hidden flex flex-col">
            <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3">操業ログ</h2>
            <div className="flex-1 overflow-y-auto space-y-1 text-xs font-mono">
              {state.log.map((entry, i) => (
                <div
                  key={i}
                  className={`px-2 py-1 rounded transition-all ${
                    i === 0 ? 'bg-slate-800 text-slate-200' : 'text-slate-500'
                  }`}
                >
                  {entry}
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function StatCard({
  icon, label, value, sub, accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
  accent: string;
}) {
  const border: Record<string, string> = {
    yellow: 'border-yellow-500/40',
    red: 'border-red-500/40',
    amber: 'border-amber-500/40',
    green: 'border-green-500/40',
    slate: 'border-slate-600/40',
  };
  return (
    <div className={`bg-slate-800/60 rounded-lg p-3 border ${border[accent] ?? 'border-slate-700'}`}>
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-1.5 text-slate-300 text-xs font-medium">
          {icon}
          {label}
        </div>
        <span className="text-white font-bold text-sm">{value}</span>
      </div>
      <p className="text-slate-500 text-xs">{sub}</p>
    </div>
  );
}

function UpgradeButton({
  label, sub, cost, funds, onClick, color,
}: {
  label: string;
  sub: string;
  cost: number;
  funds: number;
  onClick: () => void;
  color: string;
}) {
  const canAfford = funds >= cost;
  const styles: Record<string, string> = {
    yellow: 'border-yellow-600/50 hover:bg-yellow-900/30 text-yellow-300',
    red: 'border-red-600/50 hover:bg-red-900/30 text-red-300',
    amber: 'border-amber-600/50 hover:bg-amber-900/30 text-amber-300',
  };
  return (
    <button
      onClick={onClick}
      disabled={!canAfford}
      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-xs font-medium transition-all ${
        canAfford
          ? `${styles[color]} cursor-pointer`
          : 'border-slate-700 text-slate-600 cursor-not-allowed opacity-50'
      }`}
    >
      <div className="text-left">
        <div>{label}</div>
        <div className="text-slate-500 font-normal">{sub}</div>
      </div>
      <div className="text-right font-mono">
        <div className={canAfford ? 'text-green-400' : 'text-slate-600'}>
          ¥{cost.toLocaleString()}
        </div>
      </div>
    </button>
  );
}

