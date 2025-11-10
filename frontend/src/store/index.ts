import { create } from 'zustand';
import type { Program, GridEvent } from '@shared/types';

interface GridState {
  programs: Map<string, Program>;
  events: GridEvent[];
  selectedProgramId: string | null;
  selectedProgram: Program | null;
  systemStatus: 'running' | 'paused' | 'stopped';
  stats: {
    totalPrograms: number;
    activePrograms: number;
    avgFitness: number;
    uptime: number;
  };

  // Actions
  setPrograms: (programs: Program[]) => void;
  updateProgram: (program: Program) => void;
  removeProgram: (id: string) => void;
  addEvent: (event: GridEvent) => void;
  setSelectedProgram: (id: string | null) => void;
  setSystemStatus: (status: 'running' | 'paused' | 'stopped') => void;
  setStats: (stats: any) => void;
  reset: () => void;
}

export const useGridStore = create<GridState>((set, get) => ({
  programs: new Map(),
  events: [],
  selectedProgramId: null,
  get selectedProgram() {
    const { programs, selectedProgramId } = get();
    return selectedProgramId ? programs.get(selectedProgramId) || null : null;
  },
  systemStatus: 'stopped',
  stats: {
    totalPrograms: 0,
    activePrograms: 0,
    avgFitness: 0,
    uptime: 0,
  },

  setPrograms: (programs) =>
    set({
      programs: new Map(programs.map((p) => [p.id, p])),
    }),

  updateProgram: (program) =>
    set((state) => {
      const newPrograms = new Map(state.programs);
      newPrograms.set(program.id, program);
      return { programs: newPrograms };
    }),

  removeProgram: (id) =>
    set((state) => {
      const newPrograms = new Map(state.programs);
      newPrograms.delete(id);
      return { programs: newPrograms };
    }),

  addEvent: (event) =>
    set((state) => ({
      events: [event, ...state.events].slice(0, 100), // Keep last 100 events
    })),

  setSelectedProgram: (id) =>
    set({ selectedProgramId: id }),

  setSystemStatus: (status) =>
    set({ systemStatus: status }),

  setStats: (stats) =>
    set({ stats }),

  reset: () =>
    set({
      programs: new Map(),
      events: [],
      selectedProgramId: null,
      systemStatus: 'stopped',
      stats: {
        totalPrograms: 0,
        activePrograms: 0,
        avgFitness: 0,
        uptime: 0,
      },
    }),
}));
