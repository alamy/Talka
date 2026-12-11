import { createHandVision, recognizeForVideo, type HandVisionService } from './services/handVision';
import {
  Activity,
  AudioLines,
  Camera,
  Check,
  CircleHelp,
  Clock3,
  Hand,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import MemoryPage from './components/MemoryPage';
import { indexExpression } from './data/mockVectorStore';
import { translateSign, type TranslationResult } from './services/nttAiService';
import {
  GestureStabilizer,
  SIGN_DEFINITIONS,
  type Point3D,
  type SignDefinition,
  type SignId,
} from './services/signRecognition';

type CameraState = 'starting' | 'ready' | 'paused' | 'error';

interface TranscriptEntry extends TranslationResult {
  id: number;
  sign: SignDefinition;
  createdAt: Date;
  source: 'camera' | 'simulation';
}


function speak(text: string): void {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'pt-BR';
  utterance.rate = 0.96;
  window.speechSynthesis.speak(utterance);
}

function cameraErrorMessage(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === 'NotAllowedError' || error.name === 'SecurityError') {
      return 'A permissão da câmera foi bloqueada. Libere o acesso nas configurações do navegador e tente novamente.';
    }
    if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
      return 'Não encontramos uma câmera conectada. Conecte uma webcam e tente novamente.';
    }
    if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
      return 'A câmera parece estar em uso por outro aplicativo. Feche-o e tente novamente.';
    }
  }
  return 'Não foi possível iniciar a câmera. Verifique a conexão e as permissões do navegador.';
}

function App() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const visionServiceRef = useRef<HandVisionService | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const pausedRef = useRef(false);
  const voiceRef = useRef(true);
  const transcriptRef = useRef<TranscriptEntry[]>([]);
  const lastVideoTimeRef = useRef(-1);
  const stabilizerRef = useRef(new GestureStabilizer(1000));
  const [cameraState, setCameraState] = useState<CameraState>('starting');
  const [cameraError, setCameraError] = useState('');
  const [retryCamera, setRetryCamera] = useState(0);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [progress, setProgress] = useState(0);
  const [candidateLabel, setCandidateLabel] = useState('Aguardando sinal');
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [latest, setLatest] = useState<TranscriptEntry | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [detectorReady, setDetectorReady] = useState(false);
  const [activeView, setActiveView] = useState<'live' | 'memory'>('live');
  const [memoryToast, setMemoryToast] = useState('');

  useEffect(() => {
    voiceRef.current = voiceEnabled;
  }, [voiceEnabled]);

  const addTranslation = useCallback(async (sign: SignDefinition, landmarks: Point3D[], source: TranscriptEntry['source']) => {
    setIsTranslating(true);
    const history = transcriptRef.current.slice(-5).map((entry) => ({ signId: entry.sign.id, phrase: entry.text }));
    try {
      const result = await translateSign(sign.id, landmarks, history);
      const entry: TranscriptEntry = {
        ...result,
        id: Date.now() + Math.random(),
        sign,
        createdAt: new Date(),
        source,
      };
      transcriptRef.current = [entry, ...transcriptRef.current].slice(0, 30);
      setTranscript(transcriptRef.current);
      setLatest(entry);

      const signature = landmarks.slice(0, 5).flatMap((point) => [point.x, point.y, point.z ?? 0]);
      const vectorResult = indexExpression(entry.text, signature);
      setMemoryToast(vectorResult.hit
        ? `Fast-Path Hit: ${vectorResult.savingsPercent}% de economia de tokens via índice NoSQL`
        : 'Novo Aprendizado Indexado — documento gravado no banco vetorial');

      if (voiceRef.current) speak(entry.text);
    } finally {
      setIsTranslating(false);
    }
  }, []);

  useEffect(() => {
    let disposed = false;
    let animationFrame = 0;
    let lastUiUpdate = 0;
    let visionService: HandVisionService | null = null;
    let stream: MediaStream | null = null;

    const start = async () => {
      setCameraState('starting');
      setCameraError('');
      setDetectorReady(false);
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera API unavailable');
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        });
        if (disposed) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        const video = videoRef.current;
        if (!video) throw new Error('Video element unavailable');
        video.srcObject = stream;
        await video.play();
        setCameraState('ready');
        setCameraError('');

        visionService = await createHandVision();
        if (disposed) {
          visionService.close();
          return;
        }
        visionServiceRef.current = visionService;
        setDetectorReady(true);

        const renderFrame = () => {
          if (disposed) return;
          const currentVideo = videoRef.current;
          const canvas = canvasRef.current;
          if (!currentVideo || !canvas || !visionService || currentVideo.readyState < 2) {
            animationFrame = requestAnimationFrame(renderFrame);
            return;
          }
          if (canvas.width !== currentVideo.videoWidth || canvas.height !== currentVideo.videoHeight) {
            canvas.width = currentVideo.videoWidth;
            canvas.height = currentVideo.videoHeight;
          }
          if (pausedRef.current) {
            const context = canvas.getContext('2d');
            context?.clearRect(0, 0, canvas.width, canvas.height);
            animationFrame = requestAnimationFrame(renderFrame);
            return;
          }
          if (currentVideo.currentTime !== lastVideoTimeRef.current) {
            lastVideoTimeRef.current = currentVideo.currentTime;
            const result = recognizeForVideo(visionService, currentVideo, canvas, performance.now());
            const sign = result.sign
              ? { ...result.sign, confidence: result.confidence }
              : null;
            const update = stabilizerRef.current.update(sign, performance.now());
            if (performance.now() - lastUiUpdate > 80) {
              setProgress(update.progress);
              setCandidateLabel(sign?.label ?? 'Aguardando sinal');
              lastUiUpdate = performance.now();
            }
            if (update.sign) void addTranslation(update.sign, result.landmarks[0] ?? [], 'camera');
          }
          animationFrame = requestAnimationFrame(renderFrame);
        };
        animationFrame = requestAnimationFrame(renderFrame);
      } catch (error) {
        if (disposed) return;
        if (stream?.active && stream.getVideoTracks().some((track) => track.readyState === 'live')) {
          setCameraError('');
          setCameraState('ready');
          setDetectorReady(false);
          return;
        }
        setCameraError(cameraErrorMessage(error));
        setCameraState('error');
      }
    };

    void start();
    return () => {
      disposed = true;
      cancelAnimationFrame(animationFrame);
      stream?.getTracks().forEach((track) => track.stop());
      visionService?.close();
      if (streamRef.current === stream) streamRef.current = null;
      if (visionServiceRef.current === visionService) visionServiceRef.current = null;
    };
  }, [addTranslation, retryCamera]);

  const toggleCamera = () => {
    const nextPaused = !pausedRef.current;
    pausedRef.current = nextPaused;
    streamRef.current?.getVideoTracks().forEach((track) => { track.enabled = !nextPaused; });
    setCameraState(nextPaused ? 'paused' : 'ready');
    if (nextPaused) {
      setProgress(0);
      setCandidateLabel('Câmera pausada');
      const context = canvasRef.current?.getContext('2d');
      if (canvasRef.current && context) context.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
  };

  const simulate = (signId: SignId) => {
    const sign = SIGN_DEFINITIONS[signId];
    void addTranslation(sign, [], 'simulation');
  };

  const clearSession = () => {
    transcriptRef.current = [];
    setTranscript([]);
    setLatest(null);
    setProgress(0);
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  };

  const clock = (date: Date) => new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(date);

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#main" aria-label="Talka, início">
          <span className="brand-mark" aria-hidden="true"><AudioLines size={21} strokeWidth={2.5} /></span>
          <span className="brand-name">talka<span>.</span></span>
        </a>
        <nav className="top-nav" aria-label="Navegação principal">
          <button className={activeView === 'live' ? 'active' : ''} aria-current={activeView === 'live' ? 'page' : undefined} onClick={() => setActiveView('live')}>Tradutor ao Vivo</button>
          <button className={activeView === 'memory' ? 'active' : ''} aria-current={activeView === 'memory' ? 'page' : undefined} onClick={() => setActiveView('memory')}>Memória &amp; Economia de Tokens</button>
        </nav>
        <p className="tagline">Sign your way. Talka listens.</p>
        <div className="topbar-right"><span className="workspace-label">WORKSPACE</span><span className="workspace-name">aXet / Demo</span></div>
      </header>

      {activeView === 'memory' ? <MemoryPage /> : (
      <><section className="intro-row" id="main">
        <div>
          <p className="eyebrow">ACESSIBILIDADE EM TEMPO REAL <span></span> PROTÓTIPO</p>
          <h1>Uma conversa que <em>inclui.</em></h1>
        </div>
        <p className="intro-copy">Sinais viram voz, com contexto e governança desde o primeiro gesto.</p>
      </section>

      <div className="workspace-grid">
        <section className="studio-column" aria-label="Estúdio de tradução">
          <div className={`camera-stage ${cameraState === 'error' ? 'camera-stage-error' : ''}`}>
            <video ref={videoRef} className="camera-video" autoPlay muted playsInline aria-label="Pré-visualização espelhada da câmera" />
            <canvas ref={canvasRef} className="landmark-canvas" aria-hidden="true" />
            <div className="stage-topline">
              <span className={`status-pill ${cameraState === 'error' ? 'status-error' : ''}`}>
                <span className="status-dot" />
                {cameraState === 'starting' ? 'Conectando câmera' : cameraState === 'error' ? 'Câmera indisponível' : cameraState === 'paused' ? 'Câmera pausada' : 'Talka Ativo · MediaPipe GestureRecognizer'}
              </span>
              <span className="privacy-indicator"><ShieldCheck size={14} /> Privado por padrão</span>
            </div>

            {cameraState === 'starting' && <div className="stage-message"><span className="loader-ring" /><strong>Preparando seu espaço</strong><span>Solicitando câmera e carregando o rastreador de mãos</span></div>}
            {cameraState === 'error' && <div className="stage-message error-message"><span className="error-icon"><Camera size={23} /></span><strong>Não conseguimos acessar a câmera</strong><span>{cameraError}</span><button className="retry-button" onClick={() => setRetryCamera((value) => value + 1)}><RotateCcw size={15} /> Tentar novamente</button></div>}
            {cameraState === 'paused' && <div className="paused-indicator"><Pause size={15} /> Captura pausada</div>}

            <div className="tracking-readout" aria-live="polite" aria-atomic="true">
              <span className="tracking-label"><Activity size={14} /> {candidateLabel}</span>
              <div className="progress-track" role="progressbar" aria-label="Estabilidade do sinal" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}><span style={{ width: `${progress * 100}%` }} /></div>
              <span className="progress-caption">{progress > 0 ? `${Math.round(progress * 100)}%` : '1s para reconhecer'}</span>
            </div>

            <div className="caption-panel" aria-live="polite" aria-atomic="true">
              <div className="caption-kicker"><span>LEGENDA AO VIVO</span>{latest && <span className="confidence"><Check size={13} /> {Math.round(latest.confidence * 100)}% confiança</span>}</div>
              <p>{latest?.text ?? 'Seu próximo sinal aparece aqui.'}</p>
              {isTranslating && <span className="caption-processing"><span /> Contextualizando sinal</span>}
            </div>
          </div>

          <div className="stage-footer">
            <div className="stage-controls" aria-label="Controles da câmera e áudio">
              <button className="control-button primary-control" onClick={toggleCamera} disabled={cameraState === 'starting' || cameraState === 'error'} aria-label={cameraState === 'paused' ? 'Retomar câmera' : 'Pausar câmera'} title={cameraState === 'paused' ? 'Retomar câmera' : 'Pausar câmera'}>
                {cameraState === 'paused' ? <Play size={17} /> : <Pause size={17} />}<span>{cameraState === 'paused' ? 'Retomar câmera' : 'Pausar câmera'}</span>
              </button>
              <button className={`control-button ${voiceEnabled ? '' : 'control-muted'}`} onClick={() => setVoiceEnabled((enabled) => !enabled)} aria-pressed={voiceEnabled} aria-label={voiceEnabled ? 'Desativar voz' : 'Ativar voz'} title={voiceEnabled ? 'Desativar voz' : 'Ativar voz'}>
                {voiceEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}<span>Voz {voiceEnabled ? 'on' : 'off'}</span>
              </button>
              <button className="control-button icon-control" onClick={() => latest && speak(latest.text)} disabled={!latest} aria-label="Repetir última fala" title="Repetir última fala"><RotateCcw size={17} /></button>
            </div>
            <button className="clear-button" onClick={clearSession} disabled={transcript.length === 0}><X size={15} /> Limpar sessão</button>
          </div>
          <div className="engine-line"><span className="engine-indicator" /> {detectorReady ? 'Rastreamento local ativo' : 'Carregando modelo de visão'} <span className="engine-divider">·</span> vídeo não armazenado</div>
        </section>

        <aside className="governance-panel" aria-label="Governança aXet e contexto RAG">
          <div className="panel-heading">
            <div><p className="eyebrow">NTT DATA <span></span> AXET</p><h2>Governance <span>&</span> context</h2></div>
            <span className="panel-mark"><ShieldCheck size={19} /></span>
          </div>

          <section className="observability" aria-labelledby="observability-heading">
            <div className="section-heading"><h3 id="observability-heading">Observabilidade</h3><span className="live-tag"><span /> LIVE</span></div>
            <div className="metrics-row">
              <div className="metric"><span className="metric-label"><Clock3 size={13} /> LATÊNCIA</span><strong>{latest ? `${latest.latencyMs} <small>ms</small>` : '—'}</strong></div>
              <div className="metric"><span className="metric-label"><Sparkles size={13} /> MOTOR</span><strong className="engine-value">{latest?.mode === 'ntt-ai' ? 'NTT AI' : 'Local RAG'}</strong></div>
            </div>
            <div className="privacy-note"><ShieldCheck size={17} /><p><strong>LGPD/GDPR Safe</strong><span>Apenas vetores de landmarks processados. Zero vídeo armazenado.</span></p></div>
          </section>

          <section className="rag-section" aria-labelledby="rag-heading">
            <div className="section-heading"><h3 id="rag-heading">Contexto recuperado</h3><span className="rag-badge">RAG</span></div>
            <div className="rag-card" aria-live="polite" aria-atomic="true">
              <div className="rag-card-top"><span className="rag-symbol"><Sparkles size={15} /></span><span>{latest ? latest.context.term : 'Glossário aXet'}</span></div>
              <p>{latest ? latest.context.context : 'O contexto corporativo relevante aparecerá aqui junto com cada tradução.'}</p>
              <span className="rag-source">{latest ? `RECUPERADO · ${latest.source === 'camera' ? 'SINAL AO VIVO' : 'SIMULAÇÃO'}` : 'BASE LOCAL · 5 TERMOS'}</span>
            </div>
          </section>

          <section className="transcript-section" aria-labelledby="transcript-heading">
            <div className="section-heading"><h3 id="transcript-heading">Conversa</h3><span className="transcript-count">{transcript.length.toString().padStart(2, '0')}</span></div>
            {transcript.length === 0 ? (
              <div className="empty-transcript"><span><AudioLines size={19} /></span><p>As traduções da sessão<br />vão aparecer aqui.</p></div>
            ) : (
              <ol className="transcript-list" aria-live="polite" aria-relevant="additions">
                {transcript.map((entry) => <li key={entry.id} className="transcript-entry"><time>{clock(entry.createdAt)}</time><div><p>{entry.text}</p><span>{entry.sign.label} <span>·</span> {Math.round(entry.confidence * 100)}%</span></div></li>)}
              </ol>
            )}
          </section>

          <section className="simulation-section" aria-labelledby="simulation-heading">
            <div className="section-heading"><h3 id="simulation-heading">Simulação rápida</h3><span className="simulation-caption">TESTAR FLUXO</span></div>
            <div className="simulation-buttons">
              <button onClick={() => simulate('hello')} aria-label="Simular mão aberta, Olá"><Hand size={17} /><span>Olá</span></button>
              <button onClick={() => simulate('yes')} aria-label="Simular polegar para cima, Sim"><ThumbsUp size={17} /><span>Sim</span></button>
              <button onClick={() => simulate('help')} aria-label="Simular mão fechada, Preciso de ajuda"><CircleHelp size={17} /><span>Ajuda</span></button>
              <button onClick={() => simulate('v-sign')} aria-label="Simular sinal de V, NTT DATA"><Sparkles size={17} /><span>NTT DATA</span></button>
            </div>
          </section>
        </aside>
      </div></>) }
      {memoryToast && activeView === 'live' && <div className="live-memory-toast" role="status" aria-live="polite"><Zap size={15} /><span>{memoryToast}</span><button onClick={() => setMemoryToast('')} aria-label="Fechar aviso"><X size={14} /></button></div>}
      <footer className="page-footer"><span>talka<span>.</span> <span className="footer-tagline">Sign your way. Talka listens.</span></span><span><ShieldCheck size={13} /> Acessibilidade com responsabilidade</span></footer>
    </main>
  );
}

export default App;