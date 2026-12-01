import { Accent } from '../types/pack';

class AudioPlayerService {
  private audio: HTMLAudioElement | null = null;
  private sfxCtx: AudioContext | null = null;
  private currentAbort: AbortController | null = null;

  private ensureAudio(): HTMLAudioElement {
    if (!this.audio) {
      this.audio = new Audio();
      this.audio.preload = 'auto';
    }
    return this.audio;
  }

  public unlock(): void {
    const el = this.ensureAudio();
    if (!el.src) {
      // Silent 1-frame unlock if needed on iPad Safari user gesture
      el.muted = true;
      el.play().catch(() => undefined);
      el.muted = false;
    }
  }

  public stop(): void {
    if (this.currentAbort) {
      this.currentAbort.abort();
      this.currentAbort = null;
    }
    if (this.audio) {
      this.audio.pause();
      this.audio.currentTime = 0;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  public async playKey(
    key: string,
    accent: Accent,
    rate = 1.0,
    fallbackText?: string,
    signal?: AbortSignal,
  ): Promise<void> {
    if (signal?.aborted) return;

    const url = `./audio/${accent}/${key}.mp3`;
    const el = this.ensureAudio();
    el.pause();
    el.src = url;
    el.playbackRate = rate;

    try {
      await new Promise<void>((resolve, reject) => {
        const onEnded = () => {
          cleanup();
          resolve();
        };
        const onError = () => {
          cleanup();
          reject(new Error('audio_load_error'));
        };
        const onAbort = () => {
          cleanup();
          el.pause();
          resolve();
        };
        const cleanup = () => {
          el.removeEventListener('ended', onEnded);
          el.removeEventListener('error', onError);
          signal?.removeEventListener('abort', onAbort);
        };

        el.addEventListener('ended', onEnded, { once: true });
        el.addEventListener('error', onError, { once: true });
        signal?.addEventListener('abort', onAbort, { once: true });

        el.play().catch((err) => {
          cleanup();
          reject(err);
        });
      });
    } catch {
      if (signal?.aborted) return;
      if (fallbackText) {
        await this.speakFallback(fallbackText, accent, rate, signal);
      }
    }
  }

  public speakFallback(
    text: string,
    accent: Accent,
    rate = 1.0,
    signal?: AbortSignal,
  ): Promise<void> {
    return new Promise((resolve) => {
      if (signal?.aborted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        resolve();
        return;
      }
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = accent === 'uk' ? 'en-GB' : 'en-US';
      utter.rate = Math.max(0.6, Math.min(1.4, rate));

      const onAbort = () => {
        window.speechSynthesis.cancel();
        resolve();
      };
      signal?.addEventListener('abort', onAbort, { once: true });

      utter.onend = () => {
        signal?.removeEventListener('abort', onAbort);
        resolve();
      };
      utter.onerror = () => {
        signal?.removeEventListener('abort', onAbort);
        resolve();
      };
      window.speechSynthesis.speak(utter);
    });
  }

  public createAbort(): AbortController {
    this.stop();
    this.currentAbort = new AbortController();
    return this.currentAbort;
  }

  public playSfx(type: 'correct' | 'wrong' | 'celebrate', enabled = true): void {
    if (!enabled || typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      if (!this.sfxCtx) {
        this.sfxCtx = new AudioCtx();
      }
      if (this.sfxCtx.state === 'suspended') {
        void this.sfxCtx.resume();
      }

      const now = this.sfxCtx.currentTime;
      const notes =
        type === 'correct'
          ? [523.25, 659.25] // C5 -> E5
          : type === 'celebrate'
            ? [523.25, 659.25, 783.99, 1046.5] // C5 E5 G5 C6
            : [293.66, 246.94]; // D4 -> B3 soft

      notes.forEach((freq, idx) => {
        const ctx = this.sfxCtx!;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type === 'wrong' ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.08 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.24);
      });
    } catch {
      // Ignore audio context restrictions
    }
  }
}

export const audioPlayer = new AudioPlayerService();
