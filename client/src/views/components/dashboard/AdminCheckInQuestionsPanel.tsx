import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Pencil,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  CHECKIN_DOMAINS,
  type CheckInDomain,
  type CheckInOption,
  type CheckInQuestion,
} from '../../../models/nsangizaModels';

interface AdminCheckInQuestionsPanelProps {
  questions: CheckInQuestion[];
  onSaveQuestion: (question: CheckInQuestion) => void;
  onDeleteQuestion: (id: string) => void;
  onResetQuestions: () => void;
}

const DEFAULT_NEW_OPTIONS = (): CheckInOption[] => [
  { id: `opt-${Date.now()}-1`, label: '', score: 4, guidance: '' },
  { id: `opt-${Date.now()}-2`, label: '', score: 3, guidance: '' },
  { id: `opt-${Date.now()}-3`, label: '', score: 2, guidance: '' },
  { id: `opt-${Date.now()}-4`, label: '', score: 1, guidance: '' },
];

export function AdminCheckInQuestionsPanel({
  questions,
  onSaveQuestion,
  onDeleteQuestion,
  onResetQuestions,
}: AdminCheckInQuestionsPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [domain, setDomain] = useState<CheckInDomain>('Emotional Balance');
  const [prompt, setPrompt] = useState('');
  const [active, setActive] = useState(true);
  const [options, setOptions] = useState<CheckInOption[]>(DEFAULT_NEW_OPTIONS);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setDomain('Emotional Balance');
    setPrompt('');
    setActive(true);
    setOptions(DEFAULT_NEW_OPTIONS());
    setFormError(null);
  };

  const handleEdit = (q: CheckInQuestion) => {
    setEditingId(q.id);
    setDomain(q.domain);
    setPrompt(q.prompt);
    setActive(q.active);
    setOptions(q.options.map((o) => ({ ...o })));
    setFormError(null);
  };

  const updateOption = (
    idx: number,
    patch: Partial<Omit<CheckInOption, 'id'>>
  ) => {
    setOptions((prev) =>
      prev.map((opt, i) => (i === idx ? { ...opt, ...patch } : opt))
    );
  };

  const addOption = () => {
    if (options.length >= 6) return;
    setOptions((prev) => [
      ...prev,
      { id: `opt-${Date.now()}-${prev.length + 1}`, label: '', score: 2, guidance: '' },
    ]);
  };

  const removeOption = (idx: number) => {
    if (options.length <= 2) return;
    setOptions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanPrompt = prompt.trim();
    if (cleanPrompt.length < 8) {
      setFormError('Enter a clear check-in question (at least 8 characters).');
      return;
    }
    const cleanOptions = options
      .map((o) => ({
        ...o,
        label: o.label.trim(),
        guidance: o.guidance?.trim() || undefined,
      }))
      .filter((o) => o.label.length > 0);
    if (cleanOptions.length < 2) {
      setFormError('Add at least 2 answer choices with labels.');
      return;
    }

    onSaveQuestion({
      id: editingId ?? `cq-${Date.now()}`,
      domain,
      prompt: cleanPrompt,
      active,
      options: cleanOptions,
    });
    resetForm();
  };

  const activeCount = questions.filter((q) => q.active).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#d6e8d5] bg-[#f4fbf3] px-4 py-3 text-[12.5px] text-[#283e26]">
        <p className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#458f38]" aria-hidden="true" />
          <span>
            Each member receives <strong>5 varied questions</strong> from the{' '}
            <strong>{activeCount} active</strong> items below. Private member answers
            are never visible to administrators.
          </span>
        </p>
        {confirmReset ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onResetQuestions();
                resetForm();
                setConfirmReset(false);
              }}
              className="cursor-pointer rounded-[6px] bg-rose-600 px-3 py-1.5 text-[12px] font-medium text-white"
            >
              Confirm Reset
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="cursor-pointer rounded-[6px] border border-[#cfe2ce] bg-white px-3 py-1.5 text-[12px] text-[#4a5e48]"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#cfe2ce] bg-white px-3 py-1.5 text-[12px] font-medium text-[#173812] hover:bg-[#e8f8e8]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset to Defaults
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Question & Options Editor */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-[14px] border border-[#dfeee0] bg-white p-6 xl:col-span-5"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-[16px] font-semibold text-[#0d210b]">
              {editingId ? 'Edit Check-In Question' : 'Add Check-In Question'}
            </h3>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex cursor-pointer items-center gap-1 text-[12px] text-[#4a5e48]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Cancel
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-[12px] font-medium text-[#173812]">Wellbeing Domain</span>
              <select
                value={domain}
                onChange={(e) => setDomain(e.target.value as CheckInDomain)}
                className="mt-1 h-[38px] w-full rounded-[6px] border border-[#cfe2ce] bg-white px-2.5 text-[13px]"
              >
                {CHECKIN_DOMAINS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-end gap-2 pb-2 text-[13px] font-medium text-[#173812]">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="h-4 w-4 accent-[#5db14d]"
              />
              Active in 5-question pool
            </label>
          </div>

          <label className="block">
            <span className="text-[12px] font-medium text-[#173812]">Question Prompt</span>
            <textarea
              rows={2}
              value={prompt}
              onChange={(e) => {
                setPrompt(e.target.value);
                setFormError(null);
              }}
              placeholder="e.g. How steady have your emotions felt over the past 24 hours?"
              className="mt-1 w-full rounded-[6px] border border-[#cfe2ce] p-3 text-[13px]"
            />
          </label>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold text-[#173812]">
                Multiple-Choice Answers ({options.length})
              </span>
              {options.length < 6 && (
                <button
                  type="button"
                  onClick={addOption}
                  className="inline-flex cursor-pointer items-center gap-1 text-[12px] font-medium text-[#458f38] hover:text-[#173812]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add choice
                </button>
              )}
            </div>

            {options.map((opt, idx) => (
              <div
                key={opt.id}
                className="space-y-2 rounded-[8px] border border-[#e3efe2] bg-[#f9fdf8] p-3"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={opt.label}
                    onChange={(e) => updateOption(idx, { label: e.target.value })}
                    placeholder={`Choice ${idx + 1} label`}
                    className="h-[34px] min-w-0 flex-1 rounded-[6px] border border-[#cfe2ce] bg-white px-2.5 text-[12.5px]"
                  />
                  {options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => removeOption(idx)}
                      aria-label={`Remove choice ${idx + 1}`}
                      className="shrink-0 cursor-pointer rounded-[6px] p-1.5 text-[#7a8f78] hover:bg-rose-50 hover:text-rose-700"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                  <select
                    value={opt.score}
                    onChange={(e) =>
                      updateOption(idx, {
                        score: Number(e.target.value) as 1 | 2 | 3 | 4,
                      })
                    }
                    aria-label={`Score for choice ${idx + 1}`}
                    className="h-[32px] w-[112px] shrink-0 rounded-[6px] border border-[#cfe2ce] bg-white px-2 text-[12px] font-medium text-[#173812]"
                  >
                    <option value={4}>4 · Best</option>
                    <option value={3}>3 · Good</option>
                    <option value={2}>2 · Low</option>
                    <option value={1}>1 · Strain</option>
                  </select>
                  <input
                    type="text"
                    value={opt.guidance ?? ''}
                    onChange={(e) => updateOption(idx, { guidance: e.target.value })}
                    placeholder="Optional guidance for result card"
                    className="h-[32px] min-w-0 flex-1 rounded-[6px] border border-[#dcebdd] bg-white px-2.5 text-[12px] text-[#3a4f38]"
                  />
                </div>
              </div>
            ))}
          </div>

          {formError && (
            <p role="alert" className="text-[12.5px] font-medium text-rose-700">
              {formError}
            </p>
          )}

          <button
            type="submit"
            className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-[6px] bg-[#173812] py-2.5 text-[13px] font-medium text-white hover:bg-[#102a0c]"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {editingId ? 'Update Question' : 'Add Question to Bank'}
          </button>
        </form>

        {/* Questions Bank List */}
        <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6 xl:col-span-7">
          <h3 className="text-[16px] font-semibold text-[#0d210b]">
            Check-In Question Bank ({questions.length})
          </h3>
          <p className="mt-1 text-[12.5px] text-[#4a5e48]">
            Manage prompts, domains, active status, scores (1–4), and tailored guidance.
          </p>

          <div className="mt-4 divide-y divide-[#ebf3ea]">
            {questions.map((q) => (
              <div key={q.id} className="py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-[5px] bg-[#e8f8e8] px-2 py-0.5 text-[11px] font-semibold text-[#173812]">
                        {q.domain}
                      </span>
                      <span
                        className={`rounded-[5px] px-2 py-0.5 text-[11px] font-medium ${
                          q.active
                            ? 'bg-[#f4fbf3] text-[#458f38]'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {q.active ? 'Active' : 'Paused'}
                      </span>
                      <span className="text-[11px] text-[#4a5e48]">
                        {q.options.length} choices
                      </span>
                    </div>
                    <p className="mt-1.5 text-[14px] font-semibold text-[#0d210b]">
                      {q.prompt}
                    </p>
                    <ul className="mt-2 space-y-1">
                      {q.options.map((opt) => (
                        <li
                          key={opt.id}
                          className="flex items-center justify-between gap-2 text-[12px] text-[#3a4f38]"
                        >
                          <span className="truncate">· {opt.label}</span>
                          <span className="shrink-0 tabular-nums font-semibold text-[#173812]">
                            {opt.score}/4
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleEdit(q)}
                      aria-label={`Edit ${q.prompt}`}
                      className="cursor-pointer rounded-[6px] border border-[#cfe2ce] p-1.5 text-[#173812] hover:bg-[#e8f8e8]"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onSaveQuestion({ ...q, active: !q.active })
                      }
                      className="cursor-pointer rounded-[6px] border border-[#cfe2ce] px-2.5 py-1 text-[11.5px] font-medium text-[#173812] hover:bg-[#e8f8e8]"
                    >
                      {q.active ? 'Pause' : 'Enable'}
                    </button>
                    {confirmDeleteId === q.id ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteQuestion(q.id);
                            setConfirmDeleteId(null);
                          }}
                          className="cursor-pointer rounded-[6px] bg-rose-600 px-2.5 py-1 text-[11.5px] font-semibold text-white"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="cursor-pointer rounded-[6px] border border-[#cfe2ce] px-2 py-1 text-[11.5px] text-[#4a5e48]"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(q.id)}
                        aria-label={`Delete ${q.prompt}`}
                        className="cursor-pointer rounded-[6px] p-1.5 text-[#7a8f78] hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
