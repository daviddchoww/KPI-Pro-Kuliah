import { cn } from '@/lib/cn';

// Warna identitas inisial (sengaja di luar token): shade 600/700 agar teks
// putih tetap kontras >= 4.5:1.
const PALETTE = [
  'bg-blue-600',
  'bg-violet-600',
  'bg-emerald-700',
  'bg-amber-700',
  'bg-pink-600',
  'bg-teal-700',
  'bg-indigo-600',
  'bg-rose-600',
];

const SIZE_STYLES = {
  sm: 'size-8 text-xs',
  md: 'size-10 text-sm',
  lg: 'size-16 text-xl',
  xl: 'size-24 text-3xl',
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
  /** URL foto profil (signed URL, lihat lib/avatar.ts); tanpa ini tampil inisial. */
  src?: string | null;
}

export function Avatar({ name, size = 'md', className, src }: AvatarProps) {
  const color = PALETTE[hashString(name) % PALETTE.length];

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={cn('shrink-0 rounded-full object-cover', SIZE_STYLES[size], className)}
      />
    );
  }

  return (
    <div
      className={cn(
        'flex shrink-0 select-none items-center justify-center rounded-full font-bold tracking-wide text-white',
        SIZE_STYLES[size],
        color,
        className,
      )}
    >
      {getInitials(name)}
    </div>
  );
}
