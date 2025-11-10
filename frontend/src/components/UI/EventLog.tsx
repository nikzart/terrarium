import { useGridStore } from '../../store';
import { Activity } from 'lucide-react';

export function EventLog() {
  const events = useGridStore((state) => state.events);

  const getEventColor = (type: string) => {
    if (type.includes('spawned')) return 'text-green-500';
    if (type.includes('died')) return 'text-red-500';
    if (type.includes('evolved')) return 'text-tron-orange';
    if (type.includes('achieved')) return 'text-tron-yellow';
    return 'text-tron-cyan';
  };

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString();
  };

  const getEventMessage = (event: any) => {
    switch (event.type) {
      case 'program:spawned':
        return `Program spawned: ${event.program?.name || 'Unknown'}`;
      case 'program:died':
        return `Program died: ${event.programId.slice(0, 8)} (${event.reason})`;
      case 'program:evolved':
        return `Program evolved: ${event.programId.slice(0, 8)} (${event.mutationType})`;
      case 'program:goal-achieved':
        return `Goal achieved: ${event.goalDescription}`;
      case 'system:stats-update':
        return `System update: ${event.stats.activePrograms} active programs`;
      default:
        return `Event: ${event.type}`;
    }
  };

  return (
    <div className="absolute bottom-4 left-4 bg-grid-darker/90 border border-tron-blue p-4 rounded-lg tron-glow z-10 w-96 max-h-64 overflow-y-auto">
      <div className="flex items-center gap-2 text-tron-blue mb-3">
        <Activity size={16} />
        <h3 className="text-sm font-bold">EVENT LOG</h3>
      </div>

      <div className="space-y-1">
        {events.length === 0 && (
          <div className="text-xs text-tron-cyan/50 italic">No events yet...</div>
        )}

        {events.slice(0, 10).map((event) => (
          <div key={event.id} className="text-xs py-1 border-b border-tron-blue/20">
            <div className="flex items-start gap-2">
              <span className="text-tron-cyan/50 shrink-0">
                {formatTime(event.timestamp)}
              </span>
              <span className={getEventColor(event.type)}>
                {getEventMessage(event)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
