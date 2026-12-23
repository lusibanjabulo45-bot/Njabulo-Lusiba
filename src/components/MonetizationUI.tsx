import {
  Check,
  ChevronRight,
  CreditCard,
  Crown,
  Download,
  Headphones,
  Landmark,
  Loader2,
  Lock,
  Megaphone,
  Play,
  Rocket,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {useEffect, useState} from 'react';
import {formatDateReadable, type PremiumRecord} from '../utils/monetizationStore';
import {SIBATUNE_FEATHER_TRANSPARENT} from './PremiumALogo';

/* ====================== TEST AD BANNER (HOME / SEARCH / LIBRARY ONLY) ====================== */
export function AdBannerBar({
  onGoPremium,
  liftAbovePlayer = false,
}: {
  onGoPremium: () => void;
  liftAbovePlayer?: boolean;
}) {
  const [popupOpen, setPopupOpen] = useState(false);

  return (
    <>
      <div
        role="complementary"
        aria-label="Test advertisement banner"
        className={`fixed inset-x-0 z-[34] mx-auto max-w-xl px-3 transition-[bottom] duration-200 ${
          liftAbovePlayer ? 'bottom-[126px]' : 'bottom-[64px]'
        }`}
      >
        <button
          type="button"
          onClick={() => setPopupOpen(true)}
          className="relative flex h-[48px] w-full items-center justify-between gap-2.5 overflow-hidden rounded-[14px] border border-[#FFC107]/45 bg-black/90 px-3.5 text-left backdrop-blur-md transition active:scale-[0.99]"
        >
          {/* Gold shimmer sweep */}
          <span
            aria-hidden="true"
            className="animate-gold-ad-shimmer pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-[#FFC107]/22 to-transparent"
          />

          <div className="relative z-10 flex min-w-0 items-center gap-2.5">
            <span className="shrink-0 rounded-[6px] bg-[#FFC107] px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-black">
              Ad
            </span>
            <p className="truncate text-[12px] font-bold text-white">
              📢 TEST AD - Your Ad Here
            </p>
          </div>
          <span className="relative z-10 shrink-0 rounded-full border border-[#FFC107]/70 bg-black/70 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-[#FFC107]">
            Remove
          </span>
        </button>
      </div>

      {/* Tap Banner Popup -> Remove Ads Go Premium R29 */}
      {popupOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Remove Ads"
          onClick={() => setPopupOpen(false)}
          className="fixed inset-0 z-[155] flex items-center justify-center bg-black/85 p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[24px] border border-[#FFC107]/45 bg-[#0D0D0D] p-6 text-center text-white"
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-black">
              <img
                src={SIBATUNE_FEATHER_TRANSPARENT}
                alt="SibaTune"
                className="h-11 w-11 object-contain"
              />
            </div>
            <h3 className="font-numbers mt-4 text-[22px] font-extrabold text-white">
              Remove Ads — Go Premium R29
            </h3>
            <p className="mt-2 text-[13px] leading-relaxed text-[#A1A1AA]">
              Upgrade for R29.00/month to remove every banner, native ad, and video break.
            </p>
            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setPopupOpen(false);
                  onGoPremium();
                }}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#FFC107] px-5 text-[14px] font-black text-black transition hover:bg-[#FFD038] active:scale-[0.99]"
              >
                <Crown className="h-4 w-4" />
                <span>Go Premium — R29.00/month</span>
              </button>
              <button
                type="button"
                onClick={() => setPopupOpen(false)}
                className="min-h-[42px] w-full rounded-full text-[13px] font-semibold text-[#8E8E93] hover:text-white"
              >
                Not now
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ====================== NATIVE AD CARD (AFTER EVERY 10 SONGS) ====================== */
export function NativeAdCard({onGoPremium}: {onGoPremium: () => void}) {
  return (
    <button
      type="button"
      onClick={onGoPremium}
      className="my-2 flex w-full items-center gap-3.5 rounded-[16px] border border-[#FFC107]/35 bg-[#0D0D0D] p-3.5 text-left transition hover:border-[#FFC107]/65 active:scale-[0.99]"
    >
      <div className="flex h-[58px] w-[58px] shrink-0 items-center justify-center rounded-[14px] border border-[#FFC107]/40 bg-gradient-to-br from-[#2A1F05] to-black text-[#FFC107]">
        <Megaphone className="h-7 w-7" strokeWidth={2.2} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="rounded-[5px] bg-[#FFC107] px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-black">
            Ad
          </span>
          <span className="truncate text-[11px] font-semibold text-[#FFC107]">
            Sponsored
          </span>
        </div>
        <p className="mt-1 truncate text-[15px] font-bold text-white">Test Ad</p>
        <p className="truncate text-[12px] text-[#A1A1AA]">
          Go Premium R29.00/month to hide ads
        </p>
      </div>
      <span className="shrink-0 rounded-full border border-[#FFC107]/60 px-3 py-1.5 text-[11px] font-extrabold text-[#FFC107]">
        No Ads
      </span>
    </button>
  );
}

/* ====================== INTERSTITIAL TEST VIDEO AD (EVERY 3 PLAYS/SKIPS, 5s SKIP) ====================== */
export function InterstitialAdModal({
  isOpen,
  onClose,
  onGoPremium,
}: {
  isOpen: boolean;
  onClose: () => void;
  onGoPremium: () => void;
}) {
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    if (!isOpen) return;
    setCountdown(5);
    const id = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isOpen]);

  if (!isOpen) return null;

  const progressPct = ((5 - countdown) / 5) * 100;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Test Video Ad"
      className="fixed inset-0 z-[140] flex flex-col items-center justify-between bg-black px-6 pt-12 pb-10 text-white"
    >
      {/* Top Row: Ad badge + Skip Ad button */}
      <div className="flex w-full max-w-sm items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="rounded-[6px] bg-[#FFC107] px-2 py-0.5 text-[11px] font-black uppercase tracking-wider text-black">
            Ad
          </span>
          <span className="text-[12px] font-bold text-[#A1A1AA]">Test Video Ad</span>
        </div>

        <button
          type="button"
          disabled={countdown > 0}
          onClick={onClose}
          className={`inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-[13px] font-extrabold transition ${
            countdown > 0
              ? 'cursor-not-allowed border border-white/20 bg-[#1A1A1A] text-white/55'
              : 'bg-[#FFC107] text-black hover:bg-[#FFD038]'
          }`}
        >
          <span>{countdown > 0 ? `${countdown}` : 'Skip Ad ›'}</span>
        </button>
      </div>

      {/* Simulated Black + Gold Video Player Frame */}
      <div className="flex w-full max-w-sm flex-1 flex-col items-center justify-center">
        <div className="relative flex aspect-[16/10] w-full flex-col items-center justify-center overflow-hidden rounded-[22px] border border-[#FFC107]/45 bg-gradient-to-br from-[#231904] via-[#0A0A0A] to-black p-6 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#FFC107]/60 bg-black/80 text-[#FFC107]">
            <Play className="ml-0.5 h-7 w-7 fill-[#FFC107]" />
          </div>
          <p className="font-numbers mt-4 text-[22px] font-extrabold text-white">
            Test Video Ad
          </p>
          <p className="mt-1 text-[12px] font-semibold uppercase tracking-[0.14em] text-[#FFC107]">
            {countdown > 0 ? `Skip available in ${countdown}s` : 'Ready to skip'}
          </p>

          {/* Thin video progress bar */}
          <div className="absolute inset-x-0 bottom-0 h-1 bg-white/15">
            <div
              className="h-full bg-[#FFC107] transition-all duration-1000 ease-linear"
              style={{width: `${progressPct}%`}}
            />
          </div>
        </div>

        <p className="mt-5 max-w-xs text-center text-[13px] leading-relaxed text-[#A1A1AA]">
          Enjoying SibaTune? Remove every Test Ad forever for{' '}
          <span className="font-bold text-[#FFC107]">R29.00/month</span>.
        </p>
      </div>

      <button
        type="button"
        onClick={() => {
          onClose();
          onGoPremium();
        }}
        className="flex min-h-[52px] w-full max-w-sm items-center justify-center gap-2 rounded-full bg-[#FFC107] px-5 text-[15px] font-black text-black transition active:scale-[0.99]"
      >
        <Crown className="h-5 w-5" />
        <span>Remove Ads — Go Premium R29</span>
      </button>
    </div>
  );
}

/* ====================== PAYFAST CHECKOUT BOTTOM SHEET (PREMIUM + BOOST) ====================== */
export type PaymentMethod = 'card' | 'capitec' | 'eft' | 'gpay';

export interface CheckoutItem {
  kind: 'premium' | 'boost';
  title: string;
  subtitle: string;
  amountZar: number;
  benefits: string[];
  successHeading: string;
}

function formatCardNumberInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatExpiryInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function PayFastCheckoutSheet({
  isOpen,
  item,
  defaultEmail = '',
  onCancel,
  onPaymentSuccess,
}: {
  isOpen: boolean;
  item: CheckoutItem | null;
  defaultEmail?: string;
  onCancel: () => void;
  onPaymentSuccess: () => string; // returns formatted expiry date string
}) {
  const [method, setMethod] = useState<PaymentMethod>('card');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [cardName, setCardName] = useState('');
  const [email, setEmail] = useState(defaultEmail);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<'form' | 'processing' | 'success'>('form');
  const [activatedUntil, setActivatedUntil] = useState('');

  // Always reset sensitive card fields when closed/reopened; never persist card details
  useEffect(() => {
    if (!isOpen) {
      setCardNumber('');
      setExpiry('');
      setCvv('');
      setCardName('');
      setErrors({});
      setStage('form');
      setActivatedUntil('');
      setMethod('card');
    } else {
      setEmail(defaultEmail || '');
      setErrors({});
      setStage('form');
    }
  }, [defaultEmail, isOpen]);

  if (!isOpen || !item) return null;

  const amountStr = `R${item.amountZar.toFixed(2)}`;

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    const emailTrim = email.trim();
    if (!emailTrim || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrim)) {
      next.email = 'Enter a valid email address';
    }

    if (method === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length < 16) {
        next.cardNumber = 'Enter a valid 16-digit card number';
      }
      const expMatch = expiry.match(/^(\d{2})\/(\d{2})$/);
      if (!expMatch) {
        next.expiry = 'Use MM/YY format';
      } else {
        const mm = Number(expMatch[1]);
        const yy = 2000 + Number(expMatch[2]);
        const now = new Date();
        const curY = now.getFullYear();
        const curM = now.getMonth() + 1;
        if (mm < 1 || mm > 12 || yy < curY || (yy === curY && mm < curM)) {
          next.expiry = 'Card expiry is invalid or expired';
        }
      }
      const cvvDigits = cvv.replace(/\D/g, '');
      if (cvvDigits.length < 3 || cvvDigits.length > 4) {
        next.cvv = 'Enter 3 or 4 digit CVV';
      }
      if (cardName.trim().length < 2) {
        next.cardName = 'Enter name on card';
      }
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handlePay = () => {
    if (!validate()) return;
    setStage('processing');
    // Immediately clear card secrets from memory after validation
    setCardNumber('');
    setCvv('');
    setExpiry('');
    window.setTimeout(() => {
      const untilLabel = onPaymentSuccess();
      setActivatedUntil(untilLabel);
      setStage('success');
    }, 2000);
  };

  const handleClose = () => {
    if (stage === 'processing') return;
    setCardNumber('');
    setCvv('');
    setExpiry('');
    setCardName('');
    onCancel();
  };

  const METHODS: Array<{id: PaymentMethod; label: string; icon: typeof CreditCard}> = [
    {id: 'card', label: 'Card', icon: CreditCard},
    {id: 'capitec', label: 'Capitec Pay', icon: Smartphone},
    {id: 'eft', label: 'Instant EFT', icon: Landmark},
    {id: 'gpay', label: 'Google Pay', icon: Sparkles},
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Checkout ${item.title}`}
      onClick={handleClose}
      className="fixed inset-0 z-[170] flex items-end justify-center bg-black/85 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-[26px] border-t border-[#FFC107]/45 bg-[#0A0A0A] p-5 text-white sm:rounded-[26px] sm:border"
      >
        {/* Drag handle */}
        <div className="mb-3 flex justify-center sm:hidden">
          <div className="h-1 w-10 rounded-full bg-white/25" />
        </div>

        {/* FORM STAGE */}
        {stage === 'form' && (
          <>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-numbers text-[20px] font-black leading-tight text-white">
                  {item.title}
                </p>
                <p className="mt-0.5 text-[13px] font-semibold text-[#FFC107]">
                  {item.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Cancel checkout"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1C1C1E] text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Benefits strip */}
            <div className="mt-4 flex flex-wrap gap-2">
              {item.benefits.map((b) => (
                <span
                  key={b}
                  className="inline-flex items-center gap-1 rounded-full border border-[#FFC107]/35 bg-[#1A1405] px-2.5 py-1 text-[11px] font-bold text-[#FFC107]"
                >
                  <Check className="h-3 w-3" strokeWidth={2.8} />
                  <span>{b}</span>
                </span>
              ))}
            </div>

            {/* Payment Methods */}
            <div className="mt-5">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[#8E8E93]">
                Payment Method
              </p>
              <div className="grid grid-cols-2 gap-2">
                {METHODS.map((m) => {
                  const Icon = m.icon;
                  const active = method === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setMethod(m.id);
                        setErrors({});
                      }}
                      className={`flex items-center gap-2 rounded-[14px] border px-3 py-2.5 text-left text-[13px] font-bold transition ${
                        active
                          ? 'border-[#FFC107] bg-[#1A1405] text-[#FFC107]'
                          : 'border-[#27272A] bg-[#121212] text-white/85'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Card Form */}
            <div className="mt-4 space-y-3">
              {method === 'card' ? (
                <>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#A1A1AA]">
                      Card Number
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="4532 1234 5678 9012"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(formatCardNumberInput(e.target.value))}
                      className={`w-full rounded-[12px] border bg-[#121212] px-3.5 py-3 text-[15px] text-white placeholder-[#52525B] focus:outline-none ${
                        errors.cardNumber ? 'border-red-500' : 'border-[#2A2A2A] focus:border-[#FFC107]'
                      }`}
                    />
                    {errors.cardNumber && (
                      <p className="mt-1 text-[11px] font-semibold text-red-400">
                        {errors.cardNumber}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[#A1A1AA]">
                        Expiry (MM/YY)
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        placeholder="08/29"
                        value={expiry}
                        onChange={(e) => setExpiry(formatExpiryInput(e.target.value))}
                        className={`w-full rounded-[12px] border bg-[#121212] px-3.5 py-3 text-[15px] text-white placeholder-[#52525B] focus:outline-none ${
                          errors.expiry ? 'border-red-500' : 'border-[#2A2A2A] focus:border-[#FFC107]'
                        }`}
                      />
                      {errors.expiry && (
                        <p className="mt-1 text-[11px] font-semibold text-red-400">
                          {errors.expiry}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[#A1A1AA]">
                        CVV
                      </label>
                      <input
                        type="password"
                        inputMode="numeric"
                        autoComplete="off"
                        maxLength={4}
                        placeholder="123"
                        value={cvv}
                        onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        className={`w-full rounded-[12px] border bg-[#121212] px-3.5 py-3 text-[15px] text-white placeholder-[#52525B] focus:outline-none ${
                          errors.cvv ? 'border-red-500' : 'border-[#2A2A2A] focus:border-[#FFC107]'
                        }`}
                      />
                      {errors.cvv && (
                        <p className="mt-1 text-[11px] font-semibold text-red-400">
                          {errors.cvv}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#A1A1AA]">
                      Name on Card
                    </label>
                    <input
                      type="text"
                      autoComplete="off"
                      placeholder="Full name"
                      value={cardName}
                      onChange={(e) => setCardName(e.target.value)}
                      className={`w-full rounded-[12px] border bg-[#121212] px-3.5 py-3 text-[15px] text-white placeholder-[#52525B] focus:outline-none ${
                        errors.cardName ? 'border-red-500' : 'border-[#2A2A2A] focus:border-[#FFC107]'
                      }`}
                    />
                    {errors.cardName && (
                      <p className="mt-1 text-[11px] font-semibold text-red-400">
                        {errors.cardName}
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <div className="rounded-[14px] border border-[#FFC107]/30 bg-[#141006] p-3.5 text-[13px] text-[#E4E4E7]">
                  You will confirm {amountStr} securely with{' '}
                  <span className="font-bold text-[#FFC107]">
                    {METHODS.find((m) => m.id === method)?.label}
                  </span>{' '}
                  via PayFast.
                </div>
              )}

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#A1A1AA]">
                  Email Receipt
                </label>
                <input
                  type="email"
                  placeholder="you@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`w-full rounded-[12px] border bg-[#121212] px-3.5 py-3 text-[15px] text-white placeholder-[#52525B] focus:outline-none ${
                    errors.email ? 'border-red-500' : 'border-[#2A2A2A] focus:border-[#FFC107]'
                  }`}
                />
                {errors.email && (
                  <p className="mt-1 text-[11px] font-semibold text-red-400">{errors.email}</p>
                )}
              </div>
            </div>

            {/* Summary */}
            <div className="mt-5 flex items-center justify-between border-t border-[#1E1E1E] pt-4">
              <span className="text-[14px] font-semibold text-[#A1A1AA]">Total Today</span>
              <span className="font-numbers text-[22px] font-black text-white">{amountStr}</span>
            </div>

            {/* Gold Pay Button */}
            <button
              type="button"
              onClick={handlePay}
              className="mt-4 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#FFC107] px-5 text-[15px] font-black text-black transition hover:bg-[#FFD038] active:scale-[0.99]"
            >
              <Lock className="h-4 w-4" strokeWidth={2.6} />
              <span>Pay {amountStr}</span>
            </button>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-[#8E8E93]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#FFC107]" />
              <span>Secure payment by PayFast · Test mode</span>
            </p>
          </>
        )}

        {/* PROCESSING STAGE (2 sec spinner) */}
        {stage === 'processing' && (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Loader2 className="h-12 w-12 animate-spin text-[#FFC107]" />
            <h3 className="font-numbers mt-5 text-[20px] font-extrabold text-white">
              Processing Payment...
            </h3>
            <p className="mt-1.5 text-[13px] text-[#A1A1AA]">
              Confirming {amountStr} with PayFast
            </p>
          </div>
        )}

        {/* SUCCESS STAGE (Gold Feather) */}
        {stage === 'success' && (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="h-24 w-24">
              <img
                src={SIBATUNE_FEATHER_TRANSPARENT}
                alt="SibaTune"
                className="h-full w-full object-contain"
              />
            </div>
            <h3 className="font-numbers mt-5 text-[24px] font-black text-white">
              {item.successHeading}
            </h3>
            <p className="mt-2 text-[14px] font-semibold text-[#FFC107]">
              {item.kind === 'premium'
                ? `No Ads until ${activatedUntil}`
                : `Active until ${activatedUntil}`}
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="mt-7 flex min-h-[50px] w-full items-center justify-center rounded-full bg-[#FFC107] px-5 text-[15px] font-black text-black transition hover:bg-[#FFD038]"
            >
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ====================== PREMIUM UPGRADE PANEL / MODAL ====================== */
const PREMIUM_BENEFITS = [
  {icon: Volume2, title: 'No Ads Anywhere', desc: 'Zero banners, native ads, or play breaks.'},
  {icon: Download, title: 'Offline Downloads', desc: 'Save songs & listen with zero data.'},
  {icon: Sparkles, title: 'Early Preview Access', desc: 'First access when upcoming albums unlock.'},
  {icon: Crown, title: 'Gold Crown Badge', desc: 'Gold ring & Premium crown on your profile.'},
  {icon: Headphones, title: 'High Quality Audio', desc: 'Full crisp studio streaming quality.'},
];

export function PremiumUpgradePanel({
  premium,
  onStartCheckout,
}: {
  premium: PremiumRecord | null;
  onStartCheckout: () => void;
}) {
  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col items-center rounded-[24px] border border-[#FFC107]/35 bg-[#0D0D0D] px-6 py-7 text-center">
        <div className="h-20 w-20">
          <img
            src={SIBATUNE_FEATHER_TRANSPARENT}
            alt="SibaTune Premium"
            className="h-full w-full object-contain"
          />
        </div>
        <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#FFC107] px-3 py-1 text-[11px] font-black uppercase tracking-wider text-black">
          <Crown className="h-3.5 w-3.5" />
          <span>SibaTune Premium</span>
        </span>
        <p className="font-numbers mt-4 text-[38px] font-extrabold leading-none text-white">
          R29<span className="text-[16px] font-semibold text-[#A1A1AA]">.00 / month</span>
        </p>
        <p className="mt-2 max-w-xs text-[14px] text-[#A1A1AA]">
          {premium
            ? `Active until ${formatDateReadable(premium.untilMs)}. All ads are removed.`
            : 'Pure uncut music, zero ads, and full offline freedom.'}
        </p>

        <button
          type="button"
          onClick={onStartCheckout}
          className="mt-6 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#FFC107] px-5 text-[15px] font-black uppercase tracking-wide text-black transition hover:bg-[#FFD038] active:scale-[0.99]"
        >
          {premium ? (
            <>
              <Check className="h-5 w-5" strokeWidth={2.8} />
              <span>Extend +30 Days · R29.00</span>
            </>
          ) : (
            <>
              <Crown className="h-5 w-5" />
              <span>Go Premium · R29.00</span>
            </>
          )}
        </button>
      </div>

      <div className="space-y-3">
        {PREMIUM_BENEFITS.map((b) => {
          const Icon = b.icon;
          return (
            <div
              key={b.title}
              className="flex items-center gap-3.5 rounded-[16px] bg-[#121212] px-4 py-3.5"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black text-[#FFC107]">
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-bold text-white">{b.title}</p>
                <p className="text-[12px] text-[#A1A1AA]">{b.desc}</p>
              </div>
              <Check className="h-4 w-4 shrink-0 text-[#FFC107]" strokeWidth={2.6} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function PremiumUpgradeModal({
  isOpen,
  premium,
  onClose,
  onStartCheckout,
}: {
  isOpen: boolean;
  premium: PremiumRecord | null;
  onClose: () => void;
  onStartCheckout: () => void;
}) {
  if (!isOpen) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="SibaTune Premium"
      onClick={onClose}
      className="fixed inset-0 z-[150] flex items-end justify-center bg-black/85 sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-[24px] bg-black p-5 text-white sm:rounded-[24px]"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[18px] font-black uppercase tracking-wide text-white">
            Go Premium
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Premium modal"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1C1C1E] text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <PremiumUpgradePanel
          premium={premium}
          onStartCheckout={() => {
            onClose();
            onStartCheckout();
          }}
        />
      </div>
    </div>
  );
}

/* ====================== ARTIST BOOST SONG MODAL ====================== */
export function BoostSongModal({
  isOpen,
  songTitle,
  onClose,
  onStartCheckout,
}: {
  isOpen: boolean;
  songTitle: string;
  onClose: () => void;
  onStartCheckout: (plan: '7d' | '30d') => void;
}) {
  const [plan, setPlan] = useState<'7d' | '30d'>('7d');

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Boost Song"
      onClick={onClose}
      className="fixed inset-0 z-[150] flex items-end justify-center bg-black/85 sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-[24px] border-t border-[#FFC107]/40 bg-[#0D0D0D] p-5 text-white sm:rounded-[24px] sm:border"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Rocket className="h-5 w-5 text-[#FFC107]" />
            <h2 className="text-[19px] font-black text-white">Boost Song</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Boost modal"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1C1C1E] text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2 truncate text-[14px] text-[#A1A1AA]">
          Promote <span className="font-bold text-white">{songTitle}</span> to the top of Latest &amp; Upcoming.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setPlan('7d')}
            className={`rounded-[18px] border p-4 text-left transition ${
              plan === '7d' ? 'border-[#FFC107] bg-[#1A1405]' : 'border-[#2A2A2A] bg-black'
            }`}
          >
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#FFC107]">
              Starter
            </span>
            <p className="font-numbers mt-1 text-[26px] font-extrabold text-white">R50</p>
            <p className="mt-1 text-[12px] text-[#A1A1AA]">7 days · Top card</p>
          </button>

          <button
            type="button"
            onClick={() => setPlan('30d')}
            className={`rounded-[18px] border p-4 text-left transition ${
              plan === '30d' ? 'border-[#FFC107] bg-[#1A1405]' : 'border-[#2A2A2A] bg-black'
            }`}
          >
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#FFC107]">
              Best Value
            </span>
            <p className="font-numbers mt-1 text-[26px] font-extrabold text-white">R120</p>
            <p className="mt-1 text-[12px] text-[#A1A1AA]">30 days · Top card</p>
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            onClose();
            onStartCheckout(plan);
          }}
          className="mt-5 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#FFC107] px-5 text-[15px] font-black uppercase tracking-wide text-black transition hover:bg-[#FFD038] active:scale-[0.99]"
        >
          <Lock className="h-4 w-4" strokeWidth={2.5} />
          <span>Continue to Checkout · {plan === '7d' ? 'R50' : 'R120'}</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
