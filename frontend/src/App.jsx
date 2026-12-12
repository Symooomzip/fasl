import { useEffect, useRef, useState } from "react";
import { analyzeDocument, healthCheck, sendChatMessage } from "./api";

const SECTIONS = {
  CHAT: "consultation",
  DOCUMENT: "documents",
  ABOUT: "about"
};

const SUGGESTIONS = [
  { text: "Divorce pour discorde (Chiqaq)", lang: "fr" },
  { text: "Droits du locataire commercial", lang: "fr" },
  { text: "شروط حضانة الأطفال بعد الطلاق", lang: "ar" },
  { text: "حقوق الأجير عند الفصل", lang: "ar" },
  { text: "Créer une SARL au Maroc", lang: "fr" }
];

const API_STATES = {
  unknown: { label: "Inconnue", color: "#6e6a62", pulse: false },
  checking: { label: "Vérification…", color: "#d9a441", pulse: false },
  ok: { label: "Opérationnelle", color: "#6fae86", pulse: true },
  offline: { label: "Hors ligne", color: "#c76b5a", pulse: false }
};

const isArabic = (text) => /[؀-ۿ]/.test(text);

// The legal engine answers in light markdown: **bold**, * bullets, ### headings.
function renderInline(text, keyPrefix) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) => {
    const key = `${keyPrefix}-${index}`;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={key}>{part.slice(2, -2)}</strong>;
    }
    return <span key={key}>{part}</span>;
  });
}

function Markdown({ text }) {
  const blocks = [];
  let bullets = [];

  const flushBullets = () => {
    if (bullets.length === 0) {
      return;
    }
    blocks.push(
      <ul className="mla-md-list" key={`ul-${blocks.length}`}>
        {bullets.map((item, index) => (
          <li key={index}>{renderInline(item, `li-${blocks.length}-${index}`)}</li>
        ))}
      </ul>
    );
    bullets = [];
  };

  String(text)
    .split("\n")
    .forEach((rawLine, lineIndex) => {
      const line = rawLine.trim();

      if (!line) {
        flushBullets();
        return;
      }

      const bullet = line.match(/^[*-]\s+(.*)$/);
      if (bullet) {
        bullets.push(bullet[1]);
        return;
      }

      flushBullets();

      const heading = line.match(/^#{1,4}\s+(.*)$/);
      if (heading) {
        blocks.push(
          <h4 className="mla-md-h" key={`h-${lineIndex}`}>
            {renderInline(heading[1], `h-${lineIndex}`)}
          </h4>
        );
        return;
      }

      // A standalone bold line reads as a section heading in these answers.
      if (/^\*\*[^*]+\*\*$/.test(line)) {
        blocks.push(
          <h4 className="mla-md-h" key={`h-${lineIndex}`}>
            {line.slice(2, -2)}
          </h4>
        );
        return;
      }

      blocks.push(
        <p key={`p-${lineIndex}`}>{renderInline(line, `p-${lineIndex}`)}</p>
      );
    });

  flushBullets();
  return <>{blocks}</>;
}

function ScalesIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="3.4" r="1" />
      <path d="M12 4.4V19.4M5 7h14M8.6 19.4h6.8" />
      <path d="M5 7l-1.95 3.7M5 7l1.95 3.7M3.05 10.7c0 1.75 1.3 2.65 1.95 2.65s1.95-.9 1.95-2.65" />
      <path d="M19 7l-1.95 3.7M19 7l1.95 3.7M17.05 10.7c0 1.75 1.3 2.65 1.95 2.65s1.95-.9 1.95-2.65" />
    </svg>
  );
}

function Citations({ sources, rtl }) {
  if (!sources || sources.length === 0) {
    return null;
  }

  // Raw retrieval scores sit on an arbitrary scale, so show each hit relative
  // to the best one rather than as an absolute confidence.
  const top = Math.max(...sources.map((cite) => cite.relevance || 0), 0);

  return (
    <div className="mla-sources">
      <div className="mla-sources-title">
        {rtl ? "المصادر المعتمدة" : "Sources citées"}
        <span style={{ color: "#3f3d38" }}>·</span>
        <span className="mla-sources-count">
          {rtl ? `${sources.length} مراجع` : `${sources.length} référence${sources.length > 1 ? "s" : ""}`}
        </span>
      </div>
      <div className="mla-sources-grid">
        {sources.map((cite, index) => {
          const pct = top > 0 ? Math.round(((cite.relevance || 0) / top) * 100) : 0;
          return (
            <div className="mla-cite" key={`${cite.source}-${index}`} dir={rtl ? "rtl" : "ltr"}>
              {cite.article && <div className="mla-cite-art">{cite.article}</div>}
              {cite.article && <div className="mla-cite-sep" />}
              <div className="mla-cite-body">
                <div className="mla-cite-src" title={cite.source}>{cite.source}</div>
              </div>
              <div className="mla-cite-meter">
                <div className="mla-cite-pct">{pct}%</div>
                <div className="mla-cite-track">
                  <div className="mla-cite-fill" style={{ width: `${pct}%` }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function App() {
  const [section, setSection] = useState(SECTIONS.CHAT);
  const [apiState, setApiState] = useState("unknown");
  const [sessionId] = useState(() => `session_${Date.now()}`);

  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [thinking, setThinking] = useState(false);
  const [chatError, setChatError] = useState("");

  const [documentFile, setDocumentFile] = useState(null);
  const [dropActive, setDropActive] = useState(false);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState("");
  const [analysisResult, setAnalysisResult] = useState(null);

  const textareaRef = useRef(null);
  const scrollRef = useRef(null);

  useEffect(() => {
    onHealthCheck();
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, thinking]);

  async function onHealthCheck() {
    setApiState("checking");
    try {
      const payload = await healthCheck();
      setApiState(payload.status === "ok" ? "ok" : "offline");
    } catch {
      setApiState("offline");
    }
  }

  async function onSubmit() {
    const trimmed = draft.trim();
    if (!trimmed || thinking) {
      return;
    }

    setChatError("");
    setMessages((prev) => [...prev, { role: "user", content: trimmed }]);
    setDraft("");
    setThinking(true);

    try {
      const payload = await sendChatMessage(trimmed, sessionId);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: payload.answer || "Aucune réponse retournée.",
          sources: payload.sources || []
        }
      ]);
    } catch (error) {
      setChatError(error.message);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "La requête a échoué. Veuillez réessayer.", muted: true }
      ]);
    } finally {
      setThinking(false);
    }
  }

  function onKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      onSubmit();
    }
  }

  function useChip(text) {
    setDraft(text);
    const el = textareaRef.current;
    if (el) {
      el.focus();
    }
  }

  function onClear() {
    setMessages([]);
    setChatError("");
    setDraft("");
  }

  async function runAnalysis(file) {
    if (!file) {
      return;
    }

    setDocumentFile(file);
    setAnalysisLoading(true);
    setAnalysisError("");
    setAnalysisResult(null);

    try {
      const payload = await analyzeDocument(file, sessionId);
      setAnalysisResult(payload);
    } catch (error) {
      setAnalysisError(error.message);
    } finally {
      setAnalysisLoading(false);
    }
  }

  function onDrop(event) {
    event.preventDefault();
    setDropActive(false);
    runAnalysis(event.dataTransfer.files?.[0]);
  }

  const status = API_STATES[apiState] || API_STATES.unknown;

  return (
    <div className="mla-shell">
      <aside className="mla-sidebar">
        <div className="mla-sidebar-inner">
          <div className="mla-brand">
            <div className="mla-brand-badge">
              <ScalesIcon />
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="mla-brand-name">
                Moroccan<br />Legal Assistant
              </div>
            </div>
          </div>
          <div className="mla-brand-tag">
            Conseil fondé sur le droit marocain<br />
            <span className="mla-ar" dir="rtl">مستشار قانوني ذكي</span>
          </div>

          <nav className="mla-nav">
            <button
              type="button"
              className={`mla-nav-item ${section === SECTIONS.CHAT ? "active" : ""}`}
              onClick={() => setSection(SECTIONS.CHAT)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 5.5h14a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-8l-4 3v-3H5a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1z" />
                <path d="M8 9.5h8M8 12.3h5" />
              </svg>
              <span>Consultation</span>
            </button>
            <button
              type="button"
              className={`mla-nav-item ${section === SECTIONS.DOCUMENT ? "active" : ""}`}
              onClick={() => setSection(SECTIONS.DOCUMENT)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M7 3.5h6l4 4V20a.5.5 0 0 1-.5.5h-9A.5.5 0 0 1 7 20V4a.5.5 0 0 1 .5-.5z" />
                <path d="M13 3.5V8h4M9.5 12.5h5M9.5 15.3h5" />
              </svg>
              <span>Document Review</span>
            </button>
            <button
              type="button"
              className={`mla-nav-item ${section === SECTIONS.ABOUT ? "active" : ""}`}
              onClick={() => setSection(SECTIONS.ABOUT)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="8.4" />
                <path d="M12 11.2v4.4M12 8.3h.01" />
              </svg>
              <span>About</span>
            </button>
          </nav>

          <div className="mla-api">
            <div className="mla-api-inner">
              <div className="mla-api-row">
                <span
                  className={`mla-api-dot ${status.pulse ? "pulse" : ""}`}
                  style={{ background: status.color }}
                />
                <div style={{ minWidth: 0 }}>
                  <div className="mla-api-label">État de l&apos;API</div>
                  <div className="mla-api-value">{status.label}</div>
                </div>
              </div>
              <button
                type="button"
                className="mla-api-btn"
                onClick={onHealthCheck}
                disabled={apiState === "checking"}
              >
                {apiState === "checking" ? "Vérification…" : "Vérifier l'API"}
              </button>
            </div>
          </div>
        </div>
      </aside>

      <main className="mla-main">
        {section === SECTIONS.CHAT && (
          <section className="mla-chat">
            <header className={`mla-head mla-gut ${messages.length > 0 ? "compact" : ""}`}>
              <div className="mla-col">
                <div className="mla-eyebrow">Consultation</div>
                <h1 className="mla-h1">Posez votre question juridique</h1>
                <div className="mla-head-collapse">
                  <p className="mla-lede">
                    Des réponses fondées sur les textes de loi marocains — Constitution, Moudawana,
                    Code des obligations et des contrats — avec leurs sources citées et vérifiables.
                  </p>
                </div>
              </div>
            </header>

            <div className="mla-chat-scroll mla-gut" ref={scrollRef}>
              <div className="mla-stream">
                {messages.length === 0 && !thinking && (
                  <div className="mla-empty">
                    <div className="mla-empty-badge">
                      <ScalesIcon />
                    </div>
                    <div className="mla-empty-eyebrow">Assistant juridique</div>
                    <h2>Comment puis-je vous assister&nbsp;?</h2>
                    <p>
                      Posez votre question en français ou en arabe. Chaque réponse s&apos;appuie sur
                      les textes de loi marocains, avec ses sources citées et vérifiables.
                    </p>
                  </div>
                )}

                {messages.map((message, index) => {
                  const rtl = isArabic(message.content);
                  const dir = rtl ? "rtl" : "ltr";

                  if (message.role === "user") {
                    return (
                      <div className="mla-row user" key={index}>
                        <div className="mla-bubble-user" dir={dir}>
                          <div className="mla-role">{rtl ? "أنت" : "Vous"}</div>
                          {message.content}
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div className="mla-row assistant" key={index}>
                      <div className="mla-bubble-bot" dir={dir}>
                        <div className="mla-bot-head">
                          <ScalesIcon />
                          <span>{rtl ? "المستشار" : "Assistant"}</span>
                        </div>
                        <div className={`mla-prose ${message.muted ? "muted" : ""}`}>
                          {message.muted ? message.content : <Markdown text={message.content} />}
                        </div>
                        <Citations sources={message.sources} rtl={rtl} />
                      </div>
                    </div>
                  );
                })}

                {thinking && (
                  <div className="mla-thinking">
                    <div className="mla-thinking-box">
                      <div className="mla-dots">
                        <span />
                        <span />
                        <span />
                      </div>
                      <span className="mla-thinking-label">Recherche dans le corpus juridique…</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="mla-composer mla-gut">
              <div className="mla-col">
                <div className="mla-chips">
                  <span className="mla-chips-label">Suggestions</span>
                  {SUGGESTIONS.map((chip) => (
                    <button
                      key={chip.text}
                      type="button"
                      className="mla-chip"
                      dir={chip.lang === "ar" ? "rtl" : "ltr"}
                      onClick={() => useChip(chip.text)}
                    >
                      {chip.text}
                    </button>
                  ))}
                </div>

                <div className="mla-input-wrap">
                  <textarea
                    ref={textareaRef}
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={onKeyDown}
                    dir="auto"
                    rows={2}
                    placeholder="Décrivez votre situation ou posez votre question juridique…"
                  />
                  <div className="mla-input-bar">
                    <span className="mla-hint mla-hide-narrow">
                      Entrée pour envoyer · Maj + Entrée pour un saut de ligne
                    </span>
                    <div className="mla-input-actions">
                      <button type="button" className="mla-btn-clear" onClick={onClear}>
                        Effacer
                      </button>
                      <button
                        type="button"
                        className="mla-btn-send"
                        onClick={onSubmit}
                        disabled={thinking || !draft.trim()}
                      >
                        {thinking ? "Envoi…" : "Envoyer"}
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M5 12h13M12.5 6.5 19 12l-6.5 5.5" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>

                {chatError && <div className="mla-error">{chatError}</div>}
                <div className="mla-legal">
                  Informations juridiques générales — ne constitue pas un avis juridique.
                </div>
              </div>
            </div>
          </section>
        )}

        {section === SECTIONS.DOCUMENT && (
          <section className="mla-view mla-gut">
            <div className="mla-doc-col">
              <div className="mla-eyebrow">Analyse de documents</div>
              <h1 className="mla-h1">Révision de documents</h1>
              <p className="mla-lede">
                Déposez un contrat ou un acte juridique. L&apos;assistant en extrait la structure,
                les métadonnées et les références légales applicables.
              </p>

              <label
                className={`mla-drop ${dropActive ? "active" : ""}`}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDropActive(true);
                }}
                onDragLeave={(event) => {
                  event.preventDefault();
                  setDropActive(false);
                }}
                onDrop={onDrop}
              >
                <input
                  type="file"
                  accept=".pdf"
                  style={{ display: "none" }}
                  onChange={(event) => runAnalysis(event.target.files?.[0])}
                />
                <div className="mla-drop-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M13 3.5H7.5A1.5 1.5 0 0 0 6 5v14a1.5 1.5 0 0 0 1.5 1.5h9A1.5 1.5 0 0 0 18 19V8.5z" />
                    <path d="M13 3.5V8.5H18M12 17.6v-6.2M9.6 13.8 12 11.2l2.4 2.6" />
                  </svg>
                </div>
                <div className="mla-drop-title">
                  {analysisLoading
                    ? "Analyse en cours…"
                    : documentFile
                      ? documentFile.name
                      : "Glissez un document ici"}
                </div>
                <div className="mla-drop-hint">ou cliquez pour parcourir · PDF uniquement</div>
              </label>

              {analysisError && <div className="mla-error">{analysisError}</div>}

              {analysisResult && (
                <div style={{ marginTop: 36 }}>
                  <div className="mla-section-label">Dernière analyse</div>
                  <div className="mla-doc-card">
                    <div className="mla-doc-head">
                      <div className="mla-doc-thumb">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M7 3.5h6l4 4V20a.5.5 0 0 1-.5.5h-9A.5.5 0 0 1 7 20V4a.5.5 0 0 1 .5-.5z" />
                          <path d="M13 3.5V8h4" />
                        </svg>
                      </div>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div className="mla-doc-name">{analysisResult.filename}</div>
                        <div className="mla-doc-meta">
                          <span>{analysisResult.metadata?.total_pages || "—"} pages</span>
                          <span className="sep">·</span>
                          <span>
                            {analysisResult.metadata?.language || "—"}{" "}
                            <span style={{ color: "#6e6a62" }}>(détecté)</span>
                          </span>
                          {analysisResult.metadata?.articles_found?.length > 0 && (
                            <>
                              <span className="sep">·</span>
                              <span>{analysisResult.metadata.articles_found.length} articles</span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="mla-badge-ok">Analysé</div>
                    </div>

                    <div className="mla-doc-body">
                      <div className="mla-sub-label">Résumé structuré</div>
                      <p className="mla-summary">
                        {analysisResult.summary || "Aucun résumé retourné."}
                      </p>
                    </div>

                    {analysisResult.related_laws?.length > 0 && (
                      <div className="mla-doc-foot">
                        <div className="mla-sub-label">Références légales détectées</div>
                        <div className="mla-laws">
                          {analysisResult.related_laws.map((law, index) => (
                            <div className="mla-law" key={index}>
                              {typeof law === "string" ? law : law.source || JSON.stringify(law)}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {section === SECTIONS.ABOUT && (
          <section className="mla-view mla-gut">
            <div className="mla-about-col">
              <div className="mla-eyebrow">À propos</div>
              <h1 className="mla-h1">Un cabinet juridique, augmenté.</h1>

              <div className="mla-about-body">
                <p>
                  Moroccan Legal Assistant met à disposition un raisonnement juridique fondé
                  exclusivement sur les textes de loi marocains. Chaque réponse est produite à partir
                  d&apos;un corpus vérifié — Constitution de 2011, Moudawana, Code des obligations et
                  des contrats, Code du travail, Code pénal — et systématiquement accompagnée de ses
                  sources.
                </p>
                <p>
                  Pensé comme un cabinet augmenté plutôt qu&apos;un simple agent conversationnel,
                  l&apos;outil privilégie la précision, la traçabilité et la retenue. Il répond
                  indifféremment en français et en{" "}
                  <span className="mla-ar" dir="rtl">العربية</span>.
                </p>
              </div>

              <div style={{ marginTop: 34 }}>
                <div className="mla-section-label">Capacités</div>
                <div className="mla-caps">
                  <div className="mla-cap">
                    <div>
                      <div className="mla-cap-title">Réponses sourcées</div>
                      <div className="mla-cap-desc">
                        Chaque affirmation renvoie à l&apos;article de loi correspondant.
                      </div>
                    </div>
                  </div>
                  <div className="mla-cap">
                    <div>
                      <div className="mla-cap-title">
                        Bilingue français / <span className="mla-ar" dir="rtl">العربية</span>
                      </div>
                      <div className="mla-cap-desc">
                        Prise en charge complète de l&apos;écriture de droite à gauche.
                      </div>
                    </div>
                  </div>
                  <div className="mla-cap">
                    <div>
                      <div className="mla-cap-title">Corpus à jour</div>
                      <div className="mla-cap-desc">
                        Textes législatifs et réglementaires marocains consolidés.
                      </div>
                    </div>
                  </div>
                  <div className="mla-cap">
                    <div>
                      <div className="mla-cap-title">Analyse documentaire</div>
                      <div className="mla-cap-desc">
                        Extraction structurée de contrats et actes au format PDF.
                      </div>
                    </div>
                  </div>
                  <div className="mla-cap">
                    <div>
                      <div className="mla-cap-title">Recherche augmentée (RAG)</div>
                      <div className="mla-cap-desc">
                        Réponses ancrées dans les textes, sans invention.
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mla-callout">
                <div className="mla-callout-head">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="8.4" />
                    <path d="M12 7.6v5.2M12 16.2h.01" />
                  </svg>
                  <span>Avertissement</span>
                </div>
                <p>
                  Cet assistant fournit des informations juridiques générales à titre indicatif. Il ne
                  constitue pas une consultation juridique et ne remplace pas l&apos;avis d&apos;un
                  avocat inscrit au barreau. Pour toute décision engageant vos droits, consultez un
                  professionnel du droit.
                </p>
              </div>

              <div className="mla-about-foot">
                <span>Mohammed Fakir · Lubabah Hamouch</span>
                <span style={{ marginLeft: "auto" }}>
                  Corpus juridique marocain · FR / <span className="mla-ar" dir="rtl">العربية</span>
                </span>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
