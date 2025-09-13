// =============================
// 1) KONFIGURASI SUMBER DATA
// =============================
// Pilihan:
//   - 'mock'        → guna data contoh di bawah
//   - 'appsScript'  → tarik JSON dari Web App Google Apps Script
//   - 'csv'         → tarik CSV dari Google Sheets (Publish to web)

const CONFIG = {
  DATA_SOURCE: "mock", // tukar kepada 'appsScript' atau 'csv' bila sedia
  APPS_SCRIPT_URL:
    "https://script.google.com/macros/s/PASTE_YOUR_DEPLOYMENT_ID/exec",
  CSV_SOURCES: {
    inventori:
      "https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/gviz/tq?tqx=out:csv&sheet=Inventori",
    pengguna:
      "https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/gviz/tq?tqx=out:csv&sheet=Pengguna",
    transaksi:
      "https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/gviz/tq?tqx=out:csv&sheet=Transaksi",
  },
  PAGE_SIZE: 7,
};

// =============================
// 1.1 Skema paparan: lajur utama vs butiran (expand)
// =============================
// Tetapkan lajur utama (ringkas) untuk setiap jadual. Lajur lain akan dipaparkan dalam butiran (arrow down).
const TABLE_SCHEMAS = {
  inventori: { primary: ["item", "stok", "status"] },
  pengguna: { primary: ["nama", "jabatan", "status"] },
  transaksi: { primary: ["tarikh", "jenis", "status"] },
};

// Utiliti umum
const el = (sel, root = document) => root.querySelector(sel);
const cel = (tag, cls) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  return n;
};
const fmtRM = (n) =>
  new Intl.NumberFormat("ms-MY", { style: "currency", currency: "MYR" }).format(
    n
  );
const debounce = (fn, delay = 250) => {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), delay);
  };
};

// Global state untuk setiap jadual
const state = {};

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("sourceName").textContent = CONFIG.DATA_SOURCE;
  bootstrap();
  // Debounce input carian global untuk kurangkan kekerapan re-render semasa menaip laju
  const onSearch = debounce((e) => applyGlobalFilter(e.target.value), 250);
  document.getElementById("globalSearch").addEventListener("input", onSearch);
  document.getElementById("reloadBtn").addEventListener("click", bootstrap);
});

// =============================
// 2) DATA MOCK (untuk mula cepat)
// =============================
const MOCK = {
  tables: {
    inventori: [
      {
        id: "I-1001",
        item: "Telefon IP 7800",
        kategori: "IP Phone",
        stok: 200,
        status: "Aktif",
        lokasi: "Stor A",
        nota: "Batch baru",
      },
      {
        id: "I-1002",
        item: "Switch C9300-24P",
        kategori: "Switch",
        stok: 12,
        status: "Aktif",
        lokasi: "Rak R1",
        nota: "PoE+",
      },
      {
        id: "I-1003",
        item: "UPS 3kVA",
        kategori: "UPS",
        stok: 5,
        status: "Reorder",
        lokasi: "Stor B",
        nota: "Tempah semula",
      },
      {
        id: "I-1004",
        item: "Patch Cord Cat6A",
        kategori: "Aksesori",
        stok: 600,
        status: "Aktif",
        lokasi: "Stor C",
        nota: "",
      },
      {
        id: "I-1005",
        item: "AP WiFi 6",
        kategori: "AP",
        stok: 40,
        status: "Aktif",
        lokasi: "Stor A",
        nota: "WiFi 6",
      },
      {
        id: "I-1006",
        item: "SBC Session Border",
        kategori: "Telefoni",
        stok: 2,
        status: "Kritikal",
        lokasi: "DC",
        nota: "Perlu RMA",
      },
      {
        id: "I-1007",
        item: "Rak 42U",
        kategori: "Rangkaian",
        stok: 3,
        status: "Aktif",
        lokasi: "Gudang",
        nota: "",
      },
      {
        id: "I-1001",
        item: "Telefon IP 7800",
        kategori: "IP Phone",
        stok: 200,
        status: "Aktif",
        lokasi: "Stor A",
        nota: "Batch baru",
      },
    ],
    pengguna: [
      {
        id: "U-001",
        nama: "Aida",
        jabatan: "JKR",
        peranan: "Admin",
        status: "Aktif",
        emel: "aida@contoh.my",
      },
      {
        id: "U-002",
        nama: "Hafiz",
        jabatan: "JANM",
        peranan: "Operator",
        status: "Tangguh",
        emel: "hafiz@contoh.my",
      },
      {
        id: "U-003",
        nama: "Suri",
        jabatan: "MOF",
        peranan: "Viewer",
        status: "Aktif",
        emel: "suri@contoh.my",
      },
      {
        id: "U-004",
        nama: "Kamal",
        jabatan: "KKM",
        peranan: "Admin",
        status: "Aktif",
        emel: "kamal@contoh.my",
      },
      {
        id: "U-005",
        nama: "Nina",
        jabatan: "JKM",
        peranan: "Viewer",
        status: "Nyahaktif",
        emel: "nina@contoh.my",
      },
    ],
    transaksi: [
      {
        no: "T-2025-001",
        tarikh: "2025-09-01",
        jenis: "PO",
        amaun: 120000,
        status: "Selesai",
        vendor: "ABC Sdn Bhd",
        catatan: "Urgent",
      },
      {
        no: "T-2025-002",
        tarikh: "2025-09-03",
        jenis: "Invoice",
        amaun: 4500,
        status: "Tunggu",
        vendor: "XYZ Ent",
        catatan: "",
      },
      {
        no: "T-2025-003",
        tarikh: "2025-09-10",
        jenis: "PO",
        amaun: 87000,
        status: "Proses",
        vendor: "NetPro",
        catatan: "Phase 2",
      },
      {
        no: "T-2025-004",
        tarikh: "2025-09-12",
        jenis: "Credit Note",
        amaun: -1200,
        status: "Selesai",
        vendor: "ABC Sdn Bhd",
        catatan: "Discount",
      },
    ],
  },
};

// =============================
// 3) RENDER TABLE (dengan expandable details)
// =============================
function renderTable(cardEl, rows, page = 1, pageSize = CONFIG.PAGE_SIZE) {
  const key = cardEl.dataset.key;
  const schema = TABLE_SCHEMAS[key] || { primary: Object.keys(rows[0] || {}) };
  const primaryKeys = schema.primary;

  // HEADER (hanya bina sekali bagi setiap jadual)
  const theadRow = el(".thead-row", cardEl);
  const tbody = el(".tbody", cardEl);
  if (!theadRow.dataset.built) {
    theadRow.innerHTML = "";

    // Kolum 0: arrow disclosure (tiada tajuk)
    const th0 = document.createElement("th");
    th0.style.width = "36px";
    theadRow.appendChild(th0);

    // Kolum utama (boleh sort)
    primaryKeys.forEach((k) => {
      const th = document.createElement("th");
      th.textContent = k.toUpperCase();
      th.style.cursor = "pointer";
      th.title = "Klik untuk susun ikut " + k;
      th.addEventListener("click", () => {
        const s = state[key];
        if (s.sort?.key === k) {
          s.sort.dir = s.sort.dir === "asc" ? "desc" : "asc";
        } else {
          s.sort = { key: k, dir: "asc" };
        }
        const cmp = (a, b) =>
          ("" + a[k]).localeCompare("" + b[k], undefined, { numeric: true });
        s.filtered = [...s.filtered].sort((a, b) =>
          s.sort.dir === "asc" ? cmp(a, b) : cmp(b, a)
        );
        s.page = 1;
        renderTable(cardEl, s.filtered, 1, pageSize);
      });
      theadRow.appendChild(th);
    });
    theadRow.dataset.built = "1";
  }

  // BADGE kiraan & halaman
  el(".rowsCount", cardEl).textContent = rows.length;
  el(".pageinfo", cardEl).textContent = `Halaman ${page} / ${Math.max(
    1,
    Math.ceil(rows.length / pageSize)
  )}`;

  // BADAN
  const start = (page - 1) * pageSize;
  const paged = rows.slice(start, start + pageSize);
  tbody.innerHTML = "";

  for (const r of paged) {
    // Baris utama
    const tr = document.createElement("tr");

    // Sel 0: butang disclosure
    const tdDisc = document.createElement("td");
    const btn = document.createElement("button");
    btn.textContent = "▸";
    btn.setAttribute("aria-label", "Toggle details");
    btn.style.border = "none";
    btn.style.background = "transparent";
    btn.style.cursor = "pointer";
    btn.style.fontSize = "16px";
    btn.style.lineHeight = "1";
    btn.style.color = "#e7eefc";
    tdDisc.appendChild(btn);
    tr.appendChild(tdDisc);

    // Sel utama
    primaryKeys.forEach((k) => {
      const td = document.createElement("td");
      let v = r[k];
      if (typeof v === "number" && /^amaun$/i.test(k))
        v = fmtRM(v).replace("RM", "RM ");
      td.textContent = v;
      tr.appendChild(td);
    });

    // Baris butiran (disembunyikan dahulu)
    const trDetails = document.createElement("tr");
    trDetails.style.display = "none";
    const tdDetails = document.createElement("td");
    tdDetails.colSpan = primaryKeys.length + 1; // +1 untuk kolum arrow
    tdDetails.style.background = "#0e1627";
    tdDetails.style.padding = "10px";

    // Kumpulkan field bukan primary
    const detailKeys = Object.keys(r).filter((k) => !primaryKeys.includes(k));
    if (detailKeys.length === 0) {
      tdDetails.textContent = "Tiada butiran tambahan.";
    } else {
      const wrap = document.createElement("div");
      wrap.style.display = "grid";
      wrap.style.gridTemplateColumns = "repeat(auto-fit,minmax(120px,1fr))";
      wrap.style.gap = "20px";
      wrap.style.paddingInline = "30px";
      for (const k of detailKeys) {
        const item = document.createElement("div");
        const label = document.createElement("div");
        label.textContent = k.toUpperCase();
        label.style.color = "#8aa0c6";
        label.style.fontSize = "12px";
        const val = document.createElement("div");
        const v = r[k];
        val.textContent =
          typeof v === "number" && /^amaun$/i.test(k)
            ? fmtRM(v).replace("RM", "RM ")
            : v;
        item.append(label, val);
        wrap.appendChild(item);
      }
      tdDetails.appendChild(wrap);
    }
    trDetails.appendChild(tdDetails);

    // Toggle handler
    btn.addEventListener("click", () => {
      const open = trDetails.style.display !== "none";
      trDetails.style.display = open ? "none" : "";
      btn.textContent = open ? "▸" : "▾";
    });

    tbody.appendChild(tr);
    tbody.appendChild(trDetails);
  }

  // pager
  el(".prev", cardEl).onclick = () => {
    const s = state[key];
    if (s.page > 1) {
      s.page--;
      renderTable(cardEl, s.filtered, s.page, pageSize);
    }
  };
  el(".next", cardEl).onclick = () => {
    const s = state[key];
    const max = Math.max(1, Math.ceil(s.filtered.length / pageSize));
    if (s.page < max) {
      s.page++;
      renderTable(cardEl, s.filtered, s.page, pageSize);
    }
  };
}

// Bina satu kad jadual
function buildCard(key, title, data) {
  const tpl = el("#tableCardTpl");
  const card = tpl.content.cloneNode(true);
  const section = card.querySelector("section.card");
  section.dataset.key = key;
  el(".title", card).textContent = title;
  state[key] = { raw: [...data], filtered: [...data], page: 1, sort: null };
  renderTable(section, state[key].filtered, 1);
  return section;
}

// Carian global merentas semua jadual (dipanggil oleh handler yang sudah di-debounce)
function applyGlobalFilter(q) {
  const qn = q.trim().toLowerCase();
  Object.keys(state).forEach((k) => {
    const s = state[k];
    if (!qn) {
      s.filtered = [...s.raw];
      s.page = 1;
      return;
    }
    s.filtered = s.raw.filter((row) =>
      Object.values(row).some((v) => ("" + v).toLowerCase().includes(qn))
    );
    s.page = 1;
  });
  // re-render semua
  document.querySelectorAll("section.card").forEach((sec) => {
    const k = sec.dataset.key;
    renderTable(sec, state[k].filtered, state[k].page);
  });
}

// =============================
// 4) PENGAMBILAN DATA
// =============================
async function fetchFromAppsScript() {
  // Pastikan Web App dibuka untuk "Anyone" dan gunakan GET tanpa header custom (elak preflight CORS)
  const url = CONFIG.APPS_SCRIPT_URL;
  const res = await fetch(url, { method: "GET", cache: "no-store" });
  if (!res.ok) throw new Error("Gagal fetch Apps Script: " + res.status);
  return await res.json(); // format: { tables: {inventori:[...], pengguna:[...], transaksi:[...] } }
}

async function fetchCSV(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Gagal fetch CSV");
  const text = await res.text();
  const [headerLine, ...lines] = text.trim().split(/\r?\n/);
  const headers = headerLine.split(",").map((s) => s.trim());
  const rows = lines.map((line) => {
    const cols = line.split(",");
    const obj = {};
    headers.forEach((h, i) => (obj[h] = cols[i]));
    return obj;
  });
  return rows;
}

async function loadData() {
  document.getElementById("sourceName").textContent = CONFIG.DATA_SOURCE;
  if (CONFIG.DATA_SOURCE === "mock") return MOCK;
  if (CONFIG.DATA_SOURCE === "appsScript") {
    return await fetchFromAppsScript();
  }
  if (CONFIG.DATA_SOURCE === "csv") {
    const inv = await fetchCSV(CONFIG.CSV_SOURCES.inventori);
    const usr = await fetchCSV(CONFIG.CSV_SOURCES.pengguna);
    const txn = await fetchCSV(CONFIG.CSV_SOURCES.transaksi);
    return { tables: { inventori: inv, pengguna: usr, transaksi: txn } };
  }
  throw new Error("DATA_SOURCE tidak dikenali");
}

// 5) BOOTSTRAP
async function bootstrap() {
  try {
    const data = await loadData();
    const grid = el("#cards");
    grid.innerHTML = "";
    grid.append(
      buildCard("inventori", "Inventori", data.tables.inventori || []),
      buildCard("pengguna", "Pengguna", data.tables.pengguna || []),
      buildCard("transaksi", "Transaksi", data.tables.transaksi || [])
    );
  } catch (err) {
    alert("Ralat: " + err.message);
    console.error(err);
  }
}
