import { createServerFn } from "@tanstack/react-start";

// Access codes live only on the server; the browser never sees the list.
// Source of truth: AUTH_CONFIG sheet (CSV export). Cached 10 min; the static
// snapshot below is used when the sheet is unreachable.
type Entry = { role: string; note: string };
const AUTH_CSV =
  "https://docs.google.com/spreadsheets/d/1cC9VnRrjf3IgADbzYL1VulrqgcSf2h56XkXEJILdyuE/export?format=csv&gid=1278143039";
const TTL = 10 * 60 * 1000;

const SNAPSHOT: Record<string, Entry> = {
  "01m4hw6cqjyhzbh4dktdadbnqj": { role: "admin", note: "Admin Hệ thống 1" },
  "01m4hw6cqj5fns97b6c11r49v5": { role: "admin", note: "Admin Hệ thống 2" },
  "01m4hw6cqjgxtxy6ccjp4he4qc": { role: "admin", note: "Admin Hệ thống 3" },
  "01m4hw6cqjmcaft6fbx1s009ae": { role: "leader", note: "Trưởng / Phó phòng" },
  "01m4hw6cqjtnygx5bs5edmb6hk": { role: "leader", note: "Trưởng / Phó phòng" },
  "01m4hw6cqjvvgvdfz77064s71c": { role: "leader", note: "Trưởng / Phó phòng" },
  "01m4hw6cqjk6yxsdc4hw36r8re": { role: "leader", note: "Trưởng / Phó phòng" },
  "01m4hw6cqj39r8p302yhgcy7g2": { role: "viewer", note: "Viewer 1" },
  "01m4hw6cqj2gz47ctx7xnn3ae9": { role: "viewer", note: "Viewer 2" },
  "01m4hw6cqjnex657q4jj5dkdxm": { role: "viewer", note: "Viewer 3" },
  "01m4hw6cqj3vkzhf2v7x9eg6dc": { role: "qt_yamaichi", note: "Partner 1" },
  "01m4hw6cqjh95z7jjnad6b59pw": { role: "qt_provision", note: "Partner 2" },
  "01m4hw6cqjvkwrj0ztsbswrktn": { role: "qt_honsato", note: "Partner 3" },
  "01m4hw6cqja9vjmcmjc2szzek6": { role: "qt_setosha", note: "Partner 4" },
};

let cache: { at: number; codes: Record<string, Entry> } | null = null;

async function loadCodes(): Promise<Record<string, Entry>> {
  if (cache && Date.now() - cache.at < TTL) return cache.codes;
  try {
    const res = await fetch(AUTH_CSV);
    if (!res.ok) throw new Error(String(res.status));
    const lines = (await res.text()).replace(/^\uFEFF/, "").split(/\r?\n/).slice(1);
    const codes: Record<string, Entry> = {};
    for (const line of lines) {
      const [role, code, note] = line.split(",").map((s) => s?.trim() ?? "");
      if (role && code) codes[code.toLowerCase()] = { role: role.toLowerCase(), note: note || role };
    }
    if (!Object.keys(codes).length) throw new Error("empty");
    cache = { at: Date.now(), codes };
    return codes;
  } catch {
    return cache?.codes ?? SNAPSHOT;
  }
}

export const verifyAccessCode = createServerFn({ method: "POST" })
  .validator((data: { code: string }) => data)
  .handler(async ({ data }) => {
    const code = (data.code ?? "").trim().toLowerCase();
    if (!code) return { ok: false as const };
    const { getRequestHeader } = await import("@tanstack/react-start/server");
    const { lockRemainingMs, recordFail, clearFails } = await import("./data-scope");
    let ip = "local";
    try {
      ip = getRequestHeader("cf-connecting-ip") || getRequestHeader("x-forwarded-for") || "local";
    } catch {
      ip = "local";
    }
    const rem = lockRemainingMs(ip);
    if (rem > 0) return { ok: false as const, locked: true as const, remainingMs: rem };
    const entry = (await loadCodes())[code];
    if (!entry) {
      const left = recordFail(ip);
      if (left === 0) return { ok: false as const, locked: true as const, remainingMs: lockRemainingMs(ip) };
      return { ok: false as const, attemptsLeft: left };
    }
    clearFails(ip);
    const { startSession } = await import("./session.server");
    await startSession({ role: entry.role, note: entry.note });
    return { ok: true as const, role: entry.role, note: entry.note };
  });

/** Returns the server-verified session; the browser can never set its own role. */
export const getSessionInfo = createServerFn({ method: "GET" }).handler(async () => {
  const { readSession } = await import("./session.server");
  const s = await readSession();
  return s ? { role: s.role, note: s.note } : null;
});

export const logoutSession = createServerFn({ method: "POST" }).handler(async () => {
  const { endSession } = await import("./session.server");
  endSession();
  return { ok: true as const };
});

// Truy xuất Webhook URL tập trung từ server
export const fetchCentralWebhookConfig = createServerFn({ method: "GET" }).handler(async () => {
  const { getCentralWebhookUrl } = await import("./config.server");
  const url = await getCentralWebhookUrl();
  return { ok: true as const, url };
});

// Lưu Webhook URL tập trung lên server (chỉ dành cho Admin)
export const saveCentralWebhookConfig = createServerFn({ method: "POST" })
  .validator((data: { url: string }) => data)
  .handler(async ({ data }) => {
    const { readSession } = await import("./session.server");
    const s = await readSession();
    if (!s) return { ok: false as const, error: "Phiên đăng nhập đã hết hạn" };
    if (s.role !== "admin") {
      return { ok: false as const, error: "Chỉ Quản trị viên (Admin) mới có quyền lưu cấu hình Webhook hệ thống" };
    }
    const { saveCentralWebhookUrl } = await import("./config.server");
    await saveCentralWebhookUrl(data.url, s.role);
    return { ok: true as const };
  });

// Kiểm tra kết nối Webhook tới Google Apps Script (Ping Test)
export const testWebhookConnection = createServerFn({ method: "POST" })
  .validator((data: { url?: string }) => data)
  .handler(async ({ data }) => {
    const { readSession } = await import("./session.server");
    const s = await readSession();
    if (!s) return { ok: false as const, error: "Phiên đăng nhập đã hết hạn" };

    let targetWebhook = (data.url ?? "").trim();
    if (!targetWebhook) {
      const { getCentralWebhookUrl } = await import("./config.server");
      targetWebhook = await getCentralWebhookUrl();
    }

    if (!targetWebhook) {
      return { ok: false as const, error: "Chưa cấu hình Webhook URL. Vui lòng nhập link Apps Script Web App." };
    }

    const t0 = performance.now();
    try {
      const res = await fetch(targetWebhook, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "ping", user: s.role, timestamp: new Date().toISOString() }),
        redirect: "follow",
      });
      const elapsed = Math.round(performance.now() - t0);
      if (!res.ok) {
        return { ok: false as const, error: `Apps Script trả về HTTP ${res.status}`, latency: elapsed };
      }
      const text = await res.text();
      if (text.includes("<!DOCTYPE") || text.includes("<html") || text.includes("accounts.google.com")) {
        return {
          ok: false as const,
          error: "Apps Script yêu cầu đăng nhập Google. Vui lòng triển khai Web App với quyền: 'Who has access' = 'Anyone' (Bất kỳ ai).",
          latency: elapsed,
        };
      }
      try {
        const json = JSON.parse(text);
        if (json && json.ok === false) {
          return { ok: false as const, error: json.error || json.message || "Apps Script từ chối kết nối", latency: elapsed };
        }
        return {
          ok: true as const,
          message: json.message || "Kết nối Google Apps Script thành công",
          latency: elapsed,
          details: json,
        };
      } catch {
        return { ok: true as const, message: "Apps Script phản hồi tốt (HTTP 200)", latency: elapsed };
      }
    } catch (err: any) {
      return { ok: false as const, error: `Không thể kết nối Webhook Apps Script: ${err.message}` };
    }
  });

// Helper:Resolve target GAS Webhook URL and execute JSON POST
async function postToCentralWebhook(
  webhookOverride: string | undefined,
  payload: Record<string, unknown>,
): Promise<
  | { ok: true; json: Record<string, any> | null; latency: number }
  | { ok: false; error: string; latency?: number }
> {
  let targetWebhook = (webhookOverride ?? "").trim();
  if (!targetWebhook) {
    const { getCentralWebhookUrl } = await import("./config.server");
    targetWebhook = await getCentralWebhookUrl();
  }
  if (!targetWebhook) {
    return {
      ok: false,
      error: "Chưa cấu hình Webhook Google Sheets. Vui lòng kiểm tra lại cấu hình hệ thống.",
    };
  }

  const t0 = performance.now();
  try {
    const res = await fetch(targetWebhook, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      redirect: "follow",
    });
    const latency = Math.round(performance.now() - t0);
    if (!res.ok) {
      return { ok: false, error: `Google Apps Script trả về HTTP ${res.status}`, latency };
    }
    const text = await res.text();
    if (text.includes("<!DOCTYPE") || text.includes("<html") || text.includes("accounts.google.com")) {
      return {
        ok: false,
        error: "Google Apps Script bị chặn quyền (Cần chọn 'Who has access: Anyone' khi Deploy Web App)",
        latency,
      };
    }
    try {
      const json = JSON.parse(text) as Record<string, any>;
      if (json && json["ok"] === false) {
        return {
          ok: false,
          error: String(json["error"] || json["message"] || "Google Apps Script từ chối yêu cầu"),
          latency,
        };
      }
      return { ok: true, json, latency };
    } catch {
      return { ok: true, json: null, latency };
    }
  } catch (err: any) {
    return { ok: false, error: `Không thể kết nối Webhook Apps Script: ${err?.message || String(err)}` };
  }
}

// Ghi ngược tiến độ lô hàng. Tự động cập nhật Server Live Store trong 1ms và gửi Webhook sang Google Sheets
export const updateLotProgress = createServerFn({ method: "POST" })
  .validator((data: {
    ID_Key: string;
    cty_QT?: string;
    webhook?: string;
    updates?: Record<string, any>;
  }) => data)
  .handler(async ({ data }) => {
    const { readSession } = await import("./session.server");
    const s = await readSession();
    if (!s) return { ok: false as const, error: "Phiên đăng nhập đã hết hạn" };
    const role = s.role;

    if (!data.ID_Key) return { ok: false as const, error: "Thiếu ID_Key" };

    // 1. Cập nhật NGAY LẬP TỨC vào bộ nhớ Server Live Store
    const { patchServerDataset, setServerDatasetVersion } = await import("./server-dataset");
    const patchResult = patchServerDataset(data.ID_Key, data.updates || {}, role);

    // 2. Gửi Webhook lưu trữ dài hạn về Google Sheets
    const postRes = await postToCentralWebhook(data.webhook, {
      action: "updateLot",
      ID_Key: data.ID_Key,
      cty_QT: data.cty_QT,
      updates: data.updates || {},
      user: role,
      timestamp: new Date().toISOString(),
    });

    if (!postRes.ok) {
      return { ok: false as const, error: postRes.error, version: patchResult.version };
    }

    const json = postRes.json;
    if (json && typeof json["version"] === "number") {
      setServerDatasetVersion(json["version"], {
        id: data.ID_Key,
        patch: data.updates || {},
        version: json["version"],
        timestamp: new Date().toISOString(),
        user: role,
      });
      return { ok: true as const, version: json["version"], message: json["message"] as string | undefined };
    }

    return { ok: true as const, version: patchResult.version };
  });

// Cập nhật hàng loạt tối đa 100 lô trong 1 request duy nhất tới GAS batchUpdateLots
export const batchUpdateLotsProgress = createServerFn({ method: "POST" })
  .validator((data: {
    items: Array<{ ID_Key: string; cty_QT?: string; updates: Record<string, any> }>;
    webhook?: string;
  }) => data)
  .handler(async ({ data }) => {
    const { readSession } = await import("./session.server");
    const s = await readSession();
    if (!s) return { ok: false as const, error: "Phiên đăng nhập đã hết hạn" };
    const role = s.role;

    const cleanItems = (data.items || []).filter((it) => it && it.ID_Key && it.updates && Object.keys(it.updates).length > 0);
    if (cleanItems.length === 0) {
      return { ok: false as const, error: "Danh sách cập nhật rỗng" };
    }

    const { patchServerDatasetBatch, setServerDatasetVersion } = await import("./server-dataset");
    const batchEntries = cleanItems.map((it) => ({ idKey: it.ID_Key, patch: it.updates }));
    const patchRes = patchServerDatasetBatch(batchEntries, role);

    const ts = new Date().toISOString();
    const postRes = await postToCentralWebhook(data.webhook, {
      action: "batchUpdateLots",
      items: cleanItems,
      user: role,
      timestamp: ts,
    });

    if (!postRes.ok) {
      return { ok: false as const, error: postRes.error, version: patchRes.version };
    }

    const json = postRes.json;
    const remoteVer = json && typeof json["version"] === "number" ? (json["version"] as number) : patchRes.version;
    if (json && typeof json["version"] === "number") {
      for (const it of cleanItems) {
        setServerDatasetVersion(remoteVer, {
          id: it.ID_Key,
          patch: it.updates,
          version: remoteVer,
          timestamp: ts,
          user: role,
        });
      }
    }

    return {
      ok: true as const,
      version: remoteVer,
      updated: (json?.["updated"] as number | undefined) ?? cleanItems.length,
      elapsedMs: (json?.["elapsedMs"] as number | undefined) ?? postRes.latency,
    };
  });

// Tải tệp đính kèm mới lên Google Drive thông qua Code.gs DriveApp và trả về URL Drive ngắn
export const uploadAttachmentToDrive = createServerFn({ method: "POST" })
  .validator((data: {
    fileName: string;
    mimeType: string;
    base64Data: string;
    idKey?: string;
    webhook?: string;
  }) => data)
  .handler(async ({ data }) => {
    const { readSession } = await import("./session.server");
    const s = await readSession();
    if (!s) return { ok: false as const, error: "Phiên đăng nhập đã hết hạn" };

    if (!data.base64Data || data.base64Data.length > 4_300_000) {
      return {
        ok: false as const,
        error: "Tệp vượt quá giới hạn 3 MB cho phép tải qua Server Function.",
      };
    }

    const postRes = await postToCentralWebhook(data.webhook, {
      action: "uploadAttachment",
      fileName: data.fileName,
      mimeType: data.mimeType || "application/octet-stream",
      base64Data: data.base64Data,
      idKey: data.idKey || "",
      user: s.role,
      timestamp: new Date().toISOString(),
    });

    if (!postRes.ok) {
      return { ok: false as const, error: postRes.error };
    }

    const json = postRes.json;
    if (!json || !json["url"]) {
      return { ok: false as const, error: "Apps Script chưa hỗ trợ action uploadAttachment hoặc không trả về URL Drive." };
    }

    return {
      ok: true as const,
      url: String(json["url"]),
      fileId: String(json["fileId"] || ""),
      name: String(json["name"] || data.fileName),
    };
  });

// Kiểm tra phiên bản dữ liệu máy chủ (tải lượng cực nhẹ ~20 bytes)
export const checkDatasetVersion = createServerFn({ method: "GET" }).handler(async () => {
  const { getServerDatasetVersionAsync } = await import("./server-dataset");
  return getServerDatasetVersionAsync();
});

// Lấy danh sách các thay đổi delta kể từ một phiên bản cụ thể
export const fetchDatasetDeltas = createServerFn({ method: "POST" })
  .validator((data: { sinceVersion: number }) => data)
  .handler(async ({ data }) => {
    const { getDeltasSinceAsync, getServerDatasetVersionAsync } = await import("./server-dataset");
    const info = await getServerDatasetVersionAsync();
    const result = await getDeltasSinceAsync(Number(data.sinceVersion) || 0);
    return { ...info, ...result };
  });
