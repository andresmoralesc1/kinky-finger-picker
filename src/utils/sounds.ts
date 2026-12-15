import { Audio } from 'expo-av';

class SoundManager {
  private sounds: { [key: string]: Audio.Sound | null } = {
    tap: null,
    countdown: null,
    winner: null,
    levelUp: null,
    levelDown: null,
    skip: null,
    complete: null,
  };

  private backgroundMusic: Audio.Sound | null = null;
  private soundEnabled: boolean = true;
  private musicEnabled: boolean = true;
  private sharedAudioCtx: any = null;
  private ambientInterval: ReturnType<typeof setInterval> | null = null;
  private ambientGain: any = null;
  private ambientStep: number = 0;

  async init() {
    try {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
      });
    } catch {
      // Non-critical on web
    }
  }

  isSoundEnabled(): boolean {
    return this.soundEnabled;
  }

  isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  setSoundEnabled(enabled: boolean) {
    this.soundEnabled = enabled;
    if (!this.soundEnabled && !this.musicEnabled) {
      this.stopBackgroundMusic();
      if (this.sharedAudioCtx && this.sharedAudioCtx.state === 'running') {
        this.sharedAudioCtx.suspend().catch(() => {});
      }
    } else if (enabled && this.sharedAudioCtx && this.sharedAudioCtx.state === 'suspended') {
      this.sharedAudioCtx.resume().catch(() => {});
    }
  }

  setMusicEnabled(enabled: boolean) {
    this.musicEnabled = enabled;
    if (!enabled) {
      this.stopBackgroundMusic();
      if (!this.soundEnabled && this.sharedAudioCtx && this.sharedAudioCtx.state === 'running') {
        this.sharedAudioCtx.suspend().catch(() => {});
      }
    } else {
      if (this.sharedAudioCtx && this.sharedAudioCtx.state === 'suspended') {
        this.sharedAudioCtx.resume().catch(() => {});
      }
      this.playBackgroundMusic();
    }
  }

  private getAudioContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.sharedAudioCtx || this.sharedAudioCtx.state === 'closed') {
      this.sharedAudioCtx = new AudioCtx();
    }
    if (this.sharedAudioCtx.state === 'suspended') {
      this.sharedAudioCtx.resume().catch(() => {});
    }
    return this.sharedAudioCtx;
  }

  // Synthesized SFX for sensual tension, roulette sizzle, and victory chords
  async playSound(soundName: keyof typeof this.sounds | 'heartbeat' | 'shot' | 'tick' | 'roulette') {
    // Also ensure ambient music starts after the first user interaction if enabled
    if (this.musicEnabled && !this.ambientInterval) {
      this.playBackgroundMusic();
    }

    if (!this.soundEnabled) return;

    try {
      const context = this.getAudioContext();
      if (!context) return;

      const now = context.currentTime;

      if (soundName === 'heartbeat') {
        const osc1 = context.createOscillator();
        const gain1 = context.createGain();
        osc1.type = 'triangle';
        osc1.frequency.setValueAtTime(65, now);
        osc1.frequency.exponentialRampToValueAtTime(35, now + 0.12);
        gain1.gain.setValueAtTime(0.4, now);
        gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
        osc1.connect(gain1);
        gain1.connect(context.destination);
        osc1.start(now);
        osc1.stop(now + 0.12);

        const osc2 = context.createOscillator();
        const gain2 = context.createGain();
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(55, now + 0.15);
        osc2.frequency.exponentialRampToValueAtTime(30, now + 0.28);
        gain2.gain.setValueAtTime(0.3, now + 0.15);
        gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.28);
        osc2.connect(gain2);
        gain2.connect(context.destination);
        osc2.start(now + 0.15);
        osc2.stop(now + 0.28);
        return;
      }

      if (soundName === 'shot') {
        const osc = context.createOscillator();
        const gain = context.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(280, now);
        osc.frequency.exponentialRampToValueAtTime(80, now + 0.35);
        gain.gain.setValueAtTime(0.32, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
        osc.connect(gain);
        gain.connect(context.destination);
        osc.start(now);
        osc.stop(now + 0.35);
        return;
      }

      if (soundName === 'winner') {
        const freqs = [523.25, 659.25, 783.99, 1046.50];
        freqs.forEach((freq, idx) => {
          const osc = context.createOscillator();
          const gain = context.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + idx * 0.05);
          gain.gain.setValueAtTime(0.18, now + idx * 0.05);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5 + idx * 0.05);
          osc.connect(gain);
          gain.connect(context.destination);
          osc.start(now + idx * 0.05);
          osc.stop(now + 0.55 + idx * 0.05);
        });
        return;
      }

      const oscillator = context.createOscillator();
      const gainNode = context.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(context.destination);

      const frequencies: { [key: string]: number } = {
        tap: 880,
        countdown: 520,
        levelUp: 1100,
        levelDown: 440,
        skip: 320,
        complete: 1200,
        tick: 700,
        roulette: 960,
      };

      const duration = soundName === 'complete' ? 0.25 : soundName === 'countdown' ? 0.15 : 0.08;
      oscillator.frequency.value = frequencies[soundName] || 500;
      oscillator.type = 'sine';

      gainNode.gain.setValueAtTime(0.22, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + duration);

      oscillator.start(now);
      oscillator.stop(now + duration);
    } catch {
      // Silently fail - not critical
    }
  }

  // Soft synthesized lounge/club ambient progression (Web Audio API)
  async playBackgroundMusic() {
    if (!this.musicEnabled) return;
    if (this.ambientInterval) return;

    try {
      const context = this.getAudioContext();
      if (!context) return;

      // Subtle warm minor-9th lounge chord sequence (Dm9 -> Bbmaj7 -> Gm9 -> A7sus4)
      const chords = [
        [146.83, 220.0, 261.63, 329.63],
        [116.54, 174.61, 220.0, 293.66],
        [98.0, 146.83, 174.61, 220.0],
        [110.0, 164.81, 220.0, 293.66],
      ];

      const masterGain = context.createGain();
      masterGain.gain.setValueAtTime(0.032, context.currentTime);
      masterGain.connect(context.destination);
      this.ambientGain = masterGain;

      const triggerPad = () => {
        if (!this.musicEnabled || !this.sharedAudioCtx || this.sharedAudioCtx.state !== 'running') {
          return;
        }
        const now = this.sharedAudioCtx.currentTime;
        const chord = chords[this.ambientStep % chords.length];
        this.ambientStep += 1;

        chord.forEach((freq) => {
          const osc = this.sharedAudioCtx.createOscillator();
          const noteGain = this.sharedAudioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          noteGain.gain.setValueAtTime(0.001, now);
          noteGain.gain.linearRampToValueAtTime(0.25, now + 0.9);
          noteGain.gain.exponentialRampToValueAtTime(0.001, now + 3.4);
          osc.connect(noteGain);
          noteGain.connect(masterGain);
          osc.start(now);
          osc.stop(now + 3.5);
        });
      };

      triggerPad();
      this.ambientInterval = setInterval(triggerPad, 3400);
    } catch {
      // Non-critical if audio blocked
    }
  }

  async stopBackgroundMusic() {
    if (this.ambientInterval) {
      clearInterval(this.ambientInterval);
      this.ambientInterval = null;
    }
    if (this.ambientGain) {
      try {
        this.ambientGain.disconnect();
      } catch {
        // ignore
      }
      this.ambientGain = null;
    }
    if (this.backgroundMusic) {
      try {
        await this.backgroundMusic.stopAsync();
        await this.backgroundMusic.unloadAsync();
      } catch {
        // ignore
      }
      this.backgroundMusic = null;
    }
  }

  async cleanup() {
    await this.stopBackgroundMusic();
    for (const key in this.sounds) {
      if (this.sounds[key]) {
        await this.sounds[key]!.unloadAsync();
        this.sounds[key] = null;
      }
    }
  }
}

export const soundManager = new SoundManager();
