import { cn } from '@/lib/cn';

const PALETTE = [
  'bg-blue-500',
  'bg-purple-500',
  'bg-emerald-500',
  'bg-amber-500',
  'bg-pink-500',
  'bg-teal-500',
  'bg-indigo-500',
  'bg-rose-500',
];

const SIZE_STYLES = {
  sm: 'size-8 text-xs',
  md: 'size-10 text-sm',
  lg: 'size-16 text-xl',
} as const;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const initials = parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
  return initials || '?';
}

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
}

interface AvatarProps {
  name: string;
  size?: keyof typeof SIZE_STYLES;
  className?: string;
}

export function Avatar({ name, size = 'md', className }: AvatarProps) {
  const color = PALETTE[hashString(name) % PALETTE.length];

  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full font-semibold text-white',
        SIZE_STYLES[size],
        color,
        className,
      )}
    >
      {getInitials(name)}
    </div>
  );
}
