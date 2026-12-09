export interface PlayingTrack {
  source: AudioBufferSourceNode;
  gain: GainNode;
  panner: StereoPannerNode;
}

export interface TrackMix {
  gain: number;
  pan: number;
}
