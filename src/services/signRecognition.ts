export type Point3D = { x: number; y: number; z?: number };

export type SignId = 'hello' | 'yes' | 'help' | 'v-sign' | 'thanks';

export interface SignDefinition {
  id: SignId;
  label: string;
  phrase: string;
  confidence: number;
}

export const SIGN_DEFINITIONS: Record<SignId, SignDefinition> = {
  hello: {
    id: 'hello',
    label: 'Mão aberta',
    phrase: 'Olá! Pode falar do seu jeito, o Talka está ouvindo.',
    confidence: 0.94,
  },
  yes: {
    id: 'yes',
    label: 'Polegar para cima',
    phrase: 'Sim, combinado e confirmado.',
    confidence: 0.92,
  },
  help: {
    id: 'help',
    label: 'Mão fechada',
    phrase: 'Preciso de ajuda com este ponto.',
    confidence: 0.9,
  },
  'v-sign': {
    id: 'v-sign',
    label: 'Sinal de V',
    phrase: 'NTT DATA — Inovação e Acessibilidade.',
    confidence: 0.93,
  },
  thanks: {
    id: 'thanks',
    label: 'Gesto ILoveYou',
    phrase: 'Obrigado pela parceria!',
    confidence: 0.91,
  },
};

export function gestureNameToSign(categoryName: string): SignDefinition | null {
  const gestures: Record<string, SignId> = {
    Open_Palm: 'hello',
    Thumb_Up: 'yes',
    Closed_Fist: 'help',
    Victory: 'v-sign',
    ILoveYou: 'thanks',
  };
  const signId = gestures[categoryName];
  return signId ? SIGN_DEFINITIONS[signId] : null;
}

const FINGER_JOINTS = [
  { tip: 8, pip: 6 },
  { tip: 12, pip: 10 },
  { tip: 16, pip: 14 },
  { tip: 20, pip: 18 },
] as const;

function distance(a: Point3D, b: Point3D): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function recognizeSign(landmarks: Point3D[]): SignDefinition | null {
  if (landmarks.length < 21) return null;

  const extended = FINGER_JOINTS.map(({ tip, pip }) => landmarks[tip].y < landmarks[pip].y - 0.025);
  const curled = FINGER_JOINTS.map(({ tip, pip }) => landmarks[tip].y > landmarks[pip].y - 0.01);
  const thumbExtended = distance(landmarks[4], landmarks[5]) > distance(landmarks[3], landmarks[5]) + 0.025;
  const thumbUp = landmarks[4].y < landmarks[3].y - 0.035 && landmarks[4].y < landmarks[2].y;

  if (!extended[0] && !extended[1] && !extended[2] && !extended[3] && thumbUp) return SIGN_DEFINITIONS.yes;
  if (extended[0] && extended[1] && !extended[2] && !extended[3]) return SIGN_DEFINITIONS['v-sign'];
  if (extended.every(Boolean) && thumbExtended) return SIGN_DEFINITIONS.hello;
  if (curled.every(Boolean)) return SIGN_DEFINITIONS.help;
  return null;
}

export interface StabilizerUpdate {
  progress: number;
  sign: SignDefinition | null;
}

export class GestureStabilizer {
  private candidateId: SignId | null = null;
  private candidateSince = 0;
  private emitted = false;

  constructor(private readonly stabilityMs = 1000) {}

  update(candidate: SignDefinition | null, now: number): StabilizerUpdate {
    if (!candidate) {
      this.candidateId = null;
      this.candidateSince = 0;
      this.emitted = false;
      return { progress: 0, sign: null };
    }

    if (candidate.id !== this.candidateId) {
      this.candidateId = candidate.id;
      this.candidateSince = now;
      this.emitted = false;
    }

    const progress = Math.min(1, (now - this.candidateSince) / this.stabilityMs);
    if (progress >= 1 && !this.emitted) {
      this.emitted = true;
      return { progress, sign: candidate };
    }
    return { progress, sign: null };
  }
}