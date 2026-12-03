import { lazy, Suspense, useState } from 'react';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { QTItem } from '@/lib/dynamo-data';
import type { Role } from '@/lib/dynamo-auth';
import { useTranslation } from '@/i18n';

type JobTicketProps = {
  item: QTItem;
  role: Role;
  variant?: 'icon' | 'button';
  siblingItems?: QTItem[];
  onItemChange?: (item: QTItem) => void;
  disabled?: boolean;
};

type BatchJobTicketProps = {
  items: QTItem[];
  role: Role;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const DeferredJobTicket = lazy(() =>
  import('@/components/job-ticket').then((module) => ({ default: module.JobTicketButton })),
);

const DeferredBatchJobTicket = lazy(() =>
  import('@/components/job-ticket').then((module) => ({ default: module.BatchJobTicketModal })),
);

export function JobTicketLauncher({
  item,
  role,
  variant = 'icon',
  siblingItems,
  onItemChange,
  disabled = false,
}: JobTicketProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <>
      {variant === 'icon' ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={disabled}
          onClick={() => !disabled && setOpen(true)}
          title={t('ticket.printFor', { itemCode: item.ma_hang }) || `In phiếu gia công ${item.ma_hang}`}
          aria-label={t('ticket.openFor', { itemCode: item.ma_hang }) || `Mở phiếu giao nhận ${item.ma_hang}`}
          className="size-7 p-0 text-primary hover:bg-primary/10 active:scale-95"
        >
          <Download size={15} />
        </Button>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={() => !disabled && setOpen(true)}
          className="gap-1.5 text-xs font-semibold cursor-pointer rounded-xs"
        >
          <Download size={14} /> In phiếu lệnh A4
        </Button>
      )}

      {open && (
        <Suspense fallback={null}>
          <DeferredJobTicket
            item={item}
            role={role}
            variant={variant}
            openOnMount
            hideTrigger
            onOpenChange={setOpen}
            {...(siblingItems ? { siblingItems } : {})}
            {...(onItemChange ? { onItemChange } : {})}
          />
        </Suspense>
      )}
    </>
  );
}

export function BatchJobTicketLauncher({ items, role, open, onOpenChange }: BatchJobTicketProps) {
  if (!open) return null;

  return (
    <Suspense fallback={null}>
      <DeferredBatchJobTicket items={items} role={role} open={open} onOpenChange={onOpenChange} />
    </Suspense>
  );
}