import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Check, RotateCcw, Sparkles, Lightbulb } from 'lucide-react';
import DynamicIslandHUD from '../components/DynamicIslandHUD';
import RoundCompleteSheet from '../components/RoundCompleteSheet';
import { useEngagement } from '../context/EngagementContext';
import { SPRING_SNAPPY, TAP_PROPS } from '../utils/motion';
import { playCardSwipe, playCorrect, playNearMiss, playTap } from '../utils/sensory';
import { useGameMusic } from '../utils/useGameMusic';
import gameData from '../data/present_simple_s_rule.json';

const SUBJECT_PRONOUNS = ['I', 'You', 'He', 'She', 'It', 'We', 'They'];
const S_RULE_CARDS = [
  { id: 'gets-s', label: 'Gets -s', value: true },
  { id: 'no-s', label: 'No -s', value: false }
];
const SUFFIX_CARDS = [
  { id: 'suf-s', label: '-s', value: 's' },
  { id: 'suf-es', label: '-es', value: 'es' },
  { id: 'suf-ies', label: '-ies', value: 'ies' }
];

const STAGES = [
  {
    id: 'stage_1_nouns_to_pronouns',
    title: 'Nouns to Pronouns',
    subtitle: 'My dog → It, You and I → We',
    icon: '🏷️',
    leftHeading: 'Nouns',
    rightHeading: 'Pronouns'
  },
  {
    id: 'stage_2_pronouns_to_s_rule',
    title: 'Pronouns & the S-Rule',
    subtitle: 'He / She / It vs. I / You / We / They',
    icon: '⚡',
    leftHeading: 'Pronouns',
    rightHeading: 'S-Rule'
  },
  {
    id: 'stage_3_nouns_pronouns_s_rule',
    title: 'Nouns & the S-Rule',
    subtitle: 'Which nouns take -s and which do not?',
    icon: '🔍',
    leftHeading: 'Nouns',
    rightHeading: 'S-Rule'
  },
  {
    id: 'stage_4_verbs_suffix_rules',
    title: 'Verb Endings (-s / -es / -ies)',
    subtitle: 'Match base verbs to their 3rd-person ending',
    icon: '✨',
    leftHeading: 'Base Verbs',
    rightHeading: 'Endings'
  },
  {
    id: 'stage_5_pronouns_with_verbs',
    title: 'Pronouns + Verbs',
    subtitle: 'Choose the right verb form for each pronoun',
    icon: '🎯',
    leftHeading: 'Pronoun',
    rightHeading: '4 Verb Forms'
  },
  {
    id: 'stage_6_nouns_with_verbs',
    title: 'Nouns + Verbs',
    subtitle: 'Choose the right verb form for each noun',
    icon: '🏆',
    leftHeading: 'Noun',
    rightHeading: '4 Verb Forms'
  }
];

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Generates the 4 conjugation options required for Stages 5 & 6:
 * 1) Base form (fly)  2) +s (flys)  3) +es (flyes)  4) +ies (flies / watchies)
 */
function buildFourVerbOptions(verb, correctVerb) {
  const base = verb;
  const withS = `${verb}s`;
  const withEs = `${verb}es`;
  const withIes = verb.endsWith('y') ? `${verb.slice(0, -1)}ies` : `${verb}ies`;

  const unique = [];
  for (const form of [base, withS, withEs, withIes]) {
    if (!unique.includes(form)) unique.push(form);
  }
  if (!unique.includes(correctVerb)) {
    unique[unique.length - 1] = correctVerb;
  }

  return shuffle(
    unique.map((form, idx) => ({
      id: `vopt-${verb}-${idx}-${form}`,
      label: form,
      value: form
    }))
  );
}

function buildStageSession(stageId) {
  if (stageId === 'stage_1_nouns_to_pronouns') {
    const items = shuffle(gameData.stage_1_nouns_to_pronouns.items).slice(0, 8);
    return {
      mode: 'batch',
      leftCards: items.map((item, i) => ({
        id: `s1-l-${i}-${item.noun}`,
        label: item.noun,
        expected: item.pronoun,
        meta: item
      })),
      rightCards: SUBJECT_PRONOUNS.map((p) => ({
        id: `s1-r-${p}`,
        label: p,
        value: p
      }))
    };
  }

  if (stageId === 'stage_2_pronouns_to_s_rule') {
    const items = shuffle(gameData.stage_2_pronouns_to_s_rule.items);
    return {
      mode: 'batch',
      leftCards: items.map((item, i) => ({
        id: `s2-l-${i}-${item.pronoun}`,
        label: item.pronoun,
        expected: item.gets_s,
        meta: item
      })),
      rightCards: S_RULE_CARDS
    };
  }

  if (stageId === 'stage_3_nouns_pronouns_s_rule') {
    const items = shuffle(gameData.stage_3_nouns_pronouns_s_rule.items).slice(0, 8);
    return {
      mode: 'batch',
      leftCards: items.map((item, i) => ({
        id: `s3-l-${i}-${item.noun}`,
        label: item.noun,
        expected: item.gets_s,
        meta: item
      })),
      rightCards: S_RULE_CARDS
    };
  }

  if (stageId === 'stage_4_verbs_suffix_rules') {
    const pool = gameData.stage_4_verbs_suffix_rules.items;
    const byS = shuffle(pool.filter((v) => v.suffix === 's')).slice(0, 3);
    const byEs = shuffle(pool.filter((v) => v.suffix === 'es')).slice(0, 3);
    const byIes = shuffle(pool.filter((v) => v.suffix === 'ies')).slice(0, 3);
    const items = shuffle([...byS, ...byEs, ...byIes]);
    return {
      mode: 'batch',
      leftCards: items.map((item, i) => ({
        id: `s4-l-${i}-${item.verb}`,
        label: item.verb,
        expected: item.suffix,
        meta: item
      })),
      rightCards: SUFFIX_CARDS
    };
  }

  if (stageId === 'stage_5_pronouns_with_verbs') {
    const items = shuffle(gameData.stage_5_pronouns_with_verbs.items).slice(0, 10);
    return {
      mode: 'sequential',
      rounds: items.map((item, i) => ({
        id: `s5-q-${i}`,
        leftCard: {
          id: `s5-l-${i}-${item.pronoun}`,
          label: item.pronoun,
          sublabel: `verb: ${item.verb}`,
          expected: item.correct_verb,
          meta: item
        },
        rightCards: buildFourVerbOptions(item.verb, item.correct_verb)
      }))
    };
  }

  // stage_6_nouns_with_verbs
  const items = shuffle(gameData.stage_6_nouns_with_verbs.items).slice(0, 10);
  return {
    mode: 'sequential',
    rounds: items.map((item, i) => ({
      id: `s6-q-${i}`,
      leftCard: {
        id: `s6-l-${i}-${item.noun}`,
        label: item.noun,
        sublabel: `verb: ${item.verb}`,
        expected: item.correct_verb,
        meta: item
      },
      rightCards: buildFourVerbOptions(item.verb, item.correct_verb)
    }))
  };
}

export default function PresentSimpleGame({ onExit }) {
  useGameMusic('sentences');
  const { awardXP, maybeTriggerMysteryChest, announce } = useEngagement();

  const [activeStageId, setActiveStageId] = useState(null); // null = Stage Selection Screen
  const [completedStages, setCompletedStages] = useState({});
  const [session, setSession] = useState(null);
  const [clearedLeftIds, setClearedLeftIds] = useState([]);
  const [seqIdx, setSeqIdx] = useState(0);

  // Central Drop Box slots
  const [slotLeft, setSlotLeft] = useState(null);
  const [slotRight, setSlotRight] = useState(null);
  const [boxStatus, setBoxStatus] = useState('idle'); // 'idle' | 'correct' | 'wrong'
  const [matchCaption, setMatchCaption] = useState('');

  const [combo, setCombo] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [banner, setBanner] = useState(null);
  const [stageDone, setStageDone] = useState(false);
  const [showClue, setShowClue] = useState(true);

  const dropZoneRef = useRef(null);
  const timerRef = useRef(null);
  const didDragRef = useRef(false);
  const slotLeftRef = useRef(null);
  const slotRightRef = useRef(null);
  const statusRef = useRef('idle');

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function startStage(stageId) {
    if (timerRef.current) clearTimeout(timerRef.current);
    playTap();
    setActiveStageId(stageId);
    setSession(buildStageSession(stageId));
    setClearedLeftIds([]);
    setSeqIdx(0);
    slotLeftRef.current = null;
    slotRightRef.current = null;
    statusRef.current = 'idle';
    setSlotLeft(null);
    setSlotRight(null);
    setBoxStatus('idle');
    setMatchCaption('');
    setCombo(0);
    setMistakes(0);
    setBanner(null);
    setStageDone(false);
    setShowClue(stageId === 'stage_4_verbs_suffix_rules');
  }

  function backToStageMenu() {
    if (timerRef.current) clearTimeout(timerRef.current);
    playTap();
    setActiveStageId(null);
    setSession(null);
    setBanner(null);
    setStageDone(false);
    setShowClue(false);
  }

  function formatSuccessFeedback(stageId, leftCard, rightCard) {
    if (stageId === 'stage_1_nouns_to_pronouns') {
      return `${leftCard.label} → ${rightCard.label} ✓`;
    }
    if (stageId === 'stage_2_pronouns_to_s_rule') {
      return `${leftCard.label} → ${rightCard.label} ✓`;
    }
    if (stageId === 'stage_3_nouns_pronouns_s_rule') {
      return `${leftCard.label} (${leftCard.meta.pronoun}) → ${rightCard.label} ✓`;
    }
    if (stageId === 'stage_4_verbs_suffix_rules') {
      return `${leftCard.label} + ${rightCard.label} = ${leftCard.meta.inflected} ✓`;
    }
    if (stageId === 'stage_5_pronouns_with_verbs') {
      return `${leftCard.label} ${rightCard.label} ✓`;
    }
    return `${leftCard.label} (${leftCard.meta.implied_pronoun}) ${rightCard.label} ✓`;
  }

  function formatErrorHint(stageId, leftCard) {
    if (stageId === 'stage_1_nouns_to_pronouns') {
      return `Think: who or what is "${leftCard.label}"? Try another pronoun!`;
    }
    if (stageId === 'stage_2_pronouns_to_s_rule') {
      return 'Remember: He / She / It get -s. I / You / We / They do not!';
    }
    if (stageId === 'stage_3_nouns_pronouns_s_rule') {
      return `Hint: "${leftCard.label}" = ${leftCard.meta.pronoun}. Does ${leftCard.meta.pronoun} get -s?`;
    }
    if (stageId === 'stage_4_verbs_suffix_rules') {
      return 'רמז: נגמר ב-y (אחרי עיצור) → ies • נגמר ב-h (ch/sh) או s/x/o → es • אחרת → s';
    }
    if (stageId === 'stage_5_pronouns_with_verbs') {
      return leftCard.meta.gets_s
        ? `"${leftCard.label}" מקבל תוספת! (y → ies • ch/sh/s/x/o → es • אחרת → s)`
        : `"${leftCard.label}" לא מקבל s — נשארים עם הפועל הרגיל!`;
    }
    return `"${leftCard.label}" = ${leftCard.meta.implied_pronoun}. ${
      leftCard.meta.gets_s
        ? 'He / She / It מקבל תוספת! (y → ies • ch/sh/s/x/o → es • אחרת → s)'
        : 'I / You / We / They לא מקבלים s — נשארים עם הפועל הרגיל!'
    }`;
  }

  function evaluatePair(leftCard, rightCard) {
    const isMatch = leftCard.expected === rightCard.value;

    if (isMatch) {
      const nextCombo = combo + 1;
      const msg = formatSuccessFeedback(activeStageId, leftCard, rightCard);
      statusRef.current = 'correct';
      setCombo(nextCombo);
      setBoxStatus('correct');
      setMatchCaption(msg);
      playCorrect(nextCombo);
      awardXP(nextCombo >= 3 ? 18 : 12, 3);
      setBanner(nextCombo >= 3 ? { type: 'fire', text: `🔥 ON FIRE! ${msg}` } : null);
      announce(msg);

      timerRef.current = setTimeout(() => {
        slotLeftRef.current = null;
        slotRightRef.current = null;
        statusRef.current = 'idle';
        setSlotLeft(null);
        setSlotRight(null);
        setBoxStatus('idle');
        setMatchCaption('');

        if (session.mode === 'batch') {
          const nextCleared = [...clearedLeftIds, leftCard.id];
          setClearedLeftIds(nextCleared);
          if (nextCleared.length >= session.leftCards.length) {
            setCompletedStages((prev) => ({ ...prev, [activeStageId]: true }));
            setStageDone(true);
            maybeTriggerMysteryChest(false);
          }
        } else {
          const nextIdx = seqIdx + 1;
          if (nextIdx >= session.rounds.length) {
            setSeqIdx(nextIdx);
            setCompletedStages((prev) => ({ ...prev, [activeStageId]: true }));
            setStageDone(true);
            maybeTriggerMysteryChest(false);
          } else {
            setSeqIdx(nextIdx);
          }
        }
      }, 640);
    } else {
      statusRef.current = 'wrong';
      setCombo(0);
      setMistakes((m) => m + 1);
      setBoxStatus('wrong');
      setMatchCaption('Not a match — try again!');
      playNearMiss();
      const hint = formatErrorHint(activeStageId, leftCard);
      setBanner({ type: 'coach', text: hint });
      announce(hint);

      timerRef.current = setTimeout(() => {
        slotLeftRef.current = null;
        slotRightRef.current = null;
        statusRef.current = 'idle';
        setSlotLeft(null);
        setSlotRight(null);
        setBoxStatus('idle');
        setMatchCaption('');
      }, 680);
    }
  }

  function placeLeftCard(card) {
    if (statusRef.current !== 'idle' || stageDone) return;
    playTap();
    slotLeftRef.current = card;
    setSlotLeft(card);
    if (slotRightRef.current) {
      evaluatePair(card, slotRightRef.current);
    }
  }

  function placeRightCard(card) {
    if (statusRef.current !== 'idle' || stageDone) return;
    playTap();
    slotRightRef.current = card;
    setSlotRight(card);
    if (slotLeftRef.current) {
      evaluatePair(slotLeftRef.current, card);
    }
  }

  function isOverDropZone(point) {
    const rect = dropZoneRef.current?.getBoundingClientRect();
    if (!rect) return false;
    const clientX = point.x - window.scrollX;
    const clientY = point.y - window.scrollY;
    return (
      clientX >= rect.left - 18 &&
      clientX <= rect.right + 18 &&
      clientY >= rect.top - 18 &&
      clientY <= rect.bottom + 18
    );
  }

  const activeStageMeta = STAGES.find((s) => s.id === activeStageId);
  const activeStageIdx = STAGES.findIndex((s) => s.id === activeStageId);
  const nextStageMeta = activeStageIdx >= 0 && activeStageIdx < STAGES.length - 1 ? STAGES[activeStageIdx + 1] : null;

  // Stage Selection Screen
  if (!activeStageId || !session) {
    const doneCount = Object.keys(completedStages).length;
    return (
      <div className="focus-shell">
        <DynamicIslandHUD
          progress={doneCount / STAGES.length}
          combo={0}
          statusBanner={null}
          onExit={onExit}
        />

        <div className="game-stage-container" style={{ maxWidth: 880 }}>
          <div className="story-card-hig" style={{ maxWidth: 880, textAlign: 'center', gap: '0.45rem' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#1E7E45' }}>
              Present Simple Matching Studio
            </span>
            <h1 style={{ fontSize: 'clamp(1.45rem, 1.1rem + 1.4vw, 2rem)' }}>He / She / It — S Rule</h1>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
              Choose a practice stage below. Drag or tap one card from each side into the center box to match!
            </p>
          </div>

          <div className="ps-stage-grid" role="list" aria-label="Present Simple Stages">
            {STAGES.map((stage, idx) => {
              const isDone = Boolean(completedStages[stage.id]);
              return (
                <motion.button
                  key={stage.id}
                  type="button"
                  role="listitem"
                  className={`ps-stage-card ${isDone ? 'ps-stage-card--done' : ''}`}
                  {...TAP_PROPS}
                  onClick={() => startStage(stage.id)}
                >
                  <div className="ps-stage-card__top">
                    <span className="ps-stage-card__icon" aria-hidden="true">{stage.icon}</span>
                    {isDone ? (
                      <span className="status-chip" style={{ color: 'var(--apple-green-dark)', background: 'rgba(46, 184, 100, 0.16)', fontSize: '0.76rem' }}>
                        <Check size={14} strokeWidth={2.6} /> Cleared
                      </span>
                    ) : (
                      <span className="tabular-nums" style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                        {idx + 1} / {STAGES.length}
                      </span>
                    )}
                  </div>
                  <h2 className="ps-stage-card__title">{stage.title}</h2>
                  <p className="ps-stage-card__sub">{stage.subtitle}</p>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Active Stage Play View
  const totalCount = session.mode === 'batch' ? session.leftCards.length : session.rounds.length;
  const completedCount = session.mode === 'batch' ? clearedLeftIds.length : seqIdx;
  const progress = totalCount > 0 ? completedCount / totalCount : 0;

  const visibleLeftCards =
    session.mode === 'batch'
      ? session.leftCards.filter((c) => !clearedLeftIds.includes(c.id))
      : session.rounds[seqIdx]
        ? [session.rounds[seqIdx].leftCard]
        : [];

  const visibleRightCards =
    session.mode === 'batch'
      ? session.rightCards
      : session.rounds[seqIdx]
        ? session.rounds[seqIdx].rightCards
        : [];

  const hasSuffixClues =
    activeStageId === 'stage_4_verbs_suffix_rules' ||
    activeStageId === 'stage_5_pronouns_with_verbs' ||
    activeStageId === 'stage_6_nouns_with_verbs';

  return (
    <div className="focus-shell">
      <DynamicIslandHUD
        progress={stageDone ? 1 : progress}
        combo={combo}
        statusBanner={banner}
        onExit={onExit}
      />

      <div className="game-stage-container" style={{ maxWidth: 1020 }}>
        {/* Stage Header Bar */}
        <div className="ps-topbar">
          <button type="button" className="btn-pill" onClick={backToStageMenu}>
            <ArrowLeft size={16} strokeWidth={2.2} />
            Stages
          </button>
          <div style={{ textAlign: 'center', minInlineSize: 0 }}>
            <h2 style={{ fontSize: 'clamp(1rem, 0.85rem + 0.7vw, 1.3rem)' }}>
              {activeStageMeta?.icon} {activeStageMeta?.title}
            </h2>
            <div className="tabular-nums" style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
              {completedCount} / {totalCount} matched
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
            {hasSuffixClues && (
              <button
                type="button"
                className="btn-pill"
                style={showClue ? { background: 'rgba(255, 204, 0, 0.22)', borderColor: 'rgba(217, 164, 4, 0.45)', color: '#7A4F00' } : undefined}
                onClick={() => {
                  playTap();
                  setShowClue((v) => !v);
                }}
              >
                <Lightbulb size={15} strokeWidth={2.2} />
                רמז
              </button>
            )}
            <button type="button" className="btn-pill" onClick={() => startStage(activeStageId)} aria-label="Restart Stage">
              <RotateCcw size={15} strokeWidth={2.2} />
              Reset
            </button>
          </div>
        </div>

        {/* Hebrew Clues Card for -s / -es / -ies */}
        {hasSuffixClues && showClue && (
          <div className="ps-clue-card glass-light" dir="rtl" aria-label="רמז לחוקי s es ies">
            <div className="ps-clue-card__title">
              <Lightbulb size={16} strokeWidth={2.2} color="#B27600" />
              <span>חוקי ה-s / es / ies (עבור He / She / It):</span>
            </div>
            <div className="ps-clue-pills">
              <div className="ps-clue-pill ps-clue-pill--ies">
                <strong>ies-</strong>
                <span>אם יש בסוף <b>y</b> (אחרי עיצור, כמו <em>cry → cries</em>) — מחליפים ל-<b>ies</b></span>
              </div>
              <div className="ps-clue-pill ps-clue-pill--es">
                <strong>es-</strong>
                <span>אם יש <b>h</b> (כמו <b>ch / sh</b>) או <b>s / x / o</b> (כמו <em>watch, wash, go</em>) — מוסיפים <b>es</b></span>
              </div>
              <div className="ps-clue-pill ps-clue-pill--s">
                <strong>s-</strong>
                <span>אם אין אף אחד מהם (כמו <em>play, run, eat</em>) — מוסיפים פשוט <b>s</b></span>
              </div>
            </div>
          </div>
        )}

        {/* 3-Zone Matching Arena: Left Cards | Central Target Drop Box | Right Cards */}
        <div className="ps-arena">
          {/* Left Column */}
          <section className="ps-column glass-light" aria-label={activeStageMeta?.leftHeading}>
            <div className="ps-column__heading">{activeStageMeta?.leftHeading}</div>
            <div className="ps-cards-stack">
              {visibleLeftCards.map((card) => {
                const isSelected = slotLeft?.id === card.id;
                return (
                  <motion.button
                    key={card.id}
                    type="button"
                    disabled={boxStatus !== 'idle'}
                    drag={boxStatus === 'idle'}
                    dragSnapToOrigin
                    onDragStart={() => {
                      didDragRef.current = true;
                      playCardSwipe();
                    }}
                    onDragEnd={(_, info) => {
                      setTimeout(() => {
                        didDragRef.current = false;
                      }, 60);
                      if (isOverDropZone(info.point)) {
                        placeLeftCard(card);
                      }
                    }}
                    whileDrag={{ scale: 1.07, zIndex: 40 }}
                    transition={SPRING_SNAPPY}
                    className={`ps-card ps-card--left ${isSelected ? 'ps-card--selected' : ''}`}
                    onClick={() => {
                      if (didDragRef.current) return;
                      placeLeftCard(card);
                    }}
                    aria-pressed={isSelected}
                  >
                    <span className="ps-card__main">{card.label}</span>
                    {card.sublabel && <span className="ps-card__sub">{card.sublabel}</span>}
                  </motion.button>
                );
              })}
            </div>
          </section>

          {/* Central Target Drop Box */}
          <motion.section
            ref={dropZoneRef}
            className={`ps-dropzone ${
              boxStatus === 'correct'
                ? 'ps-dropzone--correct'
                : boxStatus === 'wrong'
                  ? 'ps-dropzone--wrong'
                  : ''
            }`}
            animate={boxStatus === 'wrong' ? { x: [-8, 8, -6, 6, -3, 3, 0] } : { x: 0 }}
            transition={{ duration: 0.36 }}
            aria-label="Matching Drop Box"
          >
            <div className="ps-dropzone__title">
              <Sparkles size={15} strokeWidth={2.2} aria-hidden="true" />
              Matching Box
            </div>

            <div className="ps-dropzone__slots">
              <button
                type="button"
                className={`ps-slot ${slotLeft ? 'ps-slot--filled' : ''}`}
                disabled={!slotLeft || boxStatus !== 'idle'}
                onClick={() => {
                  if (statusRef.current === 'idle' && slotLeft) {
                    playTap();
                    slotLeftRef.current = null;
                    setSlotLeft(null);
                  }
                }}
              >
                {slotLeft ? (
                  <>
                    <span className="ps-slot__label">{slotLeft.label}</span>
                    {slotLeft.sublabel && <span className="ps-slot__sub">{slotLeft.sublabel}</span>}
                  </>
                ) : (
                  <span className="ps-slot__placeholder">Drop or tap Left</span>
                )}
              </button>

              <span className="ps-dropzone__plus" aria-hidden="true">+</span>

              <button
                type="button"
                className={`ps-slot ${slotRight ? 'ps-slot--filled' : ''}`}
                disabled={!slotRight || boxStatus !== 'idle'}
                onClick={() => {
                  if (statusRef.current === 'idle' && slotRight) {
                    playTap();
                    slotRightRef.current = null;
                    setSlotRight(null);
                  }
                }}
              >
                {slotRight ? (
                  <span className="ps-slot__label">{slotRight.label}</span>
                ) : (
                  <span className="ps-slot__placeholder">Drop or tap Right</span>
                )}
              </button>
            </div>

            <div
              className={`ps-dropzone__status ${
                boxStatus === 'correct'
                  ? 'ps-dropzone__status--correct'
                  : boxStatus === 'wrong'
                    ? 'ps-dropzone__status--wrong'
                    : ''
              }`}
              role="status"
            >
              {matchCaption || 'Drag or tap 1 card from each side'}
            </div>
          </motion.section>

          {/* Right Column */}
          <section className="ps-column glass-light" aria-label={activeStageMeta?.rightHeading}>
            <div className="ps-column__heading">{activeStageMeta?.rightHeading}</div>
            <div className="ps-cards-stack">
              {visibleRightCards.map((card) => {
                const isSelected = slotRight?.id === card.id;
                return (
                  <motion.button
                    key={card.id}
                    type="button"
                    disabled={boxStatus !== 'idle'}
                    drag={boxStatus === 'idle'}
                    dragSnapToOrigin
                    onDragStart={() => {
                      didDragRef.current = true;
                      playCardSwipe();
                    }}
                    onDragEnd={(_, info) => {
                      setTimeout(() => {
                        didDragRef.current = false;
                      }, 60);
                      if (isOverDropZone(info.point)) {
                        placeRightCard(card);
                      }
                    }}
                    whileDrag={{ scale: 1.07, zIndex: 40 }}
                    transition={SPRING_SNAPPY}
                    className={`ps-card ps-card--right ${isSelected ? 'ps-card--selected' : ''}`}
                    onClick={() => {
                      if (didDragRef.current) return;
                      placeRightCard(card);
                    }}
                    aria-pressed={isSelected}
                  >
                    <span className="ps-card__main">{card.label}</span>
                  </motion.button>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      <AnimatePresence>
        {stageDone && (
          <RoundCompleteSheet
            title={`${activeStageMeta?.title} Complete!`}
            subtitle={
              mistakes === 0
                ? `Flawless! All ${totalCount} pairs matched with zero mistakes.`
                : `Great job! Cleared all ${totalCount} pairs (${mistakes} ${mistakes === 1 ? 'miss' : 'misses'}).`
            }
            xpEarned={mistakes === 0 ? 50 : 30}
            nextLabel={nextStageMeta ? `Next: ${nextStageMeta.title}` : 'Replay Stage'}
            dashboardLabel="Stage Selection"
            onNext={() => startStage(nextStageMeta ? nextStageMeta.id : activeStageId)}
            onDashboard={backToStageMenu}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
