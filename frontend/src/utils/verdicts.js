export const VERDICT_STYLES = {
  real: {
    key: 'real',
    label: 'Likely Real',
    headline: 'Credible Reporting Backed by Verification Signals',
    solidBadge: 'bg-verdict-real text-on-verdict-real',
    softBadge: 'bg-verdict-real-container text-on-verdict-real-container',
    gaugeStroke: 'text-verdict-real',
    textAccent: 'text-verdict-real',
    adviceBox:
      'bg-verdict-real-container/60 border-verdict-real/25 text-on-verdict-real-container',
    adviceIcon: 'task_alt',
    confidenceIcon: 'verified',
  },
  fake: {
    key: 'fake',
    label: 'Likely Fake',
    headline: 'High Misinformation Risk Detected',
    solidBadge: 'bg-verdict-fake text-on-verdict-fake',
    softBadge: 'bg-verdict-fake-container text-on-verdict-fake-container',
    gaugeStroke: 'text-verdict-fake',
    textAccent: 'text-verdict-fake',
    adviceBox:
      'bg-verdict-fake-container/65 border-verdict-fake/25 text-on-verdict-fake-container',
    adviceIcon: 'gpp_bad',
    confidenceIcon: 'warning',
  },
  misleading: {
    key: 'misleading',
    label: 'Misleading',
    headline: 'Distorted Framing or Missing Context Detected',
    solidBadge: 'bg-verdict-misleading text-on-verdict-misleading',
    softBadge: 'bg-verdict-misleading-container text-on-verdict-misleading-container',
    gaugeStroke: 'text-verdict-misleading',
    textAccent: 'text-verdict-misleading',
    adviceBox:
      'bg-verdict-misleading-container/65 border-verdict-misleading/25 text-on-verdict-misleading-container',
    adviceIcon: 'report_problem',
    confidenceIcon: 'info',
  },
  mixed: {
    key: 'mixed',
    label: 'Mixed',
    headline: 'Mixed Signals Requiring Additional Context',
    solidBadge: 'bg-verdict-mixed text-on-verdict-mixed',
    softBadge: 'bg-verdict-mixed-container text-on-verdict-mixed-container',
    gaugeStroke: 'text-verdict-mixed',
    textAccent: 'text-verdict-mixed',
    adviceBox:
      'bg-verdict-mixed-container/70 border-verdict-mixed/25 text-on-verdict-mixed-container',
    adviceIcon: 'rule',
    confidenceIcon: 'help_outline',
  },
  neutral: {
    key: 'neutral',
    label: 'Unverified',
    headline: 'Insufficient Evidence to Confirm Reliability',
    solidBadge: 'bg-light-inverse-surface text-light-inverse-on-surface',
    softBadge: 'bg-light-surface-container-high text-light-on-surface',
    gaugeStroke: 'text-light-outline',
    textAccent: 'text-light-on-surface-variant',
    adviceBox:
      'bg-light-surface-container border-light-outline-variant text-light-on-surface',
    adviceIcon: 'help',
    confidenceIcon: 'info',
  },
};

export function normalizeVerdictKey(verdict) {
  const v = String(verdict || '').trim().toLowerCase();
  if (v.includes('real') || v.includes('credible') || v.includes('true')) return 'real';
  if (v.includes('fake') || v.includes('false') || v.includes('fabricat')) return 'fake';
  if (v.includes('mislead')) return 'misleading';
  if (v.includes('mixed') || v.includes('partial')) return 'mixed';
  return 'neutral';
}

export function getVerdictStyle(verdict) {
  const key = normalizeVerdictKey(verdict);
  const preset = VERDICT_STYLES[key] || VERDICT_STYLES.neutral;
  return {
    ...preset,
    displayLabel: verdict || preset.label,
  };
}

export function formatInputType(inputType) {
  const type = String(inputType || '').toUpperCase();
  if (type === 'URL') return { label: 'URL', icon: 'link' };
  if (type === 'HEADLINE') return { label: 'Short Claim', icon: 'short_text' };
  if (type === 'ARTICLE_TEXT') return { label: 'Full Article', icon: 'article' };
  return { label: inputType || 'Text', icon: 'edit_note' };
}

export function formatProcessingTime(ms) {
  if (typeof ms !== 'number' || Number.isNaN(ms)) return '—';
  return `${Math.round(ms).toLocaleString()}ms`;
}

export function formatRelativeTime(timestamp) {
  if (!timestamp) return 'Recently';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return 'Recently';
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function getDomainRatingBadge(rating) {
  const r = String(rating || '').toLowerCase();
  if (r.includes('high') || r.includes('credible') || r.includes('reliable')) {
    return 'bg-verdict-real-container text-on-verdict-real-container';
  }
  if (r.includes('questionable') || r.includes('low') || r.includes('fake') || r.includes('satire')) {
    return 'bg-verdict-fake-container text-on-verdict-fake-container';
  }
  if (r.includes('mixed') || r.includes('bias') || r.includes('moderate')) {
    return 'bg-verdict-mixed-container text-on-verdict-mixed-container';
  }
  return 'bg-light-surface-container text-light-on-surface-variant';
}

export function getAnalysisTitle(item) {
  if (!item) return 'Untitled Analysis';
  if (item.article_metadata?.title) return item.article_metadata.title;
  if (item.key_claims && item.key_claims.length > 0) return item.key_claims[0];
  if (item.summary) {
    const firstSentence = item.summary.split(/(?<=[.!?])\s+/)[0];
    return firstSentence.length > 110 ? `${firstSentence.slice(0, 107)}...` : firstSentence;
  }
  if (item.source_url) return item.source_url;
  return 'Forensic Verification Report';
}

export function buildSummaryClipboardText(result) {
  if (!result) return '';
  const lines = [
    `TruthLens Verification Report`,
    `Verdict: ${result.verdict} (${result.credibility_score}/100 • ${result.confidence} Confidence)`,
  ];
  if (result.article_metadata?.title) {
    lines.push(`Article: ${result.article_metadata.title}`);
  }
  if (result.domain_info?.domain) {
    lines.push(`Domain: ${result.domain_info.domain} (${result.domain_info.rating}, ${result.domain_info.bias})`);
  }
  if (result.summary) lines.push(`\nSummary:\n${result.summary}`);
  if (result.advice) lines.push(`\nRecommended Action:\n${result.advice}`);
  if (result.red_flags?.length) {
    lines.push(`\nRed Flags:\n${result.red_flags.map((f) => `- ${f}`).join('\n')}`);
  }
  if (result.credible_signals?.length) {
    lines.push(`\nCredible Signals:\n${result.credible_signals.map((s) => `- ${s}`).join('\n')}`);
  }
  return lines.join('\n');
}
