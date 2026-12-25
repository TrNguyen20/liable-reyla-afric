export type AttachmentType = 'pdf' | 'image' | 'excel' | 'doc' | 'link';
export type CloudSource = 'gdrive' | 'onedrive' | 'sharepoint' | 'generic';

export interface AttachmentItem {
  id: string;
  name: string;
  url: string;
  type: AttachmentType;
  source?: CloudSource;
  size?: string;
  uploadedAt?: string;
  note?: string;
}

/** Detects cloud providers accurately from URL domains */
export function detectCloudSource(url: string): CloudSource {
  if (!url || typeof url !== 'string') return 'generic';
  const lower = url.toLowerCase();
  if (lower.includes('drive.google.com') || lower.includes('docs.google.com')) {
    return 'gdrive';
  }
  if (lower.includes('onedrive.live.com') || lower.includes('1drv.ms')) {
    return 'onedrive';
  }
  if (lower.includes('sharepoint.com')) {
    return 'sharepoint';
  }
  return 'generic';
}

/** Inferred file type based on file extension, data URI header, or URL */
export function inferFileType(url: string, name?: string): AttachmentType {
  const target = (name || url || '').toLowerCase();
  if (url.startsWith('data:image/') || /\.(png|jpe?g|gif|webp|svg|bmp)(\?.*)?$/i.test(target)) {
    return 'image';
  }
  if (url.startsWith('data:application/pdf') || /\.pdf(\?.*)?$/i.test(target)) {
    return 'pdf';
  }
  if (/\.(xlsx?|csv|tsv)(\?.*)?$/i.test(target)) {
    return 'excel';
  }
  if (/\.(docx?|odt|rtf|txt)(\?.*)?$/i.test(target)) {
    return 'doc';
  }
  return 'link';
}

/** Transforms external Cloud URLs (like Google Drive) into embeddable preview URLs */
export function transformToPreviewUrl(url: string): string {
  if (!url || typeof url !== 'string') return url;
  if (url.includes('drive.google.com/file/d/')) {
    const match = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (match && match[1]) {
      return `https://drive.google.com/file/d/${match[1]}/preview`;
    }
  }
  if (url.includes('docs.google.com') && url.includes('/edit')) {
    return url.replace(/\/edit.*$/, '/preview');
  }
  return url;
}

/** Extracts a clean display name from URL or Data URI */
export function extractFileName(url: string, defaultPrefix = 'tệp_đính_kèm'): string {
  if (url.startsWith('data:')) {
    const mimeMatch = url.match(/^data:([^;]+);/);
    const ext = mimeMatch?.[1]?.split('/')[1] || 'bin';
    return `${defaultPrefix}_${Date.now().toString().slice(-4)}.${ext}`;
  }
  try {
    const parsed = new URL(url);
    const lower = parsed.hostname.toLowerCase();

    if (lower.includes('drive.google.com') || lower.includes('docs.google.com')) {
      const isGenericPrefix =
        !defaultPrefix ||
        defaultPrefix === 'tệp_đính_kèm' ||
        defaultPrefix === 'Liên kết' ||
        defaultPrefix === 'Tài liệu' ||
        defaultPrefix === 'link';
      if (!isGenericPrefix) {
        let cleanPrefix = defaultPrefix.trim().replace(/\.pdf$/i, '');
        if (cleanPrefix.includes('_')) {
          const parts = cleanPrefix.split('_');
          const lastPart = parts[parts.length - 1];
          if (lastPart && lastPart.length >= 2) {
            cleanPrefix = lastPart;
          }
        }
        return `${cleanPrefix}.pdf`;
      }

      const itemCodeParam =
        parsed.searchParams.get('itemCode') ||
        parsed.searchParams.get('ma_hang') ||
        parsed.searchParams.get('code') ||
        parsed.searchParams.get('title') ||
        parsed.searchParams.get('name');
      if (itemCodeParam && itemCodeParam.trim()) {
        const cleanCode = itemCodeParam.trim().replace(/\.pdf$/i, '');
        return `${cleanCode}_ChungChi.pdf`;
      }

      const match = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      if (match && match[1]) {
        return `GoogleDrive_${match[1].slice(0, 8)}.pdf`;
      }
      return 'Tài liệu Google Drive';
    }

    if (lower.includes('1drv.ms') || lower.includes('onedrive') || lower.includes('sharepoint.com')) {
      return 'Tài liệu Cloud OneDrive';
    }

    const segments = parsed.pathname.split('/').filter(Boolean);
    const last = segments[segments.length - 1];
    if (last && last.length > 2 && last !== 'view' && last !== 'preview' && last !== 'edit') {
      return decodeURIComponent(last);
    }
    return parsed.hostname + (parsed.pathname !== '/' ? parsed.pathname : '');
  } catch {
    const rawName = url.split('/').pop()?.split('?')[0];
    if (rawName && rawName !== 'view' && rawName !== 'edit') {
      return rawName;
    }
    return `${defaultPrefix}.link`;
  }
}

/** Truncates a string in the middle while strictly preserving file extension */
export function middleTruncate(name: string, maxLength = 26): string {
  if (!name || name.length <= maxLength) return name;
  const lastDot = name.lastIndexOf('.');
  if (lastDot > 0 && lastDot > name.length - 8) {
    const ext = name.slice(lastDot);
    const base = name.slice(0, lastDot);
    const keepChars = maxLength - ext.length - 3;
    if (keepChars > 4) {
      const front = Math.ceil(keepChars * 0.6);
      const back = Math.floor(keepChars * 0.4);
      return `${base.slice(0, front)}…${base.slice(-back)}${ext}`;
    }
  }
  const front = Math.ceil((maxLength - 3) / 2);
  const back = Math.floor((maxLength - 3) / 2);
  return `${name.slice(0, front)}…${name.slice(-back)}`;
}

/** Parses raw cell string (single URL, comma/newline separated, or JSON array) */
export function parseAttachments(raw: string | null | undefined, defaultPrefix?: string): AttachmentItem[] {
  if (!raw || !raw.trim()) return [];
  const trimmed = raw.trim();

  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed
          .filter((item) => item && typeof item === 'object' && item.url)
          .map((item, idx) => ({
            id: String(item.id || `att-${idx}-${Date.now()}`),
            name: String(item.name || extractFileName(item.url, defaultPrefix)),
            url: String(item.url),
            type: item.type || inferFileType(item.url, item.name),
            source: item.source || detectCloudSource(item.url),
            size: item.size || undefined,
            uploadedAt: item.uploadedAt || undefined,
            note: item.note || undefined,
          }));
      }
    } catch {
      // Fallback to plain string parser below
    }
  }

  if (trimmed.startsWith('data:')) {
    return [
      {
        id: 'att-data-1',
        name: extractFileName(trimmed, defaultPrefix),
        url: trimmed,
        type: inferFileType(trimmed),
        source: 'generic',
      },
    ];
  }

  const lines = trimmed
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (lines.length > 1) {
    return lines.map((url, idx) => ({
      id: `att-${idx}-${idx * 17}`,
      name: extractFileName(url, defaultPrefix),
      url,
      type: inferFileType(url),
      source: detectCloudSource(url),
    }));
  }

  return [
    {
      id: 'att-single-1',
      name: extractFileName(trimmed, defaultPrefix),
      url: trimmed,
      type: inferFileType(trimmed),
      source: detectCloudSource(trimmed),
    },
  ];
}

/** Parses multi-line or comma separated URLs into structured AttachmentItems */
export function parseMultiUrls(rawText: string, defaultPrefix = 'Liên kết'): AttachmentItem[] {
  if (!rawText || !rawText.trim()) return [];

  const rawLines = rawText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  const candidateEntries: { url: string; lineHint?: string }[] = [];
  const urlRegex = /(https?:\/\/[^\s,;]+)/g;

  for (const line of rawLines) {
    const urlsInLine = line.match(urlRegex);
    if (urlsInLine && urlsInLine.length > 0) {
      for (const u of urlsInLine) {
        const remainingText = line.replace(u, '').trim();
        candidateEntries.push({ url: u, lineHint: remainingText });
      }
    } else {
      const parts = line.split(/[,;]+/).map((s) => s.trim()).filter(Boolean);
      for (const p of parts) {
        if (/^https?:\/\//i.test(p)) {
          candidateEntries.push({ url: p });
        }
      }
    }
  }

  const validUrls: AttachmentItem[] = [];
  for (let i = 0; i < candidateEntries.length; i++) {
    const entry = candidateEntries[i];
    if (!entry) continue;
    try {
      new URL(entry.url);
      const cloud = detectCloudSource(entry.url);

      let customName = '';
      if (entry.lineHint) {
        const cleanHint = entry.lineHint.replace(/[\t\r\n:,]+/g, ' ').trim();
        const codeToken = cleanHint.split(/\s+/).find((t) => /^[A-Za-z0-9_-]{3,}$/.test(t));
        if (codeToken) {
          customName = `${codeToken}_ChungChi.pdf`;
        }
      }

      const name = customName || extractFileName(entry.url, defaultPrefix);
      validUrls.push({
        id: `url-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        name,
        url: entry.url,
        type: inferFileType(entry.url),
        source: cloud,
        size:
          cloud === 'gdrive'
            ? 'Google Drive'
            : cloud === 'onedrive'
              ? 'OneDrive'
              : cloud === 'sharepoint'
                ? 'SharePoint'
                : 'Liên kết ngoài',
        uploadedAt: new Date().toISOString(),
      });
    } catch {
      // Skip invalid URLs
    }
  }
  return validUrls;
}

/** Matches file name to lot code, part drawing code, order number or lot key */
export function smartMatchFileToLot(
  fileName: string,
  lotCode?: string,
  partCode?: string,
  orderNumber?: string,
  lotKey?: string,
): boolean {
  if (!fileName) return false;
  const cleanStr = (s: string) =>
    s
      .toLowerCase()
      .replace(/\.[a-z0-9]+$/i, '')
      .replace(/[^a-z0-9]/gi, '');

  const cleanFile = cleanStr(fileName);
  if (!cleanFile) return false;

  const lotKeyTokens: string[] = [];
  if (lotKey) {
    const rawTokens = lotKey.split(/[^a-zA-Z0-9]+/);
    for (const t of rawTokens) {
      if (t && t.length >= 3) {
        lotKeyTokens.push(t);
      }
    }
  }

  const candidates = [lotCode, partCode, orderNumber, lotKey, ...lotKeyTokens];
  for (const cand of candidates) {
    if (cand) {
      const cleanCand = cleanStr(cand);
      if (cleanCand && cleanCand.length >= 3) {
        if (cleanFile.includes(cleanCand) || cleanCand.includes(cleanFile)) {
          return true;
        }
      }
    }
  }

  return false;
}

/** Serializes AttachmentItems back into storage string for Google Sheets */
export function serializeAttachments(items: AttachmentItem[]): string {
  if (!items || items.length === 0) return '';
  const first = items[0];
  if (items.length === 1 && first) {
    if (first.url.startsWith('data:') || first.url.includes(',') || first.url.includes('\n')) {
      return JSON.stringify(items);
    }
    return first.url;
  }
  return JSON.stringify(items);
}

/** Returns unified clean badge label for populated attachments cell: PDF (N), URL (N), IMG (N), TỆP (N) */
export function getAttachmentBadgeLabel(items: AttachmentItem[]): string {
  if (!items || items.length === 0) return '';
  const count = items.length;
  const allPdf = items.every((i) => i.type === 'pdf');
  if (allPdf) return `PDF (${count})`;
  const allUrl = items.every((i) => i.type === 'link');
  if (allUrl) return `URL (${count})`;
  const allImg = items.every((i) => i.type === 'image');
  if (allImg) return `IMG (${count})`;
  return `TỆP (${count})`;
}
