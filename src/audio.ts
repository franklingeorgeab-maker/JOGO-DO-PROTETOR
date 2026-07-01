/**
 * Web Audio API Engine for the Hearing Protection Training Game.
 * Generates all ambient noise, muffle filters, alarm sounds, and retro game sound effects in real-time.
 */

class AudioEngine {
  private ctx: AudioContext | null = null;
  private backgroundHumOsc1: OscillatorNode | null = null;
  private backgroundHumOsc2: OscillatorNode | null = null;
  private noiseNode: AudioWorkletNode | ScriptProcessorNode | null = null;
  private lowpassFilter: BiquadFilterNode | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private tinnitusOsc: OscillatorNode | null = null;
  private tinnitusGain: GainNode | null = null;

  private isRunning: boolean = false;
  private isMuted: boolean = false;

  constructor() {
    // Lazy initialized on first user interaction
  }

  private init() {
    if (this.ctx) return;
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioContextClass();

      // Master Gain
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.5;
      this.masterGain.connect(this.ctx.destination);

      // Lowpass Filter for simulating Hearing Protection (EPI)
      this.lowpassFilter = this.ctx.createBiquadFilter();
      this.lowpassFilter.type = 'lowpass';
      this.lowpassFilter.frequency.value = 20000; // Initially open (no EPI)
      this.lowpassFilter.Q.value = 1;
      this.lowpassFilter.connect(this.masterGain);

      // Ambient sounds gain
      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0.08; // moderate background hum
      this.ambientGain.connect(this.lowpassFilter);

      this.startAmbientNoise();
    } catch (e) {
      console.error('Failed to initialize AudioContext', e);
    }
  }

  private startAmbientNoise() {
    if (!this.ctx || !this.ambientGain) return;

    // Factory low hum 1 (60Hz power grid hum)
    this.backgroundHumOsc1 = this.ctx.createOscillator();
    this.backgroundHumOsc1.type = 'sawtooth';
    this.backgroundHumOsc1.frequency.value = 60;
    
    // Factory medium hum 2 (120Hz transformer)
    this.backgroundHumOsc2 = this.ctx.createOscillator();
    this.backgroundHumOsc2.type = 'triangle';
    this.backgroundHumOsc2.frequency.value = 110;

    const humFilter = this.ctx.createBiquadFilter();
    humFilter.type = 'lowpass';
    humFilter.frequency.value = 180;

    const humGain1 = this.ctx.createGain();
    humGain1.gain.value = 0.6;
    const humGain2 = this.ctx.createGain();
    humGain2.gain.value = 0.4;

    this.backgroundHumOsc1.connect(humGain1);
    this.backgroundHumOsc2.connect(humGain2);

    humGain1.connect(humFilter);
    humGain2.connect(humFilter);
    
    // Add factory white noise hiss for steam/machines
    let noiseBuffer: AudioBuffer | null = null;
    const bufferSize = 2 * this.ctx.sampleRate;
    noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 350;
    noiseFilter.Q.value = 0.5;

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.value = 0.15;

    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.ambientGain);

    humFilter.connect(this.ambientGain);

    this.backgroundHumOsc1.start(0);
    this.backgroundHumOsc2.start(0);
    noiseSource.start(0);

    this.isRunning = true;
  }

  public resume() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setMute(muted: boolean) {
    this.isMuted = muted;
    if (!this.masterGain) return;
    this.masterGain.gain.setValueAtTime(muted ? 0 : 0.5, this.ctx?.currentTime || 0);
  }

  /**
   * Adjust environmental factory noise depending on level/zone and EPI equipment.
   * @param isInsideNoiseZone Whether the player is in the "High Noise Zone"
   * @param hasEpiEquipped Whether the player is wearing a working EPI properly
   */
  public updateAmbientEnvironment(isInsideNoiseZone: boolean, hasEpiEquipped: boolean) {
    this.resume();
    if (!this.ctx || !this.ambientGain || !this.lowpassFilter) return;

    const targetTime = this.ctx.currentTime + 0.5;

    // Adjust background volume based on Zone
    let baseVolume = isInsideNoiseZone ? 0.45 : 0.08;
    this.ambientGain.gain.linearRampToValueAtTime(baseVolume, targetTime);

    // Muffle the entire mix if Hearing Protection is equipped
    if (hasEpiEquipped) {
      // Hearing protection dampens high frequencies drastically, leaving a muffled sub-bass hum
      this.lowpassFilter.frequency.exponentialRampToValueAtTime(140, targetTime);
    } else {
      // Normal full-range hearing
      this.lowpassFilter.frequency.exponentialRampToValueAtTime(20000, targetTime);
    }
  }

  /**
   * Play an 8-bit sound effect
   */
  public playSFX(type: 'success' | 'error' | 'click' | 'explosion') {
    this.resume();
    if (!this.ctx || this.isMuted) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    
    // Connect bypass to masterGain directly so SFX are not muffled by wearing the EPI
    if (this.masterGain) {
      gain.connect(this.masterGain);
    }

    if (type === 'success') {
      // Arpeggio up: C5 then G5
      osc.type = 'square';
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.setValueAtTime(783.99, now + 0.12); // G5
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.start(now);
      osc.stop(now + 0.4);
    } else if (type === 'error') {
      // Flat low rasp: F3 then E3 sliding down
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(174.61, now); // F3
      osc.frequency.linearRampToValueAtTime(120, now + 0.25);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (type === 'click') {
      // Short click
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, now);
      osc.frequency.exponentialRampToValueAtTime(100, now + 0.05);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.06);
    } else if (type === 'explosion') {
      // White noise blast + sub frequency drop
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.linearRampToValueAtTime(30, now + 0.6);
      
      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
      osc.start(now);
      osc.stop(now + 0.7);

      // White noise component
      const bufferSize = this.ctx.sampleRate * 0.8;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      const noiseFilter = this.ctx.createBiquadFilter();
      noiseFilter.type = 'lowpass';
      noiseFilter.frequency.setValueAtTime(800, now);
      noiseFilter.frequency.exponentialRampToValueAtTime(10, now + 0.7);
      
      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.35, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);

      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      if (this.masterGain) {
        noiseGain.connect(this.masterGain);
      }
      noise.start(now);
      noise.stop(now + 0.85);
    }
  }

  /**
   * Starts or stops the annoying high-pitched tinnitus "Piiii" ringing.
   * Plays when machinery stops and hearing loss has occurred (Level 8).
   */
  public setTinnitus(active: boolean) {
    this.resume();
    if (!this.ctx) return;

    if (active) {
      if (this.tinnitusOsc) return; // already running

      const now = this.ctx.currentTime;
      this.tinnitusOsc = this.ctx.createOscillator();
      this.tinnitusOsc.type = 'sine';
      this.tinnitusOsc.frequency.value = 4200; // Classic high pitch tinnitus frequency

      this.tinnitusGain = this.ctx.createGain();
      this.tinnitusGain.gain.setValueAtTime(0, now);
      // Soft fade in so it doesn't pop aggressively
      this.tinnitusGain.gain.linearRampToValueAtTime(0.18, now + 2.0);

      this.tinnitusOsc.connect(this.tinnitusGain);
      if (this.masterGain) {
        this.tinnitusGain.connect(this.masterGain);
      }
      
      this.tinnitusOsc.start(now);
    } else {
      if (this.tinnitusOsc) {
        try {
          this.tinnitusOsc.stop();
        } catch(e) {}
        this.tinnitusOsc = null;
        this.tinnitusGain = null;
      }
    }
  }
}

export const audioEngine = new AudioEngine();
export default audioEngine;
