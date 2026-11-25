import { ArrowLeft, Compass } from 'lucide-react'
import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button-variants'

export function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-20 text-center sm:py-28">
      <span className="relative flex size-20 items-center justify-center rounded-full bg-primary/10 text-primary ring-[12px] ring-primary/5">
        <Compass className="size-10" aria-hidden="true" />
      </span>
      <p className="tabular mt-8 text-sm font-bold uppercase tracking-[0.14em] text-primary">Error 404</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
        Halaman tidak ditemukan
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
        Sepertinya kapal kita keluar jalur. Alamat yang Anda buka tidak ada atau sudah dipindahkan.
      </p>
      <Link to="/dashboard" className={buttonVariants({ size: 'lg', className: 'mt-8' })}>
        <ArrowLeft aria-hidden="true" />
        Kembali ke Dashboard
      </Link>
    </div>
  )
}
