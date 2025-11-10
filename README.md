# THE GRID - Terrarium

A Tron-inspired self-evolving, self-sustaining digital ecosystem where autonomous programs compete, cooperate, and evolve in a 3D virtual environment.

## Overview

The Grid is an ambitious project that creates a living digital ecosystem populated by autonomous programs. These programs have their own goals, behaviors, and the ability to evolve over time using AI-driven mutations. Inspired by the movie Tron, the system features a stunning 3D visualization with glowing geometric nodes representing each program.

### Key Features

- **Autonomous Programs**: Self-contained entities with goals, behaviors, and memory
- **LLM-Driven Evolution**: Programs evolve using Azure OpenAI to generate mutations
- **Competition & Cooperation**: Programs can compete for resources or cooperate
- **3D Tron Visualization**: Beautiful Three.js-powered grid with glowing effects
- **Real-time Updates**: WebSocket integration for live system monitoring
- **Interactive UI**: Control panel, stats dashboard, program details, and event log
- **Sandboxed Environment**: Programs run in a simulated environment (no actual code execution)

## Architecture

```
terrarium/
├── backend/          # Node.js/TypeScript server
│   ├── core/        # Orchestrator, LLM client, rate limiter
│   ├── programs/    # Program entity, evolution engine
│   ├── environment/ # Grid, resources, competition
│   ├── database/    # SQLite models and schema
│   └── api/         # REST + WebSocket endpoints
├── frontend/        # React + Three.js UI
│   ├── components/  # Grid visualization & UI components
│   ├── services/    # API & WebSocket clients
│   └── store/       # Zustand state management
├── shared/          # Shared TypeScript types
└── config.json      # Azure OpenAI configuration
```

## Prerequisites

- Node.js 18+
- npm or yarn
- Azure OpenAI API access (configured in config.json)

## Installation

### 1. Install Dependencies

**Backend:**
```bash
cd backend
npm install
```

**Frontend:**
```bash
cd frontend
npm install
```

### 2. Configuration

Copy the example configuration file and add your Azure OpenAI credentials:

```bash
cp config.example.json config.json
```

Then edit `config.json` with your Azure OpenAI details:

```json
{
  "azure_openai": {
    "endpoint": "https://your-endpoint.cognitiveservices.azure.com/",
    "deployment": "gpt-4.1-mini",
    "api_version": "2024-12-01-preview",
    "subscription_key": "your-azure-openai-key"
  }
}
```

**Note:** `config.json` is gitignored for security. Never commit API keys to version control.

## Running the System

### Start Backend
```bash
cd backend
npm run dev
```

The backend server will start on `http://localhost:4000`

### Start Frontend
```bash
cd frontend
npm run dev
```

The frontend will start on `http://localhost:3000`

### Access the Grid

Open your browser to `http://localhost:3000` to see The Grid in action!

## How It Works

### The Orchestrator

The Orchestrator is the heart of the system. It manages:
- Program lifecycle (spawn, update, evolve, die)
- Simulation tick loop (1 second intervals)
- Resource distribution via the Grid
- Event broadcasting to connected clients
- Rate limiting for Azure OpenAI (200 req/min)

### Programs

Each program is an autonomous entity with:

**Core Attributes:**
- Name, generation, parent ID
- Code representation (simulated)
- Behavior traits (aggression, cooperation, exploration, etc.)
- Goals with progress tracking

**State:**
- Position in 3D grid
- Energy level (dies if depleted)
- Age and status (active/dormant/dead/evolving)
- Fitness score

**Evolution:**
- Memory of experiences
- Mutation history
- Knowledge accumulation
- LLM-driven code/behavior changes

### Evolution Engine

Programs evolve through:

1. **Code Evolution**: LLM generates improved program logic
2. **Behavior Evolution**: Trait mutations (aggression, cooperation, etc.)
3. **Goal Evolution**: New goals added or priorities adjusted

Selection uses fitness-proportionate selection with elitism to preserve best programs.

### Sandbox Manager

Since programs don't actually execute code, the Sandbox Manager:
- Simulates program "thinking" and decision-making
- Determines actions based on behavior and environment
- Applies consequences (energy costs, fitness changes)
- Manages interactions between programs

### The Grid Environment

The Grid is a 200x200 unit virtual space with:
- Resource nodes (energy, knowledge, advantage)
- Position wrapping (toroidal topology)
- Distance-based interactions
- Configurable parameters

## API Reference

### REST Endpoints

**Programs:**
- `GET /api/programs` - List all programs
- `GET /api/programs/:id` - Get specific program
- `POST /api/programs` - Spawn new program
- `DELETE /api/programs/:id` - Terminate program
- `POST /api/programs/:id/evolve` - Force evolution

**Control:**
- `POST /api/control` - System control (start/stop/pause/resume/reset)
- `GET /api/control/stats` - System statistics
- `GET /api/control/config` - Grid configuration
- `POST /api/control/config` - Update configuration

### WebSocket Events

**Server → Client:**
- `initial-state` - Initial system state on connect
- `state-update` - Full state update
- `grid-event` - Individual events (spawn, death, evolution, etc.)

**Client → Server:**
- `request-state` - Request full state update

## Usage Guide

### Starting a Simulation

1. Click **Start** in the control panel
2. The system spawns 5 initial "Genesis" programs
3. Programs begin autonomously executing actions
4. Watch them move, evolve, and interact in the 3D grid

### Interacting with Programs

- **Click on a program** in the 3D view to see detailed stats
- **Force Evolution** to manually trigger mutation
- **Terminate** to remove a program
- **Spawn** to manually create new programs

### Monitoring

- **System Stats**: Top-right panel shows population metrics
- **Event Log**: Bottom-left shows recent activity
- **Program Details**: Bottom-right (when selected) shows full info

### Configuration

Adjust grid parameters via the API:
- `maxPrograms`: Population limit (default: 100)
- `resourceRegenRate`: How fast resources regenerate
- `competitionEnabled`: Toggle program competition

## Technology Stack

**Backend:**
- Node.js + TypeScript
- Express.js (REST API)
- Socket.io (WebSocket)
- Better-sqlite3 (Database)
- Azure OpenAI SDK (LLM integration)

**Frontend:**
- React 18
- Three.js + React Three Fiber (3D visualization)
- React Three Drei (3D helpers)
- Zustand (State management)
- Tailwind CSS (Styling)
- Socket.io Client (WebSocket)

**Shared:**
- TypeScript for type safety across full stack

## Development

### Backend Development

```bash
cd backend
npm run dev   # Watch mode with tsx
npm run build # Compile TypeScript
```

### Frontend Development

```bash
cd frontend
npm run dev     # Vite dev server
npm run build   # Production build
npm run preview # Preview production build
```

### Database

The system uses SQLite for persistence:
- `terrarium.sqlite` stores program state and events
- Automatic schema initialization on first run
- Programs saved periodically during execution

## Performance

- Handles 50-100 concurrent programs smoothly
- 30-60 FPS visualization (with optimization)
- 200 req/min to Azure OpenAI (rate limited)
- Real-time WebSocket updates at 10-30 Hz

## Future Enhancements

Potential expansions:
- [ ] Multiple grids/environments
- [ ] Program-to-program messaging
- [ ] Neural network behaviors
- [ ] Tournament modes
- [ ] Genetic diversity metrics
- [ ] Time-lapse recording
- [ ] Program marketplace

## Troubleshooting

**Backend won't start:**
- Check config.json has valid Azure credentials
- Ensure port 4000 is available
- Check Node.js version (18+)

**Frontend won't connect:**
- Ensure backend is running first
- Check CORS settings in backend
- Verify WebSocket connection in browser console

**No programs spawning:**
- Click "Start" in control panel
- Check orchestrator status
- View backend logs for errors

**Slow performance:**
- Reduce maxPrograms in grid config
- Check Azure OpenAI rate limits
- Monitor CPU/memory usage

## License

MIT

## Credits

Inspired by the movie Tron
Powered by Azure OpenAI

---

**Welcome to The Grid. Fight for the Users.**
