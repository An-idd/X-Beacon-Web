const dateTimeFmt = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
})

const timeFmt = new Intl.DateTimeFormat('zh-CN', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

export function formatDateTime(input: string | Date | number | null | undefined): string {
  if (input === null || input === undefined || input === '') return '-'
  const d = input instanceof Date ? input : new Date(input)
  if (Number.isNaN(d.getTime())) return '-'
  return dateTimeFmt.format(d)
}

export function formatTime(input: string | Date | number): string {
  const d = input instanceof Date ? input : new Date(input)
  return timeFmt.format(d)
}

export function microUsdToUsd(micro: number): number {
  return micro / 1_000_000
}

export function formatUsd(micro: number, fractionDigits = 4): string {
  const usd = microUsdToUsd(micro)
  return `$${usd.toFixed(fractionDigits)}`
}

export function formatPercent(numerator: number, denominator: number, fractionDigits = 2): string {
  if (denominator <= 0) return '0%'
  return `${((numerator / denominator) * 100).toFixed(fractionDigits)}%`
}

export function formatLatencyMs(seconds: number): string {
  return `${(seconds * 1000).toFixed(0)} ms`
}

export function shortId(id: string, len = 8): string {
  if (!id) return ''
  return id.length > len ? id.slice(0, len) : id
}
