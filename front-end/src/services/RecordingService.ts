import { ErrorType, StudioError } from '@/types/models';

class RecordingService {
  private stream: MediaStream | null = null;
  private recorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];

  async start(): Promise<void> {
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

    this.chunks = [];
    this.recorder = new MediaRecorder(this.stream);
    this.recorder.ondataavailable = (event) => {
      if (event.data.size > 0) this.chunks.push(event.data);
    };
    this.recorder.start();
  }

  stop(): Promise<Blob> {
    return new Promise((resolve, reject) => {
      const recorder = this.recorder;
      if (!recorder) {
        reject(new Error('Recording was not started'));
        return;
      }

      recorder.onstop = () => {
        const blob = new Blob(this.chunks, { type: recorder.mimeType });
        this.release();
        resolve(blob);
      };
      recorder.stop();
    });
  }

  private release() {
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    this.recorder = null;
    this.chunks = [];
  }
}

export const recordingService = new RecordingService();
