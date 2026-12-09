export type InstrumentId =
  | 'electric-guitar'
  | 'acoustic-guitar'
  | 'keyboard'
  | 'drums'
  | 'voice';

export type EffectId =
  | 'lowcut'
  | 'compressor'
  | 'deesser'
  | 'equalizer'
  | 'distortion'
  | 'chorus'
  | 'delay'
  | 'reverb';

export interface TrackEffect {
  id: EffectId;
  enabled: boolean;
  amount: number;
}

export type TrackEffectPatch = Partial<Pick<TrackEffect, 'enabled' | 'amount'>>;

export interface EffectDefinition {
  id: EffectId;
  label: string;
  description: string;
  defaultAmount: number;
}

export interface InstrumentDefinition {
  id: InstrumentId;
  label: string;
  tip: string;
  effects: EffectId[];
  recommended: EffectId[];
}
