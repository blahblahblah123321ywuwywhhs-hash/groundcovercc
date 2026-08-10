const ALLOWED_AUDIO_TYPES = new Set([
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/webm",
  "audio/ogg",
  "audio/mp4",
  "audio/aac",
]);

export function isAllowedAudioType(type: string): boolean {
  return ALLOWED_AUDIO_TYPES.has(type) || type.startsWith("audio/");
}

export async function decodeAudioFile(file: File): Promise<AudioBuffer> {
  if (!isAllowedAudioType(file.type)) {
    throw new Error("Use an MP3, WAV, M4A, or WebM audio file.");
  }

  const arrayBuffer = await file.arrayBuffer();
  const audioContext = new AudioContext();
  try {
    return await audioContext.decodeAudioData(arrayBuffer.slice(0));
  } finally {
    await audioContext.close();
  }
}

export async function cropAudioBuffer(
  buffer: AudioBuffer,
  startSec: number,
  endSec: number,
): Promise<{ blob: Blob; durationMs: number; dataUrl: string }> {
  const start = Math.max(0, Math.min(startSec, buffer.duration));
  const end = Math.max(start + 0.25, Math.min(endSec, buffer.duration));
  const startSample = Math.floor(start * buffer.sampleRate);
  const endSample = Math.floor(end * buffer.sampleRate);
  const frameCount = Math.max(1, endSample - startSample);

  const offline = new OfflineAudioContext(
    buffer.numberOfChannels,
    frameCount,
    buffer.sampleRate,
  );

  const source = offline.createBufferSource();
  const trimmed = offline.createBuffer(
    buffer.numberOfChannels,
    frameCount,
    buffer.sampleRate,
  );

  for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
    const input = buffer.getChannelData(channel);
    const output = trimmed.getChannelData(channel);
    output.set(input.subarray(startSample, endSample));
  }

  source.buffer = trimmed;
  source.connect(offline.destination);
  source.start(0);

  const rendered = await offline.startRendering();
  const wavBlob = audioBufferToWavBlob(rendered);
  const durationMs = Math.round((end - start) * 1000);
  const dataUrl = await blobToDataUrl(wavBlob);

  if (dataUrl.length > 2_800_000) {
    throw new Error("Cropped clip is too large. Try a shorter selection.");
  }

  return { blob: wavBlob, durationMs, dataUrl };
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not encode audio."));
    reader.readAsDataURL(blob);
  });
}

function audioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const samples = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = samples * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  writeString(view, 0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeString(view, 8, "WAVE");
  writeString(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bytesPerSample * 8, true);
  writeString(view, 36, "data");
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < samples; i += 1) {
    for (let channel = 0; channel < numChannels; channel += 1) {
      const sample = buffer.getChannelData(channel)[i] ?? 0;
      const clamped = Math.max(-1, Math.min(1, sample));
      view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: "audio/wav" });
}

function writeString(view: DataView, offset: number, value: string): void {
  for (let i = 0; i < value.length; i += 1) {
    view.setUint8(offset + i, value.charCodeAt(i));
  }
}

export function formatAudioTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}
