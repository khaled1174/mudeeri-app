// Pure Web Audio API Ambient Sound Generator (Rain, Stream, Wind, Deep Focus)
let ambientCtx: AudioContext | null = null;
let currentNoiseNode: AudioNode | null = null;
let currentGainNode: GainNode | null = null;

function getAmbientContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ambientCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      ambientCtx = new AudioContextClass();
    }
  }
  if (ambientCtx && ambientCtx.state === 'suspended') {
    ambientCtx.resume();
  }
  return ambientCtx;
}

export function stopAmbientSound(): void {
  if (currentGainNode && ambientCtx) {
    currentGainNode.gain.exponentialRampToValueAtTime(0.0001, ambientCtx.currentTime + 0.5);
    setTimeout(() => {
      try {
        currentNoiseNode?.disconnect();
      } catch {
        // ignore
      }
      currentNoiseNode = null;
      currentGainNode = null;
    }, 550);
  }
}

export function playAmbientSound(type: 'rain' | 'waves' | 'focus'): void {
  stopAmbientSound();
  const ctx = getAmbientContext();
  if (!ctx) return;

  const bufferSize = ctx.sampleRate * 2;
  const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const output = noiseBuffer.getChannelData(0);

  // Generate pink/brown noise
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    output[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
    output[i] *= 0.11;
    b6 = white * 0.115926;
  }

  const whiteNoise = ctx.createBufferSource();
  whiteNoise.buffer = noiseBuffer;
  whiteNoise.loop = true;

  // Filter
  const filter = ctx.createBiquadFilter();
  if (type === 'rain') {
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(800, ctx.currentTime);
  } else if (type === 'waves') {
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(400, ctx.currentTime);
  } else {
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(320, ctx.currentTime);
  }

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 1);

  whiteNoise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  whiteNoise.start();
  currentNoiseNode = whiteNoise;
  currentGainNode = gain;
}
