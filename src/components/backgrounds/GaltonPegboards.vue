<template>
  <div ref="containerLeftRef" class="galton-container left">
    <canvas ref="canvasLeftRef" class="galton-canvas"></canvas>
  </div>
  <div ref="containerRightRef" class="galton-container right">
    <canvas ref="canvasRightRef" class="galton-canvas"></canvas>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue'

const containerLeftRef = ref(null)
const containerRightRef = ref(null)
const canvasLeftRef = ref(null)
const canvasRightRef = ref(null)

const NUM_ROWS = 10
const PEG_SPACING = 16
const DROP_RATE = 12
const MAX_MARBLES = 80

class GaltonBoard {
  constructor(canvas, ctx, width, height) {
    this.canvas = canvas
    this.ctx = ctx
    this.width = width
    this.height = height
    this.pegs = []
    this.marbles = []
    this.bins = []
    this.numBins = NUM_ROWS + 1
    this.binWidth = PEG_SPACING
    this.binStartX = 0
    this.maxBinCount = 0
    this.frameCount = 0
    this.pegSpacingY = PEG_SPACING * (Math.sqrt(3) / 2)
    this.animationId = null

    this.resetSimulation()
  }

  resetSimulation() {
    this.pegs = []
    this.marbles = []
    this.bins = Array(this.numBins).fill(0)
    this.maxBinCount = 0
    this.binStartX = this.width / 2 - (this.numBins * this.binWidth) / 2
    const startY = 50

    for (let r = 0; r < NUM_ROWS; r++) {
      for (let i = 0; i <= r; i++) {
        const x = this.width / 2 + (i - r / 2) * PEG_SPACING
        const y = startY + r * this.pegSpacingY
        this.pegs.push({ x, y, r: 3 })
      }
    }
  }

  draw() {
    const ctx = this.ctx
    ctx.fillStyle = '#f5f0e1'
    ctx.fillRect(0, 0, this.width, this.height)

    // Pegs
    ctx.strokeStyle = '#64503c'
    ctx.lineWidth = 1.2
    for (const peg of this.pegs) {
      ctx.beginPath()
      ctx.arc(peg.x, peg.y, peg.r, 0, Math.PI * 2)
      ctx.stroke()
    }

    // Drop marbles
    this.frameCount++
    if (this.frameCount % DROP_RATE === 0 && this.marbles.length < MAX_MARBLES) {
      this.marbles.push({
        x: this.width / 2 + (Math.random() * 4 - 2),
        y: 25,
        vx: 0,
        vy: 1.2,
        r: 3.5,
      })
    }

    ctx.fillStyle = '#281e14'
    for (let i = this.marbles.length - 1; i >= 0; i--) {
      const m = this.marbles[i]
      m.vy += 0.18
      m.x += m.vx
      m.y += m.vy
      m.vx *= 0.98

      for (const peg of this.pegs) {
        const dx = m.x - peg.x
        const dy = m.y - peg.y
        const d = Math.sqrt(dx * dx + dy * dy)
        if (d < m.r + peg.r) {
          const nx = dx / d
          const ny = dy / d
          m.x = peg.x + nx * (m.r + peg.r)
          m.y = peg.y + ny * (m.r + peg.r)
          const dot = m.vx * nx + m.vy * ny
          m.vx = (m.vx - 2 * dot * nx) * 0.4
          m.vy = (m.vy - 2 * dot * ny) * 0.4
          m.vx += (Math.random() * 0.8 - 0.4)
        }
      }

      const baseY = this.height - 35
      if (m.y > baseY) {
        const binIndex = Math.floor((m.x - this.binStartX) / this.binWidth)
        if (binIndex >= 0 && binIndex < this.numBins) {
          this.bins[binIndex]++
          if (this.bins[binIndex] > this.maxBinCount) {
            this.maxBinCount = this.bins[binIndex]
          }
        }
        this.marbles.splice(i, 1)
        continue
      }

      ctx.beginPath()
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2)
      ctx.fill()
    }

    // Histogram
    const baseY = this.height - 35
    const wallY = baseY - 18
    ctx.strokeStyle = '#64503c'
    ctx.lineWidth = 1
    for (let i = 0; i <= this.numBins; i++) {
      const x = this.binStartX + i * this.binWidth
      ctx.beginPath()
      ctx.moveTo(x, wallY)
      ctx.lineTo(x, baseY)
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.moveTo(this.binStartX, baseY)
    ctx.lineTo(this.binStartX + (this.numBins * this.binWidth), baseY)
    ctx.stroke()

    ctx.fillStyle = '#826450'
    const triangleBottom = 50 + (NUM_ROWS * this.pegSpacingY)
    const availableHeight = (this.height - 35) - triangleBottom - 25
    let scaleH = 3.5
    if (this.maxBinCount * scaleH > availableHeight && this.maxBinCount > 0) {
      scaleH = availableHeight / this.maxBinCount
    }
    for (let i = 0; i < this.numBins; i++) {
      const x = this.binStartX + i * this.binWidth
      const h = this.bins[i] * scaleH
      if (h > 0) {
        ctx.fillRect(x + 2, baseY - h, this.binWidth - 4, Math.max(h, 1))
      }
    }
  }

  animate() {
    this.draw()
    this.animationId = requestAnimationFrame(() => this.animate())
  }

  resize(width, height) {
    this.width = width
    this.height = height
    this.canvas.width = width
    this.canvas.height = height
    this.resetSimulation()
  }

  destroy() {
    if (this.animationId) cancelAnimationFrame(this.animationId)
  }
}

let boardLeft = null
let boardRight = null
let resizeObserverLeft = null
let resizeObserverRight = null

function initBoard(containerRef, canvasRef) {
  const container = containerRef.value
  const canvas = canvasRef.value
  if (!container || !canvas) return

  const parent = container.parentElement
  if (!parent) return

  const rect = parent.getBoundingClientRect()
  const width = Math.max(rect.width, 300)
  const height = Math.max(rect.height, 350)
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')

  const board = new GaltonBoard(canvas, ctx, width, height)
  board.animate()

  const observer = new ResizeObserver(() => {
    const r = parent.getBoundingClientRect()
    board.resize(Math.max(r.width, 300), Math.max(r.height, 350))
  })
  observer.observe(parent)

  return { board, observer }
}

onMounted(() => {
  nextTick(() => {
    boardLeft = initBoard(containerLeftRef, canvasLeftRef)
    boardRight = initBoard(containerRightRef, canvasRightRef)
  })
})

onBeforeUnmount(() => {
  if (boardLeft) { boardLeft.board.destroy(); boardLeft.observer.disconnect() }
  if (boardRight) { boardRight.board.destroy(); boardRight.observer.disconnect() }
})
</script>

<style scoped>
.galton-container {
  position: absolute;
  top: 0;
  width: 50%;
  height: 100%;
  z-index: 0;
  pointer-events: auto;
  overflow: hidden;
}

.galton-container.left {
  left: 0;
}

.galton-container.right {
  right: 0;
}

.galton-canvas {
  width: 100% !important;
  height: 100% !important;
  display: block;
}
</style>
