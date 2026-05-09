<script setup lang="ts">
import { computed } from 'vue'
import type { TimeseriesPoint } from '@/api/stats'
import { formatTime } from '@/lib/format'

const props = defineProps<{
  points: TimeseriesPoint[]
  height?: number
}>()

const W = 800
const H = computed(() => props.height ?? 240)
const PAD = { top: 16, right: 16, bottom: 28, left: 40 }

interface PlotData {
  successPath: string
  errorPath: string
  yMax: number
  xTicks: { x: number; label: string }[]
  yTicks: { y: number; label: string }[]
  empty: boolean
}

const plot = computed<PlotData>(() => {
  const pts = props.points
  if (!pts.length) {
    return { successPath: '', errorPath: '', yMax: 1, xTicks: [], yTicks: [], empty: true }
  }
  const innerW = W - PAD.left - PAD.right
  const innerH = H.value - PAD.top - PAD.bottom

  const yMaxRaw = Math.max(1, ...pts.map((p) => Math.max(p.success, p.error)))
  const yMax = niceCeil(yMaxRaw)

  const xAt = (i: number) => PAD.left + (pts.length === 1 ? innerW / 2 : (i / (pts.length - 1)) * innerW)
  const yAt = (v: number) => PAD.top + innerH - (v / yMax) * innerH

  const buildPath = (key: 'success' | 'error') =>
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(p[key]).toFixed(1)}`).join(' ')

  const tickCount = Math.min(6, pts.length)
  const xTicks = Array.from({ length: tickCount }, (_, i) => {
    const idx = Math.round(((pts.length - 1) * i) / Math.max(1, tickCount - 1))
    return { x: xAt(idx), label: formatTime(pts[idx].t) }
  })

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((r) => ({
    y: PAD.top + innerH - r * innerH,
    label: String(Math.round(yMax * r)),
  }))

  return {
    successPath: buildPath('success'),
    errorPath: buildPath('error'),
    yMax,
    xTicks,
    yTicks,
    empty: false,
  }
})

function niceCeil(n: number): number {
  if (n <= 1) return 1
  const exp = Math.pow(10, Math.floor(Math.log10(n)))
  const f = n / exp
  const nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10
  return nice * exp
}
</script>

<template>
  <div class="chart-wrap">
    <svg :viewBox="`0 0 ${W} ${H}`" preserveAspectRatio="none" class="chart">
      <!-- Y grid + labels -->
      <g class="grid">
        <line
          v-for="(t, i) in plot.yTicks"
          :key="`y-${i}`"
          :x1="PAD.left"
          :x2="W - PAD.right"
          :y1="t.y"
          :y2="t.y"
        />
        <text v-for="(t, i) in plot.yTicks" :key="`yl-${i}`" :x="PAD.left - 6" :y="t.y + 4" text-anchor="end">
          {{ t.label }}
        </text>
      </g>

      <!-- X labels -->
      <g class="axis">
        <text v-for="(t, i) in plot.xTicks" :key="`xl-${i}`" :x="t.x" :y="H - 8" text-anchor="middle">
          {{ t.label }}
        </text>
      </g>

      <!-- Series -->
      <path :d="plot.successPath" class="line line-success" fill="none" />
      <path :d="plot.errorPath" class="line line-error" fill="none" />

      <text v-if="plot.empty" :x="W / 2" :y="H / 2" text-anchor="middle" class="empty">暂无数据</text>
    </svg>

    <div class="legend">
      <span class="dot dot-success" /> 成功
      <span class="dot dot-error" /> 错误
    </div>
  </div>
</template>

<style scoped>
.chart-wrap {
  width: 100%;
}
.chart {
  width: 100%;
  height: auto;
  display: block;
}
.grid line {
  stroke: var(--color-border-2);
  stroke-dasharray: 2 3;
}
.grid text,
.axis text {
  font-size: 11px;
  fill: var(--color-text-3);
}
.line {
  stroke-width: 1.5;
}
.line-success {
  stroke: rgb(var(--success-6));
}
.line-error {
  stroke: rgb(var(--danger-6));
}
.empty {
  font-size: 13px;
  fill: var(--color-text-3);
}
.legend {
  margin-top: 8px;
  font-size: 12px;
  color: var(--color-text-2);
  display: flex;
  gap: 16px;
  align-items: center;
}
.dot {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  margin-right: 4px;
  vertical-align: middle;
}
.dot-success {
  background: rgb(var(--success-6));
}
.dot-error {
  background: rgb(var(--danger-6));
}
</style>
