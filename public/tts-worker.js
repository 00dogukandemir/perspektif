import { pipeline, env } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.4.0';

env.allowLocalModels = false;
env.useBrowserCache = true;

let synthesizer = null;
let yuklemeSozu = null;

function float32ToWavBuffer(samples, sampleRate) {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  const writeString = (offset, str) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }

  return buffer;
}

async function modeliHazirla() {
  if (synthesizer) return synthesizer;
  if (yuklemeSozu) return yuklemeSozu;

  yuklemeSozu = (async () => {
    const adayModeller = [
      'onnx-community/mms-tts-tur',
      'Xenova/mms-tts-tur-onnx',
    ];

    let sonHata = null;

    for (const modelId of adayModeller) {
      try {
        self.postMessage({
          type: 'status',
          message: 'Meta Türkçe Nöral Ses modeli indiriliyor (ilk seferde ~15 sn)...',
        });

        const pipe = await pipeline('text-to-speech', modelId, {
          progress_callback: (bilgi) => {
            if (bilgi?.status === 'progress' && typeof bilgi.progress === 'number') {
              self.postMessage({
                type: 'status',
                message: `Türkçe ses modeli indiriliyor (%${Math.round(bilgi.progress)})...`,
              });
            }
          },
        });

        synthesizer = pipe;
        self.postMessage({ type: 'ready' });
        return synthesizer;
      } catch (err) {
        sonHata = err;
      }
    }

    yuklemeSozu = null;
    throw sonHata || new Error('Türkçe nöral ses modeli Hugging Face üzerinden yüklenemedi.');
  })();

  return yuklemeSozu;
}

self.onmessage = async (event) => {
  const { id, text } = event.data;

  try {
    const tts = await modeliHazirla();
    const output = await tts(text);
    const wavBuffer = float32ToWavBuffer(output.audio, output.sampling_rate);

    self.postMessage({ type: 'audio', id, wavBuffer }, [wavBuffer]);
  } catch (err) {
    self.postMessage({
      type: 'error',
      id,
      error: err?.message || 'Nöral ses üretim hatası',
    });
  }
};
