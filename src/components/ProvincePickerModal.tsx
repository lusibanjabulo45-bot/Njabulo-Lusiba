import {Check, MapPin, X} from 'lucide-react';
import {SA_PROVINCES, type SAProvince} from '../utils/sibaRules';

interface ProvincePickerModalProps {
  isOpen: boolean;
  selectedProvince: SAProvince;
  onSelect: (province: SAProvince) => void;
  onClose: () => void;
}

export function ProvincePickerModal({
  isOpen,
  selectedProvince,
  onSelect,
  onClose,
}: ProvincePickerModalProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Choose your province"
      onClick={onClose}
      className="fixed inset-0 z-[140] flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-[24px] bg-[#161616] p-5 text-white shadow-[0_-8px_32px_rgba(0,0,0,0.85)] sm:rounded-[24px]"
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0A0A0A] text-white">
              <MapPin className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <div>
              <h2 className="text-[20px] font-bold leading-tight text-white">Your Province</h2>
              <p className="text-[12px] text-[#8E8E93]">
                Local drops first, plus trending music across SA.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close province picker"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0A0A0A] text-white/80 transition hover:text-white"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {SA_PROVINCES.map((prov) => {
            const active = prov === selectedProvince;
            return (
              <button
                key={prov}
                type="button"
                onClick={() => {
                  onSelect(prov);
                  onClose();
                }}
                className={`flex h-[44px] items-center justify-between gap-2 rounded-full px-4 text-left text-[13px] font-semibold transition active:scale-[0.98] ${
                  active
                    ? 'siba-gold-gradient text-black'
                    : 'bg-[#0A0A0A] text-white hover:bg-[#222222]'
                }`}
              >
                <span className="truncate">{prov}</span>
                {active && <Check className="h-4 w-4 shrink-0" strokeWidth={2.2} />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
