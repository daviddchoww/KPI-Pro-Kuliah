import * as Dialog from '@radix-ui/react-dialog';
import { AlertTriangle, HelpCircle } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button-variants';
import { cn } from '@/lib/cn';

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Hapus',
  cancelLabel = 'Batal',
  destructive = true,
  onConfirm,
}: ConfirmDialogProps) {
  const Icon = destructive ? AlertTriangle : HelpCircle;
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-[2px] data-[state=open]:animate-fade-in" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-popover p-6 shadow-overlay focus:outline-none data-[state=open]:animate-pop-in">
          <span
            className={cn(
              'mb-4 flex size-11 items-center justify-center rounded-full',
              destructive ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary',
            )}
          >
            <Icon className="size-5" aria-hidden="true" />
          </span>
          <Dialog.Title className="text-lg font-bold tracking-tight text-foreground">{title}</Dialog.Title>
          <Dialog.Description className={cn('mt-2 text-sm leading-relaxed text-muted-foreground', !description && 'sr-only')}>
            {description ?? title}
          </Dialog.Description>
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Dialog.Close asChild>
              <button type="button" className={buttonVariants({ variant: 'outline' })}>
                {cancelLabel}
              </button>
            </Dialog.Close>
            <button
              type="button"
              onClick={() => {
                onConfirm();
                onOpenChange(false);
              }}
              className={buttonVariants({ variant: destructive ? 'destructive' : 'primary' })}
            >
              {confirmLabel}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
