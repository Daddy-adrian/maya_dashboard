import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, RotateCcw, Lightbulb } from 'lucide-react';
import DynamicIslandHUD from '../components/DynamicIslandHUD';
import RoundCompleteSheet from '../components/RoundCompleteSheet';
import { useEngagement } from '../context/EngagementContext';
import { TAP_PROPS } from '../utils/motion';
import { playCorrect, playNearMiss, playTap } from '../utils/sensory';
import { useGameMusic } from '../utils/useGameMusic';
import gameData from '../data/present_simple_s_rule.json';

const STAGES = [
  {
    id: 'stage_1_nouns_to_pronouns',
    title: 'Nouns to Pronouns',
    subtitle: 'My dog → It, You and I → We',
    icon: '🏷️'
  },
  {
    id: 'stage_2_pronouns_to_s_rule',
    title: 'Pronouns & the S-Rule',
    subtitle: 'He / She / It vs. I / You / We / They',
    icon: '⚡'
  },
  {
    id: 'stage_3_nouns_pronouns_s_rule',
    title: 'Nouns & the S-Rule',
    subtitle: 'Which nouns take -s and which do not?',
    icon: '🔍'
  },
  {
    id: 'stage_4_verbs_suffix_rules',
    title: 'Verb Endings (-s / -es / -ies)',
    subtitle: 'Learn -ies, -es, and -s step by step by tapping & transforming verbs',
    icon: '✨'
  },
  {
    id: 'stage_4b_mixed_endings_match',
    title: 'Mixed Endings Match',
    subtitle: 'Match mixed verbs to -s, -es, or -ies',
    icon: '🔀'
  },
  {
    id: 'stage_5_pronouns_with_verbs',
    title: 'Pronouns + Verbs',
    subtitle: 'Find the pronoun and its right verb form',
    icon: '🎯'
  },
  {
    id: 'stage_6_nouns_with_verbs',
    title: 'Nouns + Verbs',
    subtitle: 'Find the noun and its right verb form',
    icon: '🏆'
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
      side: 'right',
      tag: 'Verb',
      label: form,
      value: form
    }))
  );
}

function buildStageSession(stageId) {
  if (stageId === 'stage_1_nouns_to_pronouns') {
    const items = shuffle(gameData.stage_1_nouns_to_pronouns.items).slice(0, 6);
    const cards = [];
    items.forEach((item, i) => {
      cards.push({
        id: `s1-l-${i}-${item.noun}`,
        side: 'left',
        tag: 'Noun',
        label: item.noun,
        expected: item.pronoun,
        meta: item
      });
      cards.push({
        id: `s1-r-${i}-${item.pronoun}`,
        side: 'right',
        tag: 'Pronoun',
        label: item.pronoun,
        value: item.pronoun
      });
    });
    return { mode: 'grid-pairs', totalPairs: items.length, cards: shuffle(cards) };
  }

  if (stageId === 'stage_2_pronouns_to_s_rule') {
    const items = shuffle(gameData.stage_2_pronouns_to_s_rule.items);
    const cards = [];
    items.forEach((item, i) => {
      cards.push({
        id: `s2-l-${i}-${item.pronoun}`,
        side: 'left',
        tag: 'Pronoun',
        label: item.pronoun,
        expected: item.gets_s,
        meta: item
      });
      cards.push({
        id: `s2-r-${i}-${item.gets_s ? 's' : 'nos'}`,
        side: 'right',
        tag: 'Rule',
        label: item.gets_s ? 's' : 'no s',
        value: item.gets_s
      });
    });
    return { mode: 'grid-pairs', totalPairs: items.length, cards: shuffle(cards) };
  }

  if (stageId === 'stage_3_nouns_pronouns_s_rule') {
    const pool = gameData.stage_3_nouns_pronouns_s_rule.items;
    const yesItems = shuffle(pool.filter((x) => x.gets_s)).slice(0, 3);
    const noItems = shuffle(pool.filter((x) => !x.gets_s)).slice(0, 3);
    const items = shuffle([...yesItems, ...noItems]);
    const cards = [];
    items.forEach((item, i) => {
      cards.push({
        id: `s3-l-${i}-${item.noun}`,
        side: 'left',
        tag: 'Noun',
        label: item.noun,
        expected: item.gets_s,
        meta: item
      });
      cards.push({
        id: `s3-r-${i}-${item.gets_s ? 's' : 'nos'}`,
        side: 'right',
        tag: 'Rule',
        label: item.gets_s ? 's' : 'no s',
        value: item.gets_s
      });
    });
    return { mode: 'grid-pairs', totalPairs: items.length, cards: shuffle(cards) };
  }

  if (stageId === 'stage_4_verbs_suffix_rules') {
    const pool = gameData.stage_4_verbs_suffix_rules.items;
    const allIes = pool.filter((v) => v.suffix === 'ies');
    const allEs = pool.filter((v) => v.suffix === 'es');
    const esChSh = allEs.filter((v) => v.verb.endsWith('ch') || v.verb.endsWith('sh'));
    const esSX = allEs.filter((v) => v.verb.endsWith('s') || v.verb.endsWith('x'));
    const esO = allEs.filter((v) => v.verb.endsWith('o'));
    // Exclude vowel+y verbs (play, buy, pay, stay, enjoy) from core teaching rounds so the y -> ies rule stays crystal clear
    const cleanS = pool.filter((v) => v.suffix === 's' && !v.verb.endsWith('y'));

    const buildPhase = ({ key, suffix, title, ruleFrom, ruleTo, ruleEn, wrongHint, nextLabel, highlightEndings, targets, distractors }) => ({
      key,
      suffix,
      title,
      ruleFrom,
      ruleTo,
      ruleEn,
      wrongHint,
      nextLabel,
      highlightEndings,
      targetCount: targets.length,
      cards: shuffle(
        [...targets, ...distractors].map((item, idx) => ({
          id: `teach-${key}-${idx}-${item.verb}`,
          verb: item.verb,
          inflected: item.inflected,
          suffix: item.suffix,
          isTarget: targets.some((t) => t.verb === item.verb)
        }))
      )
    });

    const phaseIes = buildPhase({
      key: 'ies',
      suffix: 'ies',
      title: 'Step 1 of 5',
      ruleFrom: 'y',
      ruleTo: 'ies',
      ruleEn: 'y → ies',
      wrongHint: 'y → ies',
      nextLabel: 'Next: ch / sh → es',
      highlightEndings: ['y'],
      targets: shuffle(allIes).slice(0, 6),
      distractors: [...shuffle(allEs).slice(0, 3), ...shuffle(cleanS).slice(0, 3)]
    });

    const phaseEsChSh = buildPhase({
      key: 'es-ch-sh',
      suffix: 'es',
      title: 'Step 2 of 5',
      ruleFrom: 'ch / sh',
      ruleTo: 'es',
      ruleEn: 'ch / sh → es',
      wrongHint: 'ch / sh → es',
      nextLabel: 'Next: s / x → es',
      highlightEndings: ['ch', 'sh'],
      targets: shuffle(esChSh),
      distractors: [...shuffle(allIes).slice(0, 3), ...shuffle(cleanS).slice(0, 3)]
    });

    const phaseEsSX = buildPhase({
      key: 'es-s-x',
      suffix: 'es',
      title: 'Step 3 of 5',
      ruleFrom: 's / x',
      ruleTo: 'es',
      ruleEn: 's / x → es',
      wrongHint: 's / x → es',
      nextLabel: 'Next: o → es',
      highlightEndings: ['ss', 's', 'x'],
      targets: shuffle(esSX),
      distractors: [...shuffle(allIes).slice(0, 3), ...shuffle(cleanS).slice(0, 5)]
    });

    const phaseEsO = buildPhase({
      key: 'es-o',
      suffix: 'es',
      title: 'Step 4 of 5',
      ruleFrom: 'o',
      ruleTo: 'es',
      ruleEn: 'o → es',
      wrongHint: 'o → es',
      nextLabel: 'Next: + s',
      highlightEndings: ['o'],
      targets: shuffle(esO),
      distractors: [...shuffle(allIes).slice(0, 3), ...shuffle(cleanS).slice(0, 3)]
    });

    const phaseS = buildPhase({
      key: 's',
      suffix: 's',
      title: 'Step 5 of 5',
      ruleFrom: 'other',
      ruleTo: 's',
      ruleEn: 'other → s',
      wrongHint: 'no y / no h, s, x, o → s',
      nextLabel: 'Finish Stage',
      highlightEndings: [],
      targets: shuffle(cleanS).slice(0, 6),
      distractors: [...shuffle(allIes).slice(0, 3), ...shuffle(allEs).slice(0, 3)]
    });

    const phases = [phaseIes, phaseEsChSh, phaseEsSX, phaseEsO, phaseS];
    const totalTargets = phases.reduce((sum, p) => sum + p.targetCount, 0);
    return { mode: 'teach-endings', totalPairs: totalTargets, phases };
  }

  if (stageId === 'stage_4b_mixed_endings_match') {
    const pool = gameData.stage_4_verbs_suffix_rules.items;
    const byS = shuffle(pool.filter((v) => v.suffix === 's' && !v.verb.endsWith('y'))).slice(0, 2);
    const byEs = shuffle(pool.filter((v) => v.suffix === 'es')).slice(0, 2);
    const byIes = shuffle(pool.filter((v) => v.suffix === 'ies')).slice(0, 2);
    const items = shuffle([...byS, ...byEs, ...byIes]);
    const cards = [];
    items.forEach((item, i) => {
      cards.push({
        id: `s4b-l-${i}-${item.verb}`,
        side: 'left',
        tag: 'Verb',
        label: item.verb,
        expected: item.suffix,
        meta: item
      });
      cards.push({
        id: `s4b-r-${i}-${item.suffix}`,
        side: 'right',
        tag: 'Ending',
        label: `-${item.suffix}`,
        value: item.suffix
      });
    });
    return { mode: 'grid-pairs', totalPairs: items.length, cards: shuffle(cards) };
  }

  if (stageId === 'stage_5_pronouns_with_verbs') {
    const items = shuffle(gameData.stage_5_pronouns_with_verbs.items).slice(0, 10);
    return {
      mode: 'grid-rounds',
      totalPairs: items.length,
      rounds: items.map((item, i) => {
        const subjectCard = {
          id: `s5-l-${i}-${item.pronoun}`,
          side: 'left',
          tag: 'Pronoun',
          label: item.pronoun,
          sublabel: `verb: ${item.verb}`,
          expected: item.correct_verb,
          meta: item
        };
        const verbCards = buildFourVerbOptions(item.verb, item.correct_verb);
        return { id: `s5-r-${i}`, cards: shuffle([subjectCard, ...verbCards]) };
      })
    };
  }

  // stage_6_nouns_with_verbs
  const items = shuffle(gameData.stage_6_nouns_with_verbs.items).slice(0, 10);
  return {
    mode: 'grid-rounds',
    totalPairs: items.length,
    rounds: items.map((item, i) => {
      const subjectCard = {
        id: `s6-l-${i}-${item.noun}`,
        side: 'left',
        tag: 'Noun',
        label: item.noun,
        sublabel: `verb: ${item.verb}`,
        expected: item.correct_verb,
        meta: item
      };
      const verbCards = buildFourVerbOptions(item.verb, item.correct_verb);
      return { id: `s6-r-${i}`, cards: shuffle([subjectCard, ...verbCards]) };
    })
  };
}

export default function PresentSimpleGame({ onExit }) {
  useGameMusic('sentences');
  const { awardXP, maybeTriggerMysteryChest, announce } = useEngagement();

  const [activeStageId, setActiveStageId] = useState(null);
  const [completedStages, setCompletedStages] = useState({});
  const [session, setSession] = useState(null);
  const [clearedIds, setClearedIds] = useState([]);
  const [pairsMatched, setPairsMatched] = useState(0);
  const [roundIdx, setRoundIdx] = useState(0);

  // Two-card grid selection state
  const [pickedCards, setPickedCards] = useState([]); // up to 2 cards
  const [evalState, setEvalState] = useState('idle'); // 'idle' | 'correct' | 'wrong'
  const [feedbackMsg, setFeedbackMsg] = useState('');

  const [combo, setCombo] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [banner, setBanner] = useState(null);
  const [stageDone, setStageDone] = useState(false);
  const [showClue, setShowClue] = useState(false);

  // Stage 4 teach-endings state
  const [teachPhaseIdx, setTeachPhaseIdx] = useState(0);
  const [transformedIds, setTransformedIds] = useState([]);
  const [wrongTeachId, setWrongTeachId] = useState(null);
  // Center spotlight animation: { card, phase: 'blue' | 'red' | 'green' } | null
  const [spotlight, setSpotlight] = useState(null);

  const pickedRef = useRef([]);
  const statusRef = useRef('idle');
  const timerRef = useRef(null);
  const spotlightRedTimerRef = useRef(null);
  const spotlightTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (spotlightRedTimerRef.current) clearTimeout(spotlightRedTimerRef.current);
      if (spotlightTimerRef.current) clearTimeout(spotlightTimerRef.current);
    };
  }, []);

  function startStage(stageId) {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (spotlightRedTimerRef.current) clearTimeout(spotlightRedTimerRef.current);
    if (spotlightTimerRef.current) clearTimeout(spotlightTimerRef.current);
    playTap();
    pickedRef.current = [];
    statusRef.current = 'idle';
    setActiveStageId(stageId);
    setSession(buildStageSession(stageId));
    setClearedIds([]);
    setPairsMatched(0);
    setRoundIdx(0);
    setTeachPhaseIdx(0);
    setTransformedIds([]);
    setWrongTeachId(null);
    setSpotlight(null);
    setPickedCards([]);
    setEvalState('idle');
    setFeedbackMsg('');
    setCombo(0);
    setMistakes(0);
    setBanner(null);
    setStageDone(false);
    setShowClue(false);
  }

  function backToStageMenu() {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (spotlightRedTimerRef.current) clearTimeout(spotlightRedTimerRef.current);
    if (spotlightTimerRef.current) clearTimeout(spotlightTimerRef.current);
    playTap();
    pickedRef.current = [];
    statusRef.current = 'idle';
    setActiveStageId(null);
    setSession(null);
    setSpotlight(null);
    setBanner(null);
    setStageDone(false);
    setShowClue(false);
  }

  function formatSuccess(stageId, leftCard, rightCard) {
    if (stageId === 'stage_1_nouns_to_pronouns') return `${leftCard.label} → ${rightCard.label} ✓`;
    if (stageId === 'stage_2_pronouns_to_s_rule') return `${leftCard.label} → ${rightCard.label} ✓`;
    if (stageId === 'stage_3_nouns_pronouns_s_rule') {
      return `${leftCard.label} (${leftCard.meta.pronoun}) → ${rightCard.label} ✓`;
    }
    if (stageId === 'stage_4_verbs_suffix_rules' || stageId === 'stage_4b_mixed_endings_match') {
      return `${leftCard.label} + ${rightCard.label} = ${leftCard.meta.inflected} ✓`;
    }
    if (stageId === 'stage_5_pronouns_with_verbs') return `${leftCard.label} ${rightCard.label} ✓`;
    return `${leftCard.label} (${leftCard.meta.implied_pronoun}) ${rightCard.label} ✓`;
  }

  function formatHint(stageId, leftCard, sameSide) {
    if (sameSide) {
      return 'Pick 1 blue card + 1 green card';
    }
    if (stageId === 'stage_1_nouns_to_pronouns') {
      return `${leftCard.label} → ?`;
    }
    if (stageId === 'stage_2_pronouns_to_s_rule') {
      return 'He / She / It → s  •  I / You / We / They → no s';
    }
    if (stageId === 'stage_3_nouns_pronouns_s_rule') {
      return `${leftCard.label} = ${leftCard.meta.pronoun} (${leftCard.meta.gets_s ? 's' : 'no s'})`;
    }
    if (stageId === 'stage_4_verbs_suffix_rules' || stageId === 'stage_4b_mixed_endings_match') {
      return 'y → ies  •  h → es  •  no y / no h → s';
    }
    if (stageId === 'stage_5_pronouns_with_verbs') {
      return leftCard.meta.gets_s
        ? `${leftCard.label} → y - ies  •  h - es  •  no y / no h - s`
        : `${leftCard.label} → no s`;
    }
    return leftCard.meta.gets_s
      ? `${leftCard.label} (${leftCard.meta.implied_pronoun}) → y - ies  •  h - es  •  no y / no h - s`
      : `${leftCard.label} (${leftCard.meta.implied_pronoun}) → no s`;
  }

  function handleTeachCardClick(card) {
    if (!session || session.mode !== 'teach-endings' || stageDone || spotlight || evalState !== 'idle') return;
    const phase = session.phases[teachPhaseIdx];
    if (!phase || transformedIds.includes(card.id)) return;

    if (card.isTarget) {
      playTap();
      setWrongTeachId(null);
      setEvalState('idle');
      setFeedbackMsg(`Watch: ${card.verb} ...`);
      // 1) Pop unchanged word into the center (ending highlighted BLUE)
      setSpotlight({ card, phase: 'blue', ruleEn: phase.ruleEn, highlightEndings: phase.highlightEndings });

      if (timerRef.current) clearTimeout(timerRef.current);
      if (spotlightRedTimerRef.current) clearTimeout(spotlightRedTimerRef.current);
      if (spotlightTimerRef.current) clearTimeout(spotlightTimerRef.current);

      // 2) At 0.45s, ending shifts from BLUE -> RED
      spotlightRedTimerRef.current = setTimeout(() => {
        setSpotlight((prev) => (prev ? { ...prev, phase: 'red' } : null));
      }, 450);

      // 3) At 1.0s, transform in center -> GREEN new ending
      timerRef.current = setTimeout(() => {
        setSpotlight((prev) => (prev ? { ...prev, phase: 'green' } : null));
        setCombo((c) => {
          const nextCombo = c + 1;
          setBanner(nextCombo >= 3 ? { type: 'fire', text: '🔥 ON FIRE! Keep transforming!' } : null);
          playCorrect(nextCombo);
          return nextCombo;
        });
        setEvalState('correct');
        setFeedbackMsg(`${card.verb} → ${card.inflected} ✓`);
        awardXP(10, 2);
        announce(`${card.verb} becomes ${card.inflected}`);

        // 4) Pause briefly on the green transformed word, then return to its place in the grid
        spotlightTimerRef.current = setTimeout(() => {
          setTransformedIds((prev) => (prev.includes(card.id) ? prev : [...prev, card.id]));
          setPairsMatched((m) => m + 1);
          setSpotlight(null);
          setEvalState('idle');
        }, 900);
      }, 1000);
    } else {
      setCombo(0);
      setMistakes((m) => m + 1);
      setWrongTeachId(card.id);
      setEvalState('wrong');
      setFeedbackMsg(phase.wrongHint);
      setBanner({ type: 'coach', text: phase.wrongHint });
      playNearMiss();
      announce(phase.wrongHint);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setWrongTeachId(null);
        setEvalState('idle');
      }, 1000);
    }
  }

  function goToTeachPhase(targetIdx) {
    if (!session || session.mode !== 'teach-endings' || spotlight) return;
    if (targetIdx < 0 || targetIdx >= session.phases.length) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    if (spotlightRedTimerRef.current) clearTimeout(spotlightRedTimerRef.current);
    if (spotlightTimerRef.current) clearTimeout(spotlightTimerRef.current);
    playTap();
    setTeachPhaseIdx(targetIdx);
    setTransformedIds([]);
    setWrongTeachId(null);
    setSpotlight(null);
    setEvalState('idle');
    setFeedbackMsg('');
    setBanner(null);
  }

  function handleNextTeachPhase() {
    if (!session || session.mode !== 'teach-endings' || spotlight) return;
    playTap();
    const nextIdx = teachPhaseIdx + 1;
    if (nextIdx >= session.phases.length) {
      setCompletedStages((prev) => ({ ...prev, [activeStageId]: true }));
      setStageDone(true);
      maybeTriggerMysteryChest(false);
    } else {
      goToTeachPhase(nextIdx);
    }
  }

  function handleCardClick(card) {
    if (statusRef.current !== 'idle' || stageDone) return;
    if (clearedIds.includes(card.id)) return;

    const current = pickedRef.current;

    // Clicking the already-selected card deselects it
    if (current.length === 1 && current[0].id === card.id) {
      playTap();
      pickedRef.current = [];
      setPickedCards([]);
      setFeedbackMsg('');
      return;
    }

    if (current.length === 0) {
      playTap();
      pickedRef.current = [card];
      setPickedCards([card]);
      setFeedbackMsg(`Selected "${card.label}" — now find its matching card!`);
      return;
    }

    // Second card picked — evaluate pair!
    const first = current[0];
    const pair = [first, card];
    pickedRef.current = pair;
    setPickedCards(pair);

    const sameSide = first.side === card.side;
    const leftCard = first.side === 'left' ? first : card;
    const rightCard = first.side === 'right' ? first : card;
    const isMatch = !sameSide && leftCard.expected === rightCard.value;

    if (isMatch) {
      const nextCombo = combo + 1;
      const msg = formatSuccess(activeStageId, leftCard, rightCard);
      statusRef.current = 'correct';
      setEvalState('correct');
      setCombo(nextCombo);
      setFeedbackMsg(msg);
      playCorrect(nextCombo);
      awardXP(nextCombo >= 3 ? 18 : 12, 3);
      setBanner(nextCombo >= 3 ? { type: 'fire', text: `🔥 ON FIRE! ${msg}` } : null);
      announce(msg);

      timerRef.current = setTimeout(() => {
        pickedRef.current = [];
        statusRef.current = 'idle';
        setPickedCards([]);
        setEvalState('idle');
        setFeedbackMsg('');

        const nextPairs = pairsMatched + 1;
        setPairsMatched(nextPairs);

        if (session.mode === 'grid-pairs') {
          const nextCleared = [...clearedIds, first.id, card.id];
          setClearedIds(nextCleared);
          if (nextPairs >= session.totalPairs) {
            setCompletedStages((prev) => ({ ...prev, [activeStageId]: true }));
            setStageDone(true);
            maybeTriggerMysteryChest(false);
          }
        } else {
          const nextRound = roundIdx + 1;
          if (nextRound >= session.rounds.length) {
            setRoundIdx(nextRound);
            setCompletedStages((prev) => ({ ...prev, [activeStageId]: true }));
            setStageDone(true);
            maybeTriggerMysteryChest(false);
          } else {
            setRoundIdx(nextRound);
          }
        }
      }, 1000);
    } else {
      statusRef.current = 'wrong';
      setEvalState('wrong');
      setCombo(0);
      setMistakes((m) => m + 1);
      setFeedbackMsg('Not a match — try again!');
      playNearMiss();
      const hint = formatHint(activeStageId, leftCard, sameSide);
      setBanner({ type: 'coach', text: hint });
      announce(hint);

      timerRef.current = setTimeout(() => {
        pickedRef.current = [];
        statusRef.current = 'idle';
        setPickedCards([]);
        setEvalState('idle');
        setFeedbackMsg('');
      }, 1000);
    }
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
              Present Simple Pair Search
            </span>
            <h1 style={{ fontSize: 'clamp(1.45rem, 1.1rem + 1.4vw, 2rem)' }}>He / She / It — S Rule</h1>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
              Choose a stage below, scan the card grid, and tap the 2 matching cards to clear each pair!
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

  // Active Stage — Teaching Mode (Stage 4) OR Mixed Card Search Grid (Stages 1-3, 5-6)
  const totalCount = session.totalPairs;
  const progress = totalCount > 0 ? pairsMatched / totalCount : 0;
  const isTeachMode = session.mode === 'teach-endings';
  const activeTeachPhase = isTeachMode ? session.phases[teachPhaseIdx] : null;
  const teachPhaseComplete =
    isTeachMode && activeTeachPhase && transformedIds.length >= activeTeachPhase.targetCount;
  const gridCards = isTeachMode
    ? activeTeachPhase?.cards || []
    : session.mode === 'grid-pairs'
      ? session.cards
      : session.rounds[roundIdx]?.cards || [];

  const activeRoundMeta =
    session.mode === 'grid-rounds'
      ? session.rounds[roundIdx]?.cards.find((c) => c.side === 'left')?.meta || null
      : null;

  const renderRoundBaseVerb = (meta) => {
    if (!meta) return null;
    if (!meta.gets_s) {
      return meta.verb;
    }
    const endings =
      meta.suffix === 'ies'
        ? ['y']
        : meta.suffix === 'es'
          ? ['ch', 'sh', 'ss', 's', 'x', 'o']
          : [];
    for (const end of endings) {
      if (meta.verb.endsWith(end)) {
        const stem = meta.verb.slice(0, meta.verb.length - end.length);
        return (
          <>
            <span>{stem}</span>
            <span className="ps-base-verb-ending">{end}</span>
          </>
        );
      }
    }
    const stem = meta.verb.slice(0, -1);
    const lastChar = meta.verb.slice(-1);
    return (
      <>
        <span>{stem}</span>
        <span className="ps-base-verb-ending">{lastChar}</span>
      </>
    );
  };

  const renderHighlightedBase = (verb, highlightEndings = [], phase = 'blue') => {
    const endingClass =
      phase === 'red' ? 'ps-spotlight-ending ps-spotlight-ending--red' : 'ps-spotlight-ending';
    for (const end of highlightEndings) {
      if (verb.endsWith(end)) {
        const stem = verb.slice(0, verb.length - end.length);
        return (
          <>
            <span>{stem}</span>
            <span className={endingClass}>{end}</span>
          </>
        );
      }
    }
    // For Step 5 (-s regular verbs), highlight the final letter blue -> red before adding green -s
    const stem = verb.slice(0, -1);
    const lastChar = verb.slice(-1);
    return (
      <>
        <span>{stem}</span>
        <span className={endingClass}>{lastChar}</span>
      </>
    );
  };

  const renderHighlightedInflected = (card) => {
    const suffix = card.suffix;
    if (card.inflected.endsWith(suffix)) {
      const stem = card.inflected.slice(0, card.inflected.length - suffix.length);
      return (
        <>
          <span>{stem}</span>
          <span className="ps-teach-suffix">{suffix}</span>
        </>
      );
    }
    return card.inflected;
  };

  const hasSuffixClues =
    activeStageId === 'stage_4_verbs_suffix_rules' ||
    activeStageId === 'stage_4b_mixed_endings_match' ||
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

      <div className="game-stage-container" style={{ maxWidth: 960 }}>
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
              {isTeachMode && activeTeachPhase
                ? `${activeTeachPhase.title} • ${transformedIds.length} / ${activeTeachPhase.targetCount} changed`
                : `${pairsMatched} / ${totalCount} pairs found`}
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
                <strong>y → ies</strong>
                <span>יש <b>y</b> בסוף → <b>ies</b></span>
              </div>
              <div className="ps-clue-pill ps-clue-pill--es">
                <strong>h → es</strong>
                <span>יש <b>h</b> (או s / x / o) → <b>es</b></span>
              </div>
              <div className="ps-clue-pill ps-clue-pill--s">
                <strong>no y / no h → s</strong>
                <span>אין y ואין h → <b>s</b></span>
              </div>
            </div>
          </div>
        )}

        {/* Stage 4: Clean Single Focus Rule Hero with Prev / Next Step Arrows */}
        {isTeachMode && activeTeachPhase ? (
          <div className="ps-teach-hero-row">
            <button
              type="button"
              className="btn-pill ps-teach-nav-btn"
              disabled={teachPhaseIdx <= 0 || Boolean(spotlight)}
              onClick={() => goToTeachPhase(teachPhaseIdx - 1)}
              aria-label="Previous step"
            >
              <ArrowLeft size={18} strokeWidth={2.4} />
            </button>

            <div className="ps-teach-hero glass-light" role="status">
              <span className="ps-teach-hero__from">{activeTeachPhase.ruleFrom}</span>
              <span className="ps-teach-hero__arrow" aria-hidden="true">→</span>
              <span className="ps-teach-hero__to">{activeTeachPhase.ruleTo}</span>
            </div>

            <button
              type="button"
              className="btn-pill ps-teach-nav-btn"
              disabled={teachPhaseIdx >= session.phases.length - 1 || Boolean(spotlight)}
              onClick={() => goToTeachPhase(teachPhaseIdx + 1)}
              aria-label="Next step"
            >
              <ArrowRight size={18} strokeWidth={2.4} />
            </button>
          </div>
        ) : (
          <div
            className={`ps-feedback-bar ${
              evalState === 'correct'
                ? 'ps-feedback-bar--correct'
                : evalState === 'wrong'
                  ? 'ps-feedback-bar--wrong'
                  : ''
            }`}
            role="status"
          >
            {feedbackMsg || 'Tap 2 matching cards from the grid'}
          </div>
        )}

        {/* Stage 4 Teach Grid OR Matching Search Card Grid */}
        {isTeachMode && activeTeachPhase ? (
          <>
            <div className="ps-search-grid" role="region" aria-label="Verb Transformation Grid">
              {gridCards.map((card) => {
                const isChanged = transformedIds.includes(card.id);
                const isWrong = wrongTeachId === card.id;
                return (
                  <motion.button
                    key={card.id}
                    type="button"
                    disabled={isChanged || Boolean(spotlight) || evalState !== 'idle'}
                    animate={
                      isWrong
                        ? { x: [-6, 6, -5, 5, 0] }
                        : isChanged
                          ? { scale: [1, 1.08, 1] }
                          : { x: 0, scale: 1 }
                    }
                    transition={{ duration: 0.28 }}
                    whileTap={!isChanged && !spotlight ? { scale: 0.96 } : undefined}
                    className={`ps-grid-card ps-teach-card ${
                      isChanged ? 'ps-teach-card--changed' : 'ps-grid-card--left'
                    } ${spotlight?.card.id === card.id ? 'ps-teach-card--in-spotlight' : ''} ${
                      isWrong ? 'ps-grid-card--wrong' : ''
                    }`}
                    onClick={() => handleTeachCardClick(card)}
                    aria-pressed={isChanged}
                  >
                    <span
                      className={`ps-grid-card__tag ${
                        isChanged ? 'ps-grid-card__tag--right' : 'ps-grid-card__tag--left'
                      }`}
                    >
                      {isChanged ? `+ -${card.suffix} ✓` : 'Verb'}
                    </span>
                    <span className="ps-grid-card__main">
                      {isChanged ? renderHighlightedInflected(card) : card.verb}
                    </span>
                    {isChanged && (
                      <span className="ps-teach-transform-sub">
                        {card.verb} → {card.inflected}
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </div>

            {teachPhaseComplete && (
              <div className="ps-teach-next-bar glass-light">
                <div style={{ fontWeight: 800, color: '#18642C', fontSize: '0.98rem' }}>
                  🎉 Great job! All -{activeTeachPhase.suffix} verbs transformed!
                </div>
                <motion.button
                  type="button"
                  className="btn-tactile btn-green"
                  {...TAP_PROPS}
                  onClick={handleNextTeachPhase}
                >
                  <span>{activeTeachPhase.nextLabel}</span>
                  <ArrowRight size={18} strokeWidth={2.4} />
                </motion.button>
              </div>
            )}
          </>
        ) : (
          <div
            className={`ps-search-grid ${session.mode === 'grid-rounds' ? 'ps-search-grid--five' : ''}`}
            role="region"
            aria-label="Matching Cards Grid"
          >
            {gridCards.map((card) => {
              const isCleared = clearedIds.includes(card.id);
              const isPicked = pickedCards.some((c) => c.id === card.id);
              const isCorrect = isPicked && evalState === 'correct';
              const isWrong = isPicked && evalState === 'wrong';

              if (isCleared) {
                return <div key={card.id} className="ps-grid-cleared" aria-hidden="true" />;
              }

              return (
                <motion.button
                  key={card.id}
                  type="button"
                  disabled={evalState !== 'idle'}
                  animate={isWrong ? { x: [-6, 6, -5, 5, 0] } : isCorrect ? { scale: [1, 1.05, 1] } : { x: 0, scale: 1 }}
                  transition={{ duration: 0.28 }}
                  whileTap={evalState === 'idle' ? { scale: 0.96 } : undefined}
                  className={`ps-grid-card ${card.side === 'left' ? 'ps-grid-card--left' : 'ps-grid-card--right'} ${
                    isPicked ? 'ps-grid-card--selected' : ''
                  } ${isCorrect ? 'ps-grid-card--correct' : ''} ${isWrong ? 'ps-grid-card--wrong' : ''}`}
                  onClick={() => handleCardClick(card)}
                  aria-pressed={isPicked}
                >
                  <span className={`ps-grid-card__tag ${card.side === 'left' ? 'ps-grid-card__tag--left' : 'ps-grid-card__tag--right'}`}>
                    {card.tag}
                  </span>
                  <span className="ps-grid-card__main">{card.label}</span>
                  {card.sublabel && <span className="ps-card__sub">{card.sublabel}</span>}
                </motion.button>
              );
            })}
          </div>
        )}

        {/* Bottom-Center Base Verb Focus Pill for Pronouns + Verbs & Nouns + Verbs */}
        {session.mode === 'grid-rounds' && activeRoundMeta && !stageDone && (
          <div className="ps-base-verb-wrap">
            <div className="ps-base-verb-pill glass-light" aria-label={`Base verb: ${activeRoundMeta.verb}`}>
              <span className="ps-base-verb-label">Verb</span>
              <span className="ps-base-verb-word">{renderRoundBaseVerb(activeRoundMeta)}</span>
            </div>
          </div>
        )}
      </div>

      {/* Center Spotlight Transformation Overlay (unchanged 1s -> transformed -> back to place) */}
      <AnimatePresence>
        {spotlight && (
          <motion.div
            className="ps-spotlight-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            <motion.div
              className={`ps-spotlight-card glass-light ${
                spotlight.phase === 'red'
                  ? 'ps-spotlight-card--red'
                  : spotlight.phase === 'green'
                    ? 'ps-spotlight-card--after'
                    : ''
              }`}
              initial={{ scale: 0.65, opacity: 0 }}
              animate={{
                scale: spotlight.phase === 'green' ? [1, 1.09, 1] : 1,
                opacity: 1
              }}
              exit={{ scale: 0.65, opacity: 0 }}
              transition={{ duration: 0.26 }}
              role="status"
              aria-live="polite"
            >
              <span className="ps-spotlight-rule">{spotlight.ruleEn}</span>
              <div className="ps-spotlight-word">
                {spotlight.phase !== 'green'
                  ? renderHighlightedBase(spotlight.card.verb, spotlight.highlightEndings, spotlight.phase)
                  : renderHighlightedInflected(spotlight.card)}
              </div>
              <div className="ps-spotlight-caption">
                {spotlight.phase !== 'green'
                  ? `Base verb: ${spotlight.card.verb}`
                  : `${spotlight.card.verb} → ${spotlight.card.inflected} ✓`}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {stageDone && (
          <RoundCompleteSheet
            title={`${activeStageMeta?.title} Complete!`}
            subtitle={
              mistakes === 0
                ? `Flawless! All ${totalCount} pairs found with zero mistakes.`
                : `Great job! Found all ${totalCount} pairs (${mistakes} ${mistakes === 1 ? 'miss' : 'misses'}).`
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
