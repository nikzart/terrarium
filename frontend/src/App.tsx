import { useEffect } from 'react';
import { GridVisualization } from './components/Grid/GridVisualization';
import { ControlPanel } from './components/UI/ControlPanel';
import { StatsDisplay } from './components/UI/StatsDisplay';
import { ProgramDetails } from './components/UI/ProgramDetails';
import { EventLog } from './components/UI/EventLog';
import { MessagePanel } from './components/UI/MessagePanel';
import { wsService } from './services/websocket';
import { useGridStore } from './store';
import { messagesApi } from './services/api';
import './styles/globals.css';

function App() {
  const setPrograms = useGridStore((state) => state.setPrograms);
  const updateProgram = useGridStore((state) => state.updateProgram);
  const removeProgram = useGridStore((state) => state.removeProgram);
  const addEvent = useGridStore((state) => state.addEvent);
  const setSystemStatus = useGridStore((state) => state.setSystemStatus);
  const setStats = useGridStore((state) => state.setStats);
  const selectedProgram = useGridStore((state) => state.selectedProgram);

  const handleSendMessage = async (toId: string, content: string) => {
    try {
      await messagesApi.sendUserMessage(toId, content);
      // Refresh the program to get updated mailbox
      wsService.requestState();
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  useEffect(() => {
    // Connect to WebSocket
    const socket = wsService.connect();

    // Handle initial state
    const unsubInitial = wsService.onInitialState((data) => {
      console.log('Initial state received:', data);
      setPrograms(data.programs);
      setSystemStatus(data.status as any);
      if (data.stats) {
        setStats(data.stats);
      }
    });

    // Handle state updates
    const unsubUpdates = wsService.onStateUpdate((data) => {
      console.log('State update received:', data);
      setPrograms(data.programs);
      setSystemStatus(data.status as any);
      if (data.stats) {
        setStats(data.stats);
      }
    });

    // Handle grid events
    const unsubEvents = wsService.onEvent((event) => {
      console.log('Event received:', event);
      addEvent(event);

      // Handle specific events
      switch (event.type) {
        case 'program:spawned':
          updateProgram(event.program);
          break;
        case 'program:died':
          removeProgram(event.programId);
          break;
        case 'program:evolved':
          // Request full state to get updated program
          wsService.requestState();
          break;
        case 'program:message-sent':
        case 'program:message-received':
          // Refresh state to get updated mailboxes
          wsService.requestState();
          break;
        case 'system:stats-update':
          // Update stats in real-time
          setStats(event.stats);
          break;
      }
    });

    // Periodic state sync every 3 seconds
    const syncInterval = setInterval(() => {
      if (wsService.isConnected()) {
        wsService.requestState();
      }
    }, 3000);

    // Cleanup
    return () => {
      unsubInitial();
      unsubUpdates();
      unsubEvents();
      clearInterval(syncInterval);
      wsService.disconnect();
    };
  }, [setPrograms, updateProgram, removeProgram, addEvent, setSystemStatus, setStats]);

  return (
    <div className="w-screen h-screen bg-grid-darker overflow-hidden relative">
      {/* Scan line effect */}
      <div className="scan-line" />

      {/* Grid background effect */}
      <div className="absolute inset-0 grid-background opacity-20 pointer-events-none" />

      {/* Title */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-0">
        <h1 className="text-8xl font-bold text-tron-blue/10 text-glow tracking-wider">
          THE GRID
        </h1>
      </div>

      {/* 3D Visualization */}
      <div className="absolute inset-0">
        <GridVisualization />
      </div>

      {/* UI Overlays */}
      <ControlPanel />
      <StatsDisplay />
      <ProgramDetails />
      <EventLog />

      {/* Message Panel - positioned on the right side above ProgramDetails */}
      <div className="absolute right-4 top-24 bottom-[28rem] w-96 z-10">
        <MessagePanel
          selectedProgram={selectedProgram}
          onSendMessage={handleSendMessage}
        />
      </div>

      {/* Footer */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-xs text-tron-cyan/50 z-10">
        THE GRID - A Self-Evolving Digital Ecosystem
      </div>
    </div>
  );
}

export default App;
