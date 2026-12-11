import { Database, Search, ShieldCheck, X, Zap } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  simulateNewExpression,
  useVectorStore,
  type VectorDocument,
} from '../data/mockVectorStore';

type Filter = 'Todos' | 'Alta Recorrência (Cache Hit)' | 'Recém-Indexados';

export default function MemoryPage() {
  const documents = useVectorStore();
  const [filter, setFilter] = useState<Filter>('Todos');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<VectorDocument | null>(null);
  const [notice, setNotice] = useState('');

  const filtered = useMemo(() => documents.filter((document) => {
    const matchesSearch = document.expression.toLowerCase().includes(search.trim().toLowerCase());
    if (!matchesSearch) return false;
    if (filter === 'Alta Recorrência (Cache Hit)') return document.hitCount >= 10;
    if (filter === 'Recém-Indexados') return document.recentlyIndexed || document.source.startsWith('LLM');
    return true;
  }), [documents, filter, search]);

  const totalHits = documents.reduce((sum, document) => sum + document.hitCount, 0);
  const fastPathCount = documents.filter((document) => document.source === 'Cache Vetorial (Fast-Path)').length;
  const averageLatency = documents.length
    ? Math.round(documents.reduce((sum, document) => sum + document.latencyMs, 0) / documents.length)
    : 0;

  const handleSimulate = () => {
    const result = simulateNewExpression();
    setFilter('Todos');
    setNotice(result.hit
      ? 'Fast-Path Hit: 96% de economia de tokens via índice NoSQL'
      : 'Novo Aprendizado Indexado — documento gravado no banco vetorial');
  };

  return (
    <section className="memory-page" aria-labelledby="memory-title">
      <div className="memory-title-row">
        <div>
          <p className="eyebrow">AIXET PLATFORM <span></span> VECTOR MEMORY</p>
          <h1 id="memory-title">Memória RAG <em>&amp; economia de tokens</em></h1>
        </div>
        <span className="memory-environment"><span /> Cosmos DB / Atlas Vector Search</span>
      </div>

      {notice && <div className="memory-toast" role="status"><Zap size={16} /><span>{notice}</span><button onClick={() => setNotice('')} aria-label="Fechar aviso"><X size={14} /></button></div>}

      <div className="kpi-grid">
        <article className="kpi-card"><span>EXPRESSÕES INDEXADAS</span><strong>1.284 <small>vetores ativos</small></strong><p>{documents.length} documentos nesta demonstração</p></article>
        <article className="kpi-card kpi-green"><span>ECONOMIA MÉDIA</span><strong>-94,2% <small>tokens/requisição</small></strong><p>Cache e busca por similaridade</p></article>
        <article className="kpi-card"><span>LATÊNCIA FAST-PATH</span><strong>{averageLatency > 45 ? 21 : averageLatency} <small>ms</small></strong><p>{fastPathCount} registros em caminho rápido</p></article>
        <article className="kpi-card"><span>CUSTO EVITADO</span><strong>~$318,40 <small>/mês por squad</small></strong><p>FinOps estimado pela recorrência</p></article>
      </div>

      <section className="vector-flow" aria-label="Fluxo de indexação vetorial">
        <div className="flow-path">
          <span className="flow-number">01</span>
          <div><strong>1ª Interação</strong><p>Landmarks <b>→</b> LLM Multimodal + RAG <b>→</b> Resposta + Gravação NoSQL</p></div>
          <span className="flow-cost">~1.450 tokens</span>
        </div>
        <div className="flow-divider" aria-hidden="true"><span /><i>ou</i><span /></div>
        <div className="flow-path recurring">
          <span className="flow-number">02</span>
          <div><strong>Recorrente</strong><p>Landmarks <b>→</b> Busca por Similaridade NoSQL <b>→</b> Resposta Instantânea</p></div>
          <span className="flow-cost">~45 tokens</span>
        </div>
      </section>

      <section className="index-table-section" aria-labelledby="index-table-title">
        <div className="table-toolbar">
          <div><p className="eyebrow">NO-SQL / VECTOR STORE</p><h2 id="index-table-title">Indexações &amp; aprendizados</h2></div>
          <button className="new-learning-button" onClick={handleSimulate}><Zap size={15} /> Simular Nova Expressão Aprendida</button>
        </div>

        <div className="table-controls">
          <div className="filter-group" aria-label="Filtrar indexações">
            {(['Todos', 'Alta Recorrência (Cache Hit)', 'Recém-Indexados'] as Filter[]).map((option) => (
              <button key={option} className={filter === option ? 'active' : ''} aria-pressed={filter === option} onClick={() => setFilter(option)}>{option}</button>
            ))}
          </div>
          <label className="table-search"><Search size={14} /><span className="sr-only">Buscar expressão</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar expressão" /></label>
        </div>

        <div className="table-wrap">
          <table>
            <thead><tr><th>ID / Vetor</th><th>Expressão Aprendida</th><th>Reutilizações</th><th>Tokens: Sem índice vs Com índice</th><th>Latência</th><th><span className="sr-only">Ações</span></th></tr></thead>
            <tbody>
              {filtered.map((document) => {
                const savings = Math.round((1 - document.tokensConsumed / document.tokensWithoutCache) * 100);
                return (
                  <tr key={document.id} className={document.recentlyIndexed ? 'recent-row' : ''}>
                    <td><button className="vector-id" onClick={() => setSelected(document)}>{document.id}<span>[{document.gestureSignature.slice(0, 3).map((value) => value.toFixed(2)).join(', ')}...]</span></button></td>
                    <td><strong>{document.expression}</strong><div className="tag-row"><span className="language-tag">LIBRAS</span><span className="compatibility">LGP · LSE · ASL pronto</span>{document.recentlyIndexed && <span className="new-tag">Novo Aprendizado Indexado</span>}</div></td>
                    <td><span className="hit-count">{document.hitCount}x</span></td>
                    <td><div className="token-cell"><span><b>{document.tokensWithoutCache.toLocaleString('pt-BR')}</b> → {document.tokensConsumed.toLocaleString('pt-BR')}</span><div className="token-bar"><i style={{ width: `${Math.max(5, 100 - savings)}%` }} /></div><small>{document.source.startsWith('Cache') ? 'Fast-Path Hit' : 'Primeira indexação'} · -{savings}%</small></div></td>
                    <td><span className={document.latencyMs < 100 ? 'latency-fast' : 'latency-first'}>{document.latencyMs} ms</span></td>
                    <td><button className="json-button" onClick={() => setSelected(document)}>Ver Documento JSON</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 && <div className="table-empty">Nenhuma indexação corresponde aos filtros atuais.</div>}
        </div>
        <div className="table-footer"><span><Database size={13} /> {documents.length} documentos ativos nesta sessão</span><span>{totalHits} reutilizações acumuladas</span></div>
      </section>

      {selected && <div className="drawer-backdrop" onMouseDown={() => setSelected(null)}>
        <aside className="json-drawer" role="dialog" aria-modal="true" aria-label="Documento JSON" onMouseDown={(event) => event.stopPropagation()}>
          <div className="drawer-header"><div><p className="eyebrow">AIXET GOVERNED STORE</p><h2>Documento NoSQL</h2></div><button onClick={() => setSelected(null)} aria-label="Fechar documento JSON"><X size={18} /></button></div>
          <div className="drawer-id"><span>{selected.id}</span><span className="compliant"><ShieldCheck size={13} /> LGPD compliant</span></div>
          <pre>{JSON.stringify({
            id: selected.id,
            embedding_vector: selected.gestureSignature,
            expression: selected.expression,
            languageTag: selected.languageTag,
            metadata: {
              source: selected.source,
              hitCount: selected.hitCount,
              tokensWithoutCache: selected.tokensWithoutCache,
              tokensConsumed: selected.tokensConsumed,
              latencyMs: selected.latencyMs,
              indexedAt: selected.indexedAt,
            },
            aXet_governance_policy: 'responsible_ai_indexed_action',
            lgpd_compliant: true,
          }, null, 2)}</pre>
          <div className="drawer-footer"><ShieldCheck size={16} /><p><strong>Privacidade preservada</strong><span>Somente vetores, metadados e política de governança são persistidos.</span></p></div>
        </aside>
      </div>}
    </section>
  );
}
