export function formatDate(dateStr: string | undefined, opts: Intl.DateTimeFormatOptions = {}): string {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', ...opts });
}

export function formatLongDate(dateStr: string | undefined): string {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

export function getLatestSubmissionDate(submissions: { submission_status_date: string }[] | undefined): string {
  if (!submissions || submissions.length === 0) return 'N/A';
  try {
    const latest = submissions
      .map((s) => new Date(s.submission_status_date))
      .reduce((a, b) => (a > b ? a : b));
    return formatDate(latest.toISOString());
  } catch {
    return 'N/A';
  }
}

export function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return text.slice(0, max).trimEnd() + '…';
}
