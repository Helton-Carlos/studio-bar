# Design Document

## Overview

O estúdio de gravação caseiro será uma aplicação web Single Page Application (SPA) construída com Vue.js 3, utilizando a Composition API, Vite como build tool e Tailwind CSS para estilização. A arquitetura é predominantemente front-end, utilizando as Web Audio APIs nativas do navegador para processamento de áudio em tempo real, com armazenamento local via localStorage e IndexedDB para persistência de dados.

**Decisões-chave de Design:**

- **Arquitetura Client-Side First**: Toda a lógica de gravação, reprodução e mixagem acontece no navegador usando Web Audio API
- **Armazenamento Local**: IndexedDB para arquivos de áudio (grandes) e localStorage para metadados (pequenos)
- **Processamento em Tempo Real**: Áudio é processado no cliente sem necessidade de servidor
- **Backend Opcional**: Inicialmente não haverá backend; funcionalidade completamente offline
- **PWA Ready**: Estrutura preparada para funcionar como Progressive Web App

## Architecture

### High-Level Architecture

```mermaid
graph TB
    subgraph "Frontend - Vue.js SPA"
        UI[UI Components]
        Store[Pinia Store]
        AudioEngine[Audio Engine]
        Storage[Storage Layer]

        UI -->|actions| Store
        Store -->|state| UI
        Store -->|commands| AudioEngine
        AudioEngine -->|events| Store
        Store -->|persist| Storage
        Storage -->|load| Store
    end

    subgraph "Browser APIs"
        MediaDevices[MediaDevices API]
        WebAudio[Web Audio API]
        IndexedDB[(IndexedDB)]
        LocalStorage[(localStorage)]
    end

    AudioEngine -->|capture| MediaDevices
    AudioEngine -->|process| WebAudio
    Storage -->|audio blobs| IndexedDB
    Storage -->|metadata| LocalStorage

    style UI fill:#4f46e5
    style AudioEngine fill:#059669
    style Storage fill:#dc2626
```

### Component Architecture

```mermaid
graph TD
    App[App.vue]

    App --> Dashboard[Dashboard View]
    App --> Studio[Studio View]

    Dashboard --> ProjectCard[Project Card]
    Dashboard --> NewProjectModal[New Project Modal]

    Studio --> Toolbar[Toolbar]
    Studio --> Timeline[Timeline]
    Studio --> Mixer[Mixer Panel]
    Studio --> Transport[Transport Controls]

    Timeline --> Track[Track Component]
    Track --> Waveform[Waveform Display]
    Track --> TrackControls[Track Controls]

    Mixer --> ChannelStrip[Channel Strip]
    ChannelStrip --> VolumeSlider[Volume Slider]
    ChannelStrip --> PanControl[Pan Control]
    ChannelStrip --> MuteSolo[Mute/Solo Buttons]
```

## Components and Interfaces

### Frontend Architecture

#### 1. Core Components

**App.vue**

- Root component
- Gerencia roteamento entre Dashboard e Studio
- Inicializa stores e serviços globais

**Dashboard.vue**

- Lista projetos salvos
- CRUD de projetos (criar, renomear, deletar)
- Busca e filtragem de projetos
- **Validates: Requirements 1.1, 1.4, 1.5, 1.6**

**Studio.vue**

- Workspace principal de gravação
- Contém Toolbar, Timeline, Mixer e Transport
- Coordena comunicação entre componentes
- **Validates: Requirements 2.1, 3.1, 7.2**

#### 2. Recording Components

**Timeline.vue**

- Exibe todas as faixas verticalmente
- Timeline horizontal com marcadores de tempo
- Suporta zoom e scroll horizontal/vertical
- **Validates: Requirements 7.2, 7.5**

**Track.vue** (Props: trackId, trackData)

- Representa uma faixa individual
- Exibe waveform quando há áudio
- Permite seleção e edição
- **Validates: Requirements 2.7, 2.8, 5.4, 5.5**

**Waveform.vue** (Props: audioBuffer)

- Renderiza forma de onda do áudio usando Canvas API
- Atualiza em tempo real durante gravação
- Permite seleção de região
- **Validates: Requirements 2.8, 5.1**

**TrackControls.vue** (Props: trackId)

- Botões: Record, Mute, Solo, Delete
- Input para renomear faixa
- Indicador de nível de áudio
- **Validates: Requirements 2.1, 2.3, 4.5, 4.7, 5.4, 5.6**

#### 3. Mixer Components

**Mixer.vue**

- Container para todos os channel strips
- Master volume control
- **Validates: Requirements 4.1, 4.3**

**ChannelStrip.vue** (Props: trackId)

- Volume slider (0-100%)
- Pan control (-100 a +100, onde 0 é centro)
- Mute/Solo buttons
- VU meter visual
- **Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8**

#### 4. Transport Components

**Transport.vue**

- Play, Pause, Stop buttons
- Position indicator (minutes:seconds:milliseconds)
- Metronome toggle
- BPM display/editor
- Record button global
- **Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 8.1**

**Metronome.vue**

- BPM input
- Volume control
- Visual flash on beat
- **Validates: Requirements 8.1, 8.2, 8.3, 8.4, 8.5**

#### 5. UI Components

**Toolbar.vue**

- Project name display
- Export button
- Settings button
- Save indicator
- **Validates: Requirements 6.1, 7.4**

**ExportModal.vue**

- Format selection (WAV, MP3 - inicialmente apenas WAV)
- Quality settings
- Progress bar
- **Validates: Requirements 6.1, 6.2, 6.3, 6.4, 6.5, 6.6**

**NewProjectModal.vue**

- Project name input
- BPM input (default: 120)
- Create/Cancel buttons
- **Validates: Requirements 1.2**

### Component Props and Events Interface

```typescript
// Track.vue
interface TrackProps {
  id: string;
  name: string;
  audioBuffer: AudioBuffer | null;
  volume: number;
  pan: number;
  mute: boolean;
  solo: boolean;
  color: string;
}

interface TrackEvents {
  'update:name': (name: string) => void;
  delete: () => void;
  'select-region': (start: number, end: number) => void;
}

// ChannelStrip.vue
interface ChannelStripProps {
  trackId: string;
  volume: number;
  pan: number;
  mute: boolean;
  solo: boolean;
  level: number; // 0-1 for VU meter
}

interface ChannelStripEvents {
  'update:volume': (value: number) => void;
  'update:pan': (value: number) => void;
  'update:mute': (value: boolean) => void;
  'update:solo': (value: boolean) => void;
}

// Waveform.vue
interface WaveformProps {
  audioBuffer: AudioBuffer;
  currentTime: number;
  width: number;
  height: number;
  color: string;
}
```

## Data Models

### Project Model

```typescript
interface Project {
  id: string; // UUID
  name: string;
  bpm: number; // 60-240
  createdAt: Date;
  updatedAt: Date;
  duration: number; // seconds
  trackIds: string[]; // References to tracks
}
```

### Track Model

```typescript
interface Track {
  id: string; // UUID
  projectId: string;
  name: string;
  color: string; // Hex color for visual identification
  audioBlob: Blob | null; // Raw audio data
  audioBuffer: AudioBuffer | null; // Decoded for playback
  volume: number; // 0-100
  pan: number; // -100 to +100 (L to R)
  mute: boolean;
  solo: boolean;
  order: number; // For vertical ordering
  regions: AudioRegion[]; // Selected/edited regions
}

interface AudioRegion {
  id: string;
  startTime: number; // seconds
  endTime: number; // seconds
  deleted: boolean; // For non-destructive editing
}
```

### Transport State Model

```typescript
interface TransportState {
  isPlaying: boolean;
  isPaused: boolean;
  isRecording: boolean;
  currentTime: number; // seconds
  duration: number; // seconds
  metronomeEnabled: boolean;
  metronomeVolume: number; // 0-100
}
```

## Audio Engine Architecture

### Core Audio Services

**AudioEngineService**

- Singleton service que gerencia Web Audio API
- Cria e mantém AudioContext
- Gerencia nodes de áudio (gain, pan, etc)
- **Validates: Requirements 2.3, 2.6, 3.2, 3.3, 3.4**

```typescript
class AudioEngineService {
  private audioContext: AudioContext;
  private masterGain: GainNode;
  private tracks: Map<string, TrackAudioNode>;

  async initialize(): Promise<void>;
  async startRecording(trackId: string): Promise<MediaStream>;
  stopRecording(trackId: string): Blob;
  play(): void;
  pause(): void;
  stop(): void;
  seek(time: number): void;
  updateTrackVolume(trackId: string, volume: number): void;
  updateTrackPan(trackId: string, pan: number): void;
  setTrackMute(trackId: string, mute: boolean): void;
  async exportMix(): Promise<Blob>;
}

interface TrackAudioNode {
  source: AudioBufferSourceNode | null;
  gain: GainNode;
  pan: StereoPannerNode;
  analyser: AnalyserNode; // For VU meter
}
```

**RecordingService**

- Gerencia MediaDevices API para captura de microfone
- Converte MediaStream para AudioBuffer
- **Validates: Requirements 2.2, 2.3, 2.4, 2.5, 2.6**

```typescript
class RecordingService {
  async requestMicrophoneAccess(): Promise<MediaStream>;
  startRecording(stream: MediaStream): void;
  stopRecording(): Blob;
  getAudioLevel(): number; // Real-time level for VU meter
}
```

**MetronomeService**

- Gera clicks sincronizados com BPM
- Usa Web Audio API oscillator
- **Validates: Requirements 8.1, 8.2, 8.3, 8.4, 8.5**

```typescript
class MetronomeService {
  constructor(audioContext: AudioContext, bpm: number);
  start(): void;
  stop(): void;
  setBPM(bpm: number): void;
  setVolume(volume: number): void;
}
```

**ExportService**

- Mixa todas as faixas em um único arquivo
- Usa OfflineAudioContext para renderização
- Gera Blob WAV para download
- **Validates: Requirements 6.2, 6.3, 6.4, 6.5**

```typescript
class ExportService {
  async exportToWAV(
    tracks: Track[],
    duration: number,
    onProgress: (percent: number) => void,
  ): Promise<Blob>;

  private mixTracks(tracks: Track[]): AudioBuffer;
  private audioBufferToWav(buffer: AudioBuffer): ArrayBuffer;
  downloadBlob(blob: Blob, filename: string): void;
}
```

## State Management (Pinia)

### ProjectStore

```typescript
interface ProjectStoreState {
  projects: Project[]
  currentProject: Project | null
}

const useProjectStore = defineStore('project', {
  state: (): ProjectStoreState => ({
    projects: [],
    currentProject: null
  }),

  actions: {
    async loadProjects(): Promise<void>
    async createProject(name: string, bpm: number): Promise<Project>
    async openProject(id: string): Promise<void>
    async deleteProject(id: string): Promise<void>
    async renameProject(id: string, name: string): Promise<void>
    async saveCurrentProject(): Promise<void>
  }
})
```

**Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5, 1.6**

### TrackStore

```typescript
interface TrackStoreState {
  tracks: Map<string, Track>
  selectedTrackId: string | null
  recordingTrackId: string | null
}

const useTrackStore = defineStore('track', {
  state: (): TrackStoreState => ({
    tracks: new Map(),
    selectedTrackId: null,
    recordingTrackId: null
  }),

  actions: {
    async addTrack(): Promise<Track>
    async deleteTrack(id: string): Promise<void>
    updateTrackName(id: string, name: string): void
    updateTrackVolume(id: string, volume: number): void
    updateTrackPan(id: string, pan: number): void
    toggleMute(id: string): void
    toggleSolo(id: string): void
    reorderTrack(id: string, newOrder: number): void
    async startRecording(id: string): Promise<void>
    async stopRecording(id: string): Promise<void>
    deleteRegion(trackId: string, regionId: string): void
  }
})
```

**Validates: Requirements 2.1, 2.3, 2.6, 4.2, 4.4, 4.6, 4.8, 5.3, 5.4, 5.5, 5.6**

### TransportStore

```typescript
interface TransportStoreState {
  isPlaying: boolean
  isPaused: boolean
  currentTime: number
  duration: number
  metronomeEnabled: boolean
  metronomeVolume: number
}

const useTransportStore = defineStore('transport', {
  state: (): TransportStoreState => ({
    isPlaying: false,
    isPaused: false,
    currentTime: 0,
    duration: 0,
    metronomeEnabled: false,
    metronomeVolume: 70
  }),

  actions: {
    play(): void
    pause(): void
    stop(): void
    seek(time: number): void
    toggleMetronome(): void
    setMetronomeVolume(volume: number): void
  }
})
```

**Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.6, 8.1, 8.3**

## Storage Layer

### StorageService

Abstração sobre localStorage e IndexedDB para persistência de dados.

```typescript
class StorageService {
  // localStorage for metadata
  async saveProjectMetadata(project: Project): Promise<void>;
  async loadProjectMetadata(id: string): Promise<Project>;
  async loadAllProjectsMetadata(): Promise<Project[]>;
  async deleteProjectMetadata(id: string): Promise<void>;

  // IndexedDB for audio blobs (large files)
  async saveTrackAudio(trackId: string, blob: Blob): Promise<void>;
  async loadTrackAudio(trackId: string): Promise<Blob>;
  async deleteTrackAudio(trackId: string): Promise<void>;

  // Clear all data
  async clearAll(): Promise<void>;
}
```

**IndexedDB Schema:**

```typescript
// Database: StudioDB
// Version: 1

interface AudioStore {
  key: string; // trackId
  blob: Blob; // audio data
  createdAt: Date;
}

// Object Store: "audio"
// KeyPath: "key"
// Indexes: none
```

**Validates: Requirements 1.3**

## Error Handling

### Error Types

```typescript
enum ErrorType {
  MICROPHONE_ACCESS_DENIED = 'MICROPHONE_ACCESS_DENIED',
  AUDIO_CONTEXT_FAILED = 'AUDIO_CONTEXT_FAILED',
  STORAGE_QUOTA_EXCEEDED = 'STORAGE_QUOTA_EXCEEDED',
  EXPORT_FAILED = 'EXPORT_FAILED',
  TRACK_LOAD_FAILED = 'TRACK_LOAD_FAILED',
  INVALID_PROJECT = 'INVALID_PROJECT',
}

class StudioError extends Error {
  constructor(
    public type: ErrorType,
    public message: string,
    public userMessage: string,
  ) {
    super(message);
  }
}
```

### Error Handling Strategy

1. **Microphone Access Denied**
   - Mostrar modal explicando que permissão é necessária
   - Fornecer link para instruções do navegador
   - **Validates: Requirement 2.2**

2. **Storage Quota Exceeded**
   - Alertar usuário sobre espaço insuficiente
   - Sugerir deletar projetos antigos
   - Mostrar uso atual de armazenamento
   - **Validates: Requirement 1.3**

3. **Export Failed**
   - Mostrar mensagem de erro específica
   - Permitir tentar novamente
   - **Validates: Requirement 6.6**

4. **Audio Context Issues**
   - Verificar compatibilidade do navegador
   - Sugerir navegadores compatíveis (Chrome, Firefox, Edge)

**Global Error Handler:**

```typescript
// In App.vue
const errorStore = useErrorStore();

onErrorCaptured((err: Error) => {
  if (err instanceof StudioError) {
    errorStore.showError(err.userMessage);
  } else {
    errorStore.showError(
      'Ocorreu um erro inesperado. Por favor, tente novamente.',
    );
  }
  console.error(err);
  return false;
});
```

**Validates: Requirements 6.6, 7.6**

## Testing Strategy

### Unit Tests

**Testing Tools:** Vitest + Vue Test Utils

**Components to Test:**

- All Pinia stores (actions, getters, state mutations)
- AudioEngineService (mock Web Audio API)
- StorageService (mock IndexedDB)
- Pure utility functions

**Coverage Target:** 80% for business logic

### Integration Tests

**Scenarios:**

1. Create project → Add track → Record → Playback
2. Create multiple tracks → Adjust volumes → Export
3. Record → Select region → Delete region
4. Project CRUD operations with persistence

### Manual Testing

**Browser Compatibility:**

- Chrome (latest)
- Firefox (latest)
- Edge (latest)
- Safari (latest) - limited Web Audio API support

**Device Testing:**

- Desktop: 1920x1080, 1366x768, 1280x720
- Microphone: Built-in, USB, Audio Interface

### Performance Testing

**Metrics:**

- Recording latency < 50ms
- Playback start < 100ms
- UI responsive during recording
- Max 8 simultaneous tracks without audio glitches

**No Property-Based Testing**: Este projeto envolve principalmente manipulação de UI, interação com APIs do navegador e processamento de áudio em tempo real. Estes comportamentos são melhor testados através de testes de integração e manuais, não através de propriedades universais.

## UI/UX Design

### Design System (Tailwind)

**Color Palette (Dark Theme):**

```css
--background: #0f0f0f /* Main background */ --surface: #1a1a1a
  /* Cards, panels */ --surface-elevated: #2a2a2a /* Hovered elements */
  --primary: #4f46e5 /* Indigo - action buttons */ --secondary: #8b5cf6
  /* Purple - accents */ --success: #10b981 /* Green - recording */
  --danger: #ef4444 /* Red - delete, errors */ --warning: #f59e0b
  /* Amber - warnings */ --text-primary: #f9fafb /* Main text */
  --text-secondary: #9ca3af /* Muted text */ --border: #374151 /* Dividers */;
```

**Typography:**

- Font Family: Inter (Google Fonts)
- Sizes: text-xs, text-sm, text-base, text-lg, text-xl, text-2xl

**Spacing:** Tailwind default scale (0.25rem increments)

**Validates: Requirements 7.1, 7.3**

### Layout Structure

```
┌─────────────────────────────────────────────────┐
│ Toolbar (project name, export, settings)        │
├─────────────────────────────────────────────────┤
│ Transport Controls (play, pause, stop, time)    │
├──────────┬──────────────────────────────────────┤
│          │                                       │
│  Mixer   │         Timeline                      │
│  Panel   │      (tracks + waveforms)            │
│          │                                       │
│ Channel  │  ═══════════════════════════════     │
│ Strips   │  ───────────────────────────────     │
│          │  ───────────────────────────────     │
│          │                                       │
└──────────┴──────────────────────────────────────┘
```

**Validates: Requirement 7.5**

### Responsive Breakpoints

- **Desktop Large**: ≥1920px - Full layout with expanded mixer
- **Desktop**: ≥1280px - Standard layout
- **Desktop Small**: ≥1024px - Compact mixer, scrollable timeline
- **Below 1024px**: Not supported (show message to use desktop)

**Validates: Requirement 7.5**

### Interaction Patterns

**Tooltips:**

- Hover delay: 500ms
- Position: Bottom (flip to top if near screen edge)
- Content: Brief description + keyboard shortcut if applicable
- **Validates: Requirement 7.7**

**Feedback:**

- Button clicks: Ripple effect
- Recording: Pulsing red indicator
- Processing: Progress bar with percentage
- Success: Green toast notification (3s)
- Error: Red toast notification (5s, manual dismiss)
- **Validates: Requirement 7.4**

**Keyboard Shortcuts:**

- Space: Play/Pause
- R: Start/Stop Recording
- Delete: Delete selected region
- Ctrl+S: Save project
- Ctrl+E: Export

## Technology Stack

### Frontend

**Core:**

- Vue.js 3.4+ (Composition API)
- TypeScript 5.0+
- Vite 5.0+

**UI:**

- Tailwind CSS 3.4+
- Headless UI (modals, dropdowns)
- Vue Use (utility composables)

**State:**

- Pinia 2.1+

**Audio:**

- Web Audio API (native)
- MediaDevices API (native)

**Storage:**

- IndexedDB (via idb wrapper)
- localStorage (native)

**Testing:**

- Vitest
- Vue Test Utils
- Happy DOM

**Build:**

- Vite
- TypeScript
- PostCSS + Autoprefixer

### Backend (Future - Opcional)

**Nota:** Inicialmente o sistema é 100% client-side. Backend pode ser adicionado posteriormente para:

- Sincronização entre dispositivos
- Backup em nuvem
- Colaboração em tempo real
- Processamento de áudio mais avançado (plugins VST-like)

**Tecnologias Sugeridas (futuro):**

- Node.js + Express
- WebSocket (Socket.io) para colaboração
- PostgreSQL para metadados
- S3-compatible storage para arquivos de áudio
- Redis para cache e sessões

## Implementation Phases

### Phase 1: Foundation (MVP)

- Project CRUD
- Single track recording
- Basic playback
- Local storage

### Phase 2: Multi-track

- Multiple tracks (up to 8)
- Mixer with volume/pan/mute/solo
- Timeline with waveforms

### Phase 3: Editing

- Region selection
- Delete regions
- Track reordering

### Phase 4: Export & Polish

- WAV export
- Metronome
- UI polish
- Error handling

### Phase 5: Advanced (Future)

- Effects (reverb, EQ, compression)
- MP3 export
- Undo/Redo
- Backend integration

## Security Considerations

1. **User Data Privacy**
   - Todos os dados permanecem no navegador do usuário
   - Nenhuma transmissão de dados para servidores externos
   - Usuário tem controle total sobre seus dados

2. **Microphone Access**
   - Solicitar permissão explícita
   - Indicador visual quando microfone está ativo
   - Usuário pode revogar permissão a qualquer momento

3. **Storage Quotas**
   - Verificar quota disponível antes de gravar
   - Limpar dados antigos quando necessário
   - Permitir usuário gerenciar armazenamento

## Performance Optimization

1. **Audio Processing**
   - Usar Web Workers para processar waveforms
   - Lazy loading de AudioBuffers
   - Resampling otimizado para export

2. **UI Rendering**
   - Virtual scrolling para muitas faixas
   - Canvas-based waveform rendering
   - Debounce para controles de volume/pan

3. **Storage**
   - Compress audio blobs com Opus codec quando possível
   - Paginar lista de projetos
   - Lazy load project data

## Browser Compatibility

**Minimum Requirements:**

- Chrome 90+
- Firefox 88+
- Edge 90+
- Safari 14.1+ (limited support)

**Required APIs:**

- Web Audio API
- MediaDevices API (getUserMedia)
- IndexedDB
- ES6+ JavaScript
- Canvas 2D

## Deployment

**Build Command:**

```bash
npm run build
```

**Output:**

- Static files in `dist/`
- Ready for deployment to any static hosting
- Sugestões: Vercel, Netlify, GitHub Pages

**Environment Variables:**

- Nenhuma necessária para versão inicial (100% client-side)
