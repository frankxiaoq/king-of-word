export type RecorderErrorCode = 'unsupported' | 'insecure_context' | 'permission_denied' | 'unknown';

export class RecorderError extends Error {
  code: RecorderErrorCode;
  constructor(code: RecorderErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

export class VoiceRecorderService {
  private recorder: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private chunks: BlobPart[] = [];
  private mimeType = '';

  public isSupported(): boolean {
    return typeof window !== 'undefined' && typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';
  }

  private pickMimeType(): string {
    const candidates = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/aac'];
    for (const mime of candidates) {
      if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(mime)) {
        return mime;
      }
    }
    return '';
  }

  public async start(): Promise<void> {
    if (typeof window !== 'undefined' && !window.isSecureContext) {
      throw new RecorderError('insecure_context', '录音需要在 HTTPS 或本地主屏幕 App 模式下使用');
    }
    if (!this.isSupported()) {
      throw new RecorderError('unsupported', '当前浏览器不支持麦克风录音');
    }

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      throw new RecorderError('permission_denied', '请在 iPad Safari 设置中允许使用麦克风');
    }

    this.chunks = [];
    this.mimeType = this.pickMimeType();
    this.recorder = this.mimeType
      ? new MediaRecorder(this.stream, { mimeType: this.mimeType })
      : new MediaRecorder(this.stream);

    this.recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        this.chunks.push(ev.data);
      }
    };

    this.recorder.start();
  }

  public stop(): Promise<string> {
    return new Promise((resolve, reject) => {
      const rec = this.recorder;
      if (!rec || rec.state === 'inactive') {
        this.cleanupStream();
        reject(new RecorderError('unknown', '尚未开始录音'));
        return;
      }

      rec.onstop = () => {
        const type = this.mimeType || rec.mimeType || 'audio/mp4';
        const blob = new Blob(this.chunks, { type });
        this.cleanupStream();
        if (blob.size === 0) {
          reject(new RecorderError('unknown', '没有录到声音，请再试一次'));
          return;
        }
        resolve(URL.createObjectURL(blob));
      };

      rec.onerror = () => {
        this.cleanupStream();
        reject(new RecorderError('unknown', '录音出错，请重试'));
      };

      rec.stop();
    });
  }

  public cancel(): void {
    if (this.recorder && this.recorder.state !== 'inactive') {
      try {
        this.recorder.stop();
      } catch {
        // ignore
      }
    }
    this.cleanupStream();
  }

  private cleanupStream(): void {
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    this.recorder = null;
  }
}

export const voiceRecorder = new VoiceRecorderService();
