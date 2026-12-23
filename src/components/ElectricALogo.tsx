import {FlatFeatherMark} from './PremiumALogo';

interface ElectricALogoProps {
  className?: string;
  compact?: boolean;
}

export function ElectricALogo({className = ''}: ElectricALogoProps) {
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-black select-none ${className}`}
      aria-label="SibaTune Feather Logo"
    >
      <FlatFeatherMark className="h-[70%] w-[70%] shrink-0" />
    </div>
  );
}
