// Startup: a playful chart. Chunky outlines, hard shadows, bright team colours, Bricolage Grotesque.

export default {
  id: 'startup',
  label: 'Startup playful',
  mood: 'Chunky outlines, hard shadows and bright team colours. Friendly and loud.',
  fonts: ['Bricolage+Grotesque:wght@500;700;800', 'DM+Sans:wght@400;500;700', 'DM+Mono:wght@500'],
  palette: ['#ff8fa3', '#74c0fc', '#ffd43b', '#63e6be', '#ffa94d', '#b197fc', '#a9e34b', '#ff6b6b'],
  neutral: '#dee2e6',
  css: `
.theme-startup{--bg:#fff;--ink:#111;--muted:#4b4f58;--line:#d3d7de;--card:#fff;--edge:#111;--dot:#e5195f;--on:#111;--sw-r:50%;
  --fd:"Bricolage Grotesque","Noto Sans Arabic",system-ui,sans-serif;--fb:"DM Sans","Noto Sans Arabic",system-ui,sans-serif;--fm:"DM Mono","Noto Sans Arabic",ui-monospace,monospace;
  background-image:radial-gradient(circle at .5mm .5mm,#cfd5de .38mm,transparent .42mm);background-size:5mm 5mm}
.theme-startup .p-kicker{display:inline-block;background:#ffe14d;color:#111;border:.4mm solid #111;border-radius:99mm;padding:calc(var(--u)*.9mm) calc(var(--u)*3mm);transform:rotate(-1.5deg);letter-spacing:.08em;font-weight:500}
.theme-startup .p-title{font-weight:800;font-size:calc(var(--u)*25pt);letter-spacing:-.025em;line-height:1}
.theme-startup .p-sub{color:#111;font-weight:500}
.theme-startup .p-meta{color:#111}
.theme-startup .card{border:.5mm solid #111;border-radius:calc(var(--s)*3.2mm);box-shadow:calc(var(--s)*1mm) calc(var(--s)*1mm) 0 #111}
.theme-startup .av{border:.45mm solid #111;font-weight:800;font-size:calc(var(--s)*8.4pt)}
.theme-startup .nm{font-weight:800;letter-spacing:-.01em;font-size:calc(var(--s)*9pt)}
.theme-startup .rl{color:#33363d;font-weight:500}
.theme-startup .mt{color:#5a5e68}
.theme-startup .open .card{border-style:dashed;background:#fff9d6;box-shadow:none}
.theme-startup .open .av{background:#fff;border-style:dashed;font-size:calc(var(--s)*11pt)}
.theme-startup .stub .card{border-bottom-left-radius:calc(var(--s)*1mm);border-bottom-right-radius:calc(var(--s)*1mm)}
.theme-startup .more{background:#111;color:#ffe14d;font-weight:700;border-radius:99mm;margin-top:calc(var(--s)*1.4mm);height:calc(var(--s)*4.4mm)}
.theme-startup .dn{color:#e5195f;font-weight:700}
.theme-startup .dteam{font-weight:800;font-size:calc(var(--u)*10pt);border-bottom:.5mm solid #111}
.theme-startup .dteam i{border:.4mm solid #111}
.theme-startup .drow{border-bottom:.25mm dashed #aeb4bf}
.theme-startup .drow .nm{font-size:calc(var(--u)*8.6pt)}
`,
};
