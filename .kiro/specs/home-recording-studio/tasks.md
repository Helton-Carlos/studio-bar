# Implementation Plan: Home Recording Studio

## Overview

Este plano de implementação detalha as tarefas para construir um estúdio de gravação web caseiro usando Vue 3, Vite, TypeScript, Tailwind CSS e MSW para mocks. O projeto será desenvolvido em fases incrementais, começando pela configuração e estrutura base, seguindo para os serviços de áudio, componentes UI, e finalizando com testes e deployment.

**Tecnologias:** Vue 3 + Vite + TypeScript + Tailwind CSS + Pinia + MSW + Web Audio API

**Arquitetura:** Client-side SPA com armazenamento local (IndexedDB + localStorage)

## Tasks

### 1. Project Setup and Configuration

- [ ] 1.1 Initialize Vue 3 + Vite + TypeScript project
      _Requirements: 7.1, 7.5_

- [ ] 1.2 Install and configure Tailwind CSS with dark theme
      _Requirements: 7.1, 7.3_

- [ ] 1.3 Install Pinia for state management
      _Requirements: 1.3_

- [ ] 1.4 Install MSW (Mock Service Worker) for API mocking
      _Requirements: 1.3_

- [ ] 1.5 Configure project structure (components, stores, services, mocks)
      _Requirements: 7.1_

- [ ] 1.6 Setup Inter font from Google Fonts
      _Requirements: 7.1_

- [ ] 1.7 Install additional dependencies (vue-use, headless-ui, idb)
      _Requirements: 7.1_

**Checkpoint:** Project bootstrapped with all dependencies and basic configuration complete

## 2. MSW Mock Setup

- [ ] 2.1 Create MSW handlers for project CRUD operations
      _Requirements: 1.3, 1.4_

- [ ] 2.2 Create MSW handlers for track audio storage operations
      _Requirements: 1.3, 2.6_

- [ ] 2.3 Setup MSW browser worker configuration
      _Requirements: 1.3_

- [ ] 2.4 Create mock data generators for projects and tracks
      _Requirements: 1.4_

- [ ] 2.5 Initialize MSW in development mode
      _Requirements: 1.3_

## 3. Storage Layer Implementation

- [ ] 3.1 Create StorageService class with IndexedDB wrapper
      _Requirements: 1.3_

- [ ] 3.2 Implement saveProjectMetadata and loadProjectMetadata methods
      _Requirements: 1.3, 1.5_

- [ ] 3.3 Implement loadAllProjectsMetadata method
      _Requirements: 1.4_

- [ ] 3.4 Implement deleteProjectMetadata method
      _Requirements: 1.6_

- [ ] 3.5 Implement saveTrackAudio and loadTrackAudio methods for IndexedDB
      _Requirements: 2.6, 2.7_

- [ ] 3.6 Implement deleteTrackAudio method
      _Requirements: 5.6_

- [ ] 3.7 Add error handling for storage quota exceeded
      _Requirements: 7.6_

## 4. Pinia Stores

- [ ] 4.1 Create ProjectStore with state interface
      _Requirements: 1.1, 1.4_

- [ ] 4.2 Implement createProject action
      _Requirements: 1.2_

- [ ] 4.3 Implement loadProjects action
      _Requirements: 1.4_

- [ ] 4.4 Implement openProject action
      _Requirements: 1.5_

- [ ] 4.5 Implement deleteProject action
      _Requirements: 1.6_

- [ ] 4.6 Implement renameProject action
      _Requirements: 1.6_

- [ ] 4.7 Create TrackStore with state interface
      _Requirements: 2.1, 2.7_

- [ ] 4.8 Implement addTrack action
      _Requirements: 2.1_

- [ ] 4.9 Implement deleteTrack action
      _Requirements: 5.6_

- [ ] 4.10 Implement updateTrackVolume and updateTrackPan actions
      _Requirements: 4.2, 4.4_

- [ ] 4.11 Implement toggleMute and toggleSolo actions
      _Requirements: 4.6, 4.8_

- [ ] 4.12 Implement reorderTrack action
      _Requirements: 5.5_

- [ ] 4.13 Create TransportStore with state interface
      _Requirements: 3.1_

- [ ] 4.14 Implement play, pause, stop actions
      _Requirements: 3.2, 3.3, 3.4_

- [ ] 4.15 Implement seek action
      _Requirements: 3.6_

- [ ] 4.16 Implement toggleMetronome and setMetronomeVolume actions
      _Requirements: 8.1, 8.3_

**Checkpoint:** All stores implemented with actions and state management working

## 5. Audio Engine Services

- [ ] 5.1 Create AudioEngineService class with AudioContext initialization
      _Requirements: 2.3, 3.2_

- [ ] 5.2 Implement master gain node and track audio nodes management
      _Requirements: 4.1_

- [ ] 5.3 Implement play, pause, stop methods
      _Requirements: 3.2, 3.3, 3.4_

- [ ] 5.4 Implement seek method for timeline navigation
      _Requirements: 3.6, 3.7_

- [ ] 5.5 Implement updateTrackVolume method
      _Requirements: 4.2_

- [ ] 5.6 Implement updateTrackPan method
      _Requirements: 4.4_

- [ ] 5.7 Implement setTrackMute method
      _Requirements: 4.6_

- [ ] 5.8 Create RecordingService for microphone capture
      _Requirements: 2.2, 2.3_

- [ ] 5.9 Implement requestMicrophoneAccess method with permission handling
      _Requirements: 2.2_

- [ ] 5.10 Implement startRecording and stopRecording methods
      _Requirements: 2.3, 2.6_

- [ ] 5.11 Implement getAudioLevel method for real-time VU meter
      _Requirements: 2.4_

- [ ] 5.12 Create MetronomeService with oscillator-based click generation
      _Requirements: 8.1, 8.2_

- [ ] 5.13 Implement setBPM and setVolume methods for metronome
      _Requirements: 8.3, 8.4_

- [ ] 5.14 Implement metronome synchronization with timeline
      _Requirements: 8.5_

- [ ] 5.15 Create ExportService for audio export
      _Requirements: 6.1_

- [ ] 5.16 Implement exportToWAV method with OfflineAudioContext
      _Requirements: 6.2, 6.3_

- [ ] 5.17 Implement progress callback for export
      _Requirements: 6.5_

- [ ] 5.18 Implement download functionality
      _Requirements: 6.4_

**Checkpoint:** Audio engine fully functional with recording, playback, and export capabilities

## 6. Core UI Components

- [ ] 6.1 Create App.vue with routing between Dashboard and Studio
      _Requirements: 1.1, 1.5_

- [ ] 6.2 Create Dashboard.vue component
      _Requirements: 1.1, 1.4_

- [ ] 6.3 Create ProjectCard component for project list
      _Requirements: 1.4_

- [ ] 6.4 Create NewProjectModal component with name and BPM inputs
      _Requirements: 1.2_

- [ ] 6.5 Implement project creation flow in Dashboard
      _Requirements: 1.2_

- [ ] 6.6 Implement project list display with metadata
      _Requirements: 1.4_

- [ ] 6.7 Implement project open functionality
      _Requirements: 1.5_

- [ ] 6.8 Implement project rename functionality
      _Requirements: 1.6_

- [ ] 6.9 Implement project delete functionality with confirmation
      _Requirements: 1.6_

- [ ] 6.10 Create Studio.vue main workspace component
      _Requirements: 2.1, 3.1, 7.2_

**Checkpoint:** Dashboard and Studio views functional with project management

## 7. Timeline and Track Components

- [ ] 7.1 Create Timeline.vue component with scrollable container
      _Requirements: 7.2_

- [ ] 7.2 Implement timeline horizontal markers with time labels
      _Requirements: 3.5, 3.7_

- [ ] 7.3 Create Track.vue component with props interface
      _Requirements: 2.7, 2.8_

- [ ] 7.4 Create Waveform.vue component using Canvas API
      _Requirements: 2.8_

- [ ] 7.5 Implement waveform rendering from AudioBuffer
      _Requirements: 2.8_

- [ ] 7.6 Implement current time indicator on waveform
      _Requirements: 3.5, 3.7_

- [ ] 7.7 Implement region selection on waveform
      _Requirements: 5.1_

- [ ] 7.8 Create TrackControls.vue component
      _Requirements: 2.1, 4.5, 4.7_

- [ ] 7.9 Implement record button with recording state
      _Requirements: 2.3_

- [ ] 7.10 Implement mute and solo buttons
      _Requirements: 4.5, 4.7_

- [ ] 7.11 Implement track rename input
      _Requirements: 5.4_

- [ ] 7.12 Implement delete track button
      _Requirements: 5.6_

- [ ] 7.13 Implement real-time audio level indicator
      _Requirements: 2.4_

- [ ] 7.14 Implement track drag-and-drop reordering
      _Requirements: 5.5_

**Checkpoint:** Timeline with tracks, waveforms, and controls fully functional

## 8. Recording Functionality

- [ ] 8.1 Integrate RecordingService with TrackStore
      _Requirements: 2.3, 2.6_

- [ ] 8.2 Implement startRecording flow with microphone permission
      _Requirements: 2.2, 2.3_

- [ ] 8.3 Implement stopRecording flow with audio blob storage
      _Requirements: 2.6_

- [ ] 8.4 Implement real-time audio level display during recording
      _Requirements: 2.4_

- [ ] 8.5 Implement recording timer display
      _Requirements: 2.5_

- [ ] 8.6 Implement waveform generation after recording completes
      _Requirements: 2.8_

- [ ] 8.7 Add error handling for microphone access denied
      _Requirements: 2.2, 7.6_

- [ ] 8.8 Implement maximum track limit enforcement (8 tracks)
      _Requirements: 2.7_

**Checkpoint:** Recording fully functional with microphone capture and audio storage

## 9. Mixer Components

- [ ] 9.1 Create Mixer.vue container component
      _Requirements: 4.1, 4.3_

- [ ] 9.2 Create ChannelStrip.vue component with props interface
      _Requirements: 4.1, 4.3, 4.5, 4.7_

- [ ] 9.3 Implement volume slider (0-100%)
      _Requirements: 4.1, 4.2_

- [ ] 9.4 Implement pan control (-100 to +100)
      _Requirements: 4.3, 4.4_

- [ ] 9.5 Implement mute button
      _Requirements: 4.5, 4.6_

- [ ] 9.6 Implement solo button with exclusive logic
      _Requirements: 4.7, 4.8_

- [ ] 9.7 Implement VU meter visual display
      _Requirements: 2.4_

- [ ] 9.8 Connect mixer controls to AudioEngineService
      _Requirements: 4.2, 4.4, 4.6, 4.8_

**Checkpoint:** Mixer fully functional with real-time audio control

## 10. Transport Controls

- [ ] 10.1 Create Transport.vue component
      _Requirements: 3.1_

- [ ] 10.2 Implement play button
      _Requirements: 3.2_

- [ ] 10.3 Implement pause button
      _Requirements: 3.3_

- [ ] 10.4 Implement stop button
      _Requirements: 3.4_

- [ ] 10.5 Implement current time display (minutes:seconds:milliseconds)
      _Requirements: 3.5_

- [ ] 10.6 Implement timeline position indicator that updates during playback
      _Requirements: 3.5, 3.7_

- [ ] 10.7 Implement click-to-seek on timeline
      _Requirements: 3.6_

- [ ] 10.8 Connect transport controls to AudioEngineService
      _Requirements: 3.2, 3.3, 3.4_

**Checkpoint:** Transport controls fully functional with playback and seeking

## 11. Metronome Feature

- [ ] 11.1 Create Metronome.vue component
      _Requirements: 8.1_

- [ ] 11.2 Implement metronome toggle button
      _Requirements: 8.1_

- [ ] 11.3 Implement BPM input with validation (60-240)
      _Requirements: 8.4_

- [ ] 11.4 Implement metronome volume control
      _Requirements: 8.3_

- [ ] 11.5 Implement visual beat indicator
      _Requirements: 8.1_

- [ ] 11.6 Connect metronome to MetronomeService
      _Requirements: 8.2, 8.5_

- [ ] 11.7 Implement metronome synchronization with playback and recording
      _Requirements: 8.2, 8.5_

**Checkpoint:** Metronome fully functional and synchronized

## 12. Editing Features

- [ ] 12.1 Implement region selection UI on waveform
      _Requirements: 5.1_

- [ ] 12.2 Implement delete region functionality
      _Requirements: 5.2, 5.3_

- [ ] 12.3 Implement visual feedback for selected region
      _Requirements: 5.1_

- [ ] 12.4 Implement non-destructive editing (mark regions as deleted)
      _Requirements: 5.3_

- [ ] 12.5 Add keyboard shortcut for delete (Delete key)
      _Requirements: 5.2_

**Checkpoint:** Basic editing features functional

## 13. Export Functionality

- [ ] 13.1 Create ExportModal.vue component
      _Requirements: 6.1_

- [ ] 13.2 Implement export button in Toolbar
      _Requirements: 6.1_

- [ ] 13.3 Implement export progress bar
      _Requirements: 6.5_

- [ ] 13.4 Connect export modal to ExportService
      _Requirements: 6.2, 6.3_

- [ ] 13.5 Implement WAV file generation
      _Requirements: 6.3_

- [ ] 13.6 Implement automatic download on completion
      _Requirements: 6.4_

- [ ] 13.7 Add error handling for export failures
      _Requirements: 6.6, 7.6_

**Checkpoint:** Export fully functional with WAV output

## 14. Toolbar and Global UI

- [ ] 14.1 Create Toolbar.vue component
      _Requirements: 6.1, 7.4_

- [ ] 14.2 Display current project name
      _Requirements: 1.5_

- [ ] 14.3 Add export button
      _Requirements: 6.1_

- [ ] 14.4 Add save indicator with auto-save
      _Requirements: 7.4_

- [ ] 14.5 Implement toast notification system for feedback
      _Requirements: 7.4, 7.6_

- [ ] 14.6 Add tooltips to major controls
      _Requirements: 7.7_

- [ ] 14.7 Implement error modal for critical errors
      _Requirements: 7.6_

**Checkpoint:** Global UI elements complete with notifications and error handling

## 15. Styling and Responsiveness

- [ ] 15.1 Apply dark theme color palette across all components
      _Requirements: 7.3_

- [ ] 15.2 Implement responsive layout for 1024px+ screens
      _Requirements: 7.5_

- [ ] 15.3 Add "Use desktop" message for screens below 1024px
      _Requirements: 7.5_

- [ ] 15.4 Style all buttons with hover and active states
      _Requirements: 7.4_

- [ ] 15.5 Style form inputs and sliders consistently
      _Requirements: 7.1_

- [ ] 15.6 Add loading states and spinners
      _Requirements: 7.4_

- [ ] 15.7 Polish animations and transitions
      _Requirements: 7.4_

**Checkpoint:** UI polished and responsive

## 16. Keyboard Shortcuts

- [ ] 16.1 Implement Space for play/pause
      _Requirements: 3.2, 3.3_

- [ ] 16.2 Implement R for record toggle
      _Requirements: 2.3_

- [ ] 16.3 Implement Delete for region deletion
      _Requirements: 5.2_

- [ ] 16.4 Implement Ctrl+S for save project
      _Requirements: 1.3_

- [ ] 16.5 Implement Ctrl+E for export
      _Requirements: 6.1_

- [ ] 16.6 Add keyboard shortcuts help tooltip
      _Requirements: 7.7_

## 17. Error Handling and Edge Cases

- [ ] 17.1 Handle microphone access denied gracefully
      _Requirements: 2.2, 7.6_

- [ ] 17.2 Handle storage quota exceeded
      _Requirements: 1.3, 7.6_

- [ ] 17.3 Handle audio context initialization failures
      _Requirements: 7.6_

- [ ] 17.4 Handle invalid project data
      _Requirements: 1.5, 7.6_

- [ ] 17.5 Handle export failures
      _Requirements: 6.6_

- [ ] 17.6 Add browser compatibility check on startup
      _Requirements: 7.6_

- [ ] 17.7 Show user-friendly error messages for all error types
      _Requirements: 7.6_

**Checkpoint:** Application handles errors gracefully

## 18. Testing and Quality Assurance

- [ ] 18.1 Setup Vitest configuration
      _Requirements: 7.1_

- [ ] 18.2 Write unit tests for ProjectStore
      _Requirements: 1.2, 1.3, 1.4, 1.5, 1.6_

- [ ] 18.3 Write unit tests for TrackStore
      _Requirements: 2.1, 4.2, 4.4, 4.6, 4.8_

- [ ] 18.4 Write unit tests for TransportStore
      _Requirements: 3.2, 3.3, 3.4, 3.6_

- [ ] 18.5 Write unit tests for StorageService
      _Requirements: 1.3_

- [ ] 18.6 Write integration test for create project → record → playback flow
      _Requirements: 1.2, 2.3, 2.6, 3.2_

- [ ] 18.7 Write integration test for multi-track mixdown → export
      _Requirements: 4.2, 4.4, 6.2, 6.3_

- [ ] 18.8 Manual testing on Chrome, Firefox, Edge
      _Requirements: 7.6_

- [ ] 18.9 Manual testing on different screen resolutions
      _Requirements: 7.5_

**Checkpoint:** Application tested and quality verified

## 19. Documentation and Deployment

- [ ] 19.1 Create README.md with project overview
      _Requirements: 7.1_

- [ ] 19.2 Document installation and setup instructions
      _Requirements: 7.1_

- [ ] 19.3 Document browser requirements and compatibility
      _Requirements: 7.6_

- [ ] 19.4 Add JSDoc comments to core services
      _Requirements: 7.1_

- [ ] 19.5 Build production bundle
      _Requirements: 7.1_

- [ ] 19.6 Test production build locally
      _Requirements: 7.1_

- [ ] 19.7 Deploy to static hosting (Vercel/Netlify)
      _Requirements: 7.1_

**Final Checkpoint:** Application complete, documented, and deployed

## Notes

- **MSW Usage**: Mock Service Worker será usado para simular operações de API durante desenvolvimento, facilitando testes e desenvolvimento isolado
- **Web Audio API**: Toda lógica de áudio (gravação, reprodução, processamento) usa APIs nativas do navegador
- **Armazenamento**: IndexedDB para arquivos de áudio grandes, localStorage para metadados pequenos
- **Responsividade**: Foco em desktop (≥1024px), mobile não suportado na versão inicial
- **Browser Support**: Chrome, Firefox e Edge modernos (últimas versões)
- **Checkpoints**: Pontos de validação após grupos de tarefas relacionadas para garantir qualidade incremental

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3", "1.4", "1.5", "1.6", "1.7"] },
    { "id": 1, "tasks": ["2.1", "2.2", "2.3", "2.4", "2.5", "3.1"] },
    { "id": 2, "tasks": ["3.2", "3.3", "3.4", "3.5", "3.6", "3.7"] },
    {
      "id": 3,
      "tasks": [
        "4.1",
        "4.2",
        "4.3",
        "4.4",
        "4.5",
        "4.6",
        "4.7",
        "4.8",
        "4.9",
        "4.10",
        "4.11",
        "4.12",
        "4.13",
        "4.14",
        "4.15",
        "4.16"
      ]
    },
    { "id": 4, "tasks": ["5.1", "5.2", "5.8", "5.12", "5.15"] },
    {
      "id": 5,
      "tasks": [
        "5.3",
        "5.4",
        "5.5",
        "5.6",
        "5.7",
        "5.9",
        "5.10",
        "5.11",
        "5.13",
        "5.14",
        "5.16",
        "5.17",
        "5.18"
      ]
    },
    { "id": 6, "tasks": ["6.1", "6.2", "6.3", "6.4", "6.10"] },
    {
      "id": 7,
      "tasks": [
        "6.5",
        "6.6",
        "6.7",
        "6.8",
        "6.9",
        "7.1",
        "7.2",
        "7.3",
        "7.4",
        "7.8"
      ]
    },
    {
      "id": 8,
      "tasks": [
        "7.5",
        "7.6",
        "7.7",
        "7.9",
        "7.10",
        "7.11",
        "7.12",
        "7.13",
        "7.14"
      ]
    },
    {
      "id": 9,
      "tasks": ["8.1", "8.2", "8.3", "8.4", "8.5", "8.6", "8.7", "8.8"]
    },
    {
      "id": 10,
      "tasks": ["9.1", "9.2", "9.3", "9.4", "9.5", "9.6", "9.7", "9.8"]
    },
    {
      "id": 11,
      "tasks": ["10.1", "10.2", "10.3", "10.4", "10.5", "10.6", "10.7", "10.8"]
    },
    {
      "id": 12,
      "tasks": ["11.1", "11.2", "11.3", "11.4", "11.5", "11.6", "11.7"]
    },
    { "id": 13, "tasks": ["12.1", "12.2", "12.3", "12.4", "12.5"] },
    {
      "id": 14,
      "tasks": ["13.1", "13.2", "13.3", "13.4", "13.5", "13.6", "13.7"]
    },
    {
      "id": 15,
      "tasks": ["14.1", "14.2", "14.3", "14.4", "14.5", "14.6", "14.7"]
    },
    {
      "id": 16,
      "tasks": ["15.1", "15.2", "15.3", "15.4", "15.5", "15.6", "15.7"]
    },
    { "id": 17, "tasks": ["16.1", "16.2", "16.3", "16.4", "16.5", "16.6"] },
    {
      "id": 18,
      "tasks": ["17.1", "17.2", "17.3", "17.4", "17.5", "17.6", "17.7"]
    },
    {
      "id": 19,
      "tasks": [
        "18.1",
        "18.2",
        "18.3",
        "18.4",
        "18.5",
        "18.6",
        "18.7",
        "18.8",
        "18.9"
      ]
    },
    {
      "id": 20,
      "tasks": ["19.1", "19.2", "19.3", "19.4", "19.5", "19.6", "19.7"]
    }
  ]
}
```
