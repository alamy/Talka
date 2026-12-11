import glossary from '../data/ragGlossary.json';
import { SIGN_DEFINITIONS, type Point3D, type SignDefinition, type SignId } from './signRecognition';

type GlossaryItem = (typeof glossary)[number];

export interface TranslationResult {
  text: string;
  confidence: number;
  context: GlossaryItem;
  latencyMs: number;
  mode: 'local' | 'ntt-ai';
}

export interface RecentSignal {
  signId: SignId;
  phrase: string;
}

function retrieveContext(sign: SignDefinition, history: RecentSignal[]): GlossaryItem {
  const historyText = history.slice(-4).map((item) => item.phrase).join(' ').toLowerCase();
  const query = `${sign.phrase} ${sign.label} ${historyText}`.toLowerCase();

  return glossary
    .map((item) => ({
      item,
      score: (item.signIds.includes(sign.id) ? 4 : 0)
        + item.keywords.reduce((total, keyword) => total + (query.includes(keyword.toLowerCase()) ? 1 : 0), 0),
    }))
    .sort((a, b) => b.score - a.score)[0].item;
}

export async function translateSign(
  signId: SignId,
  landmarks: Point3D[],
  history: RecentSignal[],
): Promise<TranslationResult> {
  const startedAt = performance.now();
  const sign = SIGN_DEFINITIONS[signId];
  const context = retrieveContext(sign, history);
  const endpoint = import.meta.env.VITE_NTT_AI_ENDPOINT?.trim();
  const apiKey = import.meta.env.VITE_NTT_AI_API_KEY?.trim();

  if (endpoint && apiKey) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          signId,
          phrase: sign.phrase,
          landmarks: landmarks.map(({ x, y, z = 0 }) => ({ x, y, z })),
          recentSignals: history.slice(-5),
          retrievedContext: { term: context.term, guidance: context.context },
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error(`NTT AI respondeu ${response.status}`);
      const result = await response.json() as { translation?: string; confidence?: number };
      if (typeof result.translation !== 'string' || !result.translation.trim()) throw new Error('Resposta sem tradução');

      return {
        text: result.translation.trim(),
        confidence: Math.max(0, Math.min(1, result.confidence ?? sign.confidence)),
        context,
        latencyMs: Math.round(performance.now() - startedAt),
        mode: 'ntt-ai',
      };
    } catch {
      // A indisponibilidade da API mantém a experiência local funcionando.
    }
  }

  return {
    text: sign.phrase,
    confidence: sign.confidence,
    context,
    latencyMs: Math.round(performance.now() - startedAt),
    mode: 'local',
  };
}