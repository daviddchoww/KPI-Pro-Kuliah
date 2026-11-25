import { AlertTriangle, TrendingUp, Trophy } from 'lucide-react';
import { badgeClass } from '@/components/ui/badge';
import { cn } from '@/lib/cn';
import type { Rating } from '@/data/types';

const RATING_STYLES: Record<Rating, string> = {
  'Top Performer': 'bg-rating-top/10 text-rating-top ring-rating-top/25',
  Average: 'bg-rating-average/10 text-rating-average ring-rating-average/25',
  'Need Improvement': 'bg-rating-need/10 text-rating-need ring-rating-need/25',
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
    <span className={cn(badgeClass, RATING_STYLES[rating], className)}>
      <Icon className="size-3.5" aria-hidden="true" />
      {rating}
    </span>
  );
}
