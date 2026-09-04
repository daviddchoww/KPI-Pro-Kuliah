import { AlertTriangle, TrendingUp, Trophy } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { Rating } from '@/data/types';

const RATING_STYLES: Record<Rating, string> = {
  'Top Performer': 'bg-rating-top/10 text-rating-top',
  Average: 'bg-rating-average/10 text-rating-average',
  'Need Improvement': 'bg-rating-need/10 text-rating-need',
};

const RATING_ICONS: Record<Rating, typeof Trophy> = {
  'Top Performer': Trophy,
  Average: TrendingUp,
  'Need Improvement': AlertTriangle,
};

interface RatingBadgeProps {
  rating: Rating;
  className?: string;
}

export function RatingBadge({ rating, className }: RatingBadgeProps) {
  const Icon = RATING_ICONS[rating];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium',
        RATING_STYLES[rating],
        className,
      )}
    >
      <Icon className="size-3.5" />
      {rating}
    </span>
  );
}
