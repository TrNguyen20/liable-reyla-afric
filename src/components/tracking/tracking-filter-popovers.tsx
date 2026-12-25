import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Filter, Search } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useTranslation } from '@/i18n';
import type { SortDirection, SortField } from '@/components/tracking/column-specs';

export function DistinctValueFilterPopover({
  title,
  values,
  selected = [],
  onChange,
  counts,
  labelMap,
}: {
  title: string;
  values: string[];
  selected?: string[] | undefined;
  onChange: (newSelected: string[]) => void;
  counts?: Record<string, number> | undefined;
  labelMap?: Record<string, string> | undefined;
}) {
  const [search, setSearch] = useState('');
  const safeSelected = selected ?? [];
  const filtered = useMemo(() => {
    if (!search.trim()) return values;
    const q = search.trim().toLowerCase();
    return values.filter((v) => v.toLowerCase().includes(q));
  }, [values, search]);

  const allSelected = values.length > 0 && values.every((v) => safeSelected.includes(v));

  const toggleAll = () => {
    if (allSelected) {
      onChange([]);
    } else {
      onChange([...values]);
    }
  };

  const toggleItem = (val: string) => {
    if (safeSelected.includes(val)) {
      onChange(safeSelected.filter((s) => s !== val));
    } else {
      onChange([...safeSelected, val]);
    }
  };

  return (
    <div className="space-y-2 p-1 text-xs">
      <div className="flex items-center justify-between pb-1.5 border-b border-border/60">
        <span className="font-mono font-bold text-[10px] uppercase tracking-wider text-muted-foreground">
          {title}
        </span>
        <button
          type="button"
          onClick={toggleAll}
          className="text-[10px] font-mono font-semibold text-primary hover:underline cursor-pointer"
        >
          {allSelected ? 'Bỏ chọn' : 'Chọn tất cả'}
        </button>
      </div>

      <div className="relative">
        <Search size={11} className="absolute left-2 top-2 text-muted-foreground" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm kiếm..."
          className="w-full h-7 pl-6 pr-2 text-xs rounded-xs border border-border bg-background font-mono focus:border-primary outline-none"
        />
      </div>

      <div className="max-h-52 overflow-y-auto space-y-1 pr-1 font-mono text-[11px]">
        {filtered.length === 0 ? (
          <p className="text-[11px] text-muted-foreground italic py-2 text-center">Không tìm thấy</p>
        ) : (
          filtered.map((val) => {
            const isChecked = safeSelected.includes(val);
            const count = counts ? counts[val] : undefined;
            return (
              <label
                key={val}
                className={`flex items-center justify-between gap-2 px-1.5 py-1 rounded-xs cursor-pointer select-none transition-colors ${isChecked ? 'bg-primary/10 text-primary font-medium' : 'hover:bg-secondary text-foreground'
                  }`}
              >
                <div className="flex items-center gap-1.5 truncate">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleItem(val)}
                    className="size-3.5 rounded-xs border-border text-primary focus:ring-primary accent-primary cursor-pointer"
                  />
                  <span className="truncate">{labelMap?.[val] ?? (val || '(Trống)')}</span>
                </div>
                {count !== undefined && (
                  <span className="text-[10px] text-muted-foreground tabular-nums shrink-0">
                    ({count})
                  </span>
                )}
              </label>
            );
          })
        )}
      </div>

      {safeSelected.length > 0 && (
        <div className="pt-1.5 border-t border-border/60 flex items-center justify-between text-[10px] text-muted-foreground">
          <span>Đã chọn: {safeSelected.length}/{values.length}</span>
          <button
            type="button"
            onClick={() => onChange([])}
            className="text-destructive hover:underline cursor-pointer font-semibold"
          >
            Xóa lọc
          </button>
        </div>
      )}
    </div>
  );
}

export function HeaderFilterCell({
  title,
  field,
  sortCol,
  sortDir,
  isFiltered,
  children,
  className = '',
  stickyClass = '',
  align = 'start',
  width,
  onResize,
  onResetWidth,
  onAutoFit,
  stickyLeft,
  isStickyLast = false,
  onDirectSort,
}: {
  title: string;
  field?: SortField;
  sortCol?: SortField;
  sortDir?: SortDirection;
  isFiltered?: boolean;
  children?: React.ReactNode;
  className?: string;
  stickyClass?: string;
  align?: 'start' | 'end' | 'center';
  width?: number;
  onResize?: (e: React.MouseEvent) => void;
  onResetWidth?: () => void;
  onAutoFit?: () => void;
  stickyLeft?: number;
  isStickyLast?: boolean;
  onDirectSort?: (field: SortField) => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const isSorted = Boolean(field && sortCol && sortCol === field);
  const isSticky = stickyLeft !== undefined || stickyClass.includes('sticky');

  const handleTitleClick = (e: React.MouseEvent) => {
    if (field && onDirectSort) {
      e.stopPropagation();
      onDirectSort(field);
    }
  };

  return (
    <th
      className={`whitespace-nowrap px-1.5 py-1 font-['Be_Vietnam_Pro',sans-serif] text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground select-none border-b border-slate-200 dark:border-border ${isSticky ? 'sticky top-0 z-50 bg-secondary' : 'relative bg-secondary'
        } ${stickyClass} ${className} ${isStickyLast
          ? 'border-r border-slate-200 dark:border-border/80 shadow-[4px_0_10px_-2px_rgba(0,0,0,0.08)] dark:shadow-[4px_0_10px_-2px_rgba(0,0,0,0.25)]'
          : 'border-r border-slate-200/60 dark:border-border/40'
        }`}
      style={{
        ...(width !== undefined ? { width: `${width}px`, minWidth: `${width}px`, maxWidth: `${width}px` } : {}),
        ...(stickyLeft !== undefined ? { left: `${stickyLeft}px` } : {}),
        ...(isSticky ? { position: 'sticky', top: 0, zIndex: 50 } : {}),
      }}
    >
      <div
        className={`flex items-center gap-1 ${align === 'end' ? 'justify-end' : align === 'center' ? 'justify-center' : 'justify-between'
          }`}
      >
        <button
          type="button"
          onClick={handleTitleClick}
          className="flex items-center gap-1 text-left group/th cursor-pointer hover:text-foreground transition-colors outline-none truncate"
          title={
            field
              ? `Nhấp để sắp xếp: ${isSorted
                ? sortDir === 'asc'
                  ? 'Tăng dần → Giảm dần'
                  : field === 'ngay_gui_QT'
                    ? 'Giảm dần → Tăng dần'
                    : 'Giảm dần → Mặc định'
                : 'A → Z (Tăng dần)'
              }`
              : undefined
          }
        >
          <span className="truncate">{title}</span>
          {field && (
            <span className="inline-flex items-center">
              {isSorted ? (
                sortDir === 'asc' ? (
                  <ArrowUp size={12} className="text-primary stroke-[3] shrink-0" />
                ) : (
                  <ArrowDown size={12} className="text-primary stroke-[3] shrink-0" />
                )
              ) : (
                <ArrowUpDown size={11} className="text-muted-foreground/30 group-hover/th:text-primary group-hover/th:opacity-100 opacity-0 transition-all shrink-0" />
              )}
            </span>
          )}
        </button>

        {children && (
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                onClick={(e) => e.stopPropagation()}
                className={`inline-flex w-5 h-5 shrink-0 items-center justify-center rounded-xs transition-all cursor-pointer touch-manipulation active:scale-95 opacity-40 group-hover/th:opacity-100 hover:opacity-100 ${isFiltered
                  ? '!opacity-100 bg-primary text-primary-foreground font-black ring-2 ring-primary ring-offset-1 shadow-xs'
                  : 'text-muted-foreground/70 hover:bg-background/80 hover:text-foreground'
                  }`}
                title={t('tracking.table.openFilter', { column: title }) || `Mở bộ lọc ${title}`}
              >
                <Filter size={10} className={isFiltered ? 'stroke-[2.5]' : 'stroke-[1.8]'} />
              </button>
            </PopoverTrigger>
            <PopoverContent
              align={align === 'end' ? 'end' : 'start'}
              sideOffset={6}
              className="w-80 max-w-[92vw] p-3 text-xs z-50 font-sans normal-case tracking-normal"
            >
              {open && children}
            </PopoverContent>
          </Popover>
        )}
      </div>
      {onResize && (
        <div
          role="separator"
          tabIndex={-1}
          aria-orientation="vertical"
          onMouseDown={onResize}
          onDoubleClick={(e) => {
            e.stopPropagation();
            if (onAutoFit) {
              onAutoFit();
            } else {
              onResetWidth?.();
            }
          }}
          className="group/resizer absolute -right-2 top-0 bottom-0 w-4 cursor-col-resize select-none touch-none flex items-center justify-center z-30"
          title={t('tracking.table.dragColumnTooltip') || 'Kéo sang trái/phải để đổi độ rộng (Nhấp đúp để tự động căn độ rộng vừa nội dung)'}
        >
          <div className="w-[1.5px] h-3.5 rounded-full bg-border/80 group-hover/resizer:bg-primary group-hover/resizer:h-full group-hover/resizer:w-[2px] transition-all" />
        </div>
      )}
    </th>
  );
}
