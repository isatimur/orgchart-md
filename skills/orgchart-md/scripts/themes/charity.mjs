// Charity: a warm chart for volunteers and non-profits. Fraunces and Nunito Sans, forest green, marigold.

export default {
  id: 'charity',
  label: 'Non-profit warm',
  mood: 'Soft green page, rounded cards, a marigold thread. Welcoming and human.',
  fonts: ['Fraunces:wght@500;600;700', 'Nunito+Sans:wght@400;600;700;800'],
  palette: ['#2f6f4e', '#a8700a', '#1f7a8c', '#b8475f', '#3d6fb6', '#6f7f1f', '#8a5a9a', '#b5603a'],
  neutral: '#7d8a80',
  css: `
.theme-charity{--bg:#f4f8f1;--ink:#23352a;--muted:#587060;--line:#d4e0d1;--card:#fff;--edge:#7f9d88;--dot:#c4780a;--on:#fff;--sw-r:50%;
  --fd:"Fraunces","Noto Sans Arabic",Georgia,serif;--fb:"Nunito Sans","Noto Sans Arabic",system-ui,sans-serif;--fm:"Nunito Sans","Noto Sans Arabic",system-ui,sans-serif}
.theme-charity::before{content:"";position:absolute;inset-inline-end:-34mm;top:-38mm;width:100mm;height:100mm;border-radius:50%;background:#e4eedd}
.theme-charity::after{content:"";position:absolute;inset-inline-end:14mm;top:7mm;width:9mm;height:9mm;border-radius:50%;background:#f0b429;opacity:.9}
.theme-charity .p-kicker{color:#a8700a;font-family:"Nunito Sans","Noto Sans Arabic",sans-serif;font-weight:800;letter-spacing:.16em}
.theme-charity .p-title{font-weight:600;font-size:calc(var(--u)*22pt);color:#1f3b2a;letter-spacing:-.005em}
.theme-charity .p-sub{color:#587060;font-weight:600}
.theme-charity .p-head::after{content:"";position:absolute;inset-inline-start:0;bottom:calc(var(--u)*-3mm);width:calc(var(--u)*30mm);height:calc(var(--u)*1.6mm);background:radial-gradient(circle at .8mm .8mm,#f0b429 0 .62mm,transparent .68mm) 0 0/calc(var(--u)*3.2mm) calc(var(--u)*1.6mm) repeat-x}
.theme-charity .card{border-radius:calc(var(--s)*5mm);box-shadow:0 .5mm 2.2mm rgba(35,53,42,.16);border-inline-start:calc(var(--s)*1.8mm) solid var(--team);padding-inline-start:calc(var(--s)*2.2mm)}
.theme-charity .av{box-shadow:0 0 0 .45mm #fff,0 0 0 .85mm var(--team);font-weight:800;font-family:"Fraunces","Noto Sans Arabic",serif}
.theme-charity .card .av{box-shadow:0 0 0 .45mm #fff,0 0 0 .85mm var(--team);font-weight:800;font-family:"Fraunces","Noto Sans Arabic",serif;width:calc(var(--s)*9.8mm);height:calc(var(--s)*9.8mm)}
.theme-charity .nm{font-weight:700;color:#1f3b2a;font-family:"Nunito Sans","Noto Sans Arabic",sans-serif;font-size:calc(var(--s)*9pt)}
.theme-charity .rl{color:#4e6556;font-weight:600}
.theme-charity .mt{color:#7a8f80;font-weight:700;letter-spacing:.02em}
.theme-charity .open .card{background:#fffaf0;border-inline-start-color:#f0b429;border-top:.35mm dashed #d8b45e;border-inline-end:.35mm dashed #d8b45e;border-bottom:.35mm dashed #d8b45e;box-shadow:none}
.theme-charity .open .av{background:#fff;color:#a8700a;box-shadow:0 0 0 .4mm #f0b429}
.theme-charity .stub .card{border-bottom-left-radius:calc(var(--s)*1.2mm);border-bottom-right-radius:calc(var(--s)*1.2mm)}
.theme-charity .more{background:var(--team);color:#fff;font-weight:800;border-radius:0 0 calc(var(--s)*3mm) calc(var(--s)*3mm)}
.theme-charity .dn{color:#a8700a;font-weight:700}
.theme-charity .dteam{font-weight:600;font-size:calc(var(--u)*10.5pt);color:#1f3b2a;border-bottom:.35mm solid var(--team)}
.theme-charity .drow{border-bottom:.25mm solid #d4e0d1}
.theme-charity .drow .nm{font-size:calc(var(--u)*8.6pt)}
`,
};
