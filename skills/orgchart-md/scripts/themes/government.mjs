// Government: a formal chart. Source Serif and Source Sans, square boxes, black rules, one burgundy accent.

export default {
  id: 'government',
  label: 'Government formal',
  mood: 'Serif names, square boxes, a double rule. Sober, official and easy to file.',
  fonts: ['Source+Serif+4:wght@400;600;700', 'Source+Sans+3:wght@400;600;700'],
  palette: ['#1f3a5f', '#7b1e3a', '#55612b', '#4a5560', '#8a6a14', '#1d5c63', '#6b4423', '#333333'],
  neutral: '#6b7078',
  css: `
.theme-government{--bg:#fff;--ink:#111;--muted:#444a52;--line:#b9bcc2;--card:#fff;--edge:#111;--dot:#7b1e3a;--on:#fff;--sw-r:0;
  --fd:"Source Serif 4","Noto Naskh Arabic",Georgia,serif;--fb:"Source Sans 3","Noto Sans Arabic",system-ui,sans-serif;--fm:"Source Sans 3","Noto Sans Arabic",system-ui,sans-serif}
.theme-government .p-kicker{font-family:"Source Sans 3","Noto Sans Arabic",sans-serif;font-weight:700;letter-spacing:.2em;color:#7b1e3a}
.theme-government .p-title{font-weight:700;font-size:calc(var(--u)*21pt);letter-spacing:0}
.theme-government .p-sub{font-family:"Source Serif 4","Noto Naskh Arabic",serif;font-style:italic;color:#333}
.theme-government .p-meta{font-family:"Source Sans 3","Noto Sans Arabic",sans-serif;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#333}
.theme-government .p-head::after{content:"";position:absolute;inset-inline:0;bottom:calc(var(--u)*-3.2mm);height:.55mm;border-top:.9mm solid #111;border-bottom:.25mm solid #111}
.theme-government .card{border:.3mm solid #111;border-inline-start:calc(var(--s)*2.4mm) solid var(--team);border-radius:0;padding-inline-start:calc(var(--s)*2.2mm)}
.theme-government .av{border-radius:0;background:#f1f2f4;color:var(--team);border:.3mm solid var(--team);font-family:"Source Serif 4","Noto Naskh Arabic",serif;font-weight:700}
.theme-government .card .av{width:calc(var(--s)*9.8mm);height:calc(var(--s)*9.8mm)}
.theme-government .nm{font-family:"Source Serif 4","Noto Naskh Arabic",serif;font-weight:700;font-size:calc(var(--s)*8.8pt)}
.theme-government .rl{color:#2b3036;font-weight:400}
.theme-government .mt{font-weight:600;letter-spacing:.07em;text-transform:uppercase;color:#555b64;font-size:calc(var(--s)*5.6pt)}
.theme-government .open .card{border:.3mm dashed #111;border-inline-start:calc(var(--s)*2.4mm) solid #b9bcc2;background:repeating-linear-gradient(135deg,#fff 0 1mm,#f1f2f4 1mm 1.5mm)}
.theme-government .open .av{background:#fff;color:#111;border:.3mm dashed #111}
.theme-government .more{background:var(--team);color:#fff;font-weight:700;letter-spacing:.03em}
.theme-government .dn{color:#7b1e3a;font-style:italic}
.theme-government .dteam{font-family:"Source Serif 4","Noto Naskh Arabic",serif;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-size:calc(var(--u)*8pt);border-bottom:.35mm solid #111}
.theme-government .drow{border-bottom:.2mm solid #b9bcc2}
.theme-government .drow .nm{font-size:calc(var(--u)*8.6pt)}
`,
};
