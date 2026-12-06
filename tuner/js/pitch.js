/**
 * YIN-style pitch detection for monophonic instrument audio.
 * Returns fundamental frequency in Hz, or null if unclear.
 */

const YIN_THRESHOLD = 0.12;
const MIN_RMS = 0.008;

export function detectPitch(buffer, sampleRate) {
  const size = buffer.length;
  if (size < 2) return null;

  let rms = 0;
  for (let i = 0; i < size; i++) {
    rms += buffer[i] * buffer[i];
  }
  rms = Math.sqrt(rms / size);
  if (rms < MIN_RMS) return null;

  const half = Math.floor(size / 2);
  const yinBuffer = new Float32Array(half);

  yinBuffer[0] = 1;
  let runningSum = 0;

  for (let tau = 1; tau < half; tau++) {
    let sum = 0;
    for (let i = 0; i < half; i++) {
      const delta = buffer[i] - buffer[i + tau];
      sum += delta * delta;
    }
    yinBuffer[tau] = sum;
    runningSum += sum;
    yinBuffer[tau] = runningSum === 0 ? 1 : (yinBuffer[tau] * tau) / runningSum;
  }

  let tauEstimate = -1;
  for (let tau = 2; tau < half; tau++) {
    if (yinBuffer[tau] < YIN_THRESHOLD) {
      while (tau + 1 < half && yinBuffer[tau + 1] < yinBuffer[tau]) {
        tau++;
      }
      tauEstimate = tau;
      break;
    }
  }

  if (tauEstimate === -1) {
    let minVal = Infinity;
    let minTau = -1;
    for (let tau = 2; tau < half; tau++) {
      if (yinBuffer[tau] < minVal) {
        minVal = yinBuffer[tau];
        minTau = tau;
      }
    }
    if (minVal < 0.35) tauEstimate = minTau;
  }

  if (tauEstimate === -1) return null;

  const betterTau = parabolicInterpolation(yinBuffer, tauEstimate);
  if (betterTau <= 0) return null;

  const frequency = sampleRate / betterTau;
  if (frequency < 55 || frequency > 1400) return null;

  return frequency;
}

function parabolicInterpolation(buffer, tau) {
  const x0 = tau < 1 ? tau : tau - 1;
  const x2 = tau + 1 < buffer.length ? tau + 1 : tau;
  if (x0 === tau) return buffer[tau] <= buffer[x2] ? tau : x2;
  if (x2 === tau) return buffer[tau] <= buffer[x0] ? tau : x0;

  const s0 = buffer[x0];
  const s1 = buffer[tau];
  const s2 = buffer[x2];
  const denom = 2 * s1 - s2 - s0;
  if (denom === 0) return tau;
  return tau + (s2 - s0) / (2 * denom);
}

const NOTE_NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
const A4 = 440;

export function frequencyToNote(frequency, referenceA4 = A4) {
  const midi = Math.round(12 * Math.log2(frequency / referenceA4) + 69);
  const noteFreq = referenceA4 * Math.pow(2, (midi - 69) / 12);
  const cents = Math.round(1200 * Math.log2(frequency / noteFreq));
  const name = NOTE_NAMES[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;
  return { name, octave, midi, frequency: noteFreq, cents };
}

export function nearestString(frequency, strings) {
  let best = null;
  let bestCents = Infinity;

  for (const string of strings) {
    const cents = 1200 * Math.log2(frequency / string.hz);
    const abs = Math.abs(cents);
    if (abs < bestCents) {
      bestCents = abs;
      best = { ...string, cents: Math.round(cents) };
    }
  }

  return best;
}

/**
 * Guess which open string the player is aiming for.
 * Maps pitch to the nearest open string for the instrument (log-frequency),
 * even when quite out of tune. stickyId prefers the previous guess until
 * another string is clearly closer (reduces flicker between neighbors).
 */
export function guessTargetString(frequency, strings, stickyId = null, stickyHoldCents = 18) {
  if (!strings?.length) return null;

  const byHz = [...strings].sort((a, b) => a.hz - b.hz);
  const minHz = byHz[0].hz * Math.pow(2, -100 / 1200);
  const maxHz = byHz[byHz.length - 1].hz * Math.pow(2, 100 / 1200);
  if (frequency < minHz || frequency > maxHz) return null;

  const ranked = strings
    .map((string) => {
      const cents = 1200 * Math.log2(frequency / string.hz);
      return { ...string, cents: Math.round(cents), absCents: Math.abs(cents) };
    })
    .sort((a, b) => a.absCents - b.absCents);

  let best = ranked[0];

  if (stickyId) {
    const sticky = ranked.find((s) => s.id === stickyId);
    if (sticky && sticky.absCents <= best.absCents + stickyHoldCents) {
      best = sticky;
    }
  }

  // About a minor third — beyond that, treat as noise / wrong instrument range
  if (best.absCents > 350) return null;

  return best;
}
