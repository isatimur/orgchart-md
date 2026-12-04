// Dashboard: a dark control-room chart. Space Grotesk and JetBrains Mono, neon team accents on near-black.

export default {
  id: 'dashboard',
  label: 'Dark dashboard',
  mood: 'Near-black grid, glowing team bars, monospaced labels. Looks best on screen.',
  fonts: ['Space+Grotesk:wght@400;500;600;700', 'JetBrains+Mono:wght@500;700'],
  palette: ['#22d3ee', '#a3e635', '#fbbf24', '#fb7185', '#818cf8', '#34d399', '#f472b6', '#38bdf8'],
  neutral: '#8b9bab',
  css: `
.theme-dashboard{--bg:#0a1016;--ink:#e8eef4;--muted:#8fa0b2;--line:#233140;--card:#111a23;--edge:#4a6076;--dot:#fbbf24;--on:#06101a;--sw-r:.4mm;
  --fd:"Space Grotesk","Noto Sans Arabic",system-ui,sans-serif;--fb:"Space Grotesk","Noto Sans Arabic",system-ui,sans-serif;--fm:"JetBrains Mono","Noto Sans Arabic",ui-monospace,monospace;
  background-image:radial-gradient(70mm 45mm at 8% 0,rgba(34,211,238,.13),transparent),linear-gradient(#111b25 .2mm,transparent .2mm),linear-gradient(90deg,#111b25 .2mm,transparent .2mm);background-size:auto,6mm 6mm,6mm 6mm}
.theme-dashboard .p-kicker{color:#22d3ee}
.theme-dashboard .p-kicker::before{content:"// "}
.theme-dashboard .p-title{font-weight:700;color:#fff;letter-spacing:-.02em}
.theme-dashboard .p-sub{color:#8fa0b2}
.theme-dashboard .p-meta a{color:#22d3ee}
.theme-dashboard .p-head::after{content:"";position:absolute;inset-inline:0;bottom:calc(var(--u)*-2.4mm);height:.25mm;background:linear-gradient(to right,#22d3ee,#233140 40%)}
.theme-dashboard:dir(rtl) .p-head::after{background:linear-gradient(to left,#22d3ee,#233140 40%)}
.theme-dashboard .card{border:.25mm solid #243342;border-radius:calc(var(--s)*1.3mm);box-shadow:0 0 calc(var(--s)*3mm) color-mix(in srgb,var(--team) 24%,transparent);padding-inline-start:calc(var(--s)*3.6mm)}
.theme-dashboard .card::before{content:"";position:absolute;inset-block:0;inset-inline-start:0;width:calc(var(--s)*1.1mm);background:var(--team)}
.theme-dashboard .av{background:color-mix(in srgb,var(--team) 16%,#111a23);color:var(--team);border:.35mm solid var(--team);font-family:"JetBrains Mono","Noto Sans Arabic",monospace;font-weight:700}
.theme-dashboard .nm{font-weight:600;color:#fff}
.theme-dashboard .rl{color:#a7b5c4}
.theme-dashboard .mt{color:#6f8296;letter-spacing:.02em}
.theme-dashboard .open .card{border:.3mm dashed #3a4d60;box-shadow:none;background:#0d151d}
.theme-dashboard .open .card::before{background:repeating-linear-gradient(135deg,#3a4d60 0 .6mm,transparent .6mm 1.3mm)}
.theme-dashboard .open .av{background:transparent;border:.3mm dashed #5b7087;color:#8fa0b2}
.theme-dashboard .stub .card{border-bottom-left-radius:0;border-bottom-right-radius:0}
.theme-dashboard .more{background:color-mix(in srgb,var(--team) 20%,#0a1016);color:var(--team);border:.25mm solid color-mix(in srgb,var(--team) 55%,#0a1016);border-top:0;font-family:"JetBrains Mono","Noto Sans Arabic",monospace;font-weight:700;border-radius:0 0 calc(var(--s)*1.3mm) calc(var(--s)*1.3mm)}
.theme-dashboard .dn{color:#fbbf24}
.theme-dashboard .dteam{color:#fff;font-family:"JetBrains Mono","Noto Sans Arabic",monospace;font-size:calc(var(--u)*8pt);letter-spacing:.04em;border-bottom:.3mm solid var(--team)}
.theme-dashboard .dteam i{box-shadow:0 0 1.5mm var(--team)}
.theme-dashboard .drow{border-bottom:.2mm solid #1c2a37}
.theme-dashboard .drow .nm{font-size:calc(var(--u)*8.6pt)}
`,
};
