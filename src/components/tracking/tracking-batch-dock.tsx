import { Copy, Download, PenLine, Printer, X } from 'lucide-react';
import { number } from '@/lib/dynamo-data';
import { useTranslation } from '@/i18n';

export interface TrackingBatchDockProps {
  selectedCount: number;
  selectedQty: number;
  selectedKg: number;
  onBulkEdit: () => void;
  onBatchPrint: () => void;
  onExportSelected: () => void;
  onCopyIds: () => void;
  onClearSelection: () => void;
}

export function TrackingBatchDock({
  selectedCount,
  selectedQty,
  selectedKg,
  onBulkEdit,
  onBatchPrint,
  onExportSelected,
  onCopyIds,
  onClearSelection,
}: TrackingBatchDockProps) {
  const { t } = useTranslation();

  if (selectedCount <= 0) return null;

  return (
    /* Floating Bulk Action Bar - Monozukuri Control Dock */
    <aside
      aria-label={t('tracking.batch.title') || 'Thao tác hàng loạt'}
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-45 flex flex-wrap items-center gap-2.5 rounded-xs border border-border/80 bg-card/98 px-4 py-2 shadow-xl backdrop-blur-md animate-in fade-in slide-in-from-bottom-4 text-xs max-w-[calc(100vw-1.5rem)]"
    >
      {/* Segment 1: Selected Count & Telemetry */}
      <div className="flex items-center gap-2.5 pr-3 border-r border-border/80">
        <span className="flex h-6 w-6 items-center justify-center rounded-xs bg-primary text-[11px] font-mono font-black text-primary-foreground tabular-nums shadow-2xs">
          {selectedCount}
        </span>
        <div className="flex flex-col">
          <span className="text-xs font-bold text-foreground leading-tight">
            {t('tracking.batch.selected', { count: selectedCount }) || `${selectedCount} lô được chọn`}
          </span>
          <span className="text-[10px] font-mono tabular-nums text-muted-foreground leading-tight">
            {number(selectedQty)} {t('common.units.items') || 'chi tiết'} • {number(Math.round(selectedKg * 10) / 10)} kg
          </span>
        </div>
      </div>

      {/* Segment 2: Production Actions */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onBulkEdit}
          className="inline-flex items-center gap-1.5 rounded-xs bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground hover:bg-primary/90 transition-all cursor-pointer shadow-xs active:scale-98 focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
        >
          <PenLine size={13} />
          <span>{t('tracking.batch.title') || 'Sửa hàng loạt'}</span>
        </button>

        <button
          type="button"
          onClick={onBatchPrint}
          className="inline-flex items-center gap-1.5 rounded-xs border border-border/80 bg-secondary/80 px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary hover:border-border transition-all cursor-pointer shadow-2xs active:scale-98 focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-primary"
        >
          <Printer size={13} className="text-primary/80" />
          <span>{t('tracking.batch.printTickets') || 'In phiếu A4'} ({selectedCount})</span>
        </button>
      </div>

      <div className="h-4 w-px bg-border/80 hidden sm:block" />

      {/* Segment 3: Data & Export Operations */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onExportSelected}
          className="inline-flex items-center gap-1.5 rounded-xs border border-border/80 bg-secondary/80 px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary hover:border-border transition-all cursor-pointer shadow-2xs active:scale-98 focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-primary"
        >
          <Download size={13} className="text-primary/80" />
          <span>{t('common.exportCsv') || 'Xuất CSV'}</span>
        </button>

        <button
          type="button"
          onClick={onCopyIds}
          className="inline-flex items-center gap-1.5 rounded-xs border border-border/80 bg-secondary/80 px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary hover:border-border transition-all cursor-pointer shadow-2xs active:scale-98 focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-primary"
        >
          <Copy size={13} className="text-muted-foreground" />
          <span>{t('common.copy') || 'Copy mã'}</span>
        </button>
      </div>

      <div className="h-4 w-px bg-border/80" />

      {/* Segment 4: Clear Selection CTA with Esc Badge */}
      <button
        type="button"
        onClick={onClearSelection}
        className="inline-flex items-center gap-1 rounded-xs px-2 py-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors cursor-pointer focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-destructive"
        title={t('tracking.batch.deselectAll') || 'Bỏ chọn toàn bộ (Phím tắt: Esc)'}
      >
        <X size={15} />
        <kbd className="hidden md:inline-block text-[9px] px-1 py-0.2 bg-muted text-muted-foreground rounded border border-border/60 font-mono">
          Esc
        </kbd>
      </button>
    </aside>
  );
}
