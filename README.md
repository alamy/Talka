# Talka

*"Sign your way. Talka listens."*

Talka is an inclusive, real-time multimodal communication prototype built for the **NTT DATA Global AI Hackathon FY26**. It turns recognized hand gestures into accessible text and voice, using browser-based computer vision and governed RAG architecture.

[![NTT DATA Global AI Hackathon FY26](https://img.shields.io/badge/NTT_DATA-Global_AI_Hackathon_FY26-0B1F33)](https://www.nttdata.com)
[![Track A1](https://img.shields.io/badge/Track_A1-Client_Zero_to_Client_Value-5A9E6F)](#strategic-alignment-client-zero-to-client-value)
[![Powered by aXet](https://img.shields.io/badge/Powered_by-aXet-6C63A8)](#the-role-of-axet)
[![React + Vite + TypeScript](https://img.shields.io/badge/React-Vite_TypeScript-3178C6)](#technology-stack)
[![MediaPipe Computer Vision](https://img.shields.io/badge/MediaPipe-Computer_Vision-34A853)](#architecture-and-optimization)
[![RAG & NoSQL Semantic Cache](https://img.shields.io/badge/RAG-NoSQL_Semantic_Cache-FF6F61)](#rag-vector-cache-and-finops)

## Human Purpose and Vision

Talka was created for the NTT DATA Global AI Hackathon to address a direct human need: bringing people closer by reducing communication barriers between spoken language and Brazilian Sign Language (Libras). The ambition is simple: connect people, shorten distances, and let teams communicate freely without making anyone change how they naturally express themselves.

Talka can support moments throughout an organization and across the customer lifecycle:

- Squad meetings, when distributed teams need immediate and accessible participation.
- Feedback 1:1 sessions, helping managers and employees exchange ideas with clarity and trust.
- Human Resources interviews and onboarding, creating a more inclusive first experience.
- Customer service and support for deaf people, where an employee can turn on Talka and respond with accessible text and voice.
- In-person collaboration, training, workshops and executive demonstrations.

The prototype is designed as a Libras-first foundation that can expand to other sign languages, including Portuguese Sign Language (LGP), Spanish Sign Language (LSE) and American Sign Language (ASL).

## Strategic Alignment: Client Zero to Client Value

### Client Zero: Inclusion Inside NTT DATA

Talka acts as a practical Client Zero initiative for NTT DATA teams. The company can validate the experience in its own meetings, internal communities, HR processes and delivery squads before exporting the solution. Teams learn which expressions matter, test real accessibility workflows and improve the governed interaction model in an environment that represents the future of work.

Within an organization, Talka helps a squad, interviewer or facilitator start a conversation without waiting for an intermediary device or complex setup. The webcam becomes an immediate communication channel, while the aXet layer provides traceability, policy controls and operational observability.

### Client Value: Accessible Multimodal Transformation

The internally validated experience can become an **NTT DATA Accessible Multimodal Transformation Service** for regulated and high-contact sectors:

- **Banking:** accessible onboarding, support conversations and branch service.
- **Healthcare:** communication support for patients, families and clinical teams.
- **Retail:** inclusive customer service and more accessible sales journeys.
- **Public sector:** government service desks and essential citizen communications.

A customer can adopt Talka as an integration foundation and extend it with private terminology, certified sign-language datasets, human verification and regional accessibility policies. The prototype demonstrates the reusable interaction pattern: camera to gesture intelligence, context retrieval, accessible captioning and voice synthesis.

### The Role of aXet

**aXet is the governed orchestration and observability layer, not the customer-facing product.** It provides the operational design for safe reuse:

- Controlled retrieval and semantic context enrichment.
- Auditable indexation and source attribution.
- Observability for latency, cache reuse and token cost.
- LGPD/GDPR-oriented governance.
- Reusable orchestration patterns that support international deployment.

Talka is designed to process landmarks in the browser and never stores the webcam recording. The application sends only derived landmark vectors and recent interaction context when an external AI endpoint is explicitly configured. In this prototype, no video biometric content is persisted.

## Architecture and Optimization

### End-to-End Flow

```mermaid
graph LR
    A[Webcam] --> B[MediaPipe Hand/Gesture Landmarks]
    B --> C{Semantic Routing}
    C -->|Known expression| D[NoSQL Vector Cache Fast-Path]
    C -->|New or low-confidence expression| E[NTT AI + RAG]
    E --> F[Validated Response + NoSQL Indexation]
    F --> D
    D --> G[Closed Caption]
    F --> G
    G --> H[Web Speech API Voice]
```

### RAG, Vector Cache and FinOps

The **Memória RAG & Indexação NoSQL** view provides an executive demonstration of continuous learning and semantic caching. Each validated interaction is represented as a JSON document with a gesture signature, expression, language tag, source, reuse count, token metrics and latency. A vector database such as Azure Cosmos DB or MongoDB Atlas Vector Search can serve this pattern through aXet governance.

The first interaction may use the LLM, multimodal reasoning and RAG to produce and validate the response. That response is then indexed as a reusable expression. Recurring gestures route to the vector cache and return the response through a **Fast-Path** instead of repeating a full inference.

A cache hit is designed to:

- Reduce token consumption by more than 90%.
- Lower typical Fast-Path latency below 30 ms.
- Reuse learned corporate expressions and validated terminology.
- Expose the economic impact of cache reuse to FinOps and architecture stakeholders.

The in-browser demo uses a mock NoSQL/vector store and transparent metrics. Every camera gesture or simulation updates reuse counters and can add a newly learned expression. The four primary mappings are `Open_Palm`, `Thumb_Up`, `Closed_Fist` and `Victory`; the prototype also recognizes `ILoveYou` as a partnership signal.

## Technology Stack

- **Frontend:** React, Vite and strict TypeScript.
- **Computer Vision:** `@mediapipe/tasks-vision` with `GestureRecognizer` in `VIDEO` mode and support for up to two hands.
- **Runtime:** WebAssembly loaded through the official MediaPipe CDN.
- **Accessibility:** Keyboard navigation, visible focus states, live regions and high-contrast closed captions.
- **Voice:** Browser-native `window.speechSynthesis` with Portuguese (`pt-BR`) output.
- **Context retrieval:** Local RAG glossary with optional NTT AI endpoint integration.
- **Memory:** Shared in-memory mock vector store representing Cosmos DB/MongoDB-style JSON documents.
- **Governance:** aXet observability, privacy indicators and LGPD/GDPR-oriented payload boundaries.

## Implemented Prototype Features

- Automatic webcam permission and startup.
- Live mirrored video with a canvas overlay.
- 21 3D landmarks and connections for up to two hands rendered with MediaPipe `DrawingUtils`.
- Recognition of `Open_Palm`, `Thumb_Up`, `Closed_Fist`, `Victory` and `ILoveYou`.
- One-second gesture stability buffer to prevent repeated firing.
- Real-time recognition progress and confidence indication.
- Modern closed captions in an accessible high-contrast stage.
- Text-to-speech controls for muting, repeating and clearing speech.
- Session transcript and current RAG context.
- Optional NTT AI enrichment that receives gesture metadata and landmark vectors.
- Automatic local RAG fallback if the endpoint or credentials are unavailable.
- Executive navigation between **Tradutor ao Vivo** and **Memória RAG & Indexação NoSQL**.
- KPIs for indexed expressions, token savings, latency and avoided FinOps cost.
- Search and status filters for vector index documents.
- JSON document drawer containing the embedding vector, metadata and aXet/LGPD policies.
- Live simulation controls for translating gestures and indexing new expressions.

## Getting Started

### Prerequisites

- Node.js 18 or newer.
- A webcam.
- A modern browser supporting WebRTC and Web Speech API.
- Internet access on the first launch to download MediaPipe runtime assets and the gesture model.

### Clone and Run

```bash
git clone <repository-url>
cd talka-app
npm install
npm run dev
```

Open the local Vite URL, normally `http://localhost:5173/`. Camera access is requested automatically. For local development, use `localhost` or HTTPS so that browser secure-context rules allow webcam access.

### Optional NTT AI Configuration

Copy the environment template:

```bash
cp .env.example .env.local
```

Configure:

```env
VITE_NTT_AI_ENDPOINT=https://your-governed-api.example/v1/translate
VITE_NTT_AI_API_KEY=your_frontend_or_proxy_credential
```

The integration is optional. When no endpoint/key is configured, Talka uses the local translation engine and RAG glossary transparently. When a request is configured, the payload includes the gesture ID, normalized landmark vectors and recent session context.

Vite exposes `VITE_*` variables inside the browser bundle. A production deployment must not place a private or unrestricted API key in this bundle. Use an authenticated backend or API gateway managed by aXet instead.

### Build for Production

```bash
npm run build
npm run preview
```

## Privacy and Governance

Talka follows privacy-by-design principles:

- The webcam video is processed by the browser and is not uploaded or stored by the prototype.
- No video frame is retained for model training.
- Derived landmarks can be used as vectors and are the only spatial data sent to an explicitly configured AI endpoint.
- The UI clearly identifies privacy status and processing mode.
- Accessibility remains independent of successful AI/API configuration.
- The implementation is ready for LGPD/GDPR-aligned policies, but a production customer deployment requires organizational review, consent rules, approved data retention, encrypted transport and audited access control.

## Prototype Scope

Talka demonstrates an inclusive interaction path and an architectural learning loop. The five gesture mappings are controlled demonstrations, not a complete Libras, LGP, LSE or ASL recognition system. Production-grade sign-language translation would require qualified linguistic datasets, continuous signs, facial expressions, regional grammar, human review and governed model certification.

## Project Structure

```text
src/
├── App.tsx
├── index.css
├── main.tsx
├── components/
│   └── MemoryPage.tsx
├── data/
│   ├── mockVectorStore.ts
│   └── ragGlossary.json
└── services/
    ├── handVision.ts
    ├── nttAiService.ts
    └── signRecognition.ts
```

## Resumo em Português

O Talka aproxima pessoas ao transformar gestos em texto e voz em tempo real. Criado para o Global AI Hackathon da NTT DATA, ele demonstra o caminho do **Client Zero to Client Value**: valida inclusão internamente na NTT DATA e prepara uma oferta reutilizável para bancos, saúde, varejo e setor público.

A arquitetura combina MediaPipe, RAG, cache vetorial NoSQL e governança aXet para reduzir consumo de tokens em mais de 90%, manter latência Fast-Path abaixo de 30 ms e preservar privacidade LGPD/GDPR. O produto mostra que comunicação acessível, observabilidade técnica e eficiência financeira podem avançar juntas.