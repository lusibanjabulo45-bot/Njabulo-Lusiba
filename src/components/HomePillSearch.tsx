import {Search, X} from 'lucide-react';
import {useRef} from 'react';

interface HomePillSearchProps {
  value: string;
  placeholder?: string;
  autoFocus?: boolean;
  onChange: (value: string) => void;
  onFocus?: () => void;
  onSubmit?: () => void;
}

export function HomePillSearch({
  value,
  placeholder = 'Search songs, artists, albums...',
  autoFocus = false,
  onChange,
  onFocus,
  onSubmit,
}: HomePillSearchProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.();
        inputRef.current?.focus();
      }}
      className="mx-auto my-1.5 flex h-[46px] w-full items-center gap-3 rounded-full border border-[#FFD700]/30 bg-[#141414]/90 px-4 backdrop-blur-md transition focus-within:border-[#FFD700] focus-within:shadow-[0_0_18px_rgba(255,215,0,0.22)]"
    >
      <Search className="h-[18px] w-[18px] shrink-0 text-[#F5BE3F]" strokeWidth={2.2} />

      <input
        ref={inputRef}
        type="search"
        value={value}
        autoFocus={autoFocus}
        onFocus={onFocus}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label="Search songs, artists, albums"
        className="min-w-0 flex-1 bg-transparent text-[14px] font-medium text-white placeholder-white/45 focus:outline-none"
      />

      {value.trim().length > 0 && (
        <button
          type="button"
          onClick={() => {
            onChange('');
            inputRef.current?.focus();
          }}
          aria-label="Clear search"
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}

      <button
        type="submit"
        aria-label="Search"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#FFD700] transition hover:bg-[#FFD700]/15"
      >
        <Search className="h-5 w-5" strokeWidth={2.2} />
      </button>
    </form>
  );
}
