import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import DynamicIslandHUD from '../components/DynamicIslandHUD';
import RoundCompleteSheet from '../components/RoundCompleteSheet';
import { useEngagement } from '../context/EngagementContext';
import { TAP_PROPS } from '../utils/motion';
import { playCorrect, playNearMiss, playTap, playJackpot } from '../utils/sensory';
import { useGameMusic } from '../utils/useGameMusic';

const ROUND_LENGTH = 12;

const PRONOUN_ITEMS = [
  { subject: 'I', answer: 'dont' },
  { subject: 'You', answer: 'dont' },
  { subject: 'We', answer: 'dont' },
  { subject: 'They', answer: 'dont' },
  { subject: 'He', answer: 'doesnt' },
  { subject: 'She', answer: 'doesnt' },
  { subject: 'It', answer: 'doesnt' },
  { subject: 'He', answer: 'doesnt' },
  { subject: 'She', answer: 'doesnt' },
  { subject: 'It', answer: 'doesnt' },
  { subject: 'I', answer: 'dont' },
  { subject: 'They', answer: 'dont' }
];

const NAME_ITEMS = [
  { subject: 'My mom', answer: 'doesnt' },
  { subject: 'The children', answer: 'dont' },
  { subject: 'David', answer: 'doesnt' },
  { subject: 'You and I', answer: 'dont' },
  { subject: 'My dog', answer: 'doesnt' },
  { subject: 'The cats', answer: 'dont' },
  { subject: 'Sarah', answer: 'doesnt' },
  { subject: 'Dan and Tom', answer: 'dont' },
  { subject: 'My father', answer: 'doesnt' },
  { subject: 'The students', answer: 'dont' },
  { subject: 'Noa and Maya', answer: 'dont' },
  { subject: 'The teacher', answer: 'doesnt' },
  { subject: 'My brother', answer: 'doesnt' },
  { subject: 'The birds', answer: 'dont' },
  { subject: 'My mom and I', answer: 'dont' },
  { subject: 'Grandpa', answer: 'doesnt' },
  { subject: 'The baby', answer: 'doesnt' },
  { subject: 'My friends', answer: 'dont' },
  { subject: 'My sister', answer: 'doesnt' },
  { subject: 'The players', answer: 'dont' },
  { subject: 'Mr. Cohen', answer: 'doesnt' },
  { subject: 'Anna and I', answer: 'dont' },
  { subject: 'Your brothers', answer: 'dont' },
  { subject: 'The artist', answer: 'doesnt' }
];

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildQueue(levelKey) {
  const source = levelKey === 'pronouns' ? PRONOUN_ITEMS : NAME_ITEMS;
  return shuffle(source).slice(0, ROUND_LENGTH);
}

export default function DontDoesntSoccerGame({ onExit }) {
  useGameMusic('funk');
  const { awardXP, maybeTriggerMysteryChest, announce } = useEngagement();

  const [levelKey, setLevelKey] = useState('pronouns'); // 'pronouns' | 'names'
  const [queue, setQueue] = useState(() => buildQueue('pronouns'));
  const [idx, setIdx] = useState(0);
  const [goals, setGoals] = useState(0);
  const [combo, setCombo] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [banner, setBanner] = useState(null);

  // 'idle' | 'goal-left' | 'goal-right' | 'miss-left' | 'miss-right'
  const [ballState, setBallState] = useState('idle');
  const [flashText, setFlashText] = useState(null);

  const lockRef = useRef(false);
  const timerRef = useRef(null);

  const startLevel = useCallback((key) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    lockRef.current = false;
    setLevelKey(key);
    setQueue(buildQueue(key));
    setIdx(0);
    setGoals(0);
    setCombo(0);
    setMistakes(0);
    setBanner(null);
    setBallState('idle');
    setFlashText(null);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const current = queue[idx] || null;
  const isDone = queue.length > 0 && idx >= queue.length;

  const handleShoot = useCallback(
    (side) => {
      if (lockRef.current || !current || isDone) return;
      lockRef.current = true;
      const chosenAnswer = side === 'left' ? 'dont' : 'doesnt';

      if (chosenAnswer === current.answer) {
        const nextCombo = combo + 1;
        const nextGoals = goals + 1;
        setCombo(nextCombo);
        setGoals(nextGoals);
        setBallState(side === 'left' ? 'goal-left' : 'goal-right');
        setFlashText({ type: 'goal', label: 'GOAL!' });
        setBanner(nextCombo >= 3 ? { type: 'fire', text: '🔥 HAT TRICK! Keep scoring!' } : null);
        playCorrect(nextCombo);
        awardXP(12, 2);
        announce(`Goal! ${current.subject} ${chosenAnswer === 'dont' ? "don't" : "doesn't"}`);

        timerRef.current = setTimeout(() => {
          const nextIdx = idx + 1;
          setIdx(nextIdx);
          setBallState('idle');
          setFlashText(null);
          lockRef.current = false;
          if (nextIdx >= queue.length) {
            playJackpot();
            maybeTriggerMysteryChest(`Scored ${nextGoals} goals in Don't / Doesn't Goals!`);
          }
        }, 720);
      } else {
        setCombo(0);
        setMistakes((m) => m + 1);
        setBallState(side === 'left' ? 'miss-left' : 'miss-right');
        setFlashText({ type: 'miss', label: 'POST!' });
        setBanner({
          type: 'coach',
          text: `"${current.subject}" → ${current.answer === 'dont' ? "don't (I / You / We / They / Plural)" : "doesn't (He / She / It / Singular)"}`
        });
        playNearMiss();
        announce('Blocked! Try the other goal.');

        timerRef.current = setTimeout(() => {
          setBallState('idle');
          setFlashText(null);
          lockRef.current = false;
        }, 680);
      }
    },
    [current, isDone, combo, goals, idx, queue.length, awardXP, announce, maybeTriggerMysteryChest]
  );

  // Keyboard support: ArrowLeft / A -> Left Goal (don't), ArrowRight / D -> Right Goal (doesn't)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (isDone) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        handleShoot('left');
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        handleShoot('right');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleShoot, isDone]);

  const carrierAnimate = {
    idle: { left: '50%', top: '50%', x: '-50%', y: '-50%', scale: 1 },
    'goal-left': { left: '15%', top: '48%', x: '-50%', y: '-50%', scale: 0.92 },
    'goal-right': { left: '85%', top: '48%', x: '-50%', y: '-50%', scale: 0.92 },
    'miss-left': { left: ['24%', '34%'], top: ['34%', '52%'], x: '-50%', y: '-50%', scale: 0.96 },
    'miss-right': { left: ['76%', '66%'], top: ['34%', '52%'], x: '-50%', y: '-50%', scale: 0.96 }
  }[ballState];

  const ballSpin = {
    idle: { rotate: 0 },
    'goal-left': { rotate: -540 },
    'goal-right': { rotate: 540 },
    'miss-left': { rotate: -300 },
    'miss-right': { rotate: 300 }
  }[ballState];

  return (
    <div className="focus-shell">
      <DynamicIslandHUD
        progress={queue.length > 0 ? idx / queue.length : 0}
        combo={combo}
        banner={banner}
        onExit={onExit}
      />

      <main className="game-stage-container" style={{ maxWidth: 860, justifyContent: 'space-between' }}>
        {/* 2-Level Toggle */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          {[
            { id: 'pronouns', label: 'Level 1: Pronouns' },
            { id: 'names', label: 'Level 2: Names & Nouns' }
          ].map((lvl) => (
            <motion.button
              key={lvl.id}
              type="button"
              className="btn-pill"
              style={
                levelKey === lvl.id
                  ? { background: '#24A148', color: '#FFFFFF', borderColor: 'transparent' }
                  : {}
              }
              {...TAP_PROPS}
              onClick={() => {
                playTap();
                startLevel(lvl.id);
              }}
            >
              {lvl.label}
            </motion.button>
          ))}
        </div>

        {/* Compact Scoreboard Strip */}
        {current && !isDone && (
          <div className="soccer-scoreboard soccer-scoreboard--compact glass-light">
            <div className="soccer-scoreboard__meta tabular-nums">
              <span>Kick {idx + 1} / {queue.length}</span>
              <span className="soccer-scoreboard__hint">
                <strong>← don&apos;t</strong> &nbsp;•&nbsp; <strong>doesn&apos;t →</strong>
              </span>
              <span>⚽ Goals: {goals}</span>
            </div>
          </div>
        )}

        {/* Soccer Field with Left Goal (don't) and Right Goal (doesn't) */}
        <section className="soccer-pitch" aria-label="Soccer Field">
          {/* Pitch Markings */}
          <div className="soccer-pitch__midline" aria-hidden="true" />
          <div className="soccer-pitch__circle" aria-hidden="true" />
          <div className="soccer-pitch__box soccer-pitch__box--left" aria-hidden="true" />
          <div className="soccer-pitch__box soccer-pitch__box--right" aria-hidden="true" />

          {/* Left Goal Gate — DON'T */}
          <button
            type="button"
            className={[
              'soccer-gate soccer-gate--left',
              ballState === 'goal-left' ? 'soccer-gate--goal' : '',
              ballState === 'miss-left' ? 'soccer-gate--miss' : ''
            ].filter(Boolean).join(' ')}
            onClick={() => handleShoot('left')}
            aria-label="Shoot Left Goal: don't"
          >
            <span className="soccer-gate__net" aria-hidden="true" />
            <span className="soccer-gate__label">don&apos;t</span>
          </button>

          {/* Moving Subject Name + Soccer Ball Carrier */}
          {current && !isDone && (
            <motion.div
              className="soccer-ball-carrier"
              initial={false}
              animate={carrierAnimate}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            >
              {flashText ? (
                <div className={`soccer-flash soccer-flash--${flashText.type}`}>
                  {flashText.label}
                </div>
              ) : (
                <div className="soccer-ball-name" aria-live="polite">
                  {current.subject}
                </div>
              )}
              <motion.div
                className="soccer-ball"
                animate={ballSpin}
                transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                aria-hidden="true"
              >
                ⚽
              </motion.div>
            </motion.div>
          )}

          {/* Right Goal Gate — DOESN'T */}
          <button
            type="button"
            className={[
              'soccer-gate soccer-gate--right',
              ballState === 'goal-right' ? 'soccer-gate--goal' : '',
              ballState === 'miss-right' ? 'soccer-gate--miss' : ''
            ].filter(Boolean).join(' ')}
            onClick={() => handleShoot('right')}
            aria-label="Shoot Right Goal: doesn't"
          >
            <span className="soccer-gate__net" aria-hidden="true" />
            <span className="soccer-gate__label">doesn&apos;t</span>
          </button>
        </section>

        {/* Bottom Left / Right Shoot Controls */}
        <div className="thumb-bar glass-light blank-word-bar">
          <motion.button
            type="button"
            disabled={isDone}
            className="btn-tactile btn-surface blank-word-btn soccer-kick-btn"
            {...TAP_PROPS}
            onClick={() => handleShoot('left')}
          >
            <ArrowLeft size={20} strokeWidth={2.5} />
            <span>don&apos;t</span>
          </motion.button>
          <motion.button
            type="button"
            disabled={isDone}
            className="btn-tactile btn-surface blank-word-btn soccer-kick-btn"
            {...TAP_PROPS}
            onClick={() => handleShoot('right')}
          >
            <span>doesn&apos;t</span>
            <ArrowRight size={20} strokeWidth={2.5} />
          </motion.button>
        </div>
      </main>

      {isDone && (
        <RoundCompleteSheet
          title={levelKey === 'pronouns' ? 'Level 1 Complete! ⚽' : 'Level 2 Complete! 🏆'}
          subtitle={`You scored ${goals} goals with ${mistakes} ${mistakes === 1 ? 'miss' : 'misses'}!`}
          xpEarned={goals * 12}
          nextLabel={levelKey === 'pronouns' ? 'Play Level 2: Names' : 'Play Again'}
          dashboardLabel="Back to Dashboard"
          onNext={() => startLevel(levelKey === 'pronouns' ? 'names' : 'pronouns')}
          onDashboard={onExit}
        />
      )}
    </div>
  );
}
