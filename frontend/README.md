# Kampüs Rotası - Frontend (ilk dilim)

Akıllı Staj Süreç Yönetim Sistemi için React SPA. Bu dilim, DESIGN.md
("Kampüs Rotası Tasarım Sistemi", `docs/DESIGN(1).md`) yönünü **üç temsilî ekran
ve ortak bileşenler** üzerinden uygular. Local-first, **dev-only** (auth yok).

## Stack

docs/03 §5'te kararlaştırılan yön:

- React 19 + TypeScript + Vite 7
- React Router 7 (rol bazlı route: `/student`, `/commission`, `/admin`)
- TanStack Query 5 (server source of truth; şu an MOCK)
- Framer Motion (`motion`) - DESIGN §10 ONAYLI tercih
- Erişilebilir sade CSS + design tokens (`src/styles/tokens.css`)

## Komutlar

```bash
cd frontend
npm install
npm run dev        # geliştirme sunucusu (http://localhost:5173)
npm run typecheck  # tsc -b
npm run test       # vitest (unit)
npm run build      # tsc -b && vite build
```

## Gerçek vs MOCK

- Tüm veriler **sentetiktir** (`src/mock/`); gerçek öğrenci/kurum/PDF/komisyon
  kararı yoktur (AGENTS.md invariants, DESIGN §12). Ekranlarda kalıcı **DEMO**
  banner'ı bunu belirtir.
- `src/mock/audit.ts`, backend audit API sözleşmesini (`GET /api/v1/audits/{id}/results`)
  **birebir** yansıtır: 25 kural (18 K + 4 V + 3 H), V/H henüz `NOT_EVALUATED`.
- `src/api/client.ts` varsayılan olarak MOCK döner. `VITE_USE_REAL_API=1` ile
  gerçek endpoint denenir (Vite proxy `/api -> localhost:8000`). TypeScript tipi
  runtime auth/validation yerine geçmez.
- **Rol seçimi yalnızca UX'tir**; yetkilendirme backend'de zorunludur (şu an auth
  yok). Komisyon karar butonları bilerek `disabled` ("yetki yok").

## Bilinen eksikler / açık kararlar

- **Fontlar** (Manrope + IBM Plex Sans) henüz yerel sunulmuyor; güvenli fallback
  yığını kullanılıyor. TODO: lisanslı dosyaları `public/` altına ekle (DESIGN §5).
- Semantik renk kontrastları resmi olarak WCAG AA'ya göre **test edilmedi**
  (DESIGN §4.2 / standart 18); ADAY değerler.
- Gerçek upload, PDF render, V/H kuralları ve auth backend dilimlerine bağlı.
- Tarayıcı etkileşim testi (Playwright) bu dilimde çalıştırılmadı.
