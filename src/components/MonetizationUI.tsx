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
  Rocket,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {useEffect, useState} from 'react';
import {formatDateReadable, type PremiumRecord} from '../utils/monetizationStore';
import premiumPaintedCrown from '../assets/images/premium_painted_crown_1798140952383.jpg';
import {SIBATUNE_FEATHER_TRANSPARENT} from './PremiumALogo';

/* ====================== ADS DISABLED (NO TEST AD UI) ====================== */
export function AdBannerBar(_props: {onGoPremium: () => void; liftAbovePlayer?: boolean}) {
  return null;
}

export function NativeAdCard(_props: {onGoPremium: () => void}) {
  return null;
}

export function InterstitialAdModal(_props: {
  isOpen: boolean;
  onClose: () => void;
  onGoPremium: () => void;
}) {
  return null;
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
                  className="inline-flex items-center gap-1 rounded-full bg-[#161616] px-2.5 py-1 text-[11px] font-semibold text-white"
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
                          ? 'siba-gold-gradient text-black'
                          : 'bg-[#161616] text-white/85'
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
                <div className="rounded-[16px] bg-[#161616] p-3.5 text-[13px] text-[#E4E4E7]">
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
  {icon: Volume2, title: 'No ads', desc: 'Uninterrupted listening with zero ad interruptions.'},
  {icon: Download, title: 'Offline download', desc: 'Download music & audiobooks to play offline.'},
  {icon: Headphones, title: 'Full premium audiobooks', desc: 'Unlock complete chapters & premium stories.'},
  {icon: Sparkles, title: 'Unlimited upload/chapters', desc: 'Upload unlimited tracks and audiobook chapters.'},
  {icon: Crown, title: 'Upcoming hype', desc: 'Early access alerts for upcoming drops.'},
];

export function PremiumUpgradePanel({
  premium,
  onStartCheckout,
  stickyCta = true,
}: {
  premium: PremiumRecord | null;
  onStartCheckout: (plan: 'monthly' | 'yearly') => void;
  stickyCta?: boolean;
}) {
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'yearly'>('yearly');
  const priceLabel = selectedPlan === 'yearly' ? 'R299.99' : 'R29.99';
  const cadenceLabel = selectedPlan === 'yearly' ? '/ year' : '/ month';

  return (
    <div className="space-y-7 pb-6">
      {/* Tilted Painted Gold Crown Hero */}
      <div className="flex flex-col items-center pt-2 text-center">
        <div className="relative h-48 w-48 overflow-hidden rounded-[16px] bg-[#0A0A0A]">
          <img
            src={premiumPaintedCrown}
            alt="SibaTune Premium Crown"
            className="h-full w-full object-contain"
          />
        </div>
        <h1 className="mt-4 text-[28px] font-bold leading-tight tracking-tight text-white">
          SibaTune <span className="gold-title-gradient">Premium</span>
        </h1>
        <p className="mt-2 max-w-xs text-[13px] text-[#9E9EA6]">
          {premium
            ? `Active until ${formatDateReadable(premium.untilMs)}.`
            : 'Pure uncut music, full audiobooks, and offline freedom.'}
        </p>
      </div>

      {/* Benefits List with Gold Checks */}
      <div className="divide-y divide-white/[0.06] overflow-hidden rounded-[16px] bg-[#161616] px-4">
        {PREMIUM_BENEFITS.map((b) => {
          const Icon = b.icon;
          return (
            <div key={b.title} className="flex items-center gap-[14px] py-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0A0A0A] text-white">
                <Icon className="h-5 w-5" strokeWidth={1.75} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-semibold leading-snug text-white">{b.title}</p>
                <p className="text-[12px] text-[#8E8E93]">{b.desc}</p>
              </div>
              <Check className="h-5 w-5 shrink-0 text-[#D4AF37]" strokeWidth={2.2} />
            </div>
          );
        })}
      </div>

      {/* Monthly R29.99 | Yearly R299.99 Plan Selector */}
      <div className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[20px] font-bold leading-tight text-white">Choose a plan</h2>
          <p className="font-numbers text-[15px] font-semibold text-white tabular-nums">
            {priceLabel}{' '}
            <span className="text-[12px] font-normal text-[#8E8E93]">{cadenceLabel}</span>
          </p>
        </div>

        <div
          role="radiogroup"
          aria-label="Choose Premium Plan"
          className="grid w-full grid-cols-2 gap-[14px]"
        >
          <button
            type="button"
            role="radio"
            aria-checked={selectedPlan === 'monthly'}
            onClick={() => setSelectedPlan('monthly')}
            className={`rounded-[16px] p-4 text-left transition active:scale-[0.98] ${
              selectedPlan === 'monthly'
                ? 'siba-gold-gradient text-black'
                : 'bg-[#161616] text-white hover:bg-[#202020]'
            }`}
          >
            <p className="text-[12px] font-semibold opacity-80">Monthly</p>
            <p className="font-numbers mt-1 text-[22px] font-bold leading-tight tabular-nums">
              R29.99
            </p>
            <p className="mt-0.5 text-[12px] opacity-75">per month</p>
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={selectedPlan === 'yearly'}
            onClick={() => setSelectedPlan('yearly')}
            className={`relative rounded-[16px] p-4 text-left transition active:scale-[0.98] ${
              selectedPlan === 'yearly'
                ? 'siba-gold-gradient text-black'
                : 'bg-[#161616] text-white hover:bg-[#202020]'
            }`}
          >
            <span
              className={`absolute -top-2.5 right-3 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                selectedPlan === 'yearly'
                  ? 'bg-[#0A0A0A] text-[#D4AF37]'
                  : 'siba-gold-gradient text-black'
              }`}
            >
              SAVE 17%
            </span>
            <p className="text-[12px] font-semibold opacity-80">Yearly</p>
            <p className="font-numbers mt-1 text-[22px] font-bold leading-tight tabular-nums">
              R299.99
            </p>
            <p className="mt-0.5 text-[12px] opacity-75">per year</p>
          </button>
        </div>
      </div>

      {/* Subscribe CTA — sticky at bottom above navigation */}
      <div
        className={
          stickyCta
            ? 'sticky bottom-[76px] z-20 -mx-1 bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/95 to-transparent px-1 pb-2 pt-3'
            : 'pt-2'
        }
      >
        <button
          type="button"
          onClick={() => onStartCheckout(selectedPlan)}
          className="siba-gold-gradient flex h-[52px] w-full items-center justify-center gap-2 rounded-full px-6 text-[15px] font-bold text-black transition active:scale-[0.99]"
        >
          <Crown className="h-5 w-5 fill-black" strokeWidth={1.75} />
          <span>{`Subscribe · ${priceLabel} ${cadenceLabel}`}</span>
        </button>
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
  onStartCheckout: (plan: 'monthly' | 'yearly') => void;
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
          stickyCta={false}
          onStartCheckout={(plan) => {
            onClose();
            onStartCheckout(plan);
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
            className={`rounded-[16px] p-4 text-left transition ${
              plan === '7d' ? 'siba-gold-gradient text-black' : 'bg-[#161616] text-white'
            }`}
          >
            <span className={`text-[11px] font-bold uppercase tracking-wider ${plan === '7d' ? 'text-black/75' : 'text-[#9E9EA6]'}`}>
              Starter
            </span>
            <p className="font-numbers mt-1 text-[26px] font-extrabold">R50</p>
            <p className={`mt-1 text-[12px] ${plan === '7d' ? 'text-black/75' : 'text-[#8E8E93]'}`}>7 days · Top card</p>
          </button>

          <button
            type="button"
            onClick={() => setPlan('30d')}
            className={`rounded-[16px] p-4 text-left transition ${
              plan === '30d' ? 'siba-gold-gradient text-black' : 'bg-[#161616] text-white'
            }`}
          >
            <span className={`text-[11px] font-bold uppercase tracking-wider ${plan === '30d' ? 'text-black/75' : 'text-[#9E9EA6]'}`}>
              Best Value
            </span>
            <p className="font-numbers mt-1 text-[26px] font-extrabold">R120</p>
            <p className={`mt-1 text-[12px] ${plan === '30d' ? 'text-black/75' : 'text-[#8E8E93]'}`}>30 days · Top card</p>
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
