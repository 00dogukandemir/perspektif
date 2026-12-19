const MODELS = [
  { id: 'gemini-3.8-flash-tts', provider: 'Google Gemini 3.8 Flash TTS' },
  { id: 'gemini-3.8-flash-lite-tts', provider: 'Google Gemini 3.8 Flash-Lite TTS' },
];
const STYLE = 'Friendly, engaging Turkish news presenter with a warm, approachable and lively personality. Use standard Istanbul Turkish, sound like a knowledgeable presenter speaking directly to the listener, with expressive but natural intonation, a moderately brisk pace, clear pronunciation, and short conversational pauses. Keep the delivery credible and editorial, not exaggerated or theatrical. Read the supplied Turkish transcript verbatim without adding, omitting, or paraphrasing words.';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function geminiBrifingSesiOlustur(metin) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) throw new Error('GEMINI_API_KEY tanımlı değil.');

  const hatalar = [];
  for (const model of MODELS) {
    for (let deneme = 0; deneme < 2; deneme += 1) {
      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model.id}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ role: 'user', parts: [{ text: metin, speechMetadata: { style: STYLE } }] }],
              generationConfig: {
                responseModalities: ['AUDIO'],
                speechConfig: {
                  languageCode: 'tr-TR',
                  voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Achird' } },
                },
              },
            }),
            signal: AbortSignal.timeout(20000),
          }
        );

        const data = await response.json().catch(() => null);
        const part = data?.candidates?.[0]?.content?.parts?.find((item) => item?.inlineData?.data);
        if (response.ok && part?.inlineData?.data) {
          const mimeType = String(part.inlineData.mimeType || 'audio/wav').toLowerCase();
          if (mimeType !== 'audio/wav') throw new Error(`Beklenmeyen Gemini ses biçimi: ${mimeType}`);
          return { ses: part.inlineData.data, mimeType: 'audio/wav', saglayici: model.provider };
        }

        const message = data?.error?.message || `Gemini TTS HTTP ${response.status}`;
        hatalar.push(`${model.id}: ${message}`);
        const gecici = response.status === 429 || response.status >= 500 || /high demand|overload|temporar|try again later/i.test(message);
        if (!gecici) throw new Error(message);
      } catch (error) {
        hatalar.push(`${model.id}: ${error?.message || error}`);
        if (error?.name !== 'TimeoutError' && !/fetch failed|network|high demand|overload|temporar|try again later/i.test(error?.message || '')) {
          if (deneme === 1) break;
        }
      }

      if (deneme === 0) await wait(900);
    }
  }

  throw new Error(`Gemini TTS modelleri yanıt vermedi. ${hatalar.slice(-4).join(' | ')}`);
}
