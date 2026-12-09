export interface PlayingTrack {
  source: AudioBufferSourceNode;
  gain: GainNode;
  panner: StereoPannerNode;
}

export interface TrackMix {
  gain: number;
  pan: number;
}

export interface RecordingResult {
  blob: Blob;
  peak: number;
  signalMeasured: boolean;
}
