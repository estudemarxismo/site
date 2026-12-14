import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
} from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  FileText,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  HIGHLIGHT_COLORS,
  STUDY_DATA_CHANGED_EVENT,
  studyStorage,
  type ReadingProgressRecord,
  type StudyAnnotationRecord,
} from '../../lib/study-storage';
import {
  DEFAULT_READING_PREFS,
  applyReadingPrefsToDocument,
  readReadingPrefs,
} from '../../lib/reading-prefs';
import {
  applyThemeToDocument,
  readThemePreference,
  resolveSystemDefaultTheme,
} from '../../lib/theme';

function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 500);
}

export function LocalDataPanel() {
  const confirmTitleId = useId();
  const confirmDescId = useId();
  const fileInputId = useId();
  const confirmDialogRef = useRef<HTMLDialogElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [progress, setProgress] = useState<ReadingProgressRecord[]>([]);
  const [annotations, setAnnotations] = useState<StudyAnnotationRecord[]>([]);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(
    null,
  );

  const refresh = useCallback(async () => {
    const snapshot = await studyStorage.getSnapshot();
    setProgress(snapshot.progress);
    setAnnotations(snapshot.annotations);
  }, []);

  useEffect(() => {
    void refresh();
    const onChanged = () => {
      void refresh();
    };
    window.addEventListener(STUDY_DATA_CHANGED_EVENT, onChanged);
    return () => window.removeEventListener(STUDY_DATA_CHANGED_EVENT, onChanged);
  }, [refresh]);

  // Hook nativo do <dialog> de confirmação (Modern Web Guidance)
  useEffect(() => {
    const dialog = confirmDialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      const action = dialog.returnValue;
      dialog.returnValue = '';
      if (action === 'confirm-clear') {
        void (async () => {
          await studyStorage.clearAllLocalData();
          applyThemeToDocument(resolveSystemDefaultTheme());
          applyReadingPrefsToDocument(DEFAULT_READING_PREFS);
          await refresh();
          setFeedback({
            kind: 'success',
            text: 'Todos os dados locais (progresso, anotações e preferências) foram apagados deste navegador.',
          });
        })();
      }
    };

    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [refresh]);

  const handleExportJson = async () => {
    const json = await studyStorage.exportBackupJson();
    const dateStamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(
      `estudemarxismo-backup-${dateStamp}.json`,
      json,
      'application/json;charset=utf-8',
    );
    setFeedback({
      kind: 'success',
      text: 'Backup .json exportado com sucesso. Guarde-o para restaurar em outro dispositivo.',
    });
  };

  const handleExportMarkdown = async () => {
    const md = await studyStorage.exportNotesMarkdown();
    const dateStamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(
      `estudemarxismo-caderno-${dateStamp}.md`,
      md,
      'text/markdown;charset=utf-8',
    );
    setFeedback({
      kind: 'success',
      text: 'Caderno de estudos exportado em Markdown (.md).',
    });
  };

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setFeedback({
        kind: 'error',
        text: 'Arquivo muito grande (limite de 5 MB para backups locais).',
      });
      return;
    }

    try {
      const text = await file.text();
      const result = await studyStorage.importBackupJson(text, importMode);
      if (!result.ok) {
        setFeedback({ kind: 'error', text: result.error });
        return;
      }
      const restoredTheme = readThemePreference();
      if (restoredTheme) {
        applyThemeToDocument(restoredTheme);
      }
      applyReadingPrefsToDocument(readReadingPrefs());
      await refresh();
      setFeedback({
        kind: 'success',
        text: `Backup importado (${result.importedProgress} leituras e ${result.importedAnnotations} anotações).`,
      });
    } catch {
      setFeedback({
        kind: 'error',
        text: 'Não foi possível ler o arquivo selecionado.',
      });
    }
  };

  const handleOpenClearConfirm = () => {
    const dialog = confirmDialogRef.current;
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  };

  const handleToggleItemCompleted = async (item: ReadingProgressRecord) => {
    await studyStorage.setCompleted(
      {
        slug: item.slug,
        title: item.title,
        href: item.href,
        kind: item.kind,
        categoryTitle: item.categoryTitle,
      },
      !item.completed,
    );
    await refresh();
  };

  const handleDeleteAnnotation = async (id: string) => {
    await studyStorage.deleteAnnotation(id);
    await refresh();
    setFeedback({ kind: 'success', text: 'Anotação removida.' });
  };

  const completedCount = progress.filter((p) => p.completed).length;

  return (
    <div id="meu-progresso" data-testid="local-data-panel" className="scroll-mt-28 space-y-10">
      {/* Resumo estatístico */}
      <section aria-labelledby="titulo-resumo-local">
        <h2
          id="titulo-resumo-local"
          className="font-display text-2xl font-semibold text-[var(--color-ink)]"
        >
          Meu Progresso
        </h2>

        <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-4">
            <dt className="font-mono text-[11px] uppercase text-[var(--color-ink-muted)]">
              Leituras iniciadas
            </dt>
            <dd
              data-testid="kpi-started-count"
              className="mt-1 font-display text-3xl font-semibold tabular-nums text-[var(--color-ink)]"
            >
              {progress.length}
            </dd>
          </div>
          <div className="rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-4">
            <dt className="font-mono text-[11px] uppercase text-[var(--color-ink-muted)]">
              Leituras concluídas
            </dt>
            <dd
              data-testid="kpi-completed-count"
              className="mt-1 font-display text-3xl font-semibold tabular-nums text-[var(--color-success)]"
            >
              {completedCount}
            </dd>
          </div>
          <div className="rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-4">
            <dt className="font-mono text-[11px] uppercase text-[var(--color-ink-muted)]">
              Grifos e anotações
            </dt>
            <dd
              data-testid="kpi-annotations-count"
              className="mt-1 font-display text-3xl font-semibold tabular-nums text-[var(--color-ink)]"
            >
              {annotations.length}
            </dd>
          </div>
          <div className="rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-4">
            <dt className="font-mono text-[11px] uppercase text-[var(--color-ink-muted)]">
              Cookies de rastreamento
            </dt>
            <dd className="mt-1 font-display text-3xl font-semibold tabular-nums text-[var(--color-ink)]">
              0
            </dd>
          </div>
        </dl>
      </section>

      {/* Ações de Portabilidade (Exportar .json / .md, Importar .json, Limpar tudo) */}
      <section
        aria-labelledby="titulo-backup-local"
        className="rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-6"
      >
        <h3 id="titulo-backup-local" className="font-display text-xl font-semibold text-[var(--color-ink)]">
          Portabilidade, Backup e Exclusão
        </h3>
        <p className="mt-1 max-w-2xl font-serif text-sm leading-relaxed text-[var(--color-ink-secondary)]">
          Como não criamos contas nem armazenamos seus dados em servidores, você pode levar seu
          histórico e suas anotações para outro dispositivo exportando um arquivo <code>.json</code>{' '}
          ou gerar um caderno legível em Markdown (<code>.md</code>).
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void handleExportJson()}
            data-testid="export-json-btn"
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-sm bg-[var(--color-ink)] px-4 py-2 font-mono text-xs font-semibold text-[var(--color-bg)] transition-colors hover:bg-[var(--color-accent)] hover:text-[var(--color-accent-ink)]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Exportar Backup (.json)</span>
          </button>

          <button
            type="button"
            onClick={() => void handleExportMarkdown()}
            data-testid="export-md-btn"
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-4 py-2 font-mono text-xs font-semibold text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            <span>Exportar Caderno (.md)</span>
          </button>

          <div className="flex flex-wrap items-center gap-2 rounded-sm border border-[var(--color-border)] bg-[var(--color-bg-subtle)]/70 px-3 py-1.5">
            <fieldset className="flex items-center gap-3 border-0 p-0">
              <legend className="sr-only">Modo de importação de backup</legend>
              <label className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-xs text-[var(--color-ink-secondary)]">
                <input
                  type="radio"
                  name="import_mode"
                  value="merge"
                  checked={importMode === 'merge'}
                  onChange={() => setImportMode('merge')}
                />
                Mesclar
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-xs text-[var(--color-ink-secondary)]">
                <input
                  type="radio"
                  name="import_mode"
                  value="replace"
                  checked={importMode === 'replace'}
                  onChange={() => setImportMode('replace')}
                />
                Substituir
              </label>
            </fieldset>

            <label
              htmlFor={fileInputId}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] px-3 py-1.5 font-mono text-xs font-semibold text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Importar Backup (.json)</span>
            </label>
            <input
              ref={fileInputRef}
              id={fileInputId}
              type="file"
              accept="application/json,.json"
              data-testid="import-json-input"
              onChange={(e) => void handleImportFile(e)}
              className="sr-only"
            />
          </div>

          <button
            type="button"
            onClick={handleOpenClearConfirm}
            data-testid="clear-local-data-btn"
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-sm border border-[var(--color-error)] bg-[var(--color-bg)] px-4 py-2 font-mono text-xs font-semibold text-[var(--color-error)] transition-colors hover:bg-[var(--color-error)] hover:text-[var(--color-bg)] sm:ml-auto"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Limpar todos os dados locais</span>
          </button>
        </div>

        {feedback && (
          <p
            role={feedback.kind === 'error' ? 'alert' : 'status'}
            aria-live="polite"
            data-testid="local-data-feedback"
            className={`mt-4 rounded-sm border px-3.5 py-2.5 font-mono text-xs ${
              feedback.kind === 'error'
                ? 'border-[var(--color-error)] bg-[var(--color-bg)] text-[var(--color-error)]'
                : 'border-[var(--color-success)] bg-[var(--color-bg)] text-[var(--color-success)]'
            }`}
          >
            {feedback.text}
          </p>
        )}
      </section>

      {/* Lista de Progresso de Leitura */}
      <section aria-labelledby="titulo-lista-progresso">
        <h3 id="titulo-lista-progresso" className="font-display text-xl font-semibold text-[var(--color-ink)]">
          Progresso por leitura ({progress.length})
        </h3>
        {progress.length === 0 ? (
          <p className="mt-3 rounded-sm border border-dashed border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-6 font-serif text-sm text-[var(--color-ink-muted)]">
            Você ainda não iniciou nenhuma leitura salva neste navegador. Comece por{' '}
            <a
              href="/estudo/o-capital-a-mercadoria/"
              className="font-semibold text-[var(--color-accent)] underline underline-offset-2"
            >
              O Capital, Livro I — Capítulo I
            </a>{' '}
            ou escolha uma{' '}
            <a
              href="/trilhas/"
              className="font-semibold text-[var(--color-accent)] underline underline-offset-2"
            >
              trilha de estudo
            </a>
            .
          </p>
        ) : (
          <ul className="mt-4 space-y-3" data-testid="progress-list">
            {progress.map((item) => (
              <li
                key={item.slug}
                className="flex flex-col gap-3 rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-[11px] uppercase text-[var(--color-ink-muted)]">
                    {item.categoryTitle} · atualizado em {item.updatedAt.slice(0, 10)}
                  </p>
                  <a
                    href={item.href}
                    className="mt-0.5 block font-display text-lg font-semibold text-[var(--color-ink)] hover:text-[var(--color-accent)]"
                  >
                    {item.title}
                  </a>
                  <div className="mt-2 flex items-center gap-2.5">
                    <div
                      role="progressbar"
                      aria-label={`Progresso em ${item.title}`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(item.percent)}
                      className="h-2 w-36 overflow-hidden rounded-full bg-[var(--color-bg-subtle)]"
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.max(4, Math.round(item.percent))}%`,
                          backgroundColor: item.completed
                            ? 'var(--color-success)'
                            : 'var(--color-accent)',
                        }}
                      />
                    </div>
                    <span className="font-mono text-xs tabular-nums text-[var(--color-ink-secondary)]">
                      {item.completed ? 'Concluído (100%)' : `${Math.round(item.percent)}%`}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleToggleItemCompleted(item)}
                    aria-pressed={item.completed}
                    className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-3 font-mono text-xs text-[var(--color-ink-secondary)] hover:border-[var(--color-accent)] hover:text-[var(--color-ink)]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{item.completed ? 'Desmarcar' : 'Marcar concluído'}</span>
                  </button>

                  <a
                    href={item.href}
                    className="inline-flex min-h-9 items-center gap-1 rounded-sm bg-[var(--color-ink)] px-3.5 font-mono text-xs font-semibold text-[var(--color-bg)] hover:bg-[var(--color-accent)] hover:text-[var(--color-accent-ink)]"
                  >
                    <span>Abrir</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Lista de Grifos e Anotações */}
      <section aria-labelledby="titulo-lista-anotacoes">
        <h3 id="titulo-lista-anotacoes" className="font-display text-xl font-semibold text-[var(--color-ink)]">
          Grifos e anotações salvas ({annotations.length})
        </h3>
        {annotations.length === 0 ? (
          <p className="mt-3 rounded-sm border border-dashed border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-6 font-serif text-sm text-[var(--color-ink-muted)]">
            Nenhum grifo ou nota pessoal registrada ainda. Em qualquer texto de estudo, selecione um
            trecho ou abra o botão <strong>Anotações e grifos</strong>.
          </p>
        ) : (
          <ul className="mt-4 space-y-3" data-testid="annotations-list">
            {annotations.map((ann) => {
              const colorMeta =
                HIGHLIGHT_COLORS.find((c) => c.id === ann.color) ?? HIGHLIGHT_COLORS[0];
              return (
                <li
                  key={ann.id}
                  style={{ borderLeftColor: colorMeta.swatchVar }}
                  className="rounded-sm border border-[var(--color-border-strong)] border-l-4 bg-[var(--color-bg-elevated)] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <a
                        href={ann.href}
                        className="font-mono text-xs font-semibold text-[var(--color-accent)] hover:underline"
                      >
                        {ann.title} →
                      </a>
                      <p className="font-mono text-[10px] uppercase text-[var(--color-ink-muted)]">
                        {colorMeta.label} · {ann.createdAt.slice(0, 10)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteAnnotation(ann.id)}
                      aria-label={`Excluir anotação de ${ann.title}`}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-[var(--color-border)] text-[var(--color-ink-muted)] hover:border-[var(--color-error)] hover:text-[var(--color-error)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  {ann.quote !== 'Nota geral da leitura' && (
                    <blockquote className="mt-2 font-serif text-sm italic text-[var(--color-ink-secondary)]">
                      “{ann.quote}”
                    </blockquote>
                  )}
                  {ann.note && (
                    <p className="mt-2 font-sans text-sm leading-relaxed text-[var(--color-ink)]">
                      {ann.note}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Dialog modal nativo de confirmação para ação destrutiva (Modern Web Guidance) */}
      <dialog
        ref={confirmDialogRef}
        aria-labelledby={confirmTitleId}
        aria-describedby={confirmDescId}
        data-testid="confirm-clear-dialog"
        {...({ closedby: 'any' } as Record<string, string>)}
        className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-6 text-[var(--color-ink)] shadow-[var(--shadow-modal)]"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-error)]"
            aria-hidden="true"
          />
          <div>
            <h1 id={confirmTitleId} className="font-display text-xl font-semibold text-[var(--color-ink)]">
              Limpar todos os dados locais?
            </h1>
            <p
              id={confirmDescId}
              className="mt-2 font-sans text-sm leading-relaxed text-[var(--color-ink-secondary)]"
            >
              Esta ação apaga permanentemente seu progresso de leitura, grifos, anotações pessoais e
              preferências salvos neste navegador. Recomendamos exportar um backup{' '}
              <code>.json</code> antes se quiser preservar suas notas.
            </p>
          </div>
        </div>

        <form method="dialog" className="mt-6 flex flex-wrap justify-end gap-2.5">
          <button
            type="submit"
            value="cancel"
            className="min-h-10 cursor-pointer rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-4 font-mono text-xs font-semibold text-[var(--color-ink)] hover:bg-[var(--color-bg-subtle)]"
          >
            Cancelar
          </button>
          <button
            type="submit"
            value="confirm-clear"
            data-testid="confirm-clear-submit-btn"
            className="min-h-10 cursor-pointer rounded-sm bg-[var(--color-error)] px-4 font-mono text-xs font-semibold text-[var(--color-bg)] hover:opacity-90"
          >
            Sim, apagar tudo
          </button>
        </form>
      </dialog>
    </div>
  );
}
