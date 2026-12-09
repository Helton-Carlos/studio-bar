import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Track, AudioRegion } from '../types/models'
import { storageService } from '../services/StorageService'
import { generateTrackColor } from '../mocks/data'

export const useTrackStore = defineStore('track', () => {
  // State
  const tracks = ref<Map<string, Track>>(new Map())
  const selectedTrackId = ref<string | null>(null)
  const recordingTrackId = ref<string | null>(null)

  // Getters
  const sortedTracks = computed(() => {
    return Array.from(tracks.value.values()).sort((a, b) => a.order - b.order)
  })

  const selectedTrack = computed(() => {
    return selectedTrackId.value ? tracks.value.get(selectedTrackId.value) : null
  })

  const recordingTrack = computed(() => {
    return recordingTrackId.value ? tracks.value.get(recordingTrackId.value) : null
  })

  const soloTracks = computed(() => {
    return Array.from(tracks.value.values()).filter((t) => t.solo)
  })

  const hasSoloTracks = computed(() => soloTracks.value.length > 0)

  // Actions
  async function addTrack(projectId: string, name?: string): Promise<Track> {
    const newTrack: Track = {
      id: `track-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      projectId,
      name: name || `Track ${tracks.value.size + 1}`,
      color: generateTrackColor(),
      audioBlob: null,
      audioBuffer: null,
      volume: 80,
      pan: 0,
      mute: false,
      solo: false,
      order: tracks.value.size,
      regions: [],
    }

    tracks.value.set(newTrack.id, newTrack)
    return newTrack
  }

  async function deleteTrack(id: string) {
    const track = tracks.value.get(id)
    if (track) {
      // Delete audio from storage
      await storageService.deleteTrackAudio(id)
      tracks.value.delete(id)
      
      if (selectedTrackId.value === id) {
        selectedTrackId.value = null
      }
      if (recordingTrackId.value === id) {
        recordingTrackId.value = null
      }
    }
  }

  function updateTrackName(id: string, name: string) {
    const track = tracks.value.get(id)
    if (track) {
      track.name = name
    }
  }

  function updateTrackVolume(id: string, volume: number) {
    const track = tracks.value.get(id)
    if (track) {
      track.volume = Math.max(0, Math.min(100, volume))
    }
  }

  function updateTrackPan(id: string, pan: number) {
    const track = tracks.value.get(id)
    if (track) {
      track.pan = Math.max(-100, Math.min(100, pan))
    }
  }

  function toggleMute(id: string) {
    const track = tracks.value.get(id)
    if (track) {
      track.mute = !track.mute
    }
  }

  function toggleSolo(id: string) {
    const track = tracks.value.get(id)
    if (track) {
      track.solo = !track.solo
    }
  }

  function reorderTrack(id: string, newOrder: number) {
    const track = tracks.value.get(id)
    if (track) {
      const oldOrder = track.order
      track.order = newOrder

      // Adjust other tracks' orders
      tracks.value.forEach((t) => {
        if (t.id !== id) {
          if (oldOrder < newOrder && t.order > oldOrder && t.order <= newOrder) {
            t.order--
          } else if (oldOrder > newOrder && t.order >= newOrder && t.order < oldOrder) {
            t.order++
          }
        }
      })
    }
  }

  async function setTrackAudio(id: string, audioBlob: Blob, audioBuffer: AudioBuffer) {
    const track = tracks.value.get(id)
    if (track) {
      track.audioBlob = audioBlob
      track.audioBuffer = audioBuffer
      
      // Save to storage
      await storageService.saveTrackAudio(id, audioBlob)
    }
  }

  async function loadTrackAudio(id: string): Promise<Blob | null> {
    return await storageService.loadTrackAudio(id)
  }

  function addRegion(trackId: string, startTime: number, endTime: number) {
    const track = tracks.value.get(trackId)
    if (track) {
      const region: AudioRegion = {
        id: `region-${Date.now()}`,
        startTime,
        endTime,
        deleted: false,
      }
      track.regions.push(region)
    }
  }

  function deleteRegion(trackId: string, regionId: string) {
    const track = tracks.value.get(trackId)
    if (track) {
      const region = track.regions.find((r) => r.id === regionId)
      if (region) {
        region.deleted = true
      }
    }
  }

  function selectTrack(id: string | null) {
    selectedTrackId.value = id
  }

  function setRecordingTrack(id: string | null) {
    recordingTrackId.value = id
  }

  function clearTracks() {
    tracks.value.clear()
    selectedTrackId.value = null
    recordingTrackId.value = null
  }

  return {
    // State
    tracks,
    selectedTrackId,
    recordingTrackId,
    
    // Getters
    sortedTracks,
    selectedTrack,
    recordingTrack,
    soloTracks,
    hasSoloTracks,
    
    // Actions
    addTrack,
    deleteTrack,
    updateTrackName,
    updateTrackVolume,
    updateTrackPan,
    toggleMute,
    toggleSolo,
    reorderTrack,
    setTrackAudio,
    loadTrackAudio,
    addRegion,
    deleteRegion,
    selectTrack,
    setRecordingTrack,
    clearTracks,
  }
})
