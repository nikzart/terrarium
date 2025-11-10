import { useGridStore } from '../../store';
import { Activity, Zap, TrendingUp, Clock } from 'lucide-react';

export function StatsDisplay() {
  const stats = useGridStore((state) => state.stats);
  const programs = useGridStore((state) => state.programs);

  const formatUptime = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
  };

  return (
    <div className="absolute top-4 right-4 bg-grid-darker/90 border border-tron-blue p-4 rounded-lg tron-glow z-10 min-w-[280px]">
      <h2 className="text-tron-blue text-xl font-bold mb-4 text-glow">SYSTEM STATS</h2>

      <div className="space-y-3">
        {/* Total Programs */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-tron-cyan">
            <Activity size={16} />
            <span className="text-sm">Programs</span>
          </div>
          <span className="text-tron-blue font-bold">{programs.size}</span>
        </div>

        {/* Active Programs */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-green-500">
            <Zap size={16} />
            <span className="text-sm">Active</span>
          </div>
          <span className="text-green-500 font-bold">{stats.activePrograms}</span>
        </div>

        {/* Average Fitness */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-tron-yellow">
            <TrendingUp size={16} />
            <span className="text-sm">Avg Fitness</span>
          </div>
          <span className="text-tron-yellow font-bold">
            {stats.avgFitness.toFixed(1)}
          </span>
        </div>

        {/* Uptime */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-tron-orange">
            <Clock size={16} />
            <span className="text-sm">Uptime</span>
          </div>
          <span className="text-tron-orange font-bold">
            {formatUptime(stats.uptime)}
          </span>
        </div>
      </div>

      {/* Visual Progress Bar */}
      <div className="mt-4 pt-4 border-t border-tron-blue/30">
        <div className="text-xs text-tron-cyan mb-2">Population Health</div>
        <div className="w-full h-2 bg-grid-dark rounded-full overflow-hidden border border-tron-blue/30">
          <div
            className="h-full bg-gradient-to-r from-tron-blue to-green-500 transition-all duration-500"
            style={{
              width: `${Math.min((stats.avgFitness / 100) * 100, 100)}%`,
            }}
          />
        </div>
      </div>
    </div>
  );
}
