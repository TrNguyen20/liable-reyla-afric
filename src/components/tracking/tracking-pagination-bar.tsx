import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PAGE_SIZES } from '@/components/tracking/column-specs';
import { number } from '@/lib/dynamo-data';
import { playAudioCue } from '@/lib/audio-cues';
import { useTranslation } from '@/i18n';

export interface TrackingPaginationBarProps {
  totalFilteredRows: number;
  tablePage: number;
  pageSize: number;
  totalPages: number;
  jumpPageInput: string;
  onChangePageSize: (size: number) => void;
  onChangePage: (updater: (prev: number) => number) => void;
  onChangeJumpInput: (val: string) => void;
  onJumpPage: () => void;
}

export function TrackingPaginationBar({
  totalFilteredRows,
  tablePage,
  pageSize,
  totalPages,
  jumpPageInput,
  onChangePageSize,
  onChangePage,
  onChangeJumpInput,
  onJumpPage,
}: TrackingPaginationBarProps) {
  const { t } = useTranslation();

  return (
    /* Minimal Pagination Bar - Zero-Gap shrink-0 bottom anchor */
    <div className="shrink-0 flex flex-wrap items-center justify-between gap-2.5 border-t border-border bg-secondary/35 px-3.5 py-2 text-[11px] text-muted-foreground">
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-mono tabular-nums text-foreground/90 font-medium bg-background/80 px-2.5 py-1 rounded-xs border border-border/60 shadow-2xs">
          {t('orders.telemetry.viewing') || 'Đang xem'}{' '}
          <b className="text-foreground">{number(totalFilteredRows ? tablePage * pageSize + 1 : 0)}</b> –{' '}
          <b className="text-foreground">{number(Math.min((tablePage + 1) * pageSize, totalFilteredRows))}</b> /{' '}
          <span className="font-bold text-foreground">{number(totalFilteredRows)}</span>{' '}
          {t('common.units.lots') || 'lô'}
        </span>

        <div className="flex items-center gap-1.5">
          <span className="text-muted-foreground font-medium">Hiển thị:</span>
          <select
            value={pageSize}
            onChange={(e) => onChangePageSize(Number(e.target.value))}
            aria-label={t('common.pagination.page') || 'Số dòng mỗi trang'}
            className="rounded-xs border border-input bg-background px-2.5 py-1 text-[11px] text-foreground font-mono focus:outline-hidden focus:ring-1 focus:ring-primary shadow-2xs cursor-pointer"
          >
            {PAGE_SIZES.map((n) => (
              <option key={n} value={n}>
                {n} dòng
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={tablePage === 0}
          onClick={() => {
            onChangePage((p) => Math.max(0, p - 1));
            playAudioCue('beep');
          }}
          title={t('common.pagination.prev') || 'Trang trước'}
          className="inline-flex items-center gap-1 rounded-xs border border-border/80 bg-background px-2.5 py-1 font-medium text-foreground disabled:opacity-40 disabled:cursor-not-allowed hover:bg-secondary transition-all cursor-pointer shadow-2xs active:scale-98 touch-manipulation focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-primary"
        >
          <ChevronLeft size={13} />
          <span>{t('common.pagination.prev') || 'Trang trước'}</span>
          <kbd className="hidden md:inline-block text-[9px] px-1 py-0.2 bg-muted text-muted-foreground rounded border border-border/60 font-mono">
            Alt+←
          </kbd>
        </button>

        <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-xs bg-background border border-border/70 font-mono text-[11px] shadow-2xs">
          <span className="text-muted-foreground font-sans">{t('common.pagination.page') || 'Trang'}</span>
          <input
            type="number"
            min={1}
            max={Math.max(1, totalPages)}
            value={jumpPageInput}
            onChange={(e) => onChangeJumpInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onJumpPage();
            }}
            onBlur={onJumpPage}
            className="w-12 h-6 px-1 text-center font-bold font-mono text-xs rounded-xs border border-border bg-card text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            aria-label={t('common.pagination.page') || 'Nhập số trang'}
          />
          <span className="text-muted-foreground/60">/</span>
          <span className="font-semibold text-muted-foreground tabular-nums">{number(totalPages)}</span>
        </span>

        <button
          type="button"
          disabled={tablePage + 1 >= totalPages}
          onClick={() => {
            onChangePage((p) => Math.min(totalPages - 1, p + 1));
            playAudioCue('beep');
          }}
          title={t('common.pagination.next') || 'Trang sau'}
          className="inline-flex items-center gap-1 rounded-xs border border-border/80 bg-background px-2.5 py-1 font-medium text-foreground disabled:opacity-40 disabled:cursor-not-allowed hover:bg-secondary transition-all cursor-pointer shadow-2xs active:scale-98 touch-manipulation focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-primary"
        >
          <span>{t('common.pagination.next') || 'Trang sau'}</span>
          <ChevronRight size={13} />
          <kbd className="hidden md:inline-block text-[9px] px-1 py-0.2 bg-muted text-muted-foreground rounded border border-border/60 font-mono">
            Alt+→
          </kbd>
        </button>
      </div>
    </div>
  );
}
