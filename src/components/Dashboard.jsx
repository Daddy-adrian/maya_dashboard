import React, { useMemo, useRef, useState } from 'react';
import {
  Home,
  Compass,
  Trophy,
  Volume2,
  VolumeX,
  Heart,
  MessageCircle,
  Send,
  Bookmark,
  Flame,
  Coins,
  Check,
  Play,
  BadgeCheck,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { useEngagement, DAILY_GOAL_XP, loadDirectionPigSrs } from '../context/EngagementContext';
import { assetUrl } from '../utils/assets';
import { playTap } from '../utils/sensory';
import TrophyRoomModal from './TrophyRoomModal';

export const LEVEL_1_MODULES = [
  {
    id: 'story-comprehension',
    handle: 'story.comprehension',
    title: 'Story Comprehension',
    shortLabel: 'Stories',
    subtitle: 'Reading Studio • 28 Stories',
    icon: '📖',
    previewImg: 'story_images/1.jpeg',
    previewBg: 'linear-gradient(135deg, #F8FAFC 0%, #EEF4FF 100%)',
    likes: 128,
    description: 'Read 28 illustrated stories with Karaoke Read Aloud and swipe through Set A & Set B.'
  },
  {
    id: 'cvc-rummikub',
    handle: 'phonix.remi',
    title: 'PHONIX Remi',
    shortLabel: 'Remi',
    subtitle: 'Wooden Board • 3D Tiles',
    icon: '🃏',
    previewImg: 'vowels_images/joker.jpeg',
    previewBg: 'linear-gradient(135deg, #A47242 0%, #6B4423 100%)',
    likes: 94,
    description: 'Build 3+ tile CVC sets by Same Vowel, Same Ending, or Same First Letter on the wooden rack.'
  },
  {
    id: 'direction-pig',
    handle: 'direction.pig',
    title: 'Direction Pig',
    shortLabel: 'Direction Pig',
    subtitle: 'Spatial Prepositions',
    icon: '🐷',
    previewImg: 'directions/pig_before_infront.jpeg',
    previewBg: 'linear-gradient(135deg, #FFF7ED 0%, #FFEDD5 100%)',
    likes: 156,
    description: 'Fast-paced spatial prepositions with Bonus Recall spaced repetition.'
  },
  {
    id: 'odd-one-out',
    handle: 'odd.one.out.casino',
    title: 'Odd One Out',
    shortLabel: 'Odd One Out',
    subtitle: 'Dark Casino Slot Machine',
    icon: '🎰',
    previewImg: 'odd_one_out_img/bag.jpeg',
    previewBg: 'linear-gradient(135deg, #161B29 0%, #0B0E14 100%)',
    likes: 203,
    description: 'Place 3 words into the slot machine, pull the lever, and chase the Gold Aura jackpot!'
  },
  {
    id: 'am-is-are',
    handle: 'tetris.am.is.are',
    title: 'Am / Is / Are',
    shortLabel: 'Am / Is / Are',
    subtitle: 'Retro Pastel Tetris & Sentences',
    icon: '🧱',
    previewImg: 'pronoun/they.jpeg',
    previewBg: 'linear-gradient(135deg, #EBE5F5 0%, #DCEEFF 100%)',
    likes: 112,
    description: 'Catch falling pronoun blocks in Retro Pastel Tetris or solve 2-level Blank Space Sentences.',
    dualModes: true
  },
  {
    id: 'have-has-tetris',
    handle: 'tetris.have.has',
    title: 'Have / Has',
    shortLabel: 'Have / Has',
    subtitle: 'Retro Pastel Tetris & Sentences',
    icon: '🧩',
    previewImg: 'pronoun/she.jpeg',
    previewBg: 'linear-gradient(135deg, #FFE4EC 0%, #E7F7EE 100%)',
    likes: 89,
    description: 'Master HAVE vs. HAS in 2-lane Retro Pastel Tetris or 2-level Blank Space Sentences.',
    dualModes: true
  }
];

export const LEVEL_2_MODULES = [
  {
    id: 'next-level-reading',
    handle: 'stories.2',
    title: 'Stories 2',
    shortLabel: 'Stories 2',
    subtitle: 'Locked • 11 Comic Stories',
    icon: '🔒',
    previewImg: 'next_level_story_images/1.jpeg',
    previewBg: 'linear-gradient(135deg, #F3EFE4 0%, #E7F5EC 100%)',
    likes: 64,
    locked: true,
    description: '11 comic-book reading stories with Set A & Set B comprehension sets. Code required to unlock.'
  },
  {
    id: 'present-simple-s',
    handle: 'he.she.it.s.rule',
    title: 'He / She / It - S Rule',
    shortLabel: 'S-Rule',
    subtitle: 'Present Simple • 6 Stages',
    icon: '✍️',
    previewImg: 'pronoun/he.jpeg',
    previewBg: 'linear-gradient(135deg, #F3EFE4 0%, #E6F4EC 100%)',
    likes: 142,
    description: 'Master the Present Simple -s / -es / -ies rule across 6 interactive card-matching stages.'
  },
  {
    id: 'vocabulary',
    handle: 'phonix.vocabulary',
    title: 'Vocabulary',
    shortLabel: 'Vocabulary',
    subtitle: '114 Words • 19 Packs • 2 Stages',
    icon: '🖼️',
    previewImg: 'vocabulary_images/1.jpeg',
    previewBg: 'linear-gradient(135deg, #FFF8EB 0%, #E9F6EE 100%)',
    likes: 175,
    description: 'Match illustrated picture cards to English words (≤2 mistakes), then complete 6 contextual sentences per pack.'
  },
  {
    id: 'dont-doesnt',
    handle: 'dont.doesnt.sentences',
    title: "Don't / Doesn't",
    shortLabel: "Don't / Doesn't",
    subtitle: 'Negative Sentences • 2 Levels',
    icon: '🚫',
    previewImg: 'vocabulary_images/60.jpeg',
    previewBg: 'linear-gradient(135deg, #FFF0F0 0%, #F3EFE4 100%)',
    likes: 118,
    description: "Complete simple 4-6 word sentences with don't or doesn't using Level 2 vocabulary words."
  },
  {
    id: 'dont-doesnt-soccer',
    handle: 'dont.doesnt.goals',
    title: "Don't / Doesn't Goals",
    shortLabel: "Don't / Doesn't Goals",
    subtitle: 'Soccer Pitch • 2 Levels',
    icon: '⚽',
    previewImg: 'pronoun/they.jpeg',
    previewBg: 'linear-gradient(135deg, #2EA043 0%, #1F7A33 100%)',
    likes: 164,
    description: "Shoot the soccer ball left (don't) or right (doesn't) for pronouns in Level 1 and names in Level 2!"
  }
];

export const PHONIX_MODULES = [...LEVEL_1_MODULES, ...LEVEL_2_MODULES];

export const PHONIX_LEVELS = [
  {
    id: 1,
    badge: '1',
    title: 'Level 1',
    subtitle: 'Foundations • 6 Games',
    modules: LEVEL_1_MODULES
  },
  {
    id: 2,
    badge: '2',
    title: 'Level 2',
    subtitle: 'Next Step • 5 Games',
    modules: LEVEL_2_MODULES
  },
  {
    id: 3,
    badge: '3',
    title: 'Level 3',
    subtitle: 'Coming Soon',
    modules: []
  }
];

export default function Dashboard({ selectedLevel = 1, onSelectLevel, onOpenModule }) {
  const { engagement, storyProgress, toggleMute } = useEngagement();
  const [trophyOpen, setTrophyOpen] = useState(false);
  const [likedIds, setLikedIds] = useState({});
  const [savedIds, setSavedIds] = useState({});
  const storiesRef = useRef(null);

  const currentLevel = useMemo(
    () => PHONIX_LEVELS.find((lvl) => lvl.id === selectedLevel) || PHONIX_LEVELS[0],
    [selectedLevel]
  );

  const questByModule = useMemo(() => {
    const map = {};
    for (const q of engagement.dailyQuests || []) {
      map[q.moduleId] = q;
    }
    return map;
  }, [engagement.dailyQuests]);

  const handleSelectLevel = (levelId) => {
    playTap();
    if (onSelectLevel) {
      onSelectLevel(levelId);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollStories = (dir) => {
    const el = storiesRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 240, behavior: 'smooth' });
  };

  const dailyPct = Math.min(100, Math.round((engagement.dailyXp / DAILY_GOAL_XP) * 100));
  const ringRadius = 15;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - dailyPct / 100);

  const quickPlayTarget = useMemo(() => {
    const srs = loadDirectionPigSrs();
    const hasDuePig = Object.values(srs).some((item) => item && (item.streak === 0 || item.lapses > 0));
    if (hasDuePig) {
      return {
        moduleId: 'direction-pig',
        mode: null,
        label: 'Direction Pig'
      };
    }

    const completedCount = Object.keys(storyProgress.completedStories || {}).length;
    if (completedCount < 28) {
      return {
        moduleId: 'story-comprehension',
        mode: null,
        label: 'Story Comprehension'
      };
    }

    const leastRecent = [...PHONIX_MODULES].sort(
      (a, b) => (engagement.lastPlayedByModule[a.id] || 0) - (engagement.lastPlayedByModule[b.id] || 0)
    )[0];

    return {
      moduleId: leastRecent.id,
      mode: leastRecent.dualModes ? 'tetris' : null,
      label: leastRecent.title
    };
  }, [engagement.lastPlayedByModule, storyProgress.completedStories]);

  const toggleLike = (id) => {
    playTap();
    setLikedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleSave = (id) => {
    playTap();
    setSavedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="ig-shell">
      {/* Left Instagram Navigation Sidebar — Levels as Circles */}
      <aside className="ig-sidebar" aria-label="Primary Navigation">
        <div className="ig-logo">PHONIX</div>

        <nav className="ig-nav">
          <button
            type="button"
            className="ig-nav-item"
            title="Home"
            onClick={() => handleSelectLevel(1)}
          >
            <Home size={22} strokeWidth={2.2} aria-hidden="true" />
            <span className="ig-nav-label">Home</span>
          </button>

          <button
            type="button"
            className="ig-nav-item"
            title="Quick Play"
            onClick={() => {
              playTap();
              onOpenModule(quickPlayTarget.moduleId, quickPlayTarget.mode);
            }}
          >
            <Compass size={22} strokeWidth={2} aria-hidden="true" />
            <span className="ig-nav-label">Quick Play</span>
          </button>

          {PHONIX_LEVELS.map((lvl) => {
            const isSelected = lvl.id === currentLevel.id;
            const hasGames = lvl.modules.length > 0;
            return (
              <button
                key={lvl.id}
                type="button"
                className={`ig-nav-item ${isSelected ? 'ig-nav-item--active' : ''}`}
                title={`${lvl.title} (${hasGames ? `${lvl.modules.length} games` : 'Empty'})`}
                aria-current={isSelected ? 'page' : undefined}
                onClick={() => handleSelectLevel(lvl.id)}
              >
                <span
                  className={`ig-level-circle-sm ${
                    isSelected
                      ? 'ig-level-circle-sm--selected'
                      : hasGames
                        ? 'ig-level-circle-sm--ready'
                        : 'ig-level-circle-sm--empty'
                  }`}
                  aria-hidden="true"
                >
                  {lvl.badge}
                </span>
                <span className="ig-nav-label">{lvl.title}</span>
              </button>
            );
          })}

          <button
            type="button"
            className="ig-nav-item"
            title="Trophies"
            onClick={() => {
              playTap();
              setTrophyOpen(true);
            }}
          >
            <Trophy size={22} strokeWidth={2} aria-hidden="true" />
            <span className="ig-nav-label">Trophies</span>
          </button>
        </nav>

        <div className="ig-sidebar-footer">
          <button
            type="button"
            className="ig-nav-item"
            title={engagement.soundMuted ? 'Sound Off' : 'Sound On'}
            aria-label={engagement.soundMuted ? 'Unmute sounds' : 'Mute sounds'}
            onClick={toggleMute}
          >
            {engagement.soundMuted ? (
              <VolumeX size={21} strokeWidth={2} aria-hidden="true" />
            ) : (
              <Volume2 size={21} strokeWidth={2} aria-hidden="true" />
            )}
            <span className="ig-nav-label">{engagement.soundMuted ? 'Sound Off' : 'Sound On'}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Header (shown on smaller screens) */}
      <header className="ig-mobile-header">
        <span className="ig-logo" style={{ fontSize: '1.35rem', padding: 0 }}>PHONIX</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="ig-mini-stat tabular-nums">
            <Flame size={15} color="#FF9500" fill="#FF9500" /> {engagement.streakDays}
          </span>
          <span className="ig-mini-stat tabular-nums">
            <Coins size={15} color="#D9A404" /> {engagement.coins}
          </span>
          <button type="button" className="ig-icon-btn" onClick={() => setTrophyOpen(true)} aria-label="Trophies">
            <Trophy size={20} />
          </button>
          <button type="button" className="ig-icon-btn" onClick={toggleMute} aria-label="Toggle Sound">
            {engagement.soundMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
          </button>
        </div>
      </header>

      {/* Center Instagram Feed Column */}
      <main id="main-content" className="ig-feed-col">
        {/* Instagram Stories Strip — Games in Selected Level */}
        <section className="ig-stories-wrap" aria-label={`${currentLevel.title} Games Stories`}>
          {currentLevel.modules.length > 5 && (
            <button
              type="button"
              className="ig-stories-arrow ig-stories-arrow--left"
              onClick={() => scrollStories(-1)}
              aria-label="Scroll games left"
            >
              <ChevronLeft size={18} strokeWidth={2.5} />
            </button>
          )}

          <div
            ref={storiesRef}
            className="ig-stories-bar"
            role="region"
            tabIndex={0}
            aria-label={`${currentLevel.title} Games`}
          >
            {currentLevel.modules.length === 0 ? (
              <div className="ig-stories-empty">
                No games in {currentLevel.title} yet
              </div>
            ) : (
              currentLevel.modules.map((mod) => {
                const quest = questByModule[mod.id];
                const done = quest ? quest.progress >= quest.target : false;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    className="ig-story-item"
                    onClick={() => {
                      playTap();
                      onOpenModule(mod.id, mod.dualModes ? 'tetris' : null);
                    }}
                  >
                    <div className={`ig-story-ring ${done ? 'ig-story-ring--done' : 'ig-story-ring--active'}`}>
                      <div className="ig-story-avatar">
                        <span aria-hidden="true">{mod.icon}</span>
                        {done && (
                          <span className="ig-story-check" aria-label="Completed">
                            <Check size={12} strokeWidth={3} />
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="ig-story-label">{mod.shortLabel}</span>
                    <span className="ig-story-count tabular-nums">
                      {quest ? `${quest.progress}/${quest.target}` : mod.locked ? 'Code' : 'Play'}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          {currentLevel.modules.length > 5 && (
            <button
              type="button"
              className="ig-stories-arrow ig-stories-arrow--right"
              onClick={() => scrollStories(1)}
              aria-label="Scroll games right"
            >
              <ChevronRight size={18} strokeWidth={2.5} />
            </button>
          )}
        </section>

        {/* Center Feed — Games Inside Selected Level */}
        <section className="ig-posts-list" aria-label={`${currentLevel.title} Games Feed`}>
          {currentLevel.modules.length === 0 ? (
            <div className="ig-empty-level">
              <div className="ig-empty-level__circle" aria-hidden="true">
                {currentLevel.badge}
              </div>
              <h2 className="ig-empty-level__title">{currentLevel.title}</h2>
              <p className="ig-empty-level__desc">
                No games in {currentLevel.title} yet. New English adventures are coming soon!
              </p>
              <button
                type="button"
                className="ig-btn-primary ig-empty-level__btn"
                onClick={() => handleSelectLevel(1)}
              >
                Back to Level 1
              </button>
            </div>
          ) : (
            currentLevel.modules.map((mod) => {
              const liked = Boolean(likedIds[mod.id]);
              const saved = Boolean(savedIds[mod.id]);
              return (
                <article key={mod.id} className="ig-post">
                  {/* Post Header */}
                  <div className="ig-post__header">
                    <div className="ig-post__author">
                      <div className="ig-post__avatar-ring">
                        <div className="ig-post__avatar">{mod.icon}</div>
                      </div>
                      <div>
                        <div className="ig-post__handle">
                          <span>{mod.handle}</span>
                          <BadgeCheck size={14} color="#0095F6" fill="#0095F6" stroke="#FFFFFF" strokeWidth={2} />
                        </div>
                        <div className="ig-post__sub">{mod.subtitle}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="ig-play-link"
                      onClick={() => {
                        playTap();
                        onOpenModule(mod.id, mod.dualModes ? 'tetris' : null);
                      }}
                    >
                      Play
                    </button>
                  </div>

                  {/* Post Media Frame (clickable to launch game) */}
                  <button
                    type="button"
                    className="ig-post__media"
                    style={{ background: mod.previewBg }}
                    onClick={() => {
                      playTap();
                      onOpenModule(mod.id, mod.dualModes ? 'tetris' : null);
                    }}
                    aria-label={`Play ${mod.title}`}
                  >
                    <img src={assetUrl(mod.previewImg)} alt={mod.title} loading="lazy" />
                    <span className="ig-post__media-badge">
                      <Play size={13} fill="#FFFFFF" color="#FFFFFF" />
                      {mod.title}
                    </span>
                  </button>

                  {/* Post Action Icons Bar */}
                  <div className="ig-post__actions">
                    <div className="ig-post__actions-left">
                      <button
                        type="button"
                        className="ig-icon-btn"
                        onClick={() => toggleLike(mod.id)}
                        aria-label={liked ? 'Unlike' : 'Like'}
                      >
                        <Heart
                          size={22}
                          strokeWidth={2}
                          color={liked ? '#FF3040' : '#1D1D1F'}
                          fill={liked ? '#FF3040' : 'none'}
                        />
                      </button>
                      <button
                        type="button"
                        className="ig-icon-btn"
                        onClick={() => {
                          playTap();
                          onOpenModule(mod.id, mod.dualModes ? 'tetris' : null);
                        }}
                        aria-label="Open game"
                      >
                        <MessageCircle size={22} strokeWidth={2} />
                      </button>
                      <button
                        type="button"
                        className="ig-icon-btn"
                        onClick={() => {
                          playTap();
                          onOpenModule(mod.id, mod.dualModes ? 'tetris' : null);
                        }}
                        aria-label="Launch"
                      >
                        <Send size={21} strokeWidth={2} />
                      </button>
                    </div>
                    <button
                      type="button"
                      className="ig-icon-btn"
                      onClick={() => toggleSave(mod.id)}
                      aria-label={saved ? 'Unsave' : 'Save'}
                    >
                      <Bookmark
                        size={22}
                        strokeWidth={2}
                        color="#1D1D1F"
                        fill={saved ? '#1D1D1F' : 'none'}
                      />
                    </button>
                  </div>

                  {/* Likes & Caption */}
                  <div className="ig-post__body">
                    <div className="ig-post__likes tabular-nums">
                      {mod.likes + (liked ? 1 : 0)} likes
                    </div>
                    <p className="ig-post__caption">
                      <strong>{mod.handle}</strong> {mod.description}
                    </p>

                    {/* Action Buttons */}
                    <div className="ig-post__cta-row">
                      {mod.dualModes ? (
                        <>
                          <button
                            type="button"
                            className="ig-btn-primary"
                            onClick={() => {
                              playTap();
                              onOpenModule(mod.id, 'tetris');
                            }}
                          >
                            Play Tetris
                          </button>
                          <button
                            type="button"
                            className="ig-btn-secondary"
                            onClick={() => {
                              playTap();
                              onOpenModule(mod.id, 'sentences');
                            }}
                          >
                            Blank Sentences
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="ig-btn-primary"
                          onClick={() => {
                            playTap();
                            onOpenModule(mod.id, null);
                          }}
                        >
                          {mod.locked ? 'Unlock with Code' : 'Open Game'}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </section>
      </main>

      {/* Right Instagram "Profile & Levels" Sidebar */}
      <aside className="ig-right-rail" aria-label="Progress and Levels">
        {/* Profile + Daily Ring */}
        <div className="ig-profile-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="ig-profile-avatar">
              <svg width="46" height="46" viewBox="0 0 38 38" aria-hidden="true">
                <circle cx="19" cy="19" r={ringRadius} fill="none" stroke="rgba(15,23,42,0.08)" strokeWidth="3.5" />
                <circle
                  cx="19"
                  cy="19"
                  r={ringRadius}
                  fill="none"
                  stroke="#0095F6"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  transform="rotate(-90 19 19)"
                />
              </svg>
              <span className="ig-profile-pct tabular-nums">{dailyPct}%</span>
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>maya_phonix</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', display: 'flex', gap: 10 }}>
                <span className="tabular-nums">🔥 {engagement.streakDays} streak</span>
                <span className="tabular-nums">🪙 {engagement.coins}</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            className="ig-play-link"
            onClick={() => {
              playTap();
              onOpenModule(quickPlayTarget.moduleId, quickPlayTarget.mode);
            }}
          >
            Quick Play
          </button>
        </div>

        {/* Games in Selected Level (1-click jump to any game) */}
        <div className="ig-suggested-head">
          <span>{currentLevel.title} Games</span>
          <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
            {currentLevel.modules.length === 0
              ? 'Empty'
              : `All ${currentLevel.modules.length} Games`}
          </span>
        </div>

        <div className="ig-suggested-list">
          {currentLevel.modules.length === 0 ? (
            <div className="ig-suggested-empty">
              No games in {currentLevel.title} yet.
            </div>
          ) : (
            currentLevel.modules.map((mod) => (
              <div key={mod.id} className="ig-suggested-row">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <div className="ig-suggested-icon">{mod.icon}</div>
                  <div style={{ minWidth: 0 }}>
                    <div className="ig-suggested-title">{mod.title}</div>
                    <div className="ig-suggested-sub">{mod.subtitle}</div>
                  </div>
                </div>
                <button
                  type="button"
                  className="ig-play-link"
                  onClick={() => {
                    playTap();
                    onOpenModule(mod.id, mod.dualModes ? 'tetris' : null);
                  }}
                >
                  Play
                </button>
              </div>
            ))
          )}
        </div>

        <div className="ig-footer-note">
          PHONIX English Learning Studio • Session resets on refresh
        </div>
      </aside>

      {/* Mobile Instagram Bottom Tab Bar — Levels */}
      <nav className="ig-mobile-tabbar" aria-label="Mobile Navigation">
        <button
          type="button"
          className="ig-tab-btn"
          onClick={() => handleSelectLevel(1)}
          aria-label="Home"
        >
          <Home size={20} strokeWidth={2.2} aria-hidden="true" />
          <span>Home</span>
        </button>

        {PHONIX_LEVELS.map((lvl) => {
          const isSelected = lvl.id === currentLevel.id;
          return (
            <button
              key={lvl.id}
              type="button"
              className={`ig-tab-btn ${isSelected ? 'ig-tab-btn--active' : ''}`}
              onClick={() => handleSelectLevel(lvl.id)}
              aria-label={lvl.title}
              aria-current={isSelected ? 'page' : undefined}
            >
              <span
                className={`ig-level-circle-xs ${isSelected ? 'ig-level-circle-xs--selected' : ''}`}
                aria-hidden="true"
              >
                {lvl.badge}
              </span>
              <span>{lvl.title}</span>
            </button>
          );
        })}

        <button
          type="button"
          className="ig-tab-btn"
          onClick={() => {
            playTap();
            setTrophyOpen(true);
          }}
          aria-label="Trophies"
        >
          <Trophy size={20} strokeWidth={2} aria-hidden="true" />
          <span>Trophies</span>
        </button>
      </nav>

      <TrophyRoomModal open={trophyOpen} onClose={() => setTrophyOpen(false)} />
    </div>
  );
}
