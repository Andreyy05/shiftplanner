# Shift Planner (Směny)

Mobilní webová aplikace (**PWA**) v českém jazyce pro evidenci pracovních směn, přehled odpracovaných hodin a orientační výpočet měsíční či týdenní výplaty. Navržena podle **Apple Human Interface Guidelines (iOS 17/18)** pro pohodlné ovládání jednou rukou na iPhonu i Androidu.

---

## Hlavní funkce

### Kalendář směn
- **Měsíční přehled** s týdnem začínajícím v pondělí a automatickým rozpoznáním českých státních svátků (včetně Velikonoc).
- **Přirozená dotyková gesta**:
  - Přejetí doleva/doprava přepíná měsíc.
  - Klepnutí na název měsíce otevře rychlý výběr měsíce a roku.
  - Klepnutí na den otevře poloviční spodní panel (**Detail dne**) se směnami a akcemi.
  - Dlouhé podržení dne okamžitě přidá výchozí směnu (s možností **Zpět**).
  - Tažení přes více dnů označí rozsah pro hromadné přidání směny.
- **Plovoucí tlačítko `+` (FAB)** pro rychlé přidání šablony jedním klepnutím i pro více dnů najednou.

### Správa směn a šablon
- Rychlé šablony (výchozí např. `Standard 11:30–22:00`, `Ranní`, `Odpolední`, `Noční`) s možností úprav a řazením podle nejčastěji používané.
- Podpora **směn přes půlnoc** včetně jednoklikového potvrzení a rychlých tlačítek `+30m` / `+1h`.
- Kopírování existující směny na libovolný počet vybraných dnů.
- **Toast s akcí Zpět (5 s)** při přidání, úpravě i smazání směny, včetně gesta *swipe doleva* pro smazání řádku.

### Přehled hodin a výplata
- **Přehled**: souhrn odpracovaných hodin, počtu směn a průměru na směnu, interaktivní sloupcový graf po týdnech (klepnutím na sloupec zobrazíte směny daného týdne) a rozdělení podle typu směny.
- **Výplata**: přepínač **Za měsíc / Za týden**, orientační výpočet hrubé a čisté mzdy, příplatky za noc (22:00–06:00), víkend a svátek (`%` nebo `Kč/h`), rozklikávací seznam započítaných směn a evidence bonusů, záloh a srážek.

### Nastavení, záloha a vzhled
- Přepínač **Placená pauza** (výchozí stav vypnuto = neplacená pauza se odečítá).
- Automatický tmavý/světlý režim podle systému s možností ručního přepnutí (`Systém` / `Světlý` / `Tmavý`).
- **Export a import dat** do JSON zálohy, **CSV export** vybraného měsíce (s UTF-8 BOM pro Excel) a bezpečné smazání dat s potvrzením.
- Krátký 3krokový průvodce při prvním spuštění.

---

## Technologický stack

- **React 18** + **TypeScript** + **Vite 6**
- **Tailwind CSS 3** (iOS sémantické CSS proměnné, safe areas `env(safe-area-inset-*)`, `100dvh`)
- **date-fns** (`cs` locale)
- **Recharts** (týdenní graf hodin)
- **Lucide React** (tenké ikony ve stylu SF Symbols)
- **vite-plugin-pwa** (offline podpora a instalace na plochu)
- **Vitest** (jednotkové testy výpočtů a pomocných funkcí)

---

## Struktura projektu

```text
shift-planner/
├── public/
│   ├── icons/                 # PWA ikony (192x192, 512x512, apple-touch-icon 180x180)
│   └── manifest.json          # PWA manifest ("Směny")
├── src/
│   ├── components/
│   │   ├── ios/               # Znovupoužitelné iOS UI komponenty (NavBar, TabBar, Sheet, Switch, ...)
│   │   ├── CopyShiftModal.tsx
│   │   ├── DayDetailSheet.tsx
│   │   ├── MonthSwitcher.tsx
│   │   ├── MonthYearPickerModal.tsx
│   │   ├── OnboardingModal.tsx
│   │   ├── PresetModal.tsx
│   │   ├── QuickAddSheet.tsx
│   │   └── ShiftSheet.tsx
│   ├── hooks/
│   │   └── useShifts.ts       # Stav aplikace, CRUD operace, Undo snapshoty, téma
│   ├── lib/
│   │   ├── __tests__/         # Vitest testy
│   │   ├── calculations.ts    # Výpočty hodin, nočních minut, příplatků a mzdy
│   │   ├── holidays.ts        # České státní svátky včetně Velikonoc
│   │   ├── quickAdd.ts        # Logika rychlého přidání a řešení duplicit
│   │   ├── shiftTypes.ts      # Metadata a barvy typů směn
│   │   ├── storage.ts         # StorageRepository (localStorage), JSON/CSV export
│   │   └── uxHelpers.ts       # Gesta rozsahu dnů, formátování a týdenní přehledy
│   ├── pages/
│   │   ├── CalendarPage.tsx
│   │   ├── OverviewPage.tsx
│   │   ├── PayPage.tsx
│   │   └── SettingsPage.tsx
│   ├── types/
│   │   └── shift.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── index.html
├── tailwind.config.js
└── vite.config.ts
```

---

## Lokální spuštění a testy

Požadavky: **Node.js 18+** a **npm**.

```bash
# Instalace závislostí
npm install

# Spuštění vývojového serveru
npm run dev

# Spuštění jednotkových testů (Vitest)
npm test

# Kontrola typů a produkční build (včetně PWA service workeru)
npm run build

# Náhled produkčního buildu
npm run preview
```

---

## Instalace na iPhone (PWA)

1. Otevřete nasazenou aplikaci v prohlížeči **Safari** na iPhonu.
2. Klepněte na ikonu **Sdílet** (čtverec se šipkou nahoru).
3. Zvolte **Přidat na plochu** (*Add to Home Screen*) a potvrďte.
4. Aplikace se spustí na celou obrazovku bez adresního řádku prohlížeče a funguje i offline.

---

## Nasazení na Vercel

Projekt je připraven pro nasazení na Vercel bez další konfigurace:

- **Přes GitHub**: Propojte repozitář na [vercel.com/new](https://vercel.com/new) — Vercel automaticky detekuje **Vite** (`npm run build` → `dist`).
- **Přes Vercel CLI**:
  ```bash
  npm i -g vercel
  vercel --prod
  ```

---

## Upozornění

Výpočet mzdy v aplikaci má **pouze orientační charakter** a slouží pro osobní přehled. Skutečná výplata se může lišit podle daňových slev, zákonných odvodů a interních pravidel zaměstnavatele.