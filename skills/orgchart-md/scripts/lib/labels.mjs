// Words the page prints for itself. English and Arabic are built in.
// A document can override any of them with its "labels" field, so any language works.

export const LABELS = {
  en: {
    org_chart: 'Organisation chart',
    page: 'Page',
    of: 'of',
    continued_from: 'Continued from page {p}',
    more: '{n} more · page {p} →',
    open_role: 'Open role',
    legend_open: 'Open role',
    legend_dotted: 'Dotted-line report',
    legend_more: 'Continues on another page',
    dotted_to: 'Dotted line to {name}',
    directory: 'Team directory',
    count: 'People: {n}',
    reports_to: 'Reports to {name}',
    no_team: 'No team',
  },
  ar: {
    org_chart: 'الهيكل التنظيمي',
    page: 'صفحة',
    of: 'من',
    continued_from: 'تابع من صفحة {p}',
    more: '{n} آخرون · صفحة {p} ←',
    open_role: 'وظيفة شاغرة',
    legend_open: 'وظيفة شاغرة',
    legend_dotted: 'ارتباط وظيفي غير مباشر',
    legend_more: 'يتابع في صفحة أخرى',
    dotted_to: 'ارتباط غير مباشر مع {name}',
    directory: 'دليل الفريق',
    count: 'الأشخاص: {n}',
    reports_to: 'يتبع {name}',
    no_team: 'بدون فريق',
  },
};
export const LABEL_KEYS = Object.keys(LABELS.en);

/** The label set for a language tag, with the document's overrides on top. */
export function labelsFor(lang, overrides = {}) {
  const base = LABELS[String(lang || 'en').toLowerCase().split('-')[0]] || LABELS.en;
  return { ...LABELS.en, ...base, ...overrides };
}
