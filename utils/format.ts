export function timeAgo(dateString: string): string {
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return 'Recently';
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  const units: [number, string][] = [
    [31536000, 'year'],
    [2592000, 'month'],
    [86400, 'day'],
    [3600, 'hour'],
    [60, 'min'],
  ];
  for (const [divisor, label] of units) {
    const count = Math.floor(seconds / divisor);
    if (count >= 1) return `${count} ${label}${count === 1 ? '' : 's'} ago`;
  }
  return 'Just now';
}

export function formatPrice(price?: number): string {
  if (!price || price <= 0) return 'Free';
  return `$${price.toFixed(2)}`;
}

export function formatCount(value?: number): string {
  const n = Math.max(0, Number(value) || 0);
  if (n < 1000) return String(Math.floor(n));
  if (n < 1_000_000) {
    const k = n / 1000;
    return `${k >= 100 ? Math.floor(k) : Number(k.toFixed(1))}K`;
  }
  if (n < 1_000_000_000) {
    const m = n / 1_000_000;
    return `${m >= 100 ? Math.floor(m) : Number(m.toFixed(1))}M`;
  }
  const b = n / 1_000_000_000;
  return `${b >= 100 ? Math.floor(b) : Number(b.toFixed(1))}B`;
}

export function estimateReadingTime(content: string): string {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  const mins = Math.max(1, Math.ceil(words / 200));
  return `${mins} min read`;
}

export function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}
