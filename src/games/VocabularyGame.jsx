import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  RotateCcw,
  Star,
  Volume2,
  Sparkles,
  BookOpen,
  Lightbulb
} from 'lucide-react';
import DynamicIslandHUD from '../components/DynamicIslandHUD';
import { useEngagement } from '../context/EngagementContext';
import { assetUrl } from '../utils/assets';
import { TAP_PROPS, SPRING_SHEET } from '../utils/motion';
import { playCorrect, playNearMiss, playTap, playJackpot, setMusicDucked } from '../utils/sensory';
import { useGameMusic } from '../utils/useGameMusic';
import vocabData from '../../vocabulary_game_data-v2.json';

const MAX_STAGE1_MISTAKES = vocabData.stage1Rules?.maxAllowedMistakes ?? 2;

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getVocabImageUrl(id) {
  return assetUrl(`vocabulary_images/${id}.jpeg`);
}

function computeStars(stage1Mistakes) {
  if (stage1Mistakes === 0) return 3;
  if (stage1Mistakes === 1) return 2;
  return 1;
}

export default function VocabularyGame({ onExit }) {
  useGameMusic('funk');
  const { awardXP, maybeTriggerMysteryChest, announce } = useEngagement();

  // 'packs' | 'stage1' | 'stage2' | 'complete'
  const [view, setView] = useState('packs');
  const [activePackId, setActivePackId] = useState(null);
  const [completedPacks, setCompletedPacks] = useState({}); // { [packId]: { stars, mistakes } }

  // Stage 1 state
  const [leftImages, setLeftImages] = useState([]);
  const [rightWords, setRightWords] = useState([]);
  const [selectedLeft, setSelectedLeft] = useState(null);
  const [selectedRight, setSelectedRight] = useState(null);
  const [matchedIds, setMatchedIds] = useState([]);
  const [wrongPair, setWrongPair] = useState(null); // { leftId, rightId } | null
  const [mistakesCount, setMistakesCount] = useState(0);
  const [retryNotice, setRetryNotice] = useState(null);

  // Stage 2 state
  const [questionQueue, setQuestionQueue] = useState([]);
  const [qIndex, setQIndex] = useState(0);
  const [shuffledOptions, setShuffledOptions] = useState([]);
  const [solvedCurrent, setSolvedCurrent] = useState(false);
  const [wrongOption, setWrongOption] = useState(null);
  const [stage2Mistakes, setStage2Mistakes] = useState(0);
  const [showClues, setShowClues] = useState(false);

  // Shared HUD state
  const [combo, setCombo] = useState(0);
  const [banner, setBanner] = useState(null);
  const [earnedSummary, setEarnedSummary] = useState({ xp: 0, coins: 0, stars: 3, stage1Mistakes: 0 });

  const lockRef = useRef(false);
  const timerRef = useRef(null);
  const selectedLeftRef = useRef(null);
  const selectedRightRef = useRef(null);
  const matchedIdsRef = useRef([]);
  const mistakesCountRef = useRef(0);

  const speechSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  const activePack = useMemo(
    () => vocabData.packs.find((p) => p.packId === activePackId) || null,
    [activePackId]
  );

  const wordToId = useMemo(() => {
    const map = {};
    if (activePack) {
      for (const it of activePack.items) {
        map[it.word] = it.id;
      }
    }
    return map;
  }, [activePack]);

  const stopSpeech = useCallback(() => {
    if (speechSupported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speech cancellation errors
      }
    }
    setMusicDucked(false);
  }, [speechSupported]);

  const speakText = useCallback(
    (text) => {
      if (!speechSupported || !text) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = 'en-US';
        utter.rate = 0.9;
        utter.onstart = () => setMusicDucked(true);
        utter.onend = () => setMusicDucked(false);
        utter.onerror = () => setMusicDucked(false);
        window.speechSynthesis.speak(utter);
      } catch {
        setMusicDucked(false);
      }
    },
    [speechSupported]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      stopSpeech();
    };
  }, [stopSpeech]);

  const initStage1 = useCallback((pack, notice = null) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    lockRef.current = false;
    selectedLeftRef.current = null;
    selectedRightRef.current = null;
    matchedIdsRef.current = [];
    mistakesCountRef.current = 0;
    setLeftImages(shuffle(pack.items));
    setRightWords(shuffle(pack.items));
    setSelectedLeft(null);
    setSelectedRight(null);
    setMatchedIds([]);
    setWrongPair(null);
    setMistakesCount(0);
    setRetryNotice(notice);
    setBanner(
      notice
        ? { type: 'coach', text: notice }
        : null
    );
    setView('stage1');
  }, []);

  const initStage2 = useCallback((pack) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    lockRef.current = false;
    const randomized = shuffle(pack.questions);
    setQuestionQueue(randomized);
    setQIndex(0);
    setShuffledOptions(shuffle(randomized[0].options));
    setSolvedCurrent(false);
    setWrongOption(null);
    setStage2Mistakes(0);
    setShowClues(false);
    setRetryNotice(null);
    setBanner(null);
    setView('stage2');
  }, []);

  const handleOpenPack = (pack) => {
    playTap();
    stopSpeech();
    setActivePackId(pack.packId);
    setCombo(0);
    initStage1(pack, null);
  };

  // Stage 1: Pair evaluation
  const evaluateStage1Pair = (leftId, rightId) => {
    if (lockRef.current) return;
    lockRef.current = true;

    if (leftId === rightId) {
      const nextCombo = combo + 1;
      const nextMatched = [...matchedIdsRef.current, leftId];
      matchedIdsRef.current = nextMatched;
      selectedLeftRef.current = null;
      selectedRightRef.current = null;
      setCombo(nextCombo);
      setMatchedIds(nextMatched);
      setSelectedLeft(null);
      setSelectedRight(null);
      setWrongPair(null);
      setRetryNotice(null);
      setBanner(null);

      playCorrect(nextCombo);
      awardXP(8, 1);

      const matchedWord = activePack?.items.find((i) => i.id === leftId)?.word;
      if (matchedWord) {
        announce(`Matched ${matchedWord}`);
      }

      lockRef.current = false;
    } else {
      const nextMistakes = mistakesCountRef.current + 1;
      mistakesCountRef.current = nextMistakes;
      setCombo(0);
      setMistakesCount(nextMistakes);
      setWrongPair({ leftId, rightId });
      setBanner({
        type: 'coach',
        text: `Not a match — keep going! (Mistakes: ${nextMistakes})`
      });
      playNearMiss();
      announce('Not a match. Try again.');

      timerRef.current = setTimeout(() => {
        selectedLeftRef.current = null;
        selectedRightRef.current = null;
        setWrongPair(null);
        setSelectedLeft(null);
        setSelectedRight(null);
        lockRef.current = false;
      }, 650);
    }
  };

  const handleSelectLeft = (id) => {
    if (lockRef.current || matchedIdsRef.current.includes(id)) return;
    playTap();
    setBanner(null);

    if (selectedLeftRef.current === id) {
      selectedLeftRef.current = null;
      setSelectedLeft(null);
      return;
    }
    selectedLeftRef.current = id;
    setSelectedLeft(id);
    if (selectedRightRef.current !== null) {
      evaluateStage1Pair(id, selectedRightRef.current);
    }
  };

  const handleSelectRight = (item) => {
    if (lockRef.current || matchedIdsRef.current.includes(item.id)) return;
    playTap();
    speakText(item.word);
    setBanner(null);

    if (selectedRightRef.current === item.id) {
      selectedRightRef.current = null;
      setSelectedRight(null);
      return;
    }
    selectedRightRef.current = item.id;
    setSelectedRight(item.id);
    if (selectedLeftRef.current !== null) {
      evaluateStage1Pair(selectedLeftRef.current, item.id);
    }
  };

  // Stage 1 -> Next button strict check
  const handleStage1Next = () => {
    if (!activePack) return;
    playTap();
    stopSpeech();

    if (mistakesCount > MAX_STAGE1_MISTAKES) {
      playNearMiss();
      const msg = `You had ${mistakesCount} mistakes (more than ${MAX_STAGE1_MISTAKES}). Let's practice this set again!`;
      announce(msg);
      initStage1(activePack, msg);
    } else {
      initStage2(activePack);
    }
  };

  // Stage 2: Answer selection
  const currentQuestion = questionQueue[qIndex] || null;

  const handleChooseOption = (optionWord) => {
    if (!currentQuestion || solvedCurrent || lockRef.current) return;

    if (optionWord === currentQuestion.correctAnswer) {
      lockRef.current = true;
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setSolvedCurrent(true);
      setWrongOption(null);
      setBanner(null);

      playCorrect(nextCombo);
      awardXP(10, 2);

      const filledSentence = currentQuestion.sentence.replace('___', currentQuestion.correctAnswer);
      speakText(filledSentence);
      announce(`Correct! ${filledSentence}`);

      timerRef.current = setTimeout(() => {
        const nextIdx = qIndex + 1;
        if (nextIdx >= questionQueue.length) {
          // Pack complete!
          const stars = computeStars(mistakesCount);
          const bonusXp = stars === 3 ? 40 : stars === 2 ? 30 : 20;
          const bonusCoins = stars * 5;
          awardXP(bonusXp, bonusCoins);
          playJackpot();
          maybeTriggerMysteryChest(`Completed Vocabulary ${activePack.title}!`);

          setCompletedPacks((prev) => {
            const existing = prev[activePack.packId];
            return {
              ...prev,
              [activePack.packId]: {
                stars: existing ? Math.max(existing.stars, stars) : stars,
                mistakes: existing ? Math.min(existing.mistakes, mistakesCount) : mistakesCount
              }
            };
          });

          const totalItems = activePack.items.length;
          setEarnedSummary({
            xp: bonusXp + totalItems * 8 + totalItems * 10,
            coins: bonusCoins + totalItems + totalItems * 2,
            stars,
            stage1Mistakes: mistakesCount
          });
          setView('complete');
          lockRef.current = false;
        } else {
          setQIndex(nextIdx);
          setShuffledOptions(shuffle(questionQueue[nextIdx].options));
          setSolvedCurrent(false);
          setWrongOption(null);
          setShowClues(false);
          lockRef.current = false;
        }
      }, 1400);
    } else {
      setCombo(0);
      setStage2Mistakes((m) => m + 1);
      setWrongOption(optionWord);
      setBanner({
        type: 'coach',
        text: `Try another word for this sentence!`
      });
      playNearMiss();
      announce('Try again');

      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setWrongOption(null);
      }, 550);
    }
  };

  const packSize = activePack?.items.length || 6;

  // HUD progress calculation
  const hudProgress = useMemo(() => {
    if (view === 'packs') {
      return Object.keys(completedPacks).length / vocabData.packs.length;
    }
    if (view === 'stage1') {
      return matchedIds.length / (packSize * 2); // First half of the pack
    }
    if (view === 'stage2') {
      return (packSize + qIndex + (solvedCurrent ? 1 : 0)) / (packSize * 2);
    }
    return 1;
  }, [view, completedPacks, matchedIds.length, qIndex, solvedCurrent, packSize]);

  const stage1Complete = view === 'stage1' && matchedIds.length === packSize;
  const activePackIdx = activePack
    ? vocabData.packs.findIndex((p) => p.packId === activePack.packId)
    : -1;
  const nextPack = activePackIdx >= 0 ? vocabData.packs[activePackIdx + 1] || null : null;
  const getPackLabel = (pack) => (pack?.isTestPack ? '⭐ Test Pack' : `Pack ${pack?.packId}`);

  // Render sentence with blank or filled answer
  const renderSentence = () => {
    if (!currentQuestion) return null;
    const parts = currentQuestion.sentence.split('___');
    return (
      <p className="vocab-sentence-text">
        {parts[0]}
        <span className={`vocab-blank ${solvedCurrent ? 'vocab-blank--filled' : ''}`}>
          {solvedCurrent ? currentQuestion.correctAnswer : '______'}
        </span>
        {parts[1] || ''}
      </p>
    );
  };

  return (
    <div className="focus-shell">
      <DynamicIslandHUD
        progress={hudProgress}
        combo={combo}
        banner={banner}
        onExit={() => {
          stopSpeech();
          onExit();
        }}
      />

      <main className="game-stage-container" style={{ maxWidth: 960 }}>
        {/* ================= PACK SELECTOR ================= */}
        {view === 'packs' && (
          <>
            <div style={{ textAlign: 'center', marginBottom: '0.2rem' }}>
              <div className="status-chip" style={{ marginBottom: '0.55rem' }}>
                <BookOpen size={15} />
                <span>Vocabulary • {vocabData.totalWords} Words • {vocabData.totalPacks} Packs</span>
              </div>
              <h1 style={{ fontSize: 'clamp(1.4rem, 1.15rem + 1.2vw, 1.95rem)', margin: '0 0 0.35rem' }}>
                Choose a Vocabulary Pack
              </h1>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
                Stage 1: Match Pictures &amp; Words (≤2 mistakes) • Stage 2: Complete Sentences
              </p>
            </div>

            <div className="vocab-pack-grid">
              {vocabData.packs.map((pack) => {
                const record = completedPacks[pack.packId];
                const previewId = pack.items[0]?.id;
                return (
                  <motion.button
                    key={pack.packId}
                    type="button"
                    className={[
                      'vocab-pack-card',
                      pack.isTestPack ? 'vocab-pack-card--test' : '',
                      record ? 'vocab-pack-card--done' : ''
                    ].filter(Boolean).join(' ')}
                    {...TAP_PROPS}
                    onClick={() => handleOpenPack(pack)}
                  >
                    <div className="vocab-pack-card__thumb">
                      <img
                        src={getVocabImageUrl(previewId)}
                        alt={pack.items[0]?.word || pack.title}
                        loading="lazy"
                      />
                    </div>
                    <div className="vocab-pack-card__body">
                      <div className="vocab-pack-card__top">
                        <span className={`vocab-pack-badge ${pack.isTestPack ? 'vocab-pack-badge--test' : ''}`}>
                          {getPackLabel(pack)}
                        </span>
                        {record ? (
                          <span className="vocab-stars-inline" aria-label={`${record.stars} stars`}>
                            {[1, 2, 3].map((s) => (
                              <Star
                                key={s}
                                size={14}
                                color={s <= record.stars ? '#E5A000' : '#D5D0C3'}
                                fill={s <= record.stars ? '#FFCC00' : 'none'}
                              />
                            ))}
                          </span>
                        ) : (
                          <span className="vocab-pack-count">{pack.items.length} words</span>
                        )}
                      </div>
                      <div className="vocab-pack-words">
                        {pack.items.map((it) => it.word).join(' • ')}
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </>
        )}

        {/* ================= STAGE 1: IMAGE-TO-WORD MATCHING ================= */}
        {view === 'stage1' && activePack && (
          <>
            <div className="ps-topbar">
              <button
                type="button"
                className="btn-pill"
                onClick={() => {
                  playTap();
                  stopSpeech();
                  setView('packs');
                  setBanner(null);
                }}
              >
                <ArrowLeft size={16} />
                Packs
              </button>

              <div style={{ textAlign: 'center', flex: 1, minWidth: 160 }}>
                <div style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--text-primary)' }}>
                  {getPackLabel(activePack)} • Stage 1: Picture Match
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  Matched: {matchedIds.length}/{packSize} • Mistakes: {mistakesCount}
                  {mistakesCount > MAX_STAGE1_MISTAKES ? ` (Retry needed after ${packSize}/${packSize})` : ''}
                </div>
              </div>

              <button
                type="button"
                className="btn-pill"
                onClick={() => {
                  playTap();
                  stopSpeech();
                  initStage1(activePack, null);
                }}
              >
                <RotateCcw size={15} />
                Shuffle
              </button>
            </div>

            {retryNotice && (
              <div className="vocab-retry-banner" role="status">
                {retryNotice}
              </div>
            )}

            {/* Two-Column Matching Board */}
            <div className="vocab-match-board">
              {/* Left Column: 6 Illustrated Image Cards */}
              <div className="vocab-col" aria-label="Picture Cards">
                <div className="vocab-col__head">Pictures</div>
                <div className="vocab-img-grid">
                  {leftImages.map((item) => {
                    const isMatched = matchedIds.includes(item.id);
                    const isSelected = selectedLeft === item.id;
                    const isWrong = wrongPair?.leftId === item.id;
                    return (
                      <button
                        key={`img-${item.id}`}
                        type="button"
                        disabled={isMatched}
                        className={[
                          'vocab-img-card',
                          isSelected ? 'vocab-card--selected' : '',
                          isMatched ? 'vocab-card--matched' : '',
                          isWrong ? 'vocab-card--wrong' : ''
                        ].filter(Boolean).join(' ')}
                        aria-label={`Picture card ${isMatched ? item.word : ''}`}
                        aria-pressed={isSelected}
                        onClick={() => handleSelectLeft(item.id)}
                      >
                        <img
                          src={getVocabImageUrl(item.id)}
                          alt={isMatched ? item.word : 'Vocabulary illustration'}
                        />
                        {isMatched && (
                          <span className="vocab-matched-check" aria-hidden="true">
                            <Check size={16} strokeWidth={3} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: 6 English Word Cards */}
              <div className="vocab-col" aria-label="Word Cards">
                <div className="vocab-col__head">English Words</div>
                <div className="vocab-word-list">
                  {rightWords.map((item) => {
                    const isMatched = matchedIds.includes(item.id);
                    const isSelected = selectedRight === item.id;
                    const isWrong = wrongPair?.rightId === item.id;
                    return (
                      <div
                        key={`word-${item.id}`}
                        className={[
                          'vocab-word-card',
                          isSelected ? 'vocab-card--selected' : '',
                          isMatched ? 'vocab-card--matched' : '',
                          isWrong ? 'vocab-card--wrong' : ''
                        ].filter(Boolean).join(' ')}
                      >
                        <button
                          type="button"
                          disabled={isMatched}
                          className="vocab-word-card__main"
                          aria-pressed={isSelected}
                          onClick={() => handleSelectRight(item)}
                        >
                          <span className="vocab-word-card__text">{item.word}</span>
                          {isMatched && (
                            <span className="vocab-word-check" aria-hidden="true">
                              <Check size={16} strokeWidth={3} />
                            </span>
                          )}
                        </button>
                        {speechSupported && (
                          <button
                            type="button"
                            className="vocab-audio-btn"
                            aria-label={`Listen to ${item.word}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              speakText(item.word);
                            }}
                          >
                            <Volume2 size={17} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* End-of-Round Check & Strict "Next" Button Flow */}
            {stage1Complete && (
              <div className="vocab-stage1-footer glass-light">
                <div className="vocab-stage1-summary">
                  <strong>All {packSize} pairs matched!</strong>
                  <span
                    className={`vocab-mistake-pill ${
                      mistakesCount > MAX_STAGE1_MISTAKES ? 'vocab-mistake-pill--warn' : 'vocab-mistake-pill--ok'
                    }`}
                  >
                    Mistakes: {mistakesCount}
                  </span>
                </div>
                <motion.button
                  type="button"
                  className={`btn-tactile ${mistakesCount > MAX_STAGE1_MISTAKES ? 'btn-orange' : 'btn-green'}`}
                  {...TAP_PROPS}
                  onClick={handleStage1Next}
                >
                  <span>Next</span>
                  <ArrowRight size={18} strokeWidth={2.4} />
                </motion.button>
              </div>
            )}
          </>
        )}

        {/* ================= STAGE 2: CONTEXTUAL SENTENCE COMPLETION ================= */}
        {view === 'stage2' && activePack && currentQuestion && (
          <>
            <div className="ps-topbar">
              <button
                type="button"
                className="btn-pill"
                onClick={() => {
                  playTap();
                  stopSpeech();
                  setView('packs');
                  setBanner(null);
                }}
              >
                <ArrowLeft size={16} />
                Packs
              </button>

              <div style={{ textAlign: 'center', flex: 1, minWidth: 160 }}>
                <div style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--text-primary)' }}>
                  {getPackLabel(activePack)} • Stage 2: Sentences
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  Question {qIndex + 1} of {questionQueue.length}
                </div>
              </div>

              <span className="status-chip tabular-nums">
                {qIndex + 1} / {questionQueue.length}
              </span>
            </div>

            <div className="vocab-sentence-card glass-light">
              <div className="vocab-sentence-card__top">
                <span className="vocab-pack-badge">Fill in the Blank</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={`vocab-clue-btn ${showClues ? 'vocab-clue-btn--active' : ''}`}
                    aria-pressed={showClues}
                    onClick={() => {
                      playTap();
                      setShowClues((s) => !s);
                    }}
                  >
                    <Lightbulb size={16} />
                    {showClues ? 'Hide Clues' : 'Clue'}
                  </button>
                  {speechSupported && (
                    <button
                      type="button"
                      className="btn-pill"
                      onClick={() => {
                        const spoken = solvedCurrent
                          ? currentQuestion.sentence.replace('___', currentQuestion.correctAnswer)
                          : currentQuestion.sentence.replace('___', 'blank');
                        speakText(spoken);
                      }}
                    >
                      <Volume2 size={16} />
                      Read Aloud
                    </button>
                  )}
                </div>
              </div>

              {renderSentence()}

              <div className="vocab-options-grid" role="group" aria-label="Word Choices">
                {shuffledOptions.map((opt) => {
                  const isCorrectSolved = solvedCurrent && opt === currentQuestion.correctAnswer;
                  const isWrong = wrongOption === opt;
                  const clueImgId = wordToId[opt];
                  return (
                    <motion.button
                      key={`${currentQuestion.id}-${opt}`}
                      type="button"
                      disabled={solvedCurrent}
                      className={[
                        'vocab-option-btn',
                        showClues ? 'vocab-option-btn--with-clue' : '',
                        isCorrectSolved ? 'vocab-option-btn--correct' : '',
                        isWrong ? 'vocab-option-btn--wrong' : ''
                      ].filter(Boolean).join(' ')}
                      {...TAP_PROPS}
                      onClick={() => handleChooseOption(opt)}
                    >
                      {showClues && clueImgId && (
                        <span className="vocab-option-thumb" aria-hidden="true">
                          <img src={getVocabImageUrl(clueImgId)} alt="" />
                        </span>
                      )}
                      <span>{opt}</span>
                      {isCorrectSolved && <Check size={18} strokeWidth={3} />}
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </main>

      {/* ================= PACK COMPLETION MODAL ================= */}
      {view === 'complete' && activePack && (
        <div className="sheet-backdrop">
          <motion.section
            className="ios-sheet glass-light"
            initial={{ y: 60, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            transition={SPRING_SHEET}
            role="dialog"
            aria-modal="true"
            aria-label={`Pack ${activePack.packId} Complete`}
          >
            <div className="ios-sheet__handle" aria-hidden="true" />
            <div
              style={{
                width: 60,
                height: 60,
                borderRadius: 20,
                background: 'linear-gradient(135deg, #34C759, #FFCC00)',
                display: 'grid',
                placeItems: 'center',
                color: '#FFFFFF',
                boxShadow: '0 8px 20px rgba(52, 199, 89, 0.28)'
              }}
            >
              <Sparkles size={30} strokeWidth={2.2} />
            </div>

            <h2 style={{ fontSize: '1.5rem', margin: 0 }}>
              {getPackLabel(activePack)} Complete!
            </h2>

            {/* Stars Row */}
            <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }} aria-label={`${earnedSummary.stars} out of 3 stars`}>
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  size={30}
                  color={s <= earnedSummary.stars ? '#E5A000' : '#D5D0C3'}
                  fill={s <= earnedSummary.stars ? '#FFCC00' : 'none'}
                />
              ))}
            </div>

            <p style={{ margin: 0, color: 'var(--text-secondary)', fontWeight: 600, fontSize: '0.92rem' }}>
              Stage 1 Mistakes: {earnedSummary.stage1Mistakes} • Stage 2 Mistakes: {stage2Mistakes}
            </p>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              <span
                className="status-chip tabular-nums"
                style={{
                  background: 'rgba(255, 204, 0, 0.18)',
                  color: '#8F6400',
                  borderColor: 'rgba(255, 204, 0, 0.45)'
                }}
              >
                +{earnedSummary.xp} XP
              </span>
              <span
                className="status-chip tabular-nums"
                style={{
                  background: 'rgba(52, 199, 89, 0.14)',
                  color: '#18642C',
                  borderColor: 'rgba(52, 199, 89, 0.35)'
                }}
              >
                +{earnedSummary.coins} Coins
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', width: '100%', marginTop: '0.25rem' }}>
              {nextPack && (
                <motion.button
                  type="button"
                  className="btn-tactile btn-blue"
                  style={{ width: '100%' }}
                  {...TAP_PROPS}
                  onClick={() => handleOpenPack(nextPack)}
                >
                  <span>Next Pack ({getPackLabel(nextPack)})</span>
                  <ArrowRight size={18} strokeWidth={2.2} />
                </motion.button>
              )}

              <button
                type="button"
                className="btn-tactile btn-surface"
                style={{ width: '100%' }}
                onClick={() => {
                  playTap();
                  stopSpeech();
                  setView('packs');
                }}
              >
                Back to Packs
              </button>
            </div>
          </motion.section>
        </div>
      )}
    </div>
  );
}
