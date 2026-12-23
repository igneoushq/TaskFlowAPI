# Design System & Visual Guidelines (`design.md`)
# TaskFlow — Editorial Warmth Design System (Terinspirasi dari `anthropic.com`)

| Atribut | Detail |
| :--- | :--- |
| **Sistem Desain** | TaskFlow Editorial Design System |
| **Referensi Visual** | `https://www.anthropic.com/` (Warm Paper, Ink, & Terracotta Editorial Craft) |
| **Versi Dokumen** | `1.0.0` |
| **Tanggal** | 23 Desember 2026 |
| **Aset Font Lokal** | `docs/fonts/` (6 file Variable `.woff2`: Serif, Sans, Mono — Roman & Italic) |
| **Integrasi Proyek** | TanStack Start + Rsbuild + `pnpm` (lihat `PRD.md`: Developer Portal, `/api/docs`, & Web UI) |

---

## 1. Filosofi Visual & Prinsip Desain

Sistem desain ini mengadopsi estetika editorial hangat ala **Anthropic (`anthropic.com`)** yang secara sadar menjauh dari tampilan teknologi yang dingin, agresif, atau penuh efek neon. Antarmuka dirancang menyerupai **kertas cetak berkualitas tinggi dan tinta arang**—tenang, intelektual, jernih, dan sangat nyaman dibaca dalam waktu lama.

### Lima Prinsip Utama
1. **Paper & Ink, Bukan Layar Steril**: Hindari putih murni (`#FFFFFF`) dan hitam pekat (`#000000`) sebagai permukaan utama. Gunakan kanvas gading hangat (**Warm Ivory `#FAF9F5`**) dan tinta arang bernuansa zaitun (**Slate Dark `#141413`**).
2. **Hierarki Tipografi Editorial**: Padukan **Anthropic Serif** untuk judul berdampak tinggi dan narasi panjang, **Anthropic Sans** untuk kontrol UI dan navigasi yang presisi, serta **Anthropic Mono** untuk endpoint REST API, JSON payload, kode status, dan token teknis.
3. **Aksen Terukur (90/10 Rule)**: Biarkan kontras monokrom hangat (`#141413` di atas `#FAF9F5` dan `#F0EEE6`) memegang ~90% komposisi. Gunakan **Terracotta / Clay (`#D97757` / `#B85635`)** secara disiplin untuk focal point, highlight, status aktif, atau ilustrasi editorial.
4. **Kedalaman Tanpa Bayangan Berat**: Gunakan pembedaan warna permukaan bertingkat (`#FAF9F5` -> `#F0EEE6` -> `#E3DACC`) dan garis batas hairline `1px` hangat (`#E8E6DC` / `#DEDBD0`), bukan *drop shadow* besar atau efek *glassmorphism* berlebihan.
5. **Ruang Bernapas & Ritme Majalah**: Prioritaskan *whitespace* yang lapang, lebar bacaan optimal (`65ch`–`72ch`), dan jarak vertikal antarseksi yang jelas agar dokumentasi API maupun antarmuka tugas terasa tertata dan tidak melelahkan.

---

## 2. Sistem Tipografi & Aset Font Lokal (`docs/fonts/`)

Seluruh font telah disiapkan dalam format **Variable Web Font (`.woff2`)** di direktori `docs/fonts/`. Setiap file telah diverifikasi isi tabel `fvar`-nya sehingga deklarasi CSS **wajib** mengikuti rentang axis berikut secara persis agar tidak terjadi *faux bold* atau distorsi optik.

### 2.1 Inventaris File Font Terverifikasi (`docs/fonts/`)

| Keluarga Font | Style | Nama File Persis di `docs/fonts/` | Ukuran | Variable Axes (`fvar`) | Default Axis |
| :--- | :--- | :--- | :---: | :--- | :--- |
| **Anthropic Serif** | `normal` | `AnthropicSerif_Roman_Web-s.p.0twp0vwi-lncj.woff2` | 175 KB | `wght`: `300..800`, `opsz`: `16..48` | `wght: 300`, `opsz: 16` |
| **Anthropic Serif** | `italic` | `AnthropicSerif_Italic_Web-s.p.1fjksu1uimpf3.woff2` | 167 KB | `wght`: `300..800`, `opsz`: `16..48` | `wght: 300`, `opsz: 16` |
| **Anthropic Sans** | `normal` | `AnthropicSans_Roman_Web-s.p.1e3n6bt4oqimz.woff2` | 118 KB | `wght`: `300..800`, `opsz`: `16..48` | `wght: 400`, `opsz: 16` |
| **Anthropic Sans** | `italic` | `AnthropicSans_Italic_Web-s.p.212cqpul8-axk.woff2` | 130 KB | `wght`: `300..800`, `opsz`: `16..48` | `wght: 400`, `opsz: 16` |
| **Anthropic Mono** | `normal` | `AnthropicMono_Roman_Web-s.p.16xhthj2n-pap.woff2` | 66 KB | `wght`: `300..800` | `wght: 400` |
| **Anthropic Mono** | `italic` | `AnthropicMono_Italic_Web-s.p.0x1wr-4z1xgw3.woff2` | 70 KB | `wght`: `300..800` | `wght: 400` |

> **Catatan Teknis Penting (Anti-Mistake):**
> 1. **Rentang `font-weight` adalah `300 800`** (bukan `100 900`). Jangan menggunakan weight `< 300` atau `900` karena berada di luar rentang axis font.
> 2. **Default `Anthropic Serif` adalah `wght: 300` (Light)**. Selalu deklarasikan `font-weight: 400` (atau `500`) secara eksplisit pada heading dan paragraf serif agar ketebalan konsisten, kecuali memang menginginkan efek display ringan (`300`).
> 3. **Aktifkan `font-optical-sizing: auto;`** pada Serif dan Sans karena keduanya memiliki axis `opsz` (`16..48`) yang otomatis menajamkan detail kontras huruf pada ukuran besar (`>= 32px`) dan menjaga keterbacaan pada ukuran kecil (`16px`).

### 2.2 Integrasi Font di Proyek Rsbuild + TanStack Start

Saat implementasi aplikasi di proyek Rsbuild (`PRD.md`), salin ke-6 file dari `docs/fonts/` ke `public/fonts/` agar disajikan pada path publik `/fonts/...` dengan caching permanen (`Cache-Control: public, max-age=31536000, immutable`), lalu preload 3 varian Roman utama pada `<head>` di `src/routes/__root.tsx`:

```html
<link
  rel="preload"
  href="/fonts/AnthropicSerif_Roman_Web-s.p.0twp0vwi-lncj.woff2"
  as="font"
  type="font/woff2"
  crossorigin="anonymous"
/>
<link
  rel="preload"
  href="/fonts/AnthropicSans_Roman_Web-s.p.1e3n6bt4oqimz.woff2"
  as="font"
  type="font/woff2"
  crossorigin="anonymous"
/>
<link
  rel="preload"
  href="/fonts/AnthropicMono_Roman_Web-s.p.16xhthj2n-pap.woff2"
  as="font"
  type="font/woff2"
  crossorigin="anonymous"
/>
```

### 2.3 Deklarasi `@font-face` Resmi (`src/styles/fonts.css`)

```css
/* === Anthropic Serif (Variable: wght 300..800, opsz 16..48) === */
@font-face {
  font-family: "Anthropic Serif";
  src: url("/fonts/AnthropicSerif_Roman_Web-s.p.0twp0vwi-lncj.woff2") format("woff2");
  font-weight: 300 800;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: "Anthropic Serif";
  src: url("/fonts/AnthropicSerif_Italic_Web-s.p.1fjksu1uimpf3.woff2") format("woff2");
  font-weight: 300 800;
  font-style: italic;
  font-display: swap;
}

/* === Anthropic Sans (Variable: wght 300..800, opsz 16..48) === */
@font-face {
  font-family: "Anthropic Sans";
  src: url("/fonts/AnthropicSans_Roman_Web-s.p.1e3n6bt4oqimz.woff2") format("woff2");
  font-weight: 300 800;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: "Anthropic Sans";
  src: url("/fonts/AnthropicSans_Italic_Web-s.p.212cqpul8-axk.woff2") format("woff2");
  font-weight: 300 800;
  font-style: italic;
  font-display: swap;
}

/* === Anthropic Mono (Variable: wght 300..800) === */
@font-face {
  font-family: "Anthropic Mono";
  src: url("/fonts/AnthropicMono_Roman_Web-s.p.16xhthj2n-pap.woff2") format("woff2");
  font-weight: 300 800;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: "Anthropic Mono";
  src: url("/fonts/AnthropicMono_Italic_Web-s.p.0x1wr-4z1xgw3.woff2") format("woff2");
  font-weight: 300 800;
  font-style: italic;
  font-display: swap;
}
```

### 2.4 Peran Font & Skala Tipografi

| Token / Peran | Font Family | Ukuran (`clamp` / `rem`) | Line Height | Letter Spacing | Weight | Penggunaan |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| `display-xl` | `Anthropic Serif` | `clamp(2.75rem, 5vw, 4.25rem)` (44–68px) | `1.08` | `-0.025em` | `400` | Hero headline halaman utama |
| `display-lg` | `Anthropic Serif` | `clamp(2.125rem, 3.5vw, 3.25rem)` (34–52px) | `1.12` | `-0.02em` | `400` | Judul halaman & seksi besar |
| `heading-1` | `Anthropic Serif` | `clamp(1.75rem, 2.5vw, 2.25rem)` (28–36px) | `1.20` | `-0.015em` | `500` | Judul bagian utama / judul dokumen API |
| `heading-2` | `Anthropic Sans` | `1.5rem` (24px) | `1.28` | `-0.015em` | `500` | Sub-judul seksi, judul grup endpoint |
| `heading-3` | `Anthropic Sans` | `1.125rem` (18px) | `1.35` | `-0.01em` | `500` | Judul kartu, judul modal, nama proyek |
| `body-editorial` | `Anthropic Serif` | `1.125rem` (18px) | `1.65` | `0` | `400` | Paragraf pengantar editorial & narasi |
| `body-ui` | `Anthropic Sans` | `0.9375rem` (15px) | `1.55` | `0` | `400` | Teks UI default, deskripsi, tabel |
| `body-sm` | `Anthropic Sans` | `0.875rem` (14px) | `1.50` | `0` | `400` | Metadata, helper text, navigasi sekunder |
| `caption` | `Anthropic Sans` | `0.75rem` (12px) | `1.40` | `0.01em` | `500` | Label form, timestamp, status chip |
| `overline` | `Anthropic Sans` | `0.75rem` (12px) | `1.20` | `0.08em` | `600` | Kategori seksi (`UPPERCASE`), tag modul |
| `code-block` | `Anthropic Mono` | `0.875rem` (14px) | `1.65` | `0` | `400` | JSON payload, cURL, snippet konfigurasi |
| `code-inline` | `Anthropic Mono` | `0.8125rem` (13px) | `1.40` | `0` | `500` | Path `/api/v1/tasks`, HTTP verb, ID |

---

## 3. Sistem Warna & Verifikasi Kontras (WCAG 2.1)

Seluruh warna dibangun di atas netral hangat (bernuansa krem, gading, pasir, dan arang zaitun) serta palet aksen mineral/botani. Setiap pasangan teks-latar di bawah ini telah diverifikasi rasio kontrasnya secara matematis terhadap standar **WCAG 2.1 AA (`>= 4.5:1`)** dan **AAA (`>= 7.0:1`)**.

### 3.1 Palet Dasar (Brand Primitives)

| Kelompok | Token | Hex | Peran Visual |
| :--- | :--- | :---: | :--- |
| **Warm Light Neutrals** | `--color-ivory-light` | `#FAF9F5` | Kanvas utama Light Mode (*warm paper*) |
| | `--color-ivory-medium` | `#F0EEE6` | Permukaan kartu sekunder, sidebar, *code surface* |
| | `--color-ivory-dark` | `#E8E6DC` | Border hairline, divider, hover state lembut |
| | `--color-oat` | `#E3DACC` | Permukaan callout hangat, feature card editorial |
| | `--color-stone` | `#D1CFC5` | Border input aktif, divider medium |
| **Warm Dark Neutrals** | `--color-slate-dark` | `#141413` | Tinta teks utama Light Mode & kanvas utama Dark Mode |
| | `--color-charcoal-elevated` | `#1C1C1A` | Permukaan kartu / header di Dark Mode |
| | `--color-charcoal-surface` | `#262624` | Permukaan input / code block di Dark Mode |
| | `--color-charcoal-border` | `#30302E` | Border hairline di Dark Mode |
| | `--color-slate-medium` | `#3D3D3A` | Teks sekunder penekanan tinggi (Light Mode) |
| | `--color-slate-muted` | `#5E5D59` | Teks deskripsi / sub-teks (Light Mode) |
| | `--color-slate-subtle` | `#73726C` | Metadata, placeholder yang tetap lolos AA |
| | `--color-warm-gray` | `#B0AEA5` | Teks sekunder di Dark Mode |
| **Signature Accents** | `--color-clay` | `#D97757` | Aksen Terracotta khas Anthropic (fill, border aktif, teks di Dark Mode) |
| | `--color-clay-hover` | `#C96442` | State hover permukaan Terracotta |
| | `--color-clay-ink` | `#B85635` | Teks link & tombol aksen pada Light Mode (lolos AA) |
| **Editorial Secondary** | `--color-sky` | `#6A9BCC` | Aksen grafis sekunder (informasi / diagram) |
| | `--color-sage` | `#788C5D` | Aksen botani sekunder (status sehat / aktif) |
| | `--color-cactus` | `#505544` | Netral hijau zaitun untuk ilustrasi & badge tenang |

### 3.2 Palet Semantik & Status (Light Mode Inks & Soft Tints)

| Semantik | Teks Ink (Light) | Latar Tint (Light) | Border Tint (Light) | Teks/Aksen (Dark) | Penggunaan |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Success** | `#3D6B4F` | `#EDF3EE` | `#C9DCCD` | `#84B395` | `200 OK`, `201 Created`, task `done`, `GET` |
| **Info** | `#3B6E9C` | `#ECF2F8` | `#C6D8EA` | `#7FB0DF` | Status `in_progress`, `POST`, info callout |
| **Warning** | `#9A5B13` | `#F9F2E7` | `#E8D4B4` | `#E3A857` | `429 Rate Limit`, priority `high`, `PATCH`/`PUT` |
| **Danger** | `#B33A3A` | `#F9ECEC` | `#E8C5C5` | `#E47D7D` | `4xx`/`5xx`, priority `urgent`, `DELETE` |

### 3.3 Matriks Verifikasi Kontras WCAG 2.1

| Pasangan Warna (Foreground di atas Background) | Rasio Kontras | Level WCAG | Aturan Pakai |
| :--- | :---: | :---: | :--- |
| `#141413` di atas `#FAF9F5` (Primary Text / Canvas) | **17.50 : 1** | **AAA** | Teks utama, heading, navigasi |
| `#3D3D3A` di atas `#FAF9F5` (Strong Body) | **10.34 : 1** | **AAA** | Paragraf panjang & body editorial |
| `#5E5D59` di atas `#FAF9F5` (Secondary Text) | **6.26 : 1** | **AA+** | Sub-judul, deskripsi kartu, label |
| `#73726C` di atas `#FAF9F5` (Muted Caption) | **4.58 : 1** | **AA** | Timestamp, metadata, hint teks |
| `#141413` di atas `#F0EEE6` (Text on Secondary Card) | **15.87 : 1** | **AAA** | Konten di dalam kartu `#F0EEE6` |
| `#141413` di atas `#E3DACC` (Text on Oat Surface) | **13.31 : 1** | **AAA** | Konten di dalam banner/kartu Oat |
| `#FAF9F5` di atas `#141413` (Primary Dark CTA / Dark Mode) | **17.50 : 1** | **AAA** | Tombol primary pill & Dark Mode teks utama |
| `#B0AEA5` di atas `#141413` (Dark Mode Secondary Text) | **8.29 : 1** | **AAA** | Sub-teks & deskripsi pada Dark Mode |
| `#D97757` di atas `#141413` (Dark Mode Accent Text) | **5.90 : 1** | **AA** | Link & highlight Terracotta pada Dark Mode |
| `#141413` di atas `#D97757` (Dark Text on Clay Fill) | **5.90 : 1** | **AA** | Badge / banner Terracotta dengan teks gelap |
| `#B85635` di atas `#FAF9F5` (Clay Ink Link on Light) | **4.51 : 1** | **AA** | Link teks aksen pada Light Mode |
| `#FAF9F5` di atas `#B85635` (White Text on Clay CTA) | **4.51 : 1** | **AA** | Tombol aksen Terracotta dengan teks ivory |
| `#D97757` di atas `#FAF9F5` *(Peringatan!)* | **2.96 : 1** | **Gagal AA teks kecil** | **DILARANG** untuk teks kecil di Light Mode; hanya untuk border, ikon non-teks, garis aksen, atau fill permukaan! |

---

## 4. Token Desain Siap Pakai (`src/styles/tokens.css`)

```css
:root {
  /* === Typography === */
  --font-serif: "Anthropic Serif", Georgia, "Times New Roman", serif;
  --font-sans: "Anthropic Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --font-mono: "Anthropic Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;

  /* === Color Primitives === */
  --color-ivory-light: #faf9f5;
  --color-ivory-medium: #f0eee6;
  --color-ivory-dark: #e8e6dc;
  --color-oat: #e3dacc;
  --color-stone: #d1cfc5;

  --color-slate-dark: #141413;
  --color-charcoal-elevated: #1c1c1a;
  --color-charcoal-surface: #262624;
  --color-charcoal-border: #30302e;
  --color-slate-medium: #3d3d3a;
  --color-slate-muted: #5e5d59;
  --color-slate-subtle: #73726c;
  --color-warm-gray: #b0aea5;

  --color-clay: #d97757;
  --color-clay-hover: #c96442;
  --color-clay-ink: #b85635;
  --color-sky: #6a9bcc;
  --color-sage: #788c5d;
  --color-cactus: #505544;

  /* === Semantic Tokens (Light Mode Default) === */
  --bg-canvas: var(--color-ivory-light);
  --bg-surface: var(--color-ivory-medium);
  --bg-surface-elevated: #ffffff;
  --bg-surface-warm: var(--color-oat);
  --bg-code: #f4f2eb;

  --text-primary: var(--color-slate-dark);
  --text-secondary: var(--color-slate-muted);
  --text-tertiary: var(--color-slate-subtle);
  --text-inverse: var(--color-ivory-light);
  --text-accent: var(--color-clay-ink);

  --border-subtle: var(--color-ivory-dark);
  --border-default: var(--color-stone);
  --border-strong: #b0aea5;

  --action-primary-bg: var(--color-slate-dark);
  --action-primary-bg-hover: #2b2b29;
  --action-primary-text: var(--color-ivory-light);

  --action-accent-bg: var(--color-clay-ink);
  --action-accent-bg-hover: #9f4729;
  --action-accent-text: var(--color-ivory-light);

  --focus-ring: 0 0 0 2px var(--bg-canvas), 0 0 0 4px var(--color-clay);

  /* === Status Tokens (Light) === */
  --status-success-fg: #3d6b4f;
  --status-success-bg: #edf3ee;
  --status-success-border: #c9dccd;

  --status-info-fg: #3b6e9c;
  --status-info-bg: #ecf2f8;
  --status-info-border: #c6d8ea;

  --status-warning-fg: #9a5b13;
  --status-warning-bg: #f9f2e7;
  --status-warning-border: #e8d4b4;

  --status-danger-fg: #b33a3a;
  --status-danger-bg: #f9ecec;
  --status-danger-border: #e8c5c5;

  /* === Spacing Scale (4px Base) === */
  --space-1: 0.25rem;   /* 4px */
  --space-2: 0.5rem;    /* 8px */
  --space-3: 0.75rem;   /* 12px */
  --space-4: 1rem;      /* 16px */
  --space-5: 1.25rem;   /* 20px */
  --space-6: 1.5rem;    /* 24px */
  --space-8: 2rem;      /* 32px */
  --space-10: 2.5rem;   /* 40px */
  --space-12: 3rem;     /* 48px */
  --space-16: 4rem;     /* 64px */
  --space-24: 6rem;     /* 96px */
  --space-32: 8rem;     /* 128px */

  /* === Radii === */
  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 16px;
  --radius-xl: 24px;
  --radius-pill: 9999px;

  /* === Subtle Elevation (Hairline-first) === */
  --shadow-hairline: 0 0 0 1px var(--border-subtle);
  --shadow-card: 0 1px 2px rgba(20, 20, 19, 0.04), 0 0 0 1px var(--border-subtle);
  --shadow-popover: 0 8px 24px rgba(20, 20, 19, 0.08), 0 0 0 1px var(--border-subtle);

  /* === Layout Containers === */
  --container-max: 1280px;
  --container-prose: 720px;
  --nav-height: 72px;

  /* === Motion === */
  --ease-editorial: cubic-bezier(0.22, 1, 0.36, 1);
  --duration-fast: 150ms;
  --duration-normal: 240ms;
  --duration-slow: 420ms;
}

[data-theme="dark"] {
  --bg-canvas: var(--color-slate-dark);
  --bg-surface: var(--color-charcoal-elevated);
  --bg-surface-elevated: var(--color-charcoal-surface);
  --bg-surface-warm: #23211e;
  --bg-code: #1b1b19;

  --text-primary: var(--color-ivory-light);
  --text-secondary: var(--color-warm-gray);
  --text-tertiary: #8c8a82;
  --text-inverse: var(--color-slate-dark);
  --text-accent: var(--color-clay);

  --border-subtle: var(--color-charcoal-border);
  --border-default: #3e3e3b;
  --border-strong: #575752;

  --action-primary-bg: var(--color-ivory-light);
  --action-primary-bg-hover: var(--color-ivory-medium);
  --action-primary-text: var(--color-slate-dark);

  --action-accent-bg: var(--color-clay);
  --action-accent-bg-hover: #e2896b;
  --action-accent-text: var(--color-slate-dark);

  --status-success-fg: #84b395;
  --status-success-bg: rgba(120, 140, 93, 0.16);
  --status-success-border: rgba(132, 179, 149, 0.30);

  --status-info-fg: #7fb0df;
  --status-info-bg: rgba(106, 155, 204, 0.16);
  --status-info-border: rgba(127, 176, 223, 0.30);

  --status-warning-fg: #e3a857;
  --status-warning-bg: rgba(227, 168, 87, 0.15);
  --status-warning-border: rgba(227, 168, 87, 0.30);

  --status-danger-fg: #e47d7d;
  --status-danger-bg: rgba(228, 125, 125, 0.15);
  --status-danger-border: rgba(228, 125, 125, 0.30);

  --shadow-card: 0 1px 2px rgba(0, 0, 0, 0.28), 0 0 0 1px var(--border-subtle);
  --shadow-popover: 0 12px 32px rgba(0, 0, 0, 0.45), 0 0 0 1px var(--border-default);
}

/* Base Typography Defaults */
html {
  background-color: var(--bg-canvas);
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-optical-sizing: auto;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}
```

---

## 5. Grid, Tata Letak (Layout), & Ritme Spasi

Mengikuti pola halaman `anthropic.com`, tata letak mengutamakan **keterbacaan editorial** dan **struktur asimetris yang tenang**.

### 5.1 Breakpoints & Grid 12-Kolom
| Breakpoint | Lebar Minimum | Kolom | Gutter | Margin Horizontal |
| :--- | :---: | :---: | :---: | :---: |
| **Mobile (`sm`)** | `< 640px` | 4 | `16px` | `20px` |
| **Tablet (`md`)** | `>= 640px` | 8 | `24px` | `32px` |
| **Desktop (`lg`)** | `>= 1024px` | 12 | `32px` | `48px` |
| **Wide (`xl`)** | `>= 1280px` | 12 (max `1280px` centered) | `32px` | `auto` |

### 5.2 Pola Seksi Khas `anthropic.com`
1. **Sticky Minimal Header (`72px`)**:
   - Latar `rgba(250, 249, 245, 0.90)` dengan `backdrop-filter: blur(12px)` dan garis bawah halus `1px solid var(--border-subtle)`.
   - Kiri: Wordmark `TaskFlow` (`Anthropic Sans` weight `600`, tracking `-0.02em`).
   - Tengah/Kanan: Maksimal 4–5 tautan navigasi ringkas (`Overview`, `API Reference`, `Auth`, `Changelog`) + 1 tombol primary pill (`Open Docs` / `Get API Key`) + toggle Light/Dark.
2. **Editorial Hero Section**:
   - Padding vertikal lapang (`96px`–`128px` desktop, `56px` mobile).
   - Overline kategori kecil (`Anthropic Sans` uppercase `12px`, `letter-spacing: 0.08em`), diikuti judul besar `display-xl` (`Anthropic Serif`, weight `400`, line-height `1.08`), paragraf pengantar `body-editorial` maks `58ch`, dan 2 CTA (`Primary Dark Pill` + `Secondary Hairline Pill`).
3. **Asymmetric Split / Bento Editorial Grid**:
   - Pembagian rasio `5 : 7` atau `4 : 8` dengan garis pemisah horizontal `1px solid var(--border-subtle)` antarseksi.
   - Kartu fitur utama menggunakan latar `--bg-surface` (`#F0EEE6`) atau `--bg-surface-warm` (`#E3DACC`) dengan sudut membulat `24px` (`--radius-xl`) dan padding `32px`–`40px`.
4. **Two-Column Documentation Layout (untuk `/api/docs`)**:
   - Sidebar kiri tetap (`260px`, latar `--bg-surface`, daftar endpoint terkelompok berdasarkan tag OpenAPI).
   - Area konten utama tengah (`max-width: 760px`) untuk narasi & parameter + panel contoh cURL/JSON di kanan pada desktop lebar (`>= 1280px`).

---

## 6. Spesifikasi Komponen UI Inti

### 6.1 Tombol (Buttons)
Semua tombol menggunakan `Anthropic Sans`, `font-weight: 500`, `font-size: 0.9375rem` (`15px`), tinggi standar `44px` (compact `36px`), dan transisi halus `150ms var(--ease-editorial)`.

| Varian | Latar | Teks | Border | Radius | Penggunaan |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **Primary** | `var(--action-primary-bg)` (`#141413`) | `var(--action-primary-text)` (`#FAF9F5`) | `none` | `10px` / `9999px` (hero) | Aksi utama halaman (1 per viewport) |
| **Secondary** | `transparent` | `var(--text-primary)` | `1px solid var(--border-default)` | `10px` / `9999px` | Aksi pendamping, tautan dokumentasi |
| **Warm Surface** | `var(--bg-surface)` (`#F0EEE6`) | `var(--text-primary)` | `1px solid var(--border-subtle)` | `10px` | Filter, toolbar, toggle |
| **Accent (Clay)** | `var(--action-accent-bg)` (`#B85635`) | `var(--action-accent-text)` (`#FAF9F5`) | `none` | `10px` | Aksi konfirmasi penting / *Try It Out* |
| **Ghost** | `transparent` | `var(--text-secondary)` | `none` | `8px` | Aksi tersier, ikon copy, nav item |

- **Focus State (Wajib Aksesibel)**: Seluruh elemen interaktif menggunakan `:focus-visible { outline: none; box-shadow: var(--focus-ring); }`.

### 6.2 Kartu (Editorial & Data Cards)
- **Editorial Feature Card**: Latar `var(--bg-surface)` (`#F0EEE6`) atau `var(--bg-surface-warm)` (`#E3DACC`), radius `24px`, padding `32px`, tanpa drop shadow berat (cukup `1px solid var(--border-subtle)`).
- **Interactive / API Card**: Latar `var(--bg-surface-elevated)` (`#FFFFFF` di Light / `#262624` di Dark), radius `16px`, `box-shadow: var(--shadow-card)`, hover mempertegas border ke `var(--border-strong)` tanpa *bounce* berlebihan.

### 6.3 Badge HTTP Method & Status Task (Khusus TaskFlow REST API)
Menggunakan `Anthropic Mono` (`12px`, `font-weight: 600`, `letter-spacing: 0.04em`), padding `3px 8px`, radius `6px`, dengan warna semantik hangat (bukan neon):

| Kategori | Item | Foreground | Background (Light) | Border (Light) |
| :--- | :--- | :---: | :---: | :---: |
| **HTTP Verbs** | `GET` | `#3D6B4F` | `#EDF3EE` | `#C9DCCD` |
| | `POST` | `#3B6E9C` | `#ECF2F8` | `#C6D8EA` |
| | `PATCH` / `PUT` | `#9A5B13` | `#F9F2E7` | `#E8D4B4` |
| | `DELETE` | `#B33A3A` | `#F9ECEC` | `#E8C5C5` |
| **Task Status** | `backlog` / `todo` | `#5E5D59` | `#F0EEE6` | `#DEDBD0` |
| | `in_progress` | `#3B6E9C` | `#ECF2F8` | `#C6D8EA` |
| | `in_review` | `#9A5B13` | `#F9F2E7` | `#E8D4B4` |
| | `done` | `#3D6B4F` | `#EDF3EE` | `#C9DCCD` |
| | `cancelled` | `#73726C` | `#F0EEE6` | `#E8E6DC` |

### 6.4 Code Blocks & API Request/Response Inspector
- Menggunakan `Anthropic Mono` (`14px`, line-height `1.65`).
- Container dengan radius `12px`, border `1px solid var(--border-subtle)`, latar `var(--bg-code)` (`#F4F2EB` di Light Mode atau `#1B1B19` di Dark Mode).
- Header bar tipis (`40px`) menampilkan metode & path (`POST /api/v1/workspaces`), tab bahasa (`cURL`, `TypeScript`, `JSON`), dan tombol `Copy` dengan feedback status `Copied` (`--status-success-fg`).
- Syntax highlighting menggunakan palet mineral hangat (bukan neon RGB):
  - Keys / Properties: `#141413` (Dark: `#FAF9F5`)
  - Strings: `#3D6B4F` (Dark: `#84B395`)
  - Numbers / Booleans: `#B85635` (Dark: `#D97757`)
  - Keywords / Types: `#3B6E9C` (Dark: `#7FB0DF`)
  - Comments: `#73726C` (italic `Anthropic Mono Italic`)

### 6.5 Form Inputs & Tables
- **Input / Select / Textarea**: Tinggi `44px`, padding `0 14px`, radius `10px`, latar `var(--bg-surface-elevated)`, border `1px solid var(--border-default)`, placeholder `var(--text-tertiary)`. Focus mempertegas border ke `var(--color-clay)` + `--focus-ring`. Error state menggunakan border `var(--status-danger-fg)` + pesan error inline di bawah field.
- **Data Tables (Parameter OpenAPI & Daftar Task)**: Tanpa garis vertikal; hanya garis pemisah baris horizontal `1px solid var(--border-subtle)`. Header kolom memakai `Anthropic Sans` `12px` uppercase (`letter-spacing: 0.06em`, `var(--text-secondary)`). Angka/ID/timestamp wajib memakai `font-variant-numeric: tabular-nums;` agar rata vertikal.

---

## 7. Motion & Micro-Interactions

Gerakan mengikuti karakter **kertas & tipografi editorial**: halus, terukur, tanpa efek pantulan (*spring overshoot*).
- **Kurva Easing Standar**: `cubic-bezier(0.22, 1, 0.36, 1)` (`--ease-editorial`).
- **Durasi**:
  - Hover warna / border / opacity: `150ms`
  - Expand accordion / dropdown / tab indicator: `240ms`
  - Reveal konten halaman (translateY maks `12px` + opacity): `420ms`
- **Aksesibilitas Motion (Wajib)**:
  ```css
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
  }
  ```

---

## 8. Penerapan pada TaskFlow (`PRD.md`)

Agar sistem desain ini langsung terpakai sejak **Fase 1–5** di `PRD.md`:

1. **Halaman Dokumentasi Interaktif (`/api/docs`)**:
   - Konfigurasikan **Scalar API Reference** (custom CSS override) menggunakan variabel di `tokens.css`:
     - `--scalar-background-1: #faf9f5` (Dark: `#141413`)
     - `--scalar-background-2: #f0eee6` (Dark: `#1c1c1a`)
     - `--scalar-background-3: #e8e6dc` (Dark: `#262624`)
     - `--scalar-color-1: #141413` (Dark: `#faf9f5`)
     - `--scalar-color-2: #5e5d59` (Dark: `#b0aea5`)
     - `--scalar-color-accent: #b85635` (Dark: `#d97757`)
     - `--scalar-font: "Anthropic Sans", sans-serif`
     - `--scalar-font-code: "Anthropic Mono", monospace`
   - Judul dokumen API (`h1`) dan pengantar di `/api/docs` menggunakan `Anthropic Serif` agar konsisten dengan halaman utama.
2. **Halaman Landing / Developer Portal (`/`)**:
   - Menampilkan ringkasan **TaskFlow REST API**, status live `/api/health`, contoh quickstart `cURL` dengan `Anthropic Mono`, dan tombol menuju `/api/docs` serta `/api/openapi.json` dalam gaya editorial `anthropic.com`.
3. **Ekspansi Frontend UI (v1.1+)**:
   - Seluruh halaman Workspace, Project Board, dan Task Detail mewarisi `tokens.css` dan `fonts.css` yang sama sehingga tidak perlu redesign saat menambahkan UI manajemen tugas di atas TanStack Router & TanStack Query.

---

## 9. Checklist Do's & Don'ts (Anti-Mistake Guardrails)

### Lakukan (Do's)
- ✅ Gunakan exact 6 file font di `docs/fonts/` (disalin ke `public/fonts/` saat build Rsbuild) dengan deklarasi `font-weight: 300 800;` dan `font-optical-sizing: auto;`.
- ✅ Set `font-weight: 400` atau `500` secara eksplisit pada elemen `Anthropic Serif` (karena default axis font adalah `300`).
- ✅ Gunakan `#FAF9F5` / `#F0EEE6` / `#141413` sebagai tulang punggung warna, dan gunakan `#B85635` untuk teks aksen pada Light Mode agar lolos WCAG AA (`4.51:1`).
- ✅ Pertahankan border hairline `1px` hangat dan whitespace lapang di setiap seksi.
- ✅ Terapkan `tabular-nums` pada angka statistik, nomor task (`TF-104`), status HTTP, dan timestamp.

### Hindari (Don'ts)
- ❌ **Jangan** gunakan warna biru/abu-abu dingin (`#0F172A`, `#F8FAFC`, `#3B82F6`) atau gradasi neon/cyberpunk — merusak karakter editorial hangat Anthropic.
- ❌ **Jangan** gunakan `#D97757` untuk teks kecil di atas `#FAF9F5` (kontras hanya `2.96:1`, gagal WCAG AA).
- ❌ **Jangan** gunakan `font-weight: 100`, `200`, atau `900` (di luar rentang axis `300..800` file `.woff2`).
- ❌ **Jangan** menumpuk `box-shadow` tebal atau efek *glassmorphism* buram pada kartu konten.
- ❌ **Jangan** mencampur lebih dari 3 keluarga font di luar `Anthropic Serif`, `Anthropic Sans`, dan `Anthropic Mono`.
