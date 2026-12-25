import { useMemo } from 'react';
import { Download, ExternalLink, FileText, Maximize2 } from 'lucide-react';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card';
import { useTranslation } from '@/i18n';
import {
  middleTruncate,
  parseAttachments,
  renderFileIcon,
  renderFileTypeBadge,
  transformToPreviewUrl,
} from '@/components/tracking/attachment-field';

export function AttachmentHoverPreview({
  rawUrl,
  title,
  lotCode,
  onOpenLightbox,
}: {
  rawUrl?: string;
  title: string;
  lotCode?: string;
  onOpenLightbox?: (file: { url: string; title: string; type: 'image' | 'pdf' }) => void;
}) {
  const { t } = useTranslation();
  const items = useMemo(() => parseAttachments(rawUrl, lotCode), [rawUrl, lotCode]);

  if (!items || items.length === 0) {
    return <span className="font-mono text-muted-foreground/50 text-[11px]">—</span>;
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {items.map((it, idx) => {
        const previewUrl = transformToPreviewUrl(it.url);
        const isImg = it.type === 'image' || it.url.startsWith('data:image/');
        const isPdf = it.type === 'pdf' || it.source === 'gdrive' || it.url.includes('.pdf') || it.url.includes('drive.google.com');
        const fileTitle = it.name || `${title} (${idx + 1})`;

        return (
          <HoverCard key={idx} openDelay={120} closeDelay={100}>
            <HoverCardTrigger asChild>
              <button
                type="button"
                onClick={() => {
                  if (onOpenLightbox && (isImg || isPdf)) {
                    onOpenLightbox({ url: previewUrl, title: fileTitle, type: isImg ? 'image' : 'pdf' });
                  } else {
                    window.open(it.url, '_blank', 'noreferrer');
                  }
                }}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs font-mono text-[10.5px] bg-slate-100 hover:bg-slate-200 dark:bg-muted/80 dark:hover:bg-muted text-foreground border border-border/70 transition cursor-pointer shadow-2xs select-none"
                title={`${fileTitle} - ${t('tracking.attachments.clickToZoom') || 'Click để xem phóng to'}`}
              >
                <span className="text-[10px]">{renderFileIcon(it.type)}</span>
                <span className="max-w-[110px] truncate">{middleTruncate(it.name || it.url, 15)}</span>
              </button>
            </HoverCardTrigger>

            <HoverCardContent
              side="top"
              align="center"
              sideOffset={8}
              className="z-50 w-[420px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5 shadow-2xl text-slate-900 dark:text-slate-100 outline-none select-text"
            >
              {/* Header Bar */}
              <div className="flex items-center justify-between border-b border-border/70 pb-1.5 mb-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  {renderFileTypeBadge(it.type, it.source)}
                  <span className="font-mono text-xs font-bold truncate max-w-[210px] text-foreground" title={fileTitle}>
                    {fileTitle}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <a
                    href={it.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-0.5 px-2 py-0.5 text-[10.5px] font-semibold text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white rounded border border-border/60 hover:bg-secondary cursor-pointer transition shadow-2xs"
                    title={t('tracking.attachments.downloadTooltip') || 'Tải về tệp gốc'}
                  >
                    <Download size={11} />
                    <span>{t('tracking.attachments.downloadOriginal') || 'Tải về'}</span>
                  </a>
                  <a
                    href={it.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-0.5 px-2 py-0.5 text-[10.5px] font-semibold text-primary hover:underline rounded border border-primary/30 bg-primary/5 hover:bg-primary/10 cursor-pointer transition shadow-2xs"
                  >
                    <span>{t('tracking.attachments.openTab') || 'Mở tab mới'}</span>
                    <ExternalLink size={10} />
                  </a>
                  {onOpenLightbox && (
                    <button
                      type="button"
                      onClick={() => onOpenLightbox({ url: previewUrl, title: fileTitle, type: isImg ? 'image' : 'pdf' })}
                      className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer transition"
                      title={t('tracking.attachments.fullscreenTooltip') || 'Phóng to xem toàn màn hình'}
                    >
                      <Maximize2 size={12} />
                    </button>
                  )}
                </div>
              </div>

              {/* Body: Embedded Document / Image Preview */}
              <div className="w-full h-[270px] rounded border border-border/60 bg-slate-50 dark:bg-slate-900/40 overflow-hidden flex items-center justify-center">
                {isImg ? (
                  <img
                    src={previewUrl}
                    alt={fileTitle}
                    className="max-h-full max-w-full object-contain"
                  />
                ) : isPdf ? (
                  <iframe
                    src={transformToPreviewUrl(it.url)}
                    title={fileTitle}
                    className="w-full h-full border-0 rounded bg-white"
                  />
                ) : (
                  <div className="p-3 text-center text-xs text-muted-foreground">
                    <FileText size={28} className="mx-auto mb-1 text-primary/70" />
                    <span className="font-mono text-xs block truncate max-w-full">{it.url}</span>
                    <span className="text-[10px] text-muted-foreground mt-1 block">{t('tracking.attachments.previewExternalDoc') || 'Tài liệu liên kết ngoài'}</span>
                  </div>
                )}
              </div>
            </HoverCardContent>
          </HoverCard>
        );
      })}
    </div>
  );
}
