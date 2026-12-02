export const VERDICT_META = {
  'Likely Real': {
    key: 'real',
    label: 'Likely Real',
    badgeClass: 'bg-verdict-real text-on-verdict-real',
    textClass: 'text-verdict-real-text',
    barClass: 'bg-verdict-real',
    description: 'Strong primary attribution and independent corroboration.',
    range: '70 – 100',
  },
  Misleading: {
    key: 'misleading',
    label: 'Misleading',
    badgeClass: 'bg-verdict-misleading text-on-verdict-misleading',
    textClass: 'text-verdict-misleading-text',
    barClass: 'bg-verdict-misleading',
    description: 'Contains real facts framed out of context or overstated.',
    range: '45 – 69',
  },
  Mixed: {
    key: 'mixed',
    label: 'Mixed',
    badgeClass: 'bg-verdict-mixed text-on-verdict-mixed',
    textClass: 'text-verdict-mixed-text',
    barClass: 'bg-verdict-mixed',
    description: 'Combines verifiable statements with unsupported assertions.',
    range: '25 – 44',
  },
  'Likely Fake': {
    key: 'fake',
    label: 'Likely Fake',
    badgeClass: 'bg-verdict-fake text-on-verdict-fake',
    textClass: 'text-verdict-fake-text',
    barClass: 'bg-verdict-fake',
    description: 'Contradicted by primary evidence or relies on fabricated claims.',
    range: '0 – 24',
  },
  Unverifiable: {
    key: 'unverifiable',
    label: 'Unverifiable',
    badgeClass: 'bg-verdict-unverifiable text-on-verdict-unverifiable',
    textClass: 'text-on-surface-variant',
    barClass: 'bg-verdict-unverifiable',
    description: 'Insufficient public records or ambiguous claim scope.',
    range: 'N/A',
  },
};

export const HISTORY_FILTER_OPTIONS = [
  { key: 'all', label: 'All' },
  { key: 'real', label: 'Likely Real' },
  { key: 'misleading', label: 'Misleading' },
  { key: 'mixed', label: 'Mixed' },
  { key: 'fake', label: 'Likely Fake' },
  { key: 'unverifiable', label: 'Unverifiable' },
];

export const EXAMPLE_INPUTS = [
  {
    key: 'fake',
    label: 'Try: Fake News',
    text: 'BREAKING: Scientists PROVE that the COVID-19 vaccine permanently alters human DNA and activates a hidden kill switch via 5G networks. Anonymous whistleblowers from inside Pfizer have leaked documents showing that 98% of vaccinated individuals will experience catastrophic immune collapse within 3 years. The mainstream media is paid to hide this SHOCKING truth. Share this NOW before it gets deleted. Big Pharma is terrified of this information getting out. Your government is lying to you!!!',
  },
  {
    key: 'real',
    label: 'Try: Real News',
    text: 'The Intergovernmental Panel on Climate Change released its latest assessment report on Monday, confirming that global average temperatures have risen 1.1 degrees Celsius above pre-industrial levels. The report, authored by 234 scientists from 66 countries and drawing on over 14,000 peer-reviewed studies, projects that without significant emissions reductions, temperatures could rise between 2.5 and 4 degrees by 2100. UN Secretary-General António Guterres called the findings "a code red for humanity." The report was unanimously approved by 195 member governments before publication.',
  },
  {
    key: 'misleading',
    label: 'Try: Misleading',
    text: 'ECONOMY IN FREEFALL: Unemployment hits record levels as Biden economy crumbles. New government data released Thursday shows unemployment claims rose by 12,000 last week to 215,000, the highest single-week jump in 18 months. Working families are being crushed under the weight of failed economic policies as experts warn of an imminent recession. The American dream is dying. Millions are being left behind while politicians in Washington ignore the crisis unfolding on Main Street.',
  },
  {
    key: 'claim',
    label: 'Try: Claim',
    text: '5G towers cause cancer and governments worldwide are covering it up',
  },
];

export const SAMPLE_REPORT = {
  analysis_id: 'sample-report-demo',
  timestamp: '2026-12-01T14:23:11.847219+00:00',
  input_type: 'URL',
  source_url: 'https://example.org',
  processing_time_ms: 4312,
  verdict: 'Likely Fake',
  credibility_score: 12,
  confidence: 'High',
  summary:
    'The article cites an unnamed "internal directive" claiming nationwide utility shutoffs, but no federal regulator or regional grid operator has issued any advisory.',
  red_flags: [
    'Zero named officials, agency docket numbers, or verifiable documents.',
    'Urgent countdown framing designed to discourage fact-checking.',
    'Domain registered 14 days ago with obscured WHOIS ownership.',
  ],
  credible_signals: [
    'Correctly references the public name of the regional transmission authority.',
  ],
  manipulation_tactics: [
    'Manufactured Urgency',
    'Anonymous Authority',
    'Fear Appeal',
  ],
  key_claims: [
    'Regional grid operators plan a 48-hour blackout starting Friday.',
    'Federal energy regulators signed an undisclosed emergency order.',
  ],
  reasoning:
    'Cross-referencing the extracted claims against Federal Energy Regulatory Commission (FERC) bulletins and Associated Press archives shows no scheduled or emergency multi-state shutdowns. The article reuses phrasing from a debunked 2024 hoax while swapping dates and agency names.',
  advice:
    "Verify utility notices directly through your local provider's official portal before sharing.",
  domain_info: {
    domain: 'daily-health-alert.net',
    rating: 'Low / Unverified',
    bias: 'Sensationalist / Unverified',
  },
  cited_sources: [],
  corroboration_results: [
    {
      claim: 'Nationwide grid operators ordered a 48-hour blackout',
      results: [
        {
          title: 'Reuters Fact Check: Viral grid shutdown claims are false',
          url: 'https://www.reuters.com',
          snippet: 'reuters.com · Verified against regional transmission operator status feeds.',
        },
      ],
    },
    {
      claim: 'FERC issued an undisclosed emergency shutdown order',
      results: [
        {
          title: 'AP News: No federal emergency blackout directive exists',
          url: 'https://apnews.com',
          snippet: 'apnews.com · FERC public docket shows no emergency grid shutdown directives.',
        },
      ],
    },
  ],
  article_metadata: {
    title: 'Emergency Grid Protocol Leak',
    date: 'Dec 1, 2026',
    domain: 'daily-health-alert.net',
  },
  image_analysis: [],
};

export function getVerdictMeta(verdict) {
  return VERDICT_META[verdict] || VERDICT_META.Unverifiable;
}

export function getScoreBarClass(score, verdict) {
  if (verdict && VERDICT_META[verdict]) {
    return VERDICT_META[verdict].barClass;
  }
  if (score >= 70) return 'bg-verdict-real';
  if (score >= 45) return 'bg-verdict-misleading';
  if (score >= 25) return 'bg-verdict-mixed';
  return 'bg-verdict-fake';
}

export function isHttpUrl(value) {
  const trimmed = (value || '').trim();
  return trimmed.startsWith('http://') || trimmed.startsWith('https://');
}

export function detectInputTypeLabel(value) {
  const trimmed = (value || '').trim();
  if (!trimmed) return 'Auto (URL / Claim / Article)';
  if (isHttpUrl(trimmed)) return 'URL';
  if (trimmed.length < 150) return 'Short Claim';
  return 'Article';
}

export function formatInputTypeBadge(inputType) {
  if (inputType === 'URL') return 'URL';
  if (inputType === 'HEADLINE') return 'Analyzed as: Short Claim';
  if (inputType === 'ARTICLE_TEXT') return 'Article';
  return inputType || 'Analysis';
}

export function formatShortInputType(inputType) {
  if (inputType === 'URL') return 'URL';
  if (inputType === 'HEADLINE') return 'Short Claim';
  if (inputType === 'ARTICLE_TEXT') return 'Article';
  return inputType || 'Text';
}

export function formatTimestamp(isoString) {
  if (!isoString) return 'Just now';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function extractDomainFromUrl(urlString) {
  try {
    return new URL(urlString).hostname.replace(/^www\./, '');
  } catch {
    return urlString;
  }
}

export function buildReportSummaryText(result) {
  if (!result) return '';
  const lines = [
    `TruthLens Verification Report`,
    `Verdict: ${result.verdict} (${result.credibility_score}/100, Confidence: ${result.confidence})`,
    `Summary: ${result.summary}`,
    `Reasoning: ${result.reasoning}`,
  ];
  if (result.advice) {
    lines.push(`Reader Advice: ${result.advice}`);
  }
  if (Array.isArray(result.key_claims) && result.key_claims.length > 0) {
    lines.push(`Key Claims:\n- ${result.key_claims.join('\n- ')}`);
  }
  return lines.join('\n\n');
}
