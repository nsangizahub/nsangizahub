import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  HeartPulse,
  PhoneCall,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wind,
} from 'lucide-react';
import {
  MOOD_TAGS,
  type CheckInDomainScore,
  type CheckInQuestion,
} from '../../../models/nsangizaModels';
import {
  evaluateCheckInResult,
  selectDynamicCheckInQuestions,
  type CheckInEvaluationResult,
} from '../../../viewmodels/filters';

interface GuidedCheckInPanelProps {
  userSeed: string;
  questionBank: CheckInQuestion[];
  onComplete: (entry: {
    mood: number;
    stress: number;
    reflection: string;
    tags?: string[];
    scorePercent: number;
    tierLabel: string;
    domainScores: CheckInDomainScore[];
    recommendations: string[];
    questionCount: number;
  }) => void;
  onOpenEmergency: () => void;
  onBrowseSupport: () => void;
  onOpenBreathing: () => void;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

function tierStyles(tier: CheckInEvaluationResult['tier']) {
  if (tier === 'THRIVING') {
    return {
      ring: 'border-[#5db14d] bg-[#e8f8e8] text-[#173812]',
      badge: 'bg-[#5db14d] text-white',
      bar: 'bg-[#5db14d]',
    };
  }
  if (tier === 'BALANCED') {
    return {
      ring: 'border-[#7ec472] bg-[#f4fbf3] text-[#173812]',
      badge: 'bg-[#173812] text-white',
      bar: 'bg-[#458f38]',
    };
  }
  if (tier === 'MODERATE_LOAD') {
    return {
      ring: 'border-amber-300 bg-amber-50 text-amber-900',
      badge: 'bg-amber-600 text-white',
      bar: 'bg-amber-500',
    };
  }
  return {
    ring: 'border-rose-300 bg-rose-50 text-rose-900',
    badge: 'bg-rose-600 text-white',
    bar: 'bg-rose-500',
  };
}

export function GuidedCheckInPanel({
  userSeed,
  questionBank,
  onComplete,
  onOpenEmergency,
  onBrowseSupport,
  onOpenBreathing,
}: GuidedCheckInPanelProps) {
  const [roundOffset, setRoundOffset] = useState(0);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [reflection, setReflection] = useState('');
  const [result, setResult] = useState<CheckInEvaluationResult | null>(null);

  const selectedQuestions = useMemo(
    () => selectDynamicCheckInQuestions(questionBank, userSeed, roundOffset, 5),
    [questionBank, userSeed, roundOffset]
  );

  const totalSteps = selectedQuestions.length;
  const currentQuestion = selectedQuestions[step];
  const answeredCount = selectedQuestions.filter((q) => Boolean(answers[q.id])).length;
  const progressPercent =
    totalSteps === 0 ? 0 : Math.round(((step + 1) / totalSteps) * 100);

  const handleShuffle = () => {
    setRoundOffset((r) => r + 1);
    setStep(0);
    setAnswers({});
    setSelectedTags([]);
    setReflection('');
    setResult(null);
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSelectOption = (questionId: string, optionId: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
  };

  const handleFinish = () => {
    const evaluation = evaluateCheckInResult(answers, selectedQuestions);
    setResult(evaluation);
    onComplete({
      mood: evaluation.mood,
      stress: evaluation.stress,
      reflection,
      tags: selectedTags,
      scorePercent: evaluation.scorePercent,
      tierLabel: evaluation.tierLabel,
      domainScores: evaluation.domainScores,
      recommendations: evaluation.recommendations,
      questionCount: evaluation.questionCount,
    });
  };

  if (totalSteps === 0) {
    return (
      <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6">
        <h2 className="text-[18px] font-semibold text-[#0d210b]">
          Guided Wellbeing Check-In
        </h2>
        <p className="mt-2 text-[13px] text-[#4a5e48]">
          Check-in questions are being refreshed right now. Please try again shortly.
        </p>
      </div>
    );
  }

  if (result) {
    const palette = tierStyles(result.tier);
    return (
      <div className="space-y-5 rounded-[14px] border border-[#dfeee0] bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#458f38]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Your Check-In Result
            </p>
            <h2 className="mt-1 text-[20px] font-semibold text-[#0d210b]">
              {result.tierLabel}
            </h2>
          </div>
          <div
            className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-full border-2 ${palette.ring}`}
          >
            <span className="text-[20px] font-bold leading-none tabular-nums">
              {result.scorePercent}
            </span>
            <span className="mt-0.5 text-[10px] font-medium opacity-80">/ 100</span>
          </div>
        </div>

        <p className="text-[13.5px] leading-[1.6] text-[#283e26]">{result.summary}</p>

        <div className="flex flex-wrap gap-2 text-[12px]">
          <span className={`rounded-[6px] px-2.5 py-1 font-semibold ${palette.badge}`}>
            Mood {result.mood}/5
          </span>
          <span className="rounded-[6px] bg-[#f4fbf3] px-2.5 py-1 font-medium text-[#173812]">
            Stress Load {result.stress}/5
          </span>
          <span className="rounded-[6px] bg-[#f4fbf3] px-2.5 py-1 font-medium text-[#4a5e48]">
            {result.questionCount} questions completed
          </span>
        </div>

        {/* Domain Breakdown */}
        <div className="rounded-[12px] border border-[#e3efe2] bg-[#f9fdf8] p-4">
          <p className="text-[12.5px] font-semibold text-[#0d210b]">
            Area-by-Area Snapshot
          </p>
          <div className="mt-3 space-y-2.5">
            {result.domainScores.map((ds) => (
              <div key={ds.domain}>
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-medium text-[#283e26]">{ds.domain}</span>
                  <span className="tabular-nums font-semibold text-[#173812]">
                    {ds.percent}%
                  </span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#e4efe3]">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      ds.percent >= 70
                        ? 'bg-[#5db14d]'
                        : ds.percent >= 45
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                    }`}
                    style={{ width: `${Math.max(6, ds.percent)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recommendations */}
        <div>
          <p className="text-[12.5px] font-semibold text-[#0d210b]">
            Suggested Next Steps for You
          </p>
          <ul className="mt-2.5 space-y-2">
            {result.recommendations.map((rec, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 rounded-[8px] border border-[#e5f1e4] bg-white p-3 text-[13px] leading-[1.5] text-[#283e26]"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#5db14d]"
                  aria-hidden="true"
                />
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Conditional Rwanda Emergency Alert on HIGH_STRAIN */}
        {result.suggestEmergencySupport && (
          <div className="rounded-[10px] border border-rose-200 bg-rose-50 p-4">
            <div className="flex items-start gap-2.5">
              <PhoneCall
                className="mt-0.5 h-4 w-4 shrink-0 text-rose-700"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-rose-900">
                  Immediate Rwanda Support Lines
                </p>
                <p className="mt-1 text-[12.5px] leading-[1.5] text-rose-800">
                  You don’t have to carry this alone. Call <strong>114</strong> (RBC
                  Mental Health Hotline), <strong>112</strong> (Police Emergency), or{' '}
                  <strong>912</strong> (SAMU) anytime.
                </p>
                <button
                  type="button"
                  onClick={onOpenEmergency}
                  className="mt-2.5 cursor-pointer rounded-[6px] bg-rose-700 px-3.5 py-1.5 text-[12px] font-semibold text-white hover:bg-rose-800"
                >
                  Open Emergency Numbers
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2.5 pt-1">
          <button
            type="button"
            onClick={onOpenBreathing}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] border border-[#cfe2ce] bg-white px-4 py-2 text-[12.5px] font-medium text-[#173812] hover:bg-[#e8f8e8]"
          >
            <Wind className="h-3.5 w-3.5 text-[#5db14d]" aria-hidden="true" />
            Breathing Pacer
          </button>
          <button
            type="button"
            onClick={onBrowseSupport}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] bg-[#173812] px-4 py-2 text-[12.5px] font-medium text-white hover:bg-[#102a0c]"
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Browse Verified Support
          </button>
          <button
            type="button"
            onClick={handleShuffle}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] bg-[#5db14d] px-4 py-2 text-[12.5px] font-medium text-white hover:bg-[#4ea03f]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Start Another Check-In
          </button>
        </div>
      </div>
    );
  }

  const isLastStep = step === totalSteps - 1;
  const currentSelected = currentQuestion ? answers[currentQuestion.id] : undefined;

  return (
    <div className="rounded-[14px] border border-[#dfeee0] bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-[18px] font-semibold text-[#0d210b]">
            <HeartPulse className="h-5 w-5 text-[#5db14d]" aria-hidden="true" />
            Guided Private Check-In
          </h2>
          <p className="mt-0.5 text-[12.5px] text-[#4a5e48]">
            {totalSteps} tailored questions · Saved privately on your device only.
          </p>
        </div>
        <button
          type="button"
          onClick={handleShuffle}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#cfe2ce] bg-white px-3 py-1.5 text-[12px] font-medium text-[#173812] transition-colors hover:bg-[#f4fbf3]"
        >
          <RefreshCw className="h-3.5 w-3.5 text-[#5db14d]" aria-hidden="true" />
          New set of {totalSteps}
        </button>
      </div>

      {/* Step progress bar */}
      <div className="mt-4">
        <div className="flex items-center justify-between text-[12px] text-[#4a5e48]">
          <span className="font-semibold text-[#173812]">
            Question {step + 1} of {totalSteps}
          </span>
          <span className="tabular-nums">
            {answeredCount}/{totalSteps} answered
          </span>
        </div>
        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#e8f3e7]">
          <div
            className="h-full rounded-full bg-[#5db14d] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Active question */}
      {currentQuestion && (
        <div className="mt-5">
          <span className="inline-block rounded-[5px] bg-[#e8f8e8] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#173812]">
            {currentQuestion.domain}
          </span>
          <p className="mt-2.5 text-[16px] font-medium leading-[1.45] text-[#0d210b]">
            {currentQuestion.prompt}
          </p>

          <div
            role="radiogroup"
            aria-label={currentQuestion.prompt}
            className="mt-4 space-y-2.5"
          >
            {currentQuestion.options.map((opt, idx) => {
              const selected = currentSelected === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => handleSelectOption(currentQuestion.id, opt.id)}
                  className={`flex w-full cursor-pointer items-center gap-3 rounded-[10px] border p-3.5 text-left transition-all ${
                    selected
                      ? 'border-[#5db14d] bg-[#e8f8e8] text-[#0d210b] ring-1 ring-[#5db14d]'
                      : 'border-[#d8e8d7] bg-white text-[#283e26] hover:border-[#9fd196] hover:bg-[#f7fcf6]'
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] text-[12px] font-bold transition-colors ${
                      selected
                        ? 'bg-[#173812] text-white'
                        : 'bg-[#eef7ed] text-[#173812]'
                    }`}
                  >
                    {LETTERS[idx] ?? idx + 1}
                  </span>
                  <span className="flex-1 text-[13.5px] leading-[1.4]">{opt.label}</span>
                  {selected && (
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-[#458f38]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Optional tags & reflection on the final question */}
      {isLastStep && (
        <div className="mt-5 space-y-4 border-t border-[#ebf3ea] pt-4">
          <div>
            <p className="text-[12.5px] font-medium text-[#173812]">
              Emotion tags (optional)
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {MOOD_TAGS.map((tag) => {
                const active = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`cursor-pointer rounded-[6px] px-2.5 py-1 text-[12px] font-medium transition-colors ${
                      active
                        ? 'bg-[#173812] text-white'
                        : 'bg-[#f4fbf3] text-[#283e26] hover:bg-[#e8f8e8]'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="guided-checkin-note"
              className="block text-[12.5px] font-medium text-[#173812]"
            >
              Personal reflection note (optional)
            </label>
            <textarea
              id="guided-checkin-note"
              rows={2}
              value={reflection}
              onChange={(e) => setReflection(e.target.value)}
              placeholder="Anything you want to remember about today?"
              className="mt-1.5 w-full rounded-[8px] border border-[#cde1cc] p-2.5 text-[13px]"
            />
          </div>
        </div>
      )}

      {/* Navigation controls */}
      <div className="mt-6 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] border border-[#cfe2ce] px-4 py-2 text-[13px] font-medium text-[#173812] transition-colors hover:bg-[#f4fbf3] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </button>

        {!isLastStep ? (
          <button
            type="button"
            disabled={!currentSelected}
            onClick={() => setStep((s) => Math.min(totalSteps - 1, s + 1))}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] bg-[#173812] px-5 py-2 text-[13px] font-medium text-white transition-colors hover:bg-[#102a0c] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next Question
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            disabled={answeredCount < totalSteps}
            onClick={handleFinish}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] bg-[#5db14d] px-5 py-2 text-[13px] font-medium text-white transition-colors hover:bg-[#4ea03f] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            See My Check-In Result
          </button>
        )}
      </div>
    </div>
  );
}
