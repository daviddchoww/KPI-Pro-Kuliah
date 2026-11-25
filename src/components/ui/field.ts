/**
 * Kelas bersama untuk kontrol form. Dipakai sebagai string (bukan komponen)
 * supaya JSX form yang sudah ada (react-hook-form `register`) tidak berubah.
 */
const control =
  'w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground shadow-card ' +
  'transition-[border-color,box-shadow] duration-150 placeholder:text-muted-foreground/80 ' +
  'hover:border-foreground/25 focus:border-ring focus:outline-none focus:ring-3 focus:ring-ring/20 ' +
  'disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-destructive aria-[invalid=true]:focus:ring-destructive/20'

/** Input/select satu baris (tinggi 40px). */
export const inputClass = `mt-1 h-10 ${control} read-only:bg-muted read-only:text-muted-foreground`

/** Textarea & kontrol multi-baris. */
export const textareaClass = `mt-1 min-h-24 py-2 leading-relaxed ${control}`

/** Kontrol tanpa margin atas (filter bar, toolbar). */
export const inlineInputClass = `h-10 ${control}`

/** Nilai read-only yang ditampilkan seperti input. */
export const readonlyInputClass =
  'mt-1 flex min-h-10 w-full items-center rounded-lg border border-border bg-muted px-3 py-2 text-sm text-muted-foreground'

export const labelClass = 'text-sm font-medium text-foreground'

export const fieldErrorClass = 'mt-1.5 flex items-center gap-1 text-xs font-medium text-destructive'

export const fieldHintClass = 'mt-1.5 text-xs text-muted-foreground'
