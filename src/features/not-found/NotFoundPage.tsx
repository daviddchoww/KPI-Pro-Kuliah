import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 py-24 text-center">
      <h1 className="text-3xl font-bold text-foreground">404</h1>
      <p className="text-sm text-muted-foreground">Halaman yang Anda cari tidak ditemukan.</p>
      <Link to="/dashboard" className="mt-4 text-sm font-medium text-primary hover:underline">
        Kembali ke Dashboard
      </Link>
    </div>
  )
}
