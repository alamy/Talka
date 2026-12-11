import { useSyncExternalStore } from 'react';

export type VectorSource =
  | 'Cache Vetorial (Fast-Path)'
  | 'LLM + RAG (Aprendizado Novo)';

export interface VectorDocument {
  id: string;
  gestureSignature: number[];
  expression: string;
  languageTag: 'LIBRAS';
  source: VectorSource;
  hitCount: number;
  tokensWithoutCache: number;
  tokensConsumed: number;
  latencyMs: number;
  indexedAt: string;
  recentlyIndexed?: boolean;
}

export interface VectorLookup {
  hit: boolean;
  document: VectorDocument;
  savingsPercent: number;
}

const initialDocuments: VectorDocument[] = [
  {
    id: 'vec_89a1f',
    gestureSignature: [0.82, -0.14, 0.91, 0.73, -0.08],
    expression: 'Olá! Pode falar do seu jeito, o Talka está ouvindo.',
    languageTag: 'LIBRAS',
    source: 'Cache Vetorial (Fast-Path)',
    hitCount: 142,
    tokensWithoutCache: 1450,
    tokensConsumed: 45,
    latencyMs: 18,
    indexedAt: '2026-12-10T08:18:00.000Z',
  },
  {
    id: 'vec_42b9c',
    gestureSignature: [0.76, -0.11, 0.88, 0.69, 0.21],
    expression: 'Alinhamento de Sprint — Squad Ágora',
    languageTag: 'LIBRAS',
    source: 'Cache Vetorial (Fast-Path)',
    hitCount: 89,
    tokensWithoutCache: 1450,
    tokensConsumed: 45,
    latencyMs: 21,
    indexedAt: '2026-12-10T07:52:00.000Z',
  },
  {
    id: 'vec_c731e',
    gestureSignature: [0.71, 0.18, -0.64, 0.93, 0.12],
    expression: 'Preciso de apoio técnico no aXet',
    languageTag: 'LIBRAS',
    source: 'LLM + RAG (Aprendizado Novo)',
    hitCount: 37,
    tokensWithoutCache: 1450,
    tokensConsumed: 1480,
    latencyMs: 620,
    indexedAt: '2026-12-09T16:41:00.000Z',
  },
  {
    id: 'vec_d208b',
    gestureSignature: [0.64, 0.27, 0.86, -0.31, 0.74],
    expression: 'Feedback 1:1 — Desenvolvimento de Carreira',
    languageTag: 'LIBRAS',
    source: 'LLM + RAG (Aprendizado Novo)',
    hitCount: 1,
    tokensWithoutCache: 1450,
    tokensConsumed: 1480,
    latencyMs: 620,
    indexedAt: '2026-12-09T14:10:00.000Z',
  },
];

let documents = [...initialDocuments];
let listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return documents;
}

function generateSignature(expression: string): number[] {
  let seed = 0;
  for (let index = 0; index < expression.length; index += 1) {
    seed = ((seed << 5) - seed + expression.charCodeAt(index)) | 0;
  }
  return [0, 1, 2, 3, 4].map((position) => Number((((seed >> position) & 255) / 255 * 2 - 1).toFixed(2)));
}

export function lookupExpression(expression: string, gestureSignature: number[] = []): VectorLookup {
  const normalized = expression.trim().toLowerCase();
  const existing = documents.find((document) => document.expression.trim().toLowerCase() === normalized);

  if (existing) {
    const updated = {
      ...existing,
      hitCount: existing.hitCount + 1,
      source: 'Cache Vetorial (Fast-Path)' as VectorSource,
      tokensConsumed: 45,
      latencyMs: 18,
      recentlyIndexed: false,
      gestureSignature: gestureSignature.length > 0 ? gestureSignature : existing.gestureSignature,
    };
    documents = documents.map((document) => document.id === existing.id ? updated : document);
    emit();
    return { hit: true, document: updated, savingsPercent: 96 };
  }

  const tokensWithoutCache = 1450;
  const tokensConsumed = 1480;
  const newDocument: VectorDocument = {
    id: `vec_${Math.random().toString(16).slice(2, 7)}`,
    gestureSignature: gestureSignature.length > 0 ? gestureSignature : generateSignature(expression),
    expression,
    languageTag: 'LIBRAS',
    source: 'LLM + RAG (Aprendizado Novo)',
    hitCount: 1,
    tokensWithoutCache,
    tokensConsumed,
    latencyMs: 620,
    indexedAt: new Date().toISOString(),
    recentlyIndexed: true,
  };
  documents = [newDocument, ...documents];
  emit();
  return { hit: false, document: newDocument, savingsPercent: 0 };
}

export function indexExpression(expression: string, gestureSignature: number[] = []) {
  return lookupExpression(expression, gestureSignature);
}

export function simulateNewExpression(): VectorLookup {
  const candidates = [
    'Revisão de arquitetura do squad de acessibilidade',
    'Próxima retrospectiva: reduzir dívida técnica',
    'Aprovado para o piloto com Client Zero',
    'Preparar demo executiva com governança aXet',
  ];
  const candidate = candidates.find((expression) => !documents.some((document) => document.expression === expression))
    ?? `Nova expressão corporativa ${documents.length + 1}`;
  return lookupExpression(candidate);
}

export function useVectorStore() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
