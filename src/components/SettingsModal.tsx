import {ChevronRight, X} from 'lucide-react';
import {useMemo, useState} from 'react';
import {APP_CONFIG} from '../config/appConfig';
import {SUPPORT_EMAIL} from '../data/socialSeed';
import type {StudioStyleConfig} from '../types/studioStyle';
import {AybulloStudioPanel} from './AybulloStudioPanel';
import {FlatFeatherMark} from './PremiumALogo';

export const EXACT_COPYRIGHT_TEXT = '© 2027 SibaTune. All Rights Reserved.';

interface SettingsModalProps {
  isOpen: boolean;
  isOwner: boolean;
  isLoggedIn?: boolean;
  notificationsEnabled?: boolean;
  studioStyle: StudioStyleConfig;
  onSaveStudioStyle: (
    next: StudioStyleConfig,
    actionLabel: 'SAVE' | 'SAVE + PUBLISH',
  ) => Promise<void>;
  onClose: () => void;
  onNotice: (msg: string) => void;
  onOpenSibaMod?: () => void;
  onOpenEditProfile?: () => void;
  onViewProfile?: () => void;
  onShareProfile?: () => void;
  onToggleNotifications?: () => void;
  onSelectDefaultGenre?: (genre: string) => void;
  isPremium?: boolean;
  onResetToFree?: () => void;
  onTestUpdatePopup?: () => void;
  onLogout?: () => void;
}

const GENRE_OPTIONS = [
  'All',
  'Electronic',
  'Hip-Hop',
  'Afrosounds',
  'Amapiano',
  'Afro House',
  'Gospel',
  'R&B',
  'Maskandi',
  'Gqom',
  'Pop',
  'Rap',
  'Beats',
];

const SLEEP_OPTIONS = ['Off', '15 min', '30 min', '45 min', '60 min'];
const QUALITY_OPTIONS = ['Low (Data Saver)', 'Normal (128 kbps)', 'High (256 kbps)', 'Lossless HD'];

function detectDeviceSummary(): {model: string; software: string} {
  if (typeof navigator === 'undefined') {
    return {model: 'Web Device', software: 'Browser'};
  }
  const ua = navigator.userAgent || '';
  let model = 'Web Device';
  let software = 'Unknown OS';

  if (/Android/i.test(ua)) {
    const verMatch = ua.match(/Android\s+([\d.]+)/i);
    software = verMatch ? `Android ${verMatch[1]}` : 'Android';
    const modelMatch = ua.match(/Android\s+[\d.]+;\s*([^;)]+?)(?:\s+Build\/|[;)])/i);
    if (modelMatch && modelMatch[1]) {
      model = modelMatch[1].trim();
    } else {
      model = 'Android Phone';
    }
  } else if (/iPhone/i.test(ua)) {
    const verMatch = ua.match(/OS\s+([\d_]+)/i);
    software = verMatch ? `iOS ${verMatch[1].replace(/_/g, '.')}` : 'iOS';
    model = 'iPhone';
  } else if (/iPad/i.test(ua)) {
    const verMatch = ua.match(/OS\s+([\d_]+)/i);
    software = verMatch ? `iPadOS ${verMatch[1].replace(/_/g, '.')}` : 'iPadOS';
    model = 'iPad';
  } else if (/Windows/i.test(ua)) {
    const verMatch = ua.match(/Windows NT\s+([\d.]+)/i);
    software = verMatch ? `Windows ${verMatch[1] === '10.0' ? '10/11' : verMatch[1]}` : 'Windows';
    model = 'PC';
  } else if (/Mac OS X/i.test(ua)) {
    const verMatch = ua.match(/Mac OS X\s+([\d_]+)/i);
    software = verMatch ? `macOS ${verMatch[1].replace(/_/g, '.')}` : 'macOS';
    model = 'Mac';
  } else if (/Linux/i.test(ua)) {
    software = 'Linux';
    model = 'Linux Device';
  }

  return {model, software};
}

function GreyToggle({
  checked,
  label,
  onToggle,
}: {
  checked: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={`relative inline-flex h-[28px] w-[50px] shrink-0 items-center rounded-full transition-colors duration-200 ${
        checked ? 'bg-[#D4D4D8]' : 'bg-[#2C2C2E]'
      }`}
    >
      <span
        className={`h-[22px] w-[22px] rounded-full shadow transition-transform duration-200 ${
          checked ? 'translate-x-[25px] bg-black' : 'translate-x-[3px] bg-[#9CA3AF]'
        }`}
      />
    </button>
  );
}

type InfoSheetKind =
  | null
  | 'sleep'
  | 'quality'
  | 'genre'
  | 'privacy'
  | 'terms'
  | 'help'
  | 'permissions'
  | 'delete';

export function SettingsModal({
  isOpen,
  isOwner,
  isLoggedIn = false,
  notificationsEnabled = false,
  studioStyle,
  onSaveStudioStyle,
  onClose,
  onNotice,
  onOpenSibaMod,
  onOpenEditProfile,
  onViewProfile,
  onShareProfile,
  onToggleNotifications,
  onSelectDefaultGenre,
  isPremium = false,
  onResetToFree,
  onTestUpdatePopup,
  onLogout,
}: SettingsModalProps) {
  const [autoplay, setAutoplay] = useState<boolean>(() => {
    try {
      return localStorage.getItem('sibatune_autoplay') !== 'false';
    } catch {
      return true;
    }
  });
  const [dataSaver, setDataSaver] = useState<boolean>(() => {
    try {
      return localStorage.getItem('sibatune_datasaver') === 'true';
    } catch {
      return false;
    }
  });
  const [sleepTimer, setSleepTimer] = useState<string>('Off');
  const [audioQuality, setAudioQuality] = useState<string>('High (256 kbps)');
  const [defaultGenre, setDefaultGenre] = useState<string>(() => {
    try {
      return localStorage.getItem('sibatune_default_genre') || 'All';
    } catch {
      return 'All';
    }
  });
  const [subSheet, setSubSheet] = useState<InfoSheetKind>(null);
  const [studioOpen, setStudioOpen] = useState(false);

  const deviceInfo = useMemo(() => detectDeviceSummary(), []);

  if (!isOpen) return null;

  const toggleAutoplay = () => {
    const next = !autoplay;
    setAutoplay(next);
    try {
      localStorage.setItem('sibatune_autoplay', String(next));
    } catch {
      // ignore
    }
    onNotice(next ? 'Autoplay turned on.' : 'Autoplay turned off.');
  };

  const toggleDataSaver = () => {
    const next = !dataSaver;
    setDataSaver(next);
    try {
      localStorage.setItem('sibatune_datasaver', String(next));
    } catch {
      // ignore
    }
    onNotice(next ? 'Data Saver turned on.' : 'Data Saver turned off.');
  };

  const handleShareApp = async () => {
    const url = typeof window !== 'undefined' ? window.location.origin : '';
    try {
      if (navigator.share) {
        await navigator.share({title: 'SibaTune', text: 'Listen on SibaTune', url});
        return;
      }
      await navigator.clipboard?.writeText(url);
      onNotice('SibaTune link copied to share.');
    } catch {
      onNotice('SibaTune link ready to share.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black text-white"
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
    >
      {/* HEADER: [Feather + SETTINGS BIG BOLD WHITE 28px caps] [X] */}
      <header className="flex h-18 shrink-0 items-center justify-between px-5 pt-2">
        <div className="flex items-center gap-3">
          <FlatFeatherMark className="h-8 w-8 shrink-0" />
          <h1 className="text-[28px] font-black uppercase tracking-[0.06em] text-white leading-none">
            SETTINGS
          </h1>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close Settings"
          className="flex h-11 w-11 items-center justify-center rounded-full text-white transition hover:bg-white/10 active:scale-95"
        >
          <X className="h-6 w-6" strokeWidth={2.5} />
        </button>
      </header>

      {/* Scrollable Body — NO boxes, BIG BOLD WHITE 19px rows, gap 28px */}
      <div className="flex-1 overflow-y-auto px-5 pb-12 pt-4">
        <div className="mx-auto max-w-xl space-y-10">
          {/* SECTION: PLAYBACK */}
          <section>
            <h2 className="mb-6 text-[15px] font-extrabold uppercase tracking-[0.14em] text-[#8E8E93]">
              PLAYBACK
            </h2>
            <div className="space-y-7">
              <div className="flex items-center justify-between">
                <span className="text-[19px] font-bold text-white">Autoplay</span>
                <GreyToggle checked={autoplay} label="Autoplay" onToggle={toggleAutoplay} />
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSibaMod?.();
                }}
                className="flex w-full items-center justify-between text-left active:opacity-70"
              >
                <span className="text-[19px] font-bold text-white">Equalizer</span>
                <ChevronRight className="h-5 w-5 text-[#8E8E93]" />
              </button>

              <button
                type="button"
                onClick={() => setSubSheet('sleep')}
                className="flex w-full items-center justify-between text-left active:opacity-70"
              >
                <span className="text-[19px] font-bold text-white">Sleep Timer</span>
                <div className="flex items-center gap-2">
                  {sleepTimer !== 'Off' && (
                    <span className="text-[14px] font-semibold text-[#8E8E93]">{sleepTimer}</span>
                  )}
                  <ChevronRight className="h-5 w-5 text-[#8E8E93]" />
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSubSheet('quality')}
                className="flex w-full items-center justify-between text-left active:opacity-70"
              >
                <span className="text-[19px] font-bold text-white">Audio Quality</span>
                <ChevronRight className="h-5 w-5 text-[#8E8E93]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSibaMod?.();
                }}
                className="flex w-full items-center justify-between text-left active:opacity-70"
              >
                <span className="text-[19px] font-bold text-white">SibaMode</span>
                <ChevronRight className="h-5 w-5 text-[#8E8E93]" />
              </button>
            </div>
          </section>

          {/* SECTION: PROFILE */}
          <section>
            <h2 className="mb-6 text-[15px] font-extrabold uppercase tracking-[0.14em] text-[#8E8E93]">
              PROFILE
            </h2>
            <div className="space-y-7">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenEditProfile?.();
                }}
                className="flex w-full items-center justify-between text-left active:opacity-70"
              >
                <span className="text-[19px] font-bold text-white">Edit Profile</span>
                <ChevronRight className="h-5 w-5 text-[#8E8E93]" />
              </button>

              <button
                type="button"
                onClick={() => setSubSheet('genre')}
                className="flex w-full items-center justify-between text-left active:opacity-70"
              >
                <span className="text-[19px] font-bold text-white">Set Default Genre</span>
                <div className="flex items-center gap-2">
                  <span className="text-[14px] font-semibold text-[#8E8E93]">{defaultGenre}</span>
                  <ChevronRight className="h-5 w-5 text-[#8E8E93]" />
                </div>
              </button>

              <button
                type="button"
                onClick={() => onShareProfile?.()}
                className="flex w-full items-center justify-between text-left active:opacity-70"
              >
                <span className="text-[19px] font-bold text-white">Share Profile</span>
                <ChevronRight className="h-5 w-5 text-[#8E8E93]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewProfile?.();
                }}
                className="flex w-full items-center justify-between text-left active:opacity-70"
              >
                <span className="text-[19px] font-bold text-white">View Profile</span>
                <ChevronRight className="h-5 w-5 text-[#8E8E93]" />
              </button>
            </div>
          </section>

          {/* SECTION: ACCOUNT */}
          <section>
            <h2 className="mb-6 text-[15px] font-extrabold uppercase tracking-[0.14em] text-[#8E8E93]">
              ACCOUNT
            </h2>
            <div className="space-y-7">
              <div className="flex items-center justify-between">
                <span className="text-[19px] font-bold text-white">Data Saver</span>
                <GreyToggle checked={dataSaver} label="Data Saver" onToggle={toggleDataSaver} />
              </div>

              <button
                type="button"
                onClick={() => onNotice('Playlist import coming soon.')}
                className="flex w-full items-center justify-between text-left active:opacity-70"
              >
                <span className="text-[19px] font-bold text-white">Import Playlists</span>
                <ChevronRight className="h-5 w-5 text-[#8E8E93]" />
              </button>

              <button
                type="button"
                onClick={() => onNotice(`Contact ${SUPPORT_EMAIL} to update your email.`)}
                className="flex w-full items-center justify-between text-left active:opacity-70"
              >
                <span className="text-[19px] font-bold text-white">Change email</span>
                <ChevronRight className="h-5 w-5 text-[#8E8E93]" />
              </button>

              <button
                type="button"
                onClick={() => onNotice(`Password resets are managed via Google or ${SUPPORT_EMAIL}.`)}
                className="flex w-full items-center justify-between text-left active:opacity-70"
              >
                <span className="text-[19px] font-bold text-white">Change password</span>
                <ChevronRight className="h-5 w-5 text-[#8E8E93]" />
              </button>

              <button
                type="button"
                onClick={() => setSubSheet('delete')}
                className="flex w-full items-center justify-between text-left active:opacity-70"
              >
                <span className="text-[19px] font-bold text-white">Delete Account</span>
                <ChevronRight className="h-5 w-5 text-[#8E8E93]" />
              </button>

              {onResetToFree && (
                <button
                  type="button"
                  onClick={() => {
                    onResetToFree();
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-[14px] border border-[#FFC107]/40 bg-[#141006] px-4 py-3 text-left active:opacity-75"
                >
                  <div>
                    <span className="block text-[16px] font-bold text-[#FFC107]">
                      Reset to Free for Testing
                    </span>
                    <span className="block text-[12px] text-[#A1A1AA]">
                      {isPremium
                        ? 'Remove Premium so test ads appear again'
                        : 'Account is currently Free (test ads active)'}
                    </span>
                  </div>
                  <ChevronRight className="h-5 w-5 shrink-0 text-[#FFC107]" />
                </button>
              )}
            </div>
          </section>

          {/* SECTION: APP */}
          <section>
            <h2 className="mb-6 text-[15px] font-extrabold uppercase tracking-[0.14em] text-[#8E8E93]">
              APP
            </h2>
            <div className="space-y-7">
              <div className="flex items-center justify-between">
                <span className="text-[19px] font-bold text-white">Notifications</span>
                <GreyToggle
                  checked={notificationsEnabled}
                  label="Notifications"
                  onToggle={() => onToggleNotifications?.()}
                />
              </div>

              <button
                type="button"
                onClick={() => setSubSheet('permissions')}
                className="flex w-full items-center justify-between text-left active:opacity-70"
              >
                <span className="text-[19px] font-bold text-white">Permissions</span>
                <ChevronRight className="h-5 w-5 text-[#8E8E93]" />
              </button>

              <button
                type="button"
                onClick={() => setSubSheet('privacy')}
                className="flex w-full items-center justify-between text-left active:opacity-70"
              >
                <span className="text-[19px] font-bold text-white">Privacy Policy</span>
                <ChevronRight className="h-5 w-5 text-[#8E8E93]" />
              </button>

              <button
                type="button"
                onClick={() => onNotice('Thank you for supporting SibaTune!')}
                className="flex w-full items-center justify-between text-left active:opacity-70"
              >
                <span className="text-[19px] font-bold text-white">Rate app</span>
                <ChevronRight className="h-5 w-5 text-[#8E8E93]" />
              </button>

              <button
                type="button"
                onClick={() => void handleShareApp()}
                className="flex w-full items-center justify-between text-left active:opacity-70"
              >
                <span className="text-[19px] font-bold text-white">Share app</span>
                <ChevronRight className="h-5 w-5 text-[#8E8E93]" />
              </button>

              <button
                type="button"
                onClick={() => setSubSheet('terms')}
                className="flex w-full items-center justify-between text-left active:opacity-70"
              >
                <span className="text-[19px] font-bold text-white">Terms</span>
                <ChevronRight className="h-5 w-5 text-[#8E8E93]" />
              </button>

              <button
                type="button"
                onClick={() => setSubSheet('help')}
                className="flex w-full items-center justify-between text-left active:opacity-70"
              >
                <span className="text-[19px] font-bold text-white">Help</span>
                <ChevronRight className="h-5 w-5 text-[#8E8E93]" />
              </button>

              {onTestUpdatePopup && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onTestUpdatePopup();
                  }}
                  className="flex w-full items-center justify-between rounded-[14px] border border-[#FFC107]/35 bg-[#141006] px-4 py-3 text-left active:opacity-75"
                >
                  <div>
                    <span className="block text-[16px] font-bold text-[#FFC107]">
                      Test Update Popup
                    </span>
                    <span className="block text-[12px] text-[#A1A1AA]">
                      Preview Update Available v1.1.0 sheet
                    </span>
                  </div>
                  <ChevronRight className="h-5 w-5 shrink-0 text-[#FFC107]" />
                </button>
              )}

              {isOwner && (
                <button
                  type="button"
                  onClick={() => setStudioOpen((p) => !p)}
                  className="flex w-full items-center justify-between text-left active:opacity-70"
                >
                  <span className="text-[19px] font-bold text-white">Studio Controls</span>
                  <ChevronRight className="h-5 w-5 text-[#8E8E93]" />
                </button>
              )}
            </div>
          </section>

          {isOwner && studioOpen && (
            <div className="pt-2">
              <AybulloStudioPanel studioStyle={studioStyle} onSave={onSaveStudioStyle} />
            </div>
          )}

          {/* BOTTOM LOG OUT PILL — GREY fill, BLACK text, BOLD 19px, width 80%, height 56px */}
          <div className="flex justify-center pt-4">
            <button
              type="button"
              onClick={() => {
                onClose();
                if (isLoggedIn) {
                  onLogout?.();
                } else {
                  onNotice('You are currently browsing as a guest.');
                }
              }}
              className="flex h-[56px] w-[80%] items-center justify-center rounded-full bg-[#D4D4D8] text-[19px] font-bold text-black transition hover:bg-white active:scale-[0.98]"
            >
              Log Out
            </button>
          </div>

          {/* FOOTER CENTERED GREY — App Version + Model + Software Version (NO User ID) + 2027 Copyright + Support */}
          <footer className="space-y-1.5 pb-6 pt-2 text-center text-[13px] font-medium text-[#8E8E93]">
            <p>
              App Version v{APP_CONFIG.currentVersion} · {deviceInfo.model} · {deviceInfo.software}
            </p>
            <p>{EXACT_COPYRIGHT_TEXT}</p>
            <p>
              Support:{' '}
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="text-[#D4D4D8] underline hover:text-white"
              >
                {SUPPORT_EMAIL}
              </a>
            </p>
          </footer>
        </div>
      </div>

      {/* Clean Minimal Sub-Sheets */}
      {subSheet && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setSubSheet(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-sheet-slide-up w-full max-w-md rounded-t-[24px] bg-[#141416] p-6 text-white sm:rounded-[20px]"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-[19px] font-bold text-white">
                {subSheet === 'sleep' && 'Sleep Timer'}
                {subSheet === 'quality' && 'Audio Quality'}
                {subSheet === 'genre' && 'Set Default Genre'}
                {subSheet === 'privacy' && 'Privacy Policy'}
                {subSheet === 'terms' && 'Terms of Service'}
                {subSheet === 'help' && 'Help & Support'}
                {subSheet === 'permissions' && 'Permissions'}
                {subSheet === 'delete' && 'Delete Account'}
              </h3>
              <button
                type="button"
                onClick={() => setSubSheet(null)}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {subSheet === 'sleep' && (
              <div className="space-y-3">
                {SLEEP_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setSleepTimer(opt);
                      setSubSheet(null);
                      onNotice(`Sleep Timer set to ${opt}.`);
                    }}
                    className={`flex h-12 w-full items-center justify-between rounded-xl px-4 text-[16px] font-bold ${
                      sleepTimer === opt ? 'bg-[#D4D4D8] text-black' : 'bg-[#1F1F23] text-white'
                    }`}
                  >
                    <span>{opt}</span>
                  </button>
                ))}
              </div>
            )}

            {subSheet === 'quality' && (
              <div className="space-y-3">
                {QUALITY_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setAudioQuality(opt);
                      setSubSheet(null);
                      onNotice(`Audio Quality set to ${opt}.`);
                    }}
                    className={`flex h-12 w-full items-center justify-between rounded-xl px-4 text-[16px] font-bold ${
                      audioQuality === opt ? 'bg-[#D4D4D8] text-black' : 'bg-[#1F1F23] text-white'
                    }`}
                  >
                    <span>{opt}</span>
                  </button>
                ))}
              </div>
            )}

            {subSheet === 'genre' && (
              <div className="flex flex-wrap gap-2">
                {GENRE_OPTIONS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => {
                      setDefaultGenre(g);
                      try {
                        localStorage.setItem('sibatune_default_genre', g);
                      } catch {
                        // ignore
                      }
                      onSelectDefaultGenre?.(g);
                      setSubSheet(null);
                      onNotice(`Default genre set to ${g}.`);
                    }}
                    className={`rounded-full px-4 py-2 text-[14px] font-bold ${
                      defaultGenre === g
                        ? 'bg-[#D4D4D8] text-black'
                        : 'bg-[#1F1F23] text-[#D4D4D8]'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            )}

            {subSheet === 'privacy' && (
              <p className="text-[14px] leading-relaxed text-[#A1A1AA]">
                SibaTune stores your liked songs, playlists, follows, and synced library securely
                so your music travels across devices. Downloaded tracks remain private inside the
                app for offline playback. Contact {SUPPORT_EMAIL} for privacy questions.
              </p>
            )}

            {subSheet === 'terms' && (
              <p className="text-[14px] leading-relaxed text-[#A1A1AA]">
                Upload only original music or content you hold rights to distribute. Duplicate or
                unauthorized uploads are automatically blocked to protect artists on SibaTune.
              </p>
            )}

            {subSheet === 'help' && (
              <div className="space-y-3 text-[14px] leading-relaxed text-[#A1A1AA]">
                <p>Need help with playback, downloads, or your artist profile?</p>
                <a
                  href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('SibaTune Support')}`}
                  className="inline-flex h-11 items-center rounded-full bg-[#D4D4D8] px-5 text-[14px] font-bold text-black"
                >
                  Email {SUPPORT_EMAIL}
                </a>
              </div>
            )}

            {subSheet === 'permissions' && (
              <p className="text-[14px] leading-relaxed text-[#A1A1AA]">
                Audio playback, notifications, and offline storage permissions can be managed in
                your phone or browser settings at any time.
              </p>
            )}

            {subSheet === 'delete' && (
              <p className="text-[14px] leading-relaxed text-[#A1A1AA]">
                To permanently delete your SibaTune account and uploads, email{' '}
                <span className="font-semibold text-white">{SUPPORT_EMAIL}</span> from your
                registered address.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
