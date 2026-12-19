const MODEL = 'gemini-3.8-flash-tts';
const STYLE = 'Natural, clear Turkish news presenter. Use standard Istanbul Turkish, a confident and warm editorial delivery, moderately brisk pace, precise pronunciation, and short natural pauses. Read the supplied Turkish transcript verbatim without adding, omitting, or paraphrasing words.';

export async function geminiBrifingSesiOlustur(metin) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) throw new Error('GEMINI_API_KEY tanımlı değil.');

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: metin, speechMetadata: { style: STYLE } }] }],
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            languageCode: 'tr-TR',
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Charon' } },
          },
        },
      }),
      signal: AbortSignal.timeout(45000),
    }
  );

  const data = await response.json().catch(() => null);
  const part = data?.candidates?.[0]?.content?.parts?.find((item) => item?.inlineData?.data);
  if (!response.ok || !part?.inlineData?.data) {
    throw new Error(data?.error?.message || `Gemini TTS HTTP ${response.status}`);
  }

  const mimeType = String(part.inlineData.mimeType || 'audio/wav').toLowerCase();
  if (mimeType !== 'audio/wav') throw new Error(`Beklenmeyen Gemini ses biçimi: ${mimeType}`);
  return { ses: part.inlineData.data, mimeType: 'audio/wav', saglayici: 'Google Gemini 3.8 Flash TTS' };
}
