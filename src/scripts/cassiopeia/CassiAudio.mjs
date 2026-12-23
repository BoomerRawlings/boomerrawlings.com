/**
 * A private Web Audio mixer for one CassiMotion instance. No imports.
 * load(name) must return a fresh encoded ArrayBuffer or Promise<ArrayBuffer>.
 * Call enable() only from an explicit user gesture.
 */
const clock = () => performance.now() / 1000;
const silent = name => name === 'idle' || name === 'float';
const gait = name => name === 'walk' || name === 'run';

// Exact frame counts in the approved 48 kHz WAVs. The corresponding MP3s
// start at frame 1105 and are padded to whole 1152-sample MPEG frames.
const wavFrames = Object.freeze({
  bashful:120000, curious:66000, excited:112000, giggle:104000, idle:94000,
  jump:62000, look_around:102000, pet:108000, ponder:168000, review:82000,
  run:32000, sad:82000, sleepy_yawn:144000, thinking:74000, twirl:120000,
  waiting:94000, walk:48000, wave:82000
});

function alignCue(ctx, name, decoded) {
  const frames = wavFrames[name];
  if (!Number.isInteger(frames) || !decoded.sampleRate || !Number.isInteger(decoded.length)) return decoded;
  const scale = decoded.sampleRate / 48000;
  const priming = 1105;
  const padded = Math.ceil((frames + priming) / 1152) * 1152;
  // Only correct the full padded length, allowing for resampling rounding.
  // Gapless decoders, unknown lengths and uncompressed cues pass through.
  if (Math.abs(decoded.length - padded * scale) > 2) return decoded;
  const start = Math.round(priming * scale);
  const length = Math.round(frames * scale);
  const clip = ctx.createBuffer(decoded.numberOfChannels, length, decoded.sampleRate);
  for (let i = 0; i < decoded.numberOfChannels; i++) {
    clip.getChannelData(i).set(decoded.getChannelData(i).subarray(start, start + length));
  }
  return clip;
}

export class CassiAudio {
  constructor(load, {volume = .9, onError = console.warn} = {}) {
    this.load = load;
    this.onError = onError;
    this.volume = Math.min(1, Math.max(0, volume));
    this.enabled = false;
    this.cache = new Map();
    this.ctx = null;
    this.emitter = null;
    this.distanceGain = 1;
    this.event = this.held = null;
    this.tailEnd = 0;
    this.previewed = false;
  }

  // A single greeting confirms sound is enabled. No remembered consent.
  async enable({preview = true} = {}) {
    if (this.enabled) return;
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Context) throw Error('Web Audio is unavailable');
    const ctx = this.ctx ??= new Context({latencyHint:'interactive'});
    // Downmix the calls to a single dry point. The destination duplicates
    // that mono speaker to L and R, so the centered character stays centered.
    if (!this.emitter) {
      const node = ctx.createGain();
      node.channelCount = 1;
      node.channelCountMode = 'explicit';
      node.channelInterpretation = 'speakers';
      node.gain.value = this.distanceGain;
      node.connect(ctx.destination);
      this.emitter = node;
    }
    this.enabled = true;
    try {
      const wake = ctx.resume();
      if (preview && !this.previewed) {
        this.previewed = true;
        this._start('pet', 0, 0);
      }
      await wake;
    } catch (err) {
      this.disable();
      this.previewed = false;
      throw err;
    }
  }

  /** Smoothly lose just 2.4 dB when Cassi turns all the way around. */
  setFacing(cosine) {
    if (!Number.isFinite(cosine)) return;
    const level = 10 ** (-1.2 * (1 - Math.min(1, Math.max(-1, cosine))) / 20);
    if (Math.abs(level - this.distanceGain) < .00025) return;
    this.distanceGain = level;
    if (this.emitter) {
      this.emitter.gain.setTargetAtTime(level, this.ctx.currentTime, .045);
    }
  }

  /** Time from the audio clock. Gaits and unvoiced poses have no mouth cue. */
  get voice() {
    const e = this.event;
    if (!this.enabled || !e?.src || e.period || this.ctx.state !== 'running') return null;
    const time = e.elapsed + Math.max(0, this.ctx.currentTime - e.when);
    return time < e.src.buffer.duration ? {name:e.name, time} : null;
  }

  disable() {
    this.enabled = false;
    this.stop();
  }

  async _load(name) {
    if (!this.cache.has(name)) {
      const ctx = this.ctx;
      const pending = Promise.resolve(this.load(name))
        .then(bytes => ctx.decodeAudioData(bytes))
        .then(decoded => alignCue(ctx, name, decoded));
      this.cache.set(name, pending);
      pending.catch(() => this.cache.delete(name));
    }
    return this.cache.get(name);
  }

  // Optional, after enable(). Keeping decoded buffers local avoids timing
  // jitter when the first motion starts on a slow device.
  preload(names) {
    if (!this.enabled) return Promise.resolve([]);
    return Promise.all(names.filter(name => !silent(name)).map(name => this._load(name)));
  }

  /** Call after motion.play(), once per change. Clips never form a queue. */
  play(motion) {
    if (!this.enabled) return;
    this.stop();
    const {name, time, duration} = motion;
    // Entering Idle still releases the outgoing sound, including a gait loop.
    if (silent(name)) return;
    this._start(name, time, gait(name) ? duration : 0);
  }

  async _start(name, offset, period) {
    const ctx = this.ctx;
    const event = {name, offset, period, request:clock()};
    this.event = event;
    try {
      if (ctx.state !== 'running') await ctx.resume();
      if (this.event !== event) return;
      const decoded = await this._load(name);
      // A pause, newer request or mute can arrive while decoding.
      if (this.event !== event) return;
      const elapsed = name === 'pet' ? 0 : offset + clock() - event.request;
      if (!period && elapsed >= decoded.duration) {
        this.event = null;
        return;
      }
      const now = ctx.currentTime;
      const src = ctx.createBufferSource(), fader = ctx.createGain();
      src.buffer = decoded;
      let cursor = elapsed;
      if (period) {
        const length = Math.min(decoded.duration, period);
        src.loop = true;
        src.loopEnd = length;
        src.playbackRate.value = length / period;
        cursor = (elapsed % period) * length / period;
      }
      src.connect(fader);
      // Ground contacts stay independent of the direction of Cassi's face.
      fader.connect(period ? ctx.destination : this.emitter);
      // When several gestures arrive together, all prior gains reach zero
      // by tailEnd. The new linear ramp takes at least as long, keeping
      // their combined gain at or below the single-voice setting.
      const attack = Math.max(period ? .004 : .014, this.tailEnd - now);
      fader.gain.setValueAtTime(0, now);
      fader.gain.linearRampToValueAtTime(this.volume, now + attack);
      Object.assign(event, {src, fader, when:now, attack, elapsed});
      src.onended = () => {
        src.disconnect();
        fader.disconnect();
        if (this.event === event) this.event = null;
      };
      src.start(now, cursor);
    } catch (err) {
      if (this.event === event) {
        this.event = null;
        this.onError(err, name);
      }
    }
  }

  /** Cancel a sound, including anything still decoding. Use this on seek. */
  stop() {
    this.held = null;
    const event = this.event;
    this.event = null;
    if (!event?.src) return;
    const now = this.ctx.currentTime;
    const end = now + (event.period ? .035 : .065);
    this.tailEnd = Math.max(this.tailEnd, end);
    const gain = event.fader.gain;
    // Explicitly evaluate the attack for engines without cancelAndHoldAtTime.
    const level = this.volume * Math.min(1, Math.max(0, (now - event.when) / event.attack));
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(level, now);
    gain.linearRampToValueAtTime(0, end);
    event.src.stop(end + .005);
  }

  pause() {
    const event = this.event;
    if (!event) return;
    this.stop();
    if (event.name !== 'pet') {
      const seconds = event.src
        ? event.elapsed + this.ctx.currentTime - event.when
        : event.offset + clock() - event.request;
      this.held = {name:event.name, seconds};
    }
  }

  resume(motion) {
    const held = this.held;
    this.held = null;
    if (!this.enabled || !held || held.name !== motion.name) return;
    if (gait(held.name)) this.play(motion);
    else this._start(held.name, held.seconds, 0);
  }

  async dispose() {
    this.disable();
    const ctx = this.ctx;
    this.ctx = null;
    this.emitter?.disconnect();
    this.emitter = null;
    this.cache.clear();
    this.tailEnd = 0;
    if (ctx && ctx.state !== 'closed') await ctx.close();
  }
}
