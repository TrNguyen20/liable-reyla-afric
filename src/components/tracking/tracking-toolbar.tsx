import React from 'react';
import {
  ChevronDown,
  Download,
  Maximize2,
  Minimize2,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { STORAGE_CUSTOM_COLUMNS_KEY } from '@/components/tracking/column-config-modal';
import {
  COLUMN_VIEW_SPECS,
  VIEW_SPEC_KEYS,
  type ColumnView,
} from '@/components/tracking/column-specs';
import { useTranslation } from '@/i18n';

export interface TrackingToolbarProps {
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  globalSearch: string;
  onSearchChange: (value: string) => void;
  colView: ColumnView;
  customVisibleColsCount: number;
  onSetColView: (view: ColumnView) => void;
  onOpenColumnConfig: () => void;
  outbox: {
    pendingCount: number;
    failedCount: number;
    isFlushing: boolean;
    lastError?: string | null;
    retryAllFailed: () => Promise<void> | void;
  };
  onResetAllColWidths: () => void;
  activeFilterCount: number;
  onResetAllFilters: () => void;
  loading: boolean;
  onRefresh: () => void;
  isTableFullscreen: boolean;
  onToggleFullscreen: () => void;
  pageRowCount: number;
  filteredRowCount: number;
  totalRowCount: number;
  onExportCsv: (scope: 'page' | 'filtered' | 'all') => void;
}

export function TrackingToolbar({
  searchInputRef,
  globalSearch,
  onSearchChange,
  colView,
  customVisibleColsCount,
  onSetColView,
  onOpenColumnConfig,
  outbox,
  onResetAllColWidths,
  activeFilterCount,
  onResetAllFilters,
  loading,
  onRefresh,
  isTableFullscreen,
  onToggleFullscreen,
  pageRowCount,
  filteredRowCount,
  totalRowCount,
  onExportCsv,
}: TrackingToolbarProps) {
  const { t } = useTranslation();

  return (
    /* Unified Operational Action Bar - 1-Tier Compact Industrial Bar Layout */
    <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-xs border border-border bg-card/90 px-2.5 lg:px-3 py-1.5 shadow-2xs text-xs shrink-0 min-h-[36px]">
      {/* Cụm Trái: Điều hướng Route, Tìm kiếm Toàn cục, 6 Góc nhìn Cột (luôn có CUSTOM) */}
      <div className="flex flex-wrap items-center gap-1.5 lg:gap-2 min-w-0">
        <span className="font-mono text-xs font-black tracking-wider uppercase text-foreground shrink-0">
          {t('nav.route1Title') || '[1] LUÂN CHUYỂN'}
        </span>

        {/* 1. Ô Global Search tích hợp phím tắt '/' */}
        <div className="relative inline-flex items-center">
          <Search size={13} className="absolute left-2.5 text-muted-foreground/70 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={globalSearch}
            onChange={(e) => onSearchChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                onSearchChange('');
                searchInputRef.current?.blur();
              }
            }}
            placeholder={t('tracking.toolbars.searchPlaceholder') || 'Tìm nhanh (nhấn /)...'}
            className="h-7 w-40 sm:w-52 lg:w-56 rounded-xs border border-input bg-card pl-8 pr-9 text-[11px] font-mono text-foreground placeholder:text-muted-foreground/60 shadow-2xs focus:outline-hidden focus:border-primary/80 focus:ring-1 focus:ring-primary/40 transition-all truncate"
          />
          {globalSearch ? (
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                searchInputRef.current?.focus();
              }}
              title={t('tracking.toolbars.clearSearch') || 'Xóa tìm kiếm (Phím tắt: Esc)'}
              className="absolute right-2 text-muted-foreground hover:text-foreground cursor-pointer p-0.5 rounded-xs"
            >
              <X size={12} />
            </button>
          ) : (
            <kbd className="hidden sm:inline-block pointer-events-none absolute right-2 text-[9px] font-mono text-muted-foreground/60 border border-border/60 rounded-xs px-1 py-0.2 bg-muted/50">
              /
            </kbd>
          )}
        </div>

        {/* 1b. Column View Switcher (5 Tab Preset + Tab CUSTOM luôn cố định) */}
        <div className="flex items-center rounded-xs border border-border bg-secondary/50 p-0.5 text-xs overflow-x-auto max-w-full">
          {(['ALL', 'DOCS', 'TECH', 'COMM', 'VENDOR_QC', 'CUSTOM'] as ColumnView[]).map((viewKey) => {
            const spec = COLUMN_VIEW_SPECS[viewKey];
            const isActive = colView === viewKey;
            const isCustom = viewKey === 'CUSTOM';
            const hasCustomConfig =
              customVisibleColsCount > 0 &&
              typeof window !== 'undefined' &&
              Boolean(window.localStorage.getItem(STORAGE_CUSTOM_COLUMNS_KEY));

            return (
              <button
                key={viewKey}
                type="button"
                onClick={() => {
                  if (isCustom) {
                    if (!hasCustomConfig || isActive) {
                      onOpenColumnConfig();
                    } else {
                      onSetColView('CUSTOM');
                    }
                  } else {
                    onSetColView(viewKey);
                  }
                }}
                title={
                  isCustom
                    ? isActive
                      ? (t('tracking.views.customActiveTooltip') || 'Góc nhìn tùy chỉnh (Nhấp để mở lại cấu hình ẩn/hiện cột)')
                      : hasCustomConfig
                        ? (t('tracking.views.customSwitchTooltip') || 'Chuyển sang góc nhìn tùy chỉnh (Nhấp lần nữa để sửa cột)')
                        : (t('tracking.views.customEmptyTooltip') || 'Chưa có cấu hình tùy chỉnh — Nhấp để thiết lập ẩn/hiện cột')
                    : (VIEW_SPEC_KEYS[viewKey] ? (t(VIEW_SPEC_KEYS[viewKey].desc) || spec.description) : spec.description)
                }
                className={`flex items-center gap-1 rounded-xs px-2 py-0.5 text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-primary ${
                  isActive
                    ? 'bg-card text-foreground shadow-2xs font-bold border border-border/60'
                    : isCustom && !hasCustomConfig
                      ? 'text-muted-foreground/50 hover:text-foreground hover:bg-secondary/40'
                      : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <span>{VIEW_SPEC_KEYS[viewKey] ? (t(VIEW_SPEC_KEYS[viewKey].shortLabel) || spec.shortLabel) : spec.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Cụm Phải: Trạng thái Outbox + Thao tác bảng (Khôi phục cỡ cột, Xóa lọc) + Global Actions */}
      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        {(outbox.pendingCount > 0 || outbox.failedCount > 0 || outbox.isFlushing) && (
          <button
            type="button"
            onClick={() => {
              if (outbox.failedCount > 0) void outbox.retryAllFailed();
            }}
            title={outbox.lastError || (t('tracking.outbox.syncing') || 'Đang đồng bộ nền lên Google Sheets')}
            className={`inline-flex items-center gap-1 rounded-xs border px-2 py-1 text-[10px] font-mono tabular-nums font-semibold transition-colors ${
              outbox.failedCount > 0
                ? 'border-destructive/50 bg-destructive/10 text-destructive cursor-pointer hover:bg-destructive/20'
                : 'border-primary/40 bg-primary/10 text-primary'
            }`}
          >
            <span className={`size-1.5 rounded-full ${outbox.failedCount > 0 ? 'bg-destructive' : 'bg-primary animate-pulse'}`} />
            {outbox.failedCount > 0
              ? (t('tracking.outbox.failed', { count: outbox.failedCount }) || `Lỗi đồng bộ: ${outbox.failedCount} (Thử lại)`)
              : (t('tracking.outbox.pending', { count: outbox.pendingCount }) || `Đang đồng bộ: ${outbox.pendingCount}`)}
          </button>
        )}

        {/* 2. Khôi phục cỡ cột */}
        <button
          type="button"
          onClick={onResetAllColWidths}
          className="inline-flex items-center gap-1 rounded-xs border border-border/80 bg-card px-2 py-1 text-[11px] font-medium text-muted-foreground hover:bg-secondary hover:text-foreground transition-all cursor-pointer shadow-2xs hover:border-primary/40 active:scale-98 touch-manipulation focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-primary"
          title={t('tracking.toolbars.resetColWidthsTooltip') || 'Khôi phục kích thước mặc định cho toàn bộ cột'}
        >
          <RotateCcw size={11} className="text-primary/80" />
          <span className="hidden md:inline">{t('tracking.toolbars.resetColWidths') || 'Khôi phục cỡ cột'}</span>
        </button>

        {/* 4. Nút Xóa tất cả lọc */}
        {(activeFilterCount > 0 || globalSearch.trim()) && (
          <button
            type="button"
            onClick={onResetAllFilters}
            className="inline-flex items-center gap-1 rounded-xs border border-destructive/40 bg-destructive/10 px-2 py-1 text-[11px] font-bold text-destructive hover:bg-destructive/20 transition-all cursor-pointer shadow-2xs active:scale-98 touch-manipulation animate-in fade-in focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-destructive"
            title={t('tracking.actions.clearFilterTooltip') || 'Xóa toàn bộ các bộ lọc trên bảng'}
          >
            <Trash2 size={11} />
            <span>
              {t('tracking.actions.clearFilter') || 'Xóa tất cả lọc'}
              {activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </span>
          </button>
        )}

        {/* Nút Làm Mới (Shift+R) */}
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          title={t('tracking.toolbars.refresh') || 'Làm mới dữ liệu từ Google Sheets (Phím tắt: Shift + R)'}
          aria-label={t('tracking.toolbars.refresh') || 'Làm mới dữ liệu từ Google Sheets'}
          className="inline-flex items-center gap-1 rounded-xs border border-border/80 bg-card px-2 py-1 text-[11px] font-bold text-foreground hover:bg-secondary transition-all cursor-pointer shadow-2xs hover:border-primary/40 active:scale-98 touch-manipulation disabled:opacity-60 focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-primary"
        >
          <RefreshCw size={11} className={loading ? 'animate-spin text-primary' : 'text-primary'} />
          <span>{loading ? (t('common.loading') || 'Đang tải…') : (t('common.refresh') || 'Làm mới')}</span>
          <kbd className="hidden lg:inline-block font-mono text-[9px] text-muted-foreground bg-muted/80 px-1 py-0.2 rounded-xs border border-border/50">
            Shift+R
          </kbd>
        </button>

        {/* Nút Phóng to / Thu nhỏ Toàn Màn hình (Alt+F) */}
        <button
          type="button"
          onClick={onToggleFullscreen}
          className={`inline-flex items-center gap-1 rounded-xs border px-2 py-1 text-[11px] font-semibold transition-all cursor-pointer shadow-2xs active:scale-98 touch-manipulation focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-primary ${
            isTableFullscreen
              ? 'border-primary bg-primary text-primary-foreground shadow-xs'
              : 'border-border/80 bg-card text-foreground hover:bg-secondary hover:border-primary/40'
          }`}
          title={
            isTableFullscreen
              ? (t('tracking.toolbars.exitFullscreen') || 'Thu nhỏ bảng về kích thước ban đầu (Phím tắt: Alt+F)')
              : (t('tracking.toolbars.enterFullscreen') || 'Phóng to bảng toàn màn hình để tập trung điều độ (Phím tắt: Alt+F)')
          }
        >
          {isTableFullscreen ? (
            <Minimize2 size={11} className={isTableFullscreen ? 'text-primary-foreground' : 'text-primary/90'} />
          ) : (
            <Maximize2 size={11} className="text-primary/90" />
          )}
          <span>{isTableFullscreen ? (t('tracking.toolbars.minimize') || 'Thu nhỏ') : (t('tracking.toolbars.fullscreen') || 'Toàn màn hình')}</span>
          <kbd
            className={`hidden lg:inline-block text-[9px] px-1 py-0.2 rounded font-mono border ${
              isTableFullscreen
                ? 'bg-primary-foreground/20 border-primary-foreground/30 text-primary-foreground'
                : 'bg-muted/70 border-border/60 text-muted-foreground'
            }`}
          >
            Alt+F
          </kbd>
        </button>

        {/* Nút Xuất CSV Dropdown đa năng */}
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-xs border border-border/80 bg-card px-2 py-1 text-[11px] font-semibold text-foreground hover:bg-secondary transition-all cursor-pointer shadow-2xs hover:border-primary/40 active:scale-98 touch-manipulation focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-primary"
              title={t('tracking.toolbars.exportCsvTooltip') || 'Tùy chọn xuất file CSV'}
            >
              <Download size={11} className="text-primary/90" />
              <span>{t('tracking.toolbars.exportCsv') || 'Xuất CSV'}</span>
              <ChevronDown size={11} className="text-muted-foreground" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-56 p-2.5 font-sans">
            <div className="space-y-1 text-xs">
              <button
                type="button"
                onClick={() => onExportCsv('page')}
                className="flex w-full items-center justify-between px-2.5 py-1.5 rounded-xs text-left text-[11px] font-medium text-foreground hover:bg-secondary cursor-pointer"
              >
                <span>{t('tracking.toolbars.exportCurrentPage') || 'Trang hiện tại'}</span>
                <span className="font-mono text-[10px] text-muted-foreground tabular-nums">{pageRowCount} {t('common.units.lots') || 'lô'}</span>
              </button>
              <button
                type="button"
                onClick={() => onExportCsv('filtered')}
                className="flex w-full items-center justify-between px-2.5 py-1.5 rounded-xs text-left text-[11px] font-medium text-foreground hover:bg-secondary cursor-pointer"
              >
                <span>{t('tracking.toolbars.exportFiltered') || 'Kết quả lọc'}</span>
                <span className="font-mono text-[10px] text-muted-foreground tabular-nums">{filteredRowCount} {t('common.units.lots') || 'lô'}</span>
              </button>
              <div className="h-px bg-border/80 my-1" />
              <button
                type="button"
                onClick={() => onExportCsv('all')}
                className="flex w-full items-center justify-between px-2.5 py-1.5 rounded-xs text-left text-[11px] font-bold text-primary hover:bg-secondary cursor-pointer"
              >
                <span>{t('tracking.toolbars.exportAll') || 'Toàn bộ hệ thống'}</span>
                <span className="font-mono text-[10px] text-muted-foreground tabular-nums">{totalRowCount} {t('common.units.lots') || 'lô'}</span>
              </button>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
