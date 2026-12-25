import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, Wind } from 'lucide-react';

type PatternKey = 'box' | 'relax';

const PATTERNS: Record<
  PatternKey,
  { label: string; phases: { name: string; seconds: number }[] }
> = {
  box: {
    label: '4-4-4-4 Box',
    phases: [
      { name: 'Inhale slowly', seconds: 4 },
      { name: 'Hold gently', seconds: 4 },
      { name: 'Exhale smoothly', seconds: 4 },
      { name: 'Rest', seconds: 4 },
    ],
  },
  relax: {
    label: '4-7-8 Calm',
    phases: [
      { name: 'Inhale', seconds: 4 },
      { name: 'Hold', seconds: 7 },
      { name: 'Exhale slowly', seconds: 8 },
    ],
  },
};

export function BreathingPacer() {
  const [pattern, setPattern] = useState<PatternKey>('box');
  const [running, setRunning] = useState(false);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(PATTERNS.box.phases[0].seconds);
  const [cycles, setCycles] = useState(0);

  const phases = PATTERNS[pattern].phases;
  const activePhase = phases[phaseIndex % phases.length];

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;
        setPhaseIndex((idx) => {
          const nextIdx = (idx + 1) % phases.length;
          if (nextIdx === 0) setCycles((c) => c + 1);
          setSecondsLeft(phases[nextIdx].seconds);
          return nextIdx;
        });
        return phases[0].seconds;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, phases]);

  const handleReset = (nextPattern?: PatternKey) => {
    const key = nextPattern ?? pattern;
    setRunning(false);
    setPattern(key);
    setPhaseIndex(0);
    setSecondsLeft(PATTERNS[key].phases[0].seconds);
    setCycles(0);
  };

  const progress = 1 - secondsLeft / activePhase.seconds;
  const isExpanding = activePhase.name.toLowerCase().includes('inhale');
  const isResting = activePhase.name.toLowerCase().includes('exhale');

  return (
    <div className="flex flex-col rounded-[14px] border border-[#dcebdd] bg-[#f4fbf3] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[#173812]">
          <Wind className="h-4 w-4 text-[#5db14d]" aria-hidden="true" />
          <h3 className="text-[15px] font-semibold">Guided Breathing Reset</h3>
        </div>
        <div className="inline-flex rounded-[6px] bg-white p-0.5 text-[11px]">
          {(['box', 'relax'] as PatternKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => handleReset(key)}
              className={`cursor-pointer rounded-[4px] px-2.5 py-1 font-medium transition-colors ${
                pattern === key
                  ? 'bg-[#173812] text-white'
                  : 'text-[#3a4f38] hover:bg-[#e8f8e8]'
              }`}
            >
              {PATTERNS[key].label}
            </button>
          ))}
        </div>
      </div>

      <div className="my-5 flex items-center gap-5">
        <div
          aria-live="polite"
          className={`relative flex h-[86px] w-[86px] shrink-0 items-center justify-center rounded-full bg-white shadow-sm transition-transform duration-1000 ${
            running
              ? isExpanding
                ? 'scale-108'
                : isResting
                  ? 'scale-95'
                  : 'scale-100'
              : 'scale-100'
          }`}
          style={{
            background: `conic-gradient(#5db14d ${Math.round(
              (running ? progress : 0) * 360
            )}deg, #dff1dd 0deg)`,
          }}
        >
          <div className="flex h-[72px] w-[72px] flex-col items-center justify-center rounded-full bg-white">
            <span className="text-[22px] font-semibold tabular-nums text-[#0d210b]">
              {secondsLeft}
            </span>
            <span className="text-[9.5px] uppercase tracking-wider text-[#5a7058]">
              sec
            </span>
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-[16px] font-semibold text-[#0d210b]">
            {running ? activePhase.name : 'Ready when you are'}
          </p>
          <p className="mt-1 text-[12px] leading-[1.5] text-[#4a5e48]">
            Take one calm minute before your consultation or after a demanding
            task. Cycles completed:{' '}
            <strong className="tabular-nums text-[#173812]">{cycles}</strong>
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[6px] bg-[#173812] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#102a0c]"
        >
          {running ? (
            <>
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              Pause
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              Start Reset
            </>
          )}
        </button>
        <button
          type="button"
          onClick={() => handleReset()}
          aria-label="Reset breathing timer"
          className="inline-flex h-[36px] w-[36px] cursor-pointer items-center justify-center rounded-[6px] border border-[#cde1cc] bg-white text-[#173812] hover:bg-[#e8f8e8]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
