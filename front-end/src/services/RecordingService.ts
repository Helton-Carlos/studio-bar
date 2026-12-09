import { ErrorType, StudioError } from '@/types/models';
import type { RecordingResult } from '@/types/audio';
import { audioEngine } from '@services/AudioEngine';

export const SILENCE_PEAK_THRESHOLD = 0.002;

const LEVEL_SAMPLE_INTERVAL_MS = 50;
const ANALYSER_FFT_SIZE = 2048;
const PREFERRED_MIME_TYPES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4',
];

class RecordingService {
  private stream: MediaStream | null = null;
  private recorder: MediaRecorder | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private analyser: AnalyserNode | null = null;
  private levelTimer: number | null = null;
  private chunks: Blob[] = [];
  private currentLevel = 0;
  private maxPeak = 0;

  async start(): Promise<void> {
    this.release();

    if (!navigator.mediaDevices?.getUserMedia) {
      throw new StudioError(
        ErrorType.MICROPHONE_ACCESS_DENIED,
        'getUserMedia unavailable',
        'Este navegador não permite gravar áudio. Use o Chrome, Edge ou Firefox em localhost ou HTTPS.',
      );
    }

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
    } catch (error) {
      throw new StudioError(
        ErrorType.MICROPHONE_ACCESS_DENIED,
        String(error),
        'Não foi possível acessar o microfone. Permita o acesso nas configurações do navegador e confirme que há um microfone conectado.',
      );
    }

    try {
      this.startRecorder(this.stream);
      this.startLevelMeter(this.stream);
    } catch (error) {
      this.release();
      throw new StudioError(
        ErrorType.RECORDING_FAILED,
        String(error),
        'O navegador não conseguiu iniciar o gravador de áudio. Tente atualizar o navegador ou usar o Chrome.',
      );
    }
  }

  stop(): Promise<RecordingResult> {
    return new Promise((resolve, reject) => {
      const recorder = this.recorder;
      if (!recorder) {
        reject(new Error('Recording was not started'));
        return;
      }

      const finish = () => {
        const result: RecordingResult = {
          blob: new Blob(this.chunks, { type: recorder.mimeType }),
          peak: this.maxPeak,
          signalMeasured: this.canMeasureSignal(),
        };
        this.release();
        resolve(result);
      };

      if (recorder.state === 'inactive') {
        finish();
        return;
      }

      try {
        recorder.onstop = finish;
        recorder.stop();
      } catch (error) {
        this.release();
        reject(error);
      }
    });
  }

  getLevel(): number {
    return this.currentLevel;
  }

  private startRecorder(stream: MediaStream) {
    const mimeType = PREFERRED_MIME_TYPES.find(
      (type) =>
        typeof MediaRecorder.isTypeSupported === 'function' &&
        MediaRecorder.isTypeSupported(type),
    );

    this.chunks = [];
    this.recorder = new MediaRecorder(
      stream,
      mimeType ? { mimeType } : undefined,
    );
    this.recorder.ondataavailable = (event) => {
      if (event.data.size > 0) this.chunks.push(event.data);
    };
    this.recorder.start();
  }

  private startLevelMeter(stream: MediaStream) {
    const context = audioEngine.unlock();
    this.source = context.createMediaStreamSource(stream);
    this.analyser = context.createAnalyser();
    this.analyser.fftSize = ANALYSER_FFT_SIZE;
    this.source.connect(this.analyser);

    const samples = new Float32Array(this.analyser.fftSize);
    this.currentLevel = 0;
    this.maxPeak = 0;

    this.levelTimer = window.setInterval(() => {
      if (!this.analyser) return;
      this.analyser.getFloatTimeDomainData(samples);

      let peak = 0;
      for (const sample of samples) {
        const magnitude = Math.abs(sample);
        if (magnitude > peak) peak = magnitude;
      }

      this.currentLevel = peak;
      if (peak > this.maxPeak) this.maxPeak = peak;
    }, LEVEL_SAMPLE_INTERVAL_MS);
  }

  private canMeasureSignal(): boolean {
    return this.analyser !== null && audioEngine.isRunning();
  }

  private release() {
    if (this.levelTimer !== null) {
      window.clearInterval(this.levelTimer);
      this.levelTimer = null;
    }
    this.source?.disconnect();
    this.stream?.getTracks().forEach((track) => track.stop());

    this.source = null;
    this.analyser = null;
    this.stream = null;
    this.recorder = null;
    this.chunks = [];
    this.currentLevel = 0;
  }
}

export const recordingService = new RecordingService();
