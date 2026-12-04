// Corporate: a crisp boardroom chart. IBM Plex, white cards, a thin colour band, slate lines.

export default {
  id: 'corporate',
  label: 'Corporate crisp',
  mood: 'Clean white cards, a colour band per team, IBM Plex type. Calm and precise.',
  fonts: ['IBM+Plex+Sans:wght@400;500;600;700', 'IBM+Plex+Mono:wght@500'],
  palette: ['#1d4ed8', '#0f766e', '#b45309', '#be123c', '#15803d', '#0369a1', '#6d28d9', '#475569'],
  neutral: '#64748b',
  css: `
.theme-corporate{--bg:#fff;--ink:#0f1b2d;--muted:#566377;--line:#dde3ea;--card:#fff;--edge:#8793a5;--dot:#1d4ed8;--on:#fff;--sw-r:.5mm;
  --fd:"IBM Plex Sans","Noto Sans Arabic",system-ui,sans-serif;--fb:"IBM Plex Sans","Noto Sans Arabic",system-ui,sans-serif;--fm:"IBM Plex Mono","Noto Sans Arabic",ui-monospace,monospace}
.theme-corporate .p-kicker{color:#1d4ed8}
.theme-corporate .p-title{font-weight:600;letter-spacing:-.01em;color:#0f1b2d}
.theme-corporate .p-head::before{content:"";position:absolute;inset-inline-start:0;bottom:calc(var(--u)*-2.4mm);width:calc(var(--u)*26mm);height:.7mm;background:#1d4ed8;z-index:1}
.theme-corporate .p-head::after{content:"";position:absolute;inset-inline:0;bottom:calc(var(--u)*-2.4mm);height:.7mm;background:#dde3ea}
.theme-corporate .card{border:.25mm solid #d5dce5;border-radius:calc(var(--s)*1.4mm);box-shadow:0 .3mm 1mm rgba(15,27,45,.12);padding-top:calc(var(--s)*1.2mm)}
.theme-corporate .card::before{content:"";position:absolute;inset:0 0 auto 0;height:calc(var(--s)*1.4mm);background:var(--team)}
.theme-corporate .nm{font-weight:600;color:#0f1b2d}
.theme-corporate .rl{color:#4a5668}
.theme-corporate .mt{color:#7a8798;font-weight:500}
.theme-corporate .av{font-family:"IBM Plex Mono","Noto Sans Arabic",monospace;font-weight:500}
.theme-corporate .open .card{border:.3mm dashed #8793a5;background:#f6f8fb;box-shadow:none}
.theme-corporate .open .card::before{background:repeating-linear-gradient(135deg,#c5cdd9 0 .7mm,transparent .7mm 1.5mm)}
.theme-corporate .open .av{background:transparent;border:.3mm dashed #8793a5;color:#566377}
.theme-corporate .stub .card{border-bottom-left-radius:0;border-bottom-right-radius:0}
.theme-corporate .more{background:var(--team);color:#fff;font-weight:600;border-radius:0 0 calc(var(--s)*1.4mm) calc(var(--s)*1.4mm)}
.theme-corporate .dn{color:#1d4ed8}
.theme-corporate .dteam{border-bottom:.35mm solid var(--team);color:#0f1b2d}
.theme-corporate .dteam i{border-radius:.5mm}
.theme-corporate .drow .nm{font-weight:600}
`,
};
