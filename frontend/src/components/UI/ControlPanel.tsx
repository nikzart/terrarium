import { useState } from 'react';
import { Play, Pause, Square, RotateCcw, Plus } from 'lucide-react';
import { controlApi, programsApi } from '../../services/api';
import { useGridStore } from '../../store';

export function ControlPanel() {
  const systemStatus = useGridStore((state) => state.systemStatus);
  const [loading, setLoading] = useState(false);

  const handleControl = async (action: 'start' | 'stop' | 'pause' | 'resume' | 'reset') => {
    setLoading(true);
    try {
      await controlApi.control(action);
    } catch (error) {
      console.error('Control action failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSpawnProgram = async () => {
    setLoading(true);
    try {
      await programsApi.create({
        name: `Program-${Date.now()}`,
      });
    } catch (error) {
      console.error('Failed to spawn program:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="absolute top-4 left-4 bg-grid-darker/90 border border-tron-blue p-4 rounded-lg tron-glow z-10">
      <h2 className="text-tron-blue text-xl font-bold mb-4 text-glow">GRID CONTROL</h2>

      <div className="flex flex-col gap-2">
        {/* System Controls */}
        <div className="flex gap-2">
          {systemStatus === 'stopped' && (
            <button
              onClick={() => handleControl('start')}
              disabled={loading}
              className="flex items-center gap-2 bg-tron-blue/20 hover:bg-tron-blue/40 text-tron-blue px-4 py-2 rounded border border-tron-blue transition-all disabled:opacity-50"
            >
              <Play size={16} />
              Start
            </button>
          )}

          {systemStatus === 'running' && (
            <>
              <button
                onClick={() => handleControl('pause')}
                disabled={loading}
                className="flex items-center gap-2 bg-tron-orange/20 hover:bg-tron-orange/40 text-tron-orange px-4 py-2 rounded border border-tron-orange transition-all disabled:opacity-50"
              >
                <Pause size={16} />
                Pause
              </button>

              <button
                onClick={() => handleControl('stop')}
                disabled={loading}
                className="flex items-center gap-2 bg-red-500/20 hover:bg-red-500/40 text-red-500 px-4 py-2 rounded border border-red-500 transition-all disabled:opacity-50"
              >
                <Square size={16} />
                Stop
              </button>
            </>
          )}

          {systemStatus === 'paused' && (
            <>
              <button
                onClick={() => handleControl('resume')}
                disabled={loading}
                className="flex items-center gap-2 bg-tron-blue/20 hover:bg-tron-blue/40 text-tron-blue px-4 py-2 rounded border border-tron-blue transition-all disabled:opacity-50"
              >
                <Play size={16} />
                Resume
              </button>

              <button
                onClick={() => handleControl('stop')}
                disabled={loading}
                className="flex items-center gap-2 bg-red-500/20 hover:bg-red-500/40 text-red-500 px-4 py-2 rounded border border-red-500 transition-all disabled:opacity-50"
              >
                <Square size={16} />
                Stop
              </button>
            </>
          )}
        </div>

        {/* Additional Controls */}
        <div className="flex gap-2 mt-2">
          <button
            onClick={handleSpawnProgram}
            disabled={loading || systemStatus === 'stopped'}
            className="flex items-center gap-2 bg-green-500/20 hover:bg-green-500/40 text-green-500 px-4 py-2 rounded border border-green-500 transition-all disabled:opacity-50"
          >
            <Plus size={16} />
            Spawn
          </button>

          <button
            onClick={() => handleControl('reset')}
            disabled={loading}
            className="flex items-center gap-2 bg-red-500/20 hover:bg-red-500/40 text-red-500 px-4 py-2 rounded border border-red-500 transition-all disabled:opacity-50"
          >
            <RotateCcw size={16} />
            Reset
          </button>
        </div>
      </div>

      {/* Status Indicator */}
      <div className="mt-4 pt-4 border-t border-tron-blue/30">
        <div className="flex items-center gap-2">
          <div
            className={`w-3 h-3 rounded-full ${
              systemStatus === 'running'
                ? 'bg-green-500 animate-pulse-glow'
                : systemStatus === 'paused'
                ? 'bg-tron-orange'
                : 'bg-gray-500'
            }`}
          />
          <span className="text-sm uppercase">{systemStatus}</span>
        </div>
      </div>
    </div>
  );
}
