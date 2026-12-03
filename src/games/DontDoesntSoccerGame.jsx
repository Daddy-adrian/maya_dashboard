import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { ArrowUp, ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';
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

// 4 patrolling defenders: 2 on left side, 2 on right side
const INITIAL_DEFENDERS = [
  { id: 'd1', num: 4, x: 24, y: 24, vx: 6, vy: 28, minX: 19, maxX: 31, minY: 14, maxY: 86, color: '#E5484D' },
  { id: 'd2', num: 7, x: 36, y: 74, vx: -7, vy: -24, minX: 31, maxX: 43, minY: 14, maxY: 86, color: '#E5484D' },
  { id: 'd3', num: 9, x: 64, y: 26, vx: 7, vy: 24, minX: 57, maxX: 69, minY: 14, maxY: 86, color: '#2563EB' },
  { id: 'd4', num: 11, x: 76, y: 76, vx: -6, vy: -28, minX: 69, maxX: 81, minY: 14, maxY: 86, color: '#2563EB' }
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
  const [blocks, setBlocks] = useState(0);
  const [banner, setBanner] = useState(null);
  const [gateFlash, setGateFlash] = useState(null); // { side: 'left'|'right', type: 'goal'|'miss' }
  const [flashText, setFlashText] = useState(null); // { type: 'goal'|'miss', label: string }

  // Live 60fps simulation refs (zero React re-renders per frame)
  const ballPosRef = useRef({ x: 50, y: 50, rot: 0 });
  const defendersRef = useRef(INITIAL_DEFENDERS.map((d) => ({ ...d })));
  const keysRef = useRef({ up: false, down: false, left: false, right: false });
  const pausedRef = useRef(false);
  const timerRef = useRef(null);

  // DOM refs for direct 60fps positioning
  const carrierElRef = useRef(null);
  const ballIconElRef = useRef(null);
  const defenderElsRef = useRef({});
  const pitchElRef = useRef(null);

  // Latest React state refs for inside RAF loop
  const stateRef = useRef({ idx: 0, goals: 0, combo: 0, queue });
  useEffect(() => {
    stateRef.current = { idx, goals, combo, queue };
  }, [idx, goals, combo, queue]);

  const syncPositionsToDom = useCallback(() => {
    const b = ballPosRef.current;
    if (carrierElRef.current) {
      carrierElRef.current.style.left = `${b.x}%`;
      carrierElRef.current.style.top = `${b.y}%`;
    }
    if (ballIconElRef.current) {
      ballIconElRef.current.style.transform = `rotate(${Math.round(b.rot)}deg)`;
    }
    for (const d of defendersRef.current) {
      const el = defenderElsRef.current[d.id];
      if (el) {
        el.style.left = `${d.x}%`;
        el.style.top = `${d.y}%`;
      }
    }
  }, []);

  const resetBallCenter = useCallback(() => {
    ballPosRef.current = { x: 50, y: 50, rot: 0 };
    syncPositionsToDom();
  }, [syncPositionsToDom]);

  const startLevel = useCallback(
    (key) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      pausedRef.current = false;
      keysRef.current = { up: false, down: false, left: false, right: false };
      defendersRef.current = INITIAL_DEFENDERS.map((d) => ({ ...d }));
      const nextQueue = buildQueue(key);
      setLevelKey(key);
      setQueue(nextQueue);
      setIdx(0);
      setGoals(0);
      setCombo(0);
      setMistakes(0);
      setBlocks(0);
      setBanner(null);
      setGateFlash(null);
      setFlashText(null);
      ballPosRef.current = { x: 50, y: 50, rot: 0 };
      requestAnimationFrame(syncPositionsToDom);
    },
    [syncPositionsToDom]
  );

  useEffect(() => {
    syncPositionsToDom();
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [syncPositionsToDom]);

  const current = queue[idx] || null;
  const isDone = queue.length > 0 && idx >= queue.length;

  // Handle scoring into left ('dont') or right ('doesnt') goal
  const triggerGoalAttempt = useCallback(
    (side) => {
      const { idx: curIdx, goals: curGoals, combo: curCombo, queue: curQueue } = stateRef.current;
      const item = curQueue[curIdx];
      if (!item || pausedRef.current) return;

      pausedRef.current = true;
      keysRef.current = { up: false, down: false, left: false, right: false };
      const chosen = side === 'left' ? 'dont' : 'doesnt';

      if (chosen === item.answer) {
        const nextCombo = curCombo + 1;
        const nextGoals = curGoals + 1;
        setCombo(nextCombo);
        setGoals(nextGoals);
        setGateFlash({ side, type: 'goal' });
        setFlashText({ type: 'goal', label: 'GOAL! ⚽' });
        setBanner(nextCombo >= 3 ? { type: 'fire', text: '🔥 HAT TRICK! Keep dribbling!' } : null);
        playCorrect(nextCombo);
        awardXP(12, 2);
        announce(`Goal! ${item.subject} ${chosen === 'dont' ? "don't" : "doesn't"}`);

        timerRef.current = setTimeout(() => {
          const nextIdx = curIdx + 1;
          setIdx(nextIdx);
          setGateFlash(null);
          setFlashText(null);
          resetBallCenter();
          pausedRef.current = false;
          if (nextIdx >= curQueue.length) {
            playJackpot();
            maybeTriggerMysteryChest(`Scored ${nextGoals} goals in Don't / Doesn't Goals!`);
          }
        }, 720);
      } else {
        setCombo(0);
        setMistakes((m) => m + 1);
        setGateFlash({ side, type: 'miss' });
        setFlashText({ type: 'miss', label: 'WRONG GATE!' });
        setBanner({
          type: 'coach',
          text: `"${item.subject}" → ${item.answer === 'dont' ? "don't (Left Gate)" : "doesn't (Right Gate)"}`
        });
        playNearMiss();
        announce('Wrong gate! Try the other side.');

        timerRef.current = setTimeout(() => {
          setGateFlash(null);
          setFlashText(null);
          resetBallCenter();
          pausedRef.current = false;
        }, 750);
      }
    },
    [awardXP, announce, maybeTriggerMysteryChest, resetBallCenter]
  );

  // Handle defender block / tackle
  const triggerDefenderBlock = useCallback(() => {
    if (pausedRef.current) return;
    pausedRef.current = true;
    keysRef.current = { up: false, down: false, left: false, right: false };
    setCombo(0);
    setBlocks((b) => b + 1);
    setFlashText({ type: 'miss', label: 'BLOCKED!' });
    setBanner({ type: 'coach', text: 'Blocked by defender! Dodge around them!' });
    playNearMiss();
    announce('Blocked by defender!');

    timerRef.current = setTimeout(() => {
      setFlashText(null);
      resetBallCenter();
      pausedRef.current = false;
    }, 620);
  }, [announce, resetBallCenter]);

  // 60fps Game Loop (moving defenders + 4-way player dribbling + collision)
  useEffect(() => {
    if (isDone) return undefined;
    let rafId = null;
    let lastTime = performance.now();

    const tick = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      // Always animate defenders gently so the field feels alive
      for (const d of defendersRef.current) {
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        if (d.x < d.minX) {
          d.x = d.minX;
          d.vx = Math.abs(d.vx);
        } else if (d.x > d.maxX) {
          d.x = d.maxX;
          d.vx = -Math.abs(d.vx);
        }
        if (d.y < d.minY) {
          d.y = d.minY;
          d.vy = Math.abs(d.vy);
        } else if (d.y > d.maxY) {
          d.y = d.maxY;
          d.vy = -Math.abs(d.vy);
        }
      }

      if (!pausedRef.current) {
        const k = keysRef.current;
        let dx = (k.right ? 1 : 0) - (k.left ? 1 : 0);
        let dy = (k.down ? 1 : 0) - (k.up ? 1 : 0);

        if (dx !== 0 || dy !== 0) {
          const len = Math.hypot(dx, dy);
          dx /= len;
          dy /= len;
          const speedX = 44; // % per second horizontally
          const speedY = 62; // % per second vertically (accounts for 16:9 aspect)
          const b = ballPosRef.current;
          b.x = Math.max(6, Math.min(94, b.x + dx * speedX * dt));
          b.y = Math.max(11, Math.min(89, b.y + dy * speedY * dt));
          b.rot += (dx !== 0 ? dx : dy) * 340 * dt;
        }

        const b = ballPosRef.current;

        // Check Goal Gates (Left: x <= 14 & y in [22, 78], Right: x >= 86 & y in [22, 78])
        if (b.x <= 14 && b.y >= 22 && b.y <= 78) {
          triggerGoalAttempt('left');
        } else if (b.x >= 86 && b.y >= 22 && b.y <= 78) {
          triggerGoalAttempt('right');
        } else {
          // Check collision with any defender (ellipse accounting for 16:9 pitch ratio)
          for (const d of defendersRef.current) {
            const distX = (b.x - d.x) * 1.15;
            const distY = (b.y - d.y) * 0.68;
            if (Math.hypot(distX, distY) < 6.2) {
              triggerDefenderBlock();
              break;
            }
          }
        }
      }

      syncPositionsToDom();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isDone, syncPositionsToDom, triggerGoalAttempt, triggerDefenderBlock]);

  // Keyboard 4-way controls (Arrow keys + WASD)
  useEffect(() => {
    const mapKey = (key) => {
      if (key === 'ArrowUp' || key === 'w' || key === 'W') return 'up';
      if (key === 'ArrowDown' || key === 's' || key === 'S') return 'down';
      if (key === 'ArrowLeft' || key === 'a' || key === 'A') return 'left';
      if (key === 'ArrowRight' || key === 'd' || key === 'D') return 'right';
      return null;
    };

    const onKeyDown = (e) => {
      const dir = mapKey(e.key);
      if (!dir) return;
      e.preventDefault();
      keysRef.current[dir] = true;
    };
    const onKeyUp = (e) => {
      const dir = mapKey(e.key);
      if (!dir) return;
      keysRef.current[dir] = false;
    };
    const onBlur = () => {
      keysRef.current = { up: false, down: false, left: false, right: false };
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  const bindDpad = (dir) => ({
    onPointerDown: (e) => {
      e.preventDefault();
      keysRef.current[dir] = true;
    },
    onPointerUp: () => {
      keysRef.current[dir] = false;
    },
    onPointerLeave: () => {
      keysRef.current[dir] = false;
    },
    onPointerCancel: () => {
      keysRef.current[dir] = false;
    }
  });

  return (
    <div className="focus-shell">
      <DynamicIslandHUD
        progress={queue.length > 0 ? idx / queue.length : 0}
        combo={combo}
        banner={banner}
        onExit={onExit}
      />

      <main className="game-stage-container" style={{ maxWidth: 880, justifyContent: 'space-between' }}>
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
              <span>Goal {idx + 1} / {queue.length}</span>
              <span className="soccer-scoreboard__hint">
                Move with <strong>↑ ↓ ← →</strong> &amp; dodge defenders!
              </span>
              <span>⚽ {goals} • 🛡️ {blocks}</span>
            </div>
          </div>
        )}

        {/* Soccer Field with Left Goal (don't), Right Goal (doesn't), Moving Defenders & 4-Way Ball */}
        <section ref={pitchElRef} className="soccer-pitch" aria-label="Soccer Field">
          {/* Pitch Markings */}
          <div className="soccer-pitch__midline" aria-hidden="true" />
          <div className="soccer-pitch__circle" aria-hidden="true" />
          <div className="soccer-pitch__box soccer-pitch__box--left" aria-hidden="true" />
          <div className="soccer-pitch__box soccer-pitch__box--right" aria-hidden="true" />

          {/* Left Goal Gate — DON'T */}
          <div
            className={[
              'soccer-gate soccer-gate--left',
              gateFlash?.side === 'left' && gateFlash?.type === 'goal' ? 'soccer-gate--goal' : '',
              gateFlash?.side === 'left' && gateFlash?.type === 'miss' ? 'soccer-gate--miss' : ''
            ].filter(Boolean).join(' ')}
            aria-label="Left Goal: don't"
          >
            <span className="soccer-gate__net" aria-hidden="true" />
            <span className="soccer-gate__label">don&apos;t</span>
          </div>

          {/* 4 Patrolling Defenders */}
          {INITIAL_DEFENDERS.map((d) => (
            <div
              key={d.id}
              ref={(el) => {
                if (el) defenderElsRef.current[d.id] = el;
              }}
              className="soccer-defender"
              style={{ left: `${d.x}%`, top: `${d.y}%`, '--jersey': d.color }}
              aria-hidden="true"
            >
              <span className="soccer-defender__head" />
              <span className="soccer-defender__shirt">{d.num}</span>
            </div>
          ))}

          {/* Moving Subject Name + Soccer Ball Carrier */}
          {current && !isDone && (
            <div ref={carrierElRef} className="soccer-ball-carrier" style={{ left: '50%', top: '50%' }}>
              {flashText ? (
                <div className={`soccer-flash soccer-flash--${flashText.type}`}>
                  {flashText.label}
                </div>
              ) : (
                <div className="soccer-ball-name" aria-live="polite">
                  {current.subject}
                </div>
              )}
              <div ref={ballIconElRef} className="soccer-ball" aria-hidden="true">
                ⚽
              </div>
            </div>
          )}

          {/* Right Goal Gate — DOESN'T */}
          <div
            className={[
              'soccer-gate soccer-gate--right',
              gateFlash?.side === 'right' && gateFlash?.type === 'goal' ? 'soccer-gate--goal' : '',
              gateFlash?.side === 'right' && gateFlash?.type === 'miss' ? 'soccer-gate--miss' : ''
            ].filter(Boolean).join(' ')}
            aria-label="Right Goal: doesn't"
          >
            <span className="soccer-gate__net" aria-hidden="true" />
            <span className="soccer-gate__label">doesn&apos;t</span>
          </div>
        </section>

        {/* 4-Way Touch & Mouse D-Pad Controls */}
        <div className="soccer-dpad-bar glass-light" aria-label="Movement Controls">
          <button type="button" className="soccer-dpad-btn" aria-label="Move Left" {...bindDpad('left')}>
            <ArrowLeft size={22} strokeWidth={2.5} />
          </button>
          <div className="soccer-dpad-mid">
            <button type="button" className="soccer-dpad-btn" aria-label="Move Up" {...bindDpad('up')}>
              <ArrowUp size={22} strokeWidth={2.5} />
            </button>
            <button type="button" className="soccer-dpad-btn" aria-label="Move Down" {...bindDpad('down')}>
              <ArrowDown size={22} strokeWidth={2.5} />
            </button>
          </div>
          <button type="button" className="soccer-dpad-btn" aria-label="Move Right" {...bindDpad('right')}>
            <ArrowRight size={22} strokeWidth={2.5} />
          </button>
        </div>
      </main>

      {isDone && (
        <RoundCompleteSheet
          title={levelKey === 'pronouns' ? 'Level 1 Complete! ⚽' : 'Level 2 Complete! 🏆'}
          subtitle={`Scored ${goals} goals • Wrong gates: ${mistakes} • Blocked: ${blocks}`}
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
