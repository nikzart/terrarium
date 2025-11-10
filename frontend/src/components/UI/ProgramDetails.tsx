import { X, Zap, Target, Brain, TrendingUp } from 'lucide-react';
import { useGridStore } from '../../store';
import { programsApi } from '../../services/api';

export function ProgramDetails() {
  const selectedId = useGridStore((state) => state.selectedProgramId);
  const programs = useGridStore((state) => state.programs);
  const setSelected = useGridStore((state) => state.setSelectedProgram);

  const program = selectedId ? programs.get(selectedId) : null;

  if (!program) return null;

  const handleEvolve = async () => {
    try {
      await programsApi.evolve(program.id);
    } catch (error) {
      console.error('Evolution failed:', error);
    }
  };

  const handleDelete = async () => {
    try {
      await programsApi.delete(program.id);
      setSelected(null);
    } catch (error) {
      console.error('Delete failed:', error);
    }
  };

  return (
    <div className="absolute bottom-4 right-4 bg-grid-darker/95 border border-tron-blue p-4 rounded-lg tron-glow z-10 w-96 max-h-[500px] overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-tron-blue text-lg font-bold text-glow">{program.name}</h2>
        <button
          onClick={() => setSelected(null)}
          className="text-tron-cyan hover:text-tron-blue transition-colors"
        >
          <X size={20} />
        </button>
      </div>

      {/* Status Badge */}
      <div className="mb-4">
        <span
          className={`text-xs px-2 py-1 rounded border ${
            program.status === 'active'
              ? 'bg-green-500/20 border-green-500 text-green-500'
              : program.status === 'evolving'
              ? 'bg-tron-orange/20 border-tron-orange text-tron-orange'
              : 'bg-gray-500/20 border-gray-500 text-gray-500'
          }`}
        >
          {program.status.toUpperCase()}
        </span>
        <span className="text-xs text-tron-cyan ml-2">
          Gen {program.generation}
        </span>
      </div>

      {/* Key Stats */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div>
          <div className="text-xs text-tron-cyan mb-1">Energy</div>
          <div className="flex items-center gap-2">
            <Zap size={14} className="text-tron-yellow" />
            <span className="text-tron-blue font-bold">{program.energy.toFixed(1)}</span>
          </div>
        </div>

        <div>
          <div className="text-xs text-tron-cyan mb-1">Fitness</div>
          <div className="flex items-center gap-2">
            <TrendingUp size={14} className="text-green-500" />
            <span className="text-green-500 font-bold">{program.fitness.toFixed(1)}</span>
          </div>
        </div>

        <div>
          <div className="text-xs text-tron-cyan mb-1">Age</div>
          <span className="text-tron-blue font-bold">{program.age.toFixed(1)}s</span>
        </div>

        <div>
          <div className="text-xs text-tron-cyan mb-1">Offspring</div>
          <span className="text-tron-blue font-bold">{program.offspringCount}</span>
        </div>
      </div>

      {/* Behavior */}
      <div className="mb-4">
        <div className="flex items-center gap-2 text-tron-cyan mb-2">
          <Brain size={14} />
          <span className="text-xs">Behavior Traits</span>
        </div>
        <div className="space-y-1">
          {Object.entries(program.behavior).map(([key, value]) => (
            <div key={key} className="flex items-center justify-between text-xs">
              <span className="text-tron-cyan capitalize">{key}</span>
              <div className="flex items-center gap-2 flex-1 ml-2">
                <div className="flex-1 h-1 bg-grid-dark rounded-full overflow-hidden">
                  <div
                    className="h-full bg-tron-blue"
                    style={{ width: `${value * 100}%` }}
                  />
                </div>
                <span className="text-tron-blue w-8 text-right">
                  {(value * 100).toFixed(0)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Goals */}
      <div className="mb-4">
        <div className="flex items-center gap-2 text-tron-cyan mb-2">
          <Target size={14} />
          <span className="text-xs">Goals</span>
        </div>
        <div className="space-y-2">
          {program.goals.slice(0, 3).map((goal) => (
            <div key={goal.id} className="text-xs">
              <div className="flex items-center justify-between mb-1">
                <span className={goal.achieved ? 'text-green-500 line-through' : 'text-tron-cyan'}>
                  {goal.description}
                </span>
                <span className="text-tron-blue">{(goal.progress * 100).toFixed(0)}%</span>
              </div>
              <div className="h-1 bg-grid-dark rounded-full overflow-hidden">
                <div
                  className={`h-full ${goal.achieved ? 'bg-green-500' : 'bg-tron-blue'}`}
                  style={{ width: `${goal.progress * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <button
          onClick={handleEvolve}
          disabled={program.status !== 'active'}
          className="flex-1 bg-tron-orange/20 hover:bg-tron-orange/40 text-tron-orange px-3 py-2 rounded border border-tron-orange transition-all disabled:opacity-50 text-sm"
        >
          Force Evolve
        </button>
        <button
          onClick={handleDelete}
          className="flex-1 bg-red-500/20 hover:bg-red-500/40 text-red-500 px-3 py-2 rounded border border-red-500 transition-all text-sm"
        >
          Terminate
        </button>
      </div>
    </div>
  );
}
