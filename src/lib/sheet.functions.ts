import { createServerFn } from '@tanstack/react-start';
import { scopeItemsForRole } from '@/lib/data-scope';
import type { QTItem } from '@/lib/dynamo-data';

export interface ScopedSheetResult {
  items: QTItem[];
  total: number;
  version: number;
  lastModified: string;
  skipped: number;
  duplicates: string[];
  unknownStatus: string[];
  estimatedDue: number;
  badDates: number;
}

/** Reads the live dataset on the server (seeded from Google Sheets) and returns role-scoped rows. */
export const fetchScopedSheet = createServerFn({ method: 'POST' })
  .validator((data: { url?: string; forceGoogle?: boolean }) => data)
  .handler(async ({ data }): Promise<Response> => {
    let role = 'viewer';
    try {
      const { readSession } = await import('./session.server');
      const s = await readSession();
      if (s?.role) role = s.role;
    } catch {
      role = 'viewer';
    }
    const { getLiveServerDataset } = await import('./server-dataset');
    const r = await getLiveServerDataset(Boolean(data?.forceGoogle), data?.url);
    const items = scopeItemsForRole(r.items, role);
    const payload: ScopedSheetResult = {
      items,
      total: r.total,
      version: r.version,
      lastModified: r.lastModified,
      skipped: 0,
      duplicates: [],
      unknownStatus: [],
      estimatedDue: 0,
      badDates: 0,
    };

    // Stream & gzip-compress large 32k-50k row payloads to bypass Vercel's 4.5MB non-streamed cap
    const jsonText = JSON.stringify(payload);
    const encoder = new TextEncoder();
    const rawStream = new ReadableStream<Uint8Array>({
      start(controller) {
        const CHUNK_CHARS = 65536;
        for (let offset = 0; offset < jsonText.length; offset += CHUNK_CHARS) {
          controller.enqueue(encoder.encode(jsonText.slice(offset, offset + CHUNK_CHARS)));
        }
        controller.close();
      },
    });

    if (typeof CompressionStream !== 'undefined') {
      const compressedStream = rawStream.pipeThrough(new CompressionStream('gzip'));
      return new Response(compressedStream, {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Encoding': 'gzip',
          'Vary': 'Accept-Encoding',
        },
      });
    }

    return new Response(rawStream, {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
      },
    });
  });
