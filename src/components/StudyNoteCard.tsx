import React, { useEffect, useState } from 'react';
import { BookmarkCheck, Check, Loader2, NotebookPen, Trash2 } from 'lucide-react';
import { STUDY_TAG_LABELS, type StudyNote, type StudyTag } from '../types/clinical';
import type { DrugEntity } from '../types/pharma';

interface StudyNoteCardProps {
  drug: DrugEntity;
  existingNote: StudyNote | undefined;
  isFavorite: boolean;
  onToggleFavorite: (drug: DrugEntity) => void;
  onSaveNote: (drug: DrugEntity, studyTag: StudyTag, content: string) => Promise<void>;
}

const STUDY_TAGS: StudyTag[] = ['GERAL', 'PROVA', 'PLANTAO', 'REVISAR'];

export const StudyNoteCard: React.FC<StudyNoteCardProps> = ({
  drug,
  existingNote,
  isFavorite,
  onToggleFavorite,
  onSaveNote,
}) => {
  const [content, setContent] = useState(existingNote?.content ?? '');
  const [studyTag, setStudyTag] = useState<StudyTag>(existingNote?.studyTag ?? 'GERAL');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setContent(existingNote?.content ?? '');
    setStudyTag(existingNote?.studyTag ?? 'GERAL');
    setSavedNotice(false);
  }, [drug.id, existingNote?.content, existingNote?.studyTag]);

  const isDirty =
    content !== (existingNote?.content ?? '') ||
    studyTag !== (existingNote?.studyTag ?? 'GERAL');

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveNote(drug, studyTag, content);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const handleClear = async () => {
    setSaving(true);
    try {
      setContent('');
      await onSaveNote(drug, studyTag, '');
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-2xl border border-outline bg-surface p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <NotebookPen className="w-4 h-4 text-primary shrink-0" />
          <h3 className="text-sm font-bold text-ink truncate">
            Notas de Estudo · {drug.name}
          </h3>
        </div>

        <button
          type="button"
          onClick={() => onToggleFavorite(drug)}
          className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            isFavorite
              ? 'bg-primary-container text-on-primary-container border-primary/50'
              : 'bg-surface-variant text-ink border-outline hover:border-primary/50'
          }`}
        >
          <BookmarkCheck className="w-4 h-4" />
          <span>{isFavorite ? 'Favoritado' : 'Favoritar'}</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {STUDY_TAGS.map((tag) => (
          <button
            key={tag}
            type="button"
            onClick={() => setStudyTag(tag)}
            className={`min-h-[36px] px-3 py-1 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              studyTag === tag
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-bg text-ink-muted border-outline hover:text-ink'
            }`}
          >
            {STUDY_TAG_LABELS[tag]}
          </button>
        ))}
      </div>

      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value.slice(0, 4000))}
        rows={3}
        placeholder="Anote pontos de prova, doses habituais, ajustes em DRC/hepatopatia ou macetes mnemônicos..."
        className="w-full rounded-xl border border-outline bg-bg px-3 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 focus:border-primary focus:outline-none resize-y"
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-mono-num text-ink-muted">
          {content.length}/4000 caracteres
        </span>

        <div className="flex items-center gap-2">
          {existingNote?.content && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleClear()}
              className="min-h-[40px] px-3 py-1.5 rounded-lg border border-outline text-xs font-semibold text-danger hover:bg-danger/10 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Limpar</span>
            </button>
          )}
          <button
            type="button"
            disabled={saving || (!isDirty && content.trim().length > 0)}
            onClick={() => void handleSave()}
            className="min-h-[40px] px-4 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:opacity-90 disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            {saving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : savedNotice ? (
              <Check className="w-3.5 h-3.5" />
            ) : null}
            <span>{savedNotice ? 'Salvo' : 'Salvar Nota'}</span>
          </button>
        </div>
      </div>
    </section>
  );
};
