import { describe, it, expect } from "vitest";
import { enrichItemIndices, type QTItem } from "@/lib/dynamo-data";
import { parseAttachments } from "@/components/tracking/attachment-field";
import { getDeltasSince, getServerDatasetVersion, patchServerDatasetBatch } from "@/lib/server-dataset";

function makeItem(overrides: Partial<QTItem> = {}): QTItem {
  return {
    id_nhiet_qt: "QT-001",
    ID_Key: "QT-001",
    ma_hang: "PIN-1234",
    so_dat_hang: "PO-2026-01",
    So_DatHang: "PO-2026-01",
    ngay_tao: "2026-11-20 08:30:00",
    phong_sx: "PIN",
    so_luong: 100,
    vat_lieu: "SKD61",
    do_cung: "50-52 HRC",
    kich_thuoc_sp: "10x20",
    Kich_Thuoc_SP: "10x20",
    kg_lot: 12.5,
    kg_Lot: 12.5,
    don_vi_tinh: "Kg",
    don_gia: 100000,
    thanh_tien: 1250000,
    ngay_gui_qt: "2026-11-21",
    ngay_gui_QT: "2026-11-21",
    cty_qt: "YAMAICHI",
    cty_QT: "YAMAICHI",
    TrangThai: "Đang tại Vendor",
    han_tra: "2026-11-28",
    ...overrides,
  };
}

describe("fast-ingest read & index helpers", () => {
  it("enrichItemIndices precomputes timestamps and lowercase search index", () => {
    const enriched = enrichItemIndices(makeItem());
    expect(enriched._createdAtMs).toBeGreaterThan(0);
    expect(enriched._sentAtMs).toBeGreaterThan(0);
    expect(enriched._dueAtMs).toBeGreaterThan(0);
    expect(enriched._searchIndex).toContain("pin-1234");
    expect(enriched._searchIndex).toContain("skd61");
    expect(enriched._searchIndex).toContain("yamaichi");
  });

  it("patchServerDatasetBatch updates multiple lots and emits changelog deltas", () => {
    const beforeVersion = getServerDatasetVersion().version;
    const res = patchServerDatasetBatch(
      [
        { idKey: "BATCH-A-1", patch: { ncc_ket_qua_qc: "PASS" } },
        { idKey: "BATCH-A-3", patch: { ncc_ket_qua_hrc: "52 HRC" } },
      ],
      "admin",
    );
    expect(res.ok).toBe(true);
    expect(res.patched).toBe(2);
    expect(res.version).toBe(beforeVersion + 1);

    const deltas = getDeltasSince(beforeVersion);
    expect(deltas.resetRequired).toBe(false);
    expect(deltas.deltas.some((d) => d.id === "BATCH-A-1" && d.patch.ncc_ket_qua_qc === "PASS")).toBe(true);
    expect(deltas.deltas.some((d) => d.id === "BATCH-A-3" && d.patch.ncc_ket_qua_hrc === "52 HRC")).toBe(true);
  });

  it("parseAttachments stays backward-compatible with legacy Base64 data URIs and Drive URLs", () => {
    const driveItems = parseAttachments("https://drive.google.com/file/d/abc123/view");
    expect(driveItems).toHaveLength(1);
    expect(driveItems[0]!.source).toBe("gdrive");

    const legacyJson = JSON.stringify([
      {
        id: "old-1",
        name: "legacy.png",
        url: "data:image/png;base64,iVBORw0KGgo=",
        type: "image",
      },
    ]);
    const legacyItems = parseAttachments(legacyJson);
    expect(legacyItems).toHaveLength(1);
    expect(legacyItems[0]!.url.startsWith("data:image/png;base64,")).toBe(true);
  });
});
