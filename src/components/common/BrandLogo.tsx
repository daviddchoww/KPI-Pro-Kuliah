import { cn } from '@/lib/cn'

interface BrandLogoProps {
  className?: string
}

/**
 * Logo Vista (public/logo-vista.jpg). File aslinya berlatar putih, jadi selalu
 * diberi kotak putih membulat supaya rapi juga di atas latar gelap
 * (sidebar, layar loading). Ukuran diatur lewat className, mis. `size-8`.
 */
export function BrandLogo({ className }: BrandLogoProps) {
  return (
    <img
      src="/logo-vista.jpg"
      alt="Logo Vista"
      className={cn('shrink-0 rounded-md bg-white object-contain p-0.5', className)}
    />
  )
}
