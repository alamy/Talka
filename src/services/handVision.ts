import {
  DrawingUtils,
  FilesetResolver,
  GestureRecognizer,
  type GestureRecognizerResult,
  type NormalizedLandmark,
} from '@mediapipe/tasks-vision';
import { gestureNameToSign, type Point3D, type SignDefinition } from './signRecognition';

export interface HandVisionService {
  recognizer: GestureRecognizer;
  close: () => void;
}

export interface HandVisionFrameResult {
  sign: SignDefinition | null;
  confidence: number;
  landmarks: Point3D[][];
  gestureNames: string[];
}

export async function createHandVision(): Promise<HandVisionService> {
  const vision = await FilesetResolver.forVisionTasks(
    'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm',
  );

  const recognizer = await GestureRecognizer.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath:
        'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task',
      delegate: 'GPU',
    },
    runningMode: 'VIDEO',
    numHands: 2,
  });

  return {
    recognizer,
    close: () => recognizer.close(),
  };
}

function toPoint3D(landmarks: NormalizedLandmark[]): Point3D[] {
  return landmarks.map((landmark) => ({
    x: landmark.x,
    y: landmark.y,
    z: landmark.z,
  }));
}

export function recognizeForVideo(
  service: HandVisionService,
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
  timestampMs: number,
): HandVisionFrameResult {
  const context = canvas.getContext('2d');
  if (context) {
    context.clearRect(0, 0, canvas.width, canvas.height);
  }

  if (video.readyState < 2) {
    return { sign: null, confidence: 0, landmarks: [], gestureNames: [] };
  }

  const result: GestureRecognizerResult = service.recognizer.recognizeForVideo(video, timestampMs);
  const landmarks = result.landmarks.map(toPoint3D);
  const gestureNames: string[] = [];
  let sign: SignDefinition | null = null;
  let confidence = 0;

  if (context) {
    context.save();
    context.translate(canvas.width, 0);
    context.scale(-1, 1);

    const drawingUtils = new DrawingUtils(context);
    result.landmarks.forEach((handLandmarks) => {
      drawingUtils.drawConnectors(handLandmarks, GestureRecognizer.HAND_CONNECTIONS, {
        color: '#c9ff55',
        lineWidth: Math.max(2, canvas.width / 480),
      });
      drawingUtils.drawLandmarks(handLandmarks, {
        color: '#f9fff0',
        fillColor: '#173b30',
        lineWidth: 1.5,
        radius: (data) => Math.max(2.5, (canvas.width / 480) * ((data.index ?? 0) % 4 === 0 ? 5 : 3.3)),
      });
    });
    context.restore();
  }

  result.gestures.forEach((handGestures) => {
    const recognized = handGestures[0];
    if (!recognized) return;
    gestureNames.push(recognized.categoryName);

    const mappedSign = gestureNameToSign(recognized.categoryName);
    if (mappedSign && recognized.score > confidence) {
      sign = mappedSign;
      confidence = recognized.score;
    }
  });

  return { sign, confidence, landmarks, gestureNames };
}
