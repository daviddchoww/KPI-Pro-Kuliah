import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Button } from './button'
import { buttonVariants } from './button-variants'

describe('Button', () => {
  it('varian default = primary', () => {
    render(<Button>Simpan</Button>)
    const button = screen.getByRole('button', { name: 'Simpan' })
    expect(button.className).toContain('bg-primary')
    expect(button).toHaveAttribute('type', 'button')
  })

  it('loading → disabled + aria-busy, label tetap terbaca', () => {
    render(<Button loading>Simpan</Button>)
    const button = screen.getByRole('button', { name: /Simpan/ })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
  })

  it('varian outline memakai border token', () => {
    expect(buttonVariants({ variant: 'outline' })).toContain('border-border')
  })

  it('ukuran lg & icon memenuhi target sentuh 44px', () => {
    expect(buttonVariants({ size: 'lg' })).toContain('h-11')
    expect(buttonVariants({ size: 'icon' })).toContain('size-11')
  })
})
