// Without anything of three: the page without 3D draws it too.

/** Pixels of the drawing. The child stands from its lower edge to the upper one. */
export const SIZE = { width: 256, height: 512 }

type Point = [number, number]

/** A child that waves, in the light of the projector */
export function drawChild(): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  Object.assign(canvas, SIZE)
  const c = canvas.getContext('2d')
  if (!c) return canvas
  c.lineCap = c.lineJoin = 'round'
  /** All the parts together, `more` pixels fatter */
  const body = (more: number) => {
    const ball = (x: number, y: number, rx: number, ry: number) => {
      c.beginPath()
      c.ellipse(x, y, rx + more, ry + more, 0, 0, Math.PI * 2)
      c.fill()
    }
    const limb = (thick: number, [x, y]: Point, [bx, by]: Point, [ex, ey]: Point) => {
      c.lineWidth = thick + more * 2
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(bx, by, ex, ey)
      c.stroke()
    }
    // Head and ears, with a tuft of hair
    ball(126, 66, 43, 46)
    ball(84, 72, 9, 12)
    ball(168, 72, 9, 12)
    limb(16, [112, 26], [128, 10], [150, 18])
    limb(26, [126, 106], [126, 116], [126, 134])
    // A shirt with short sleeves, and wide shorts
    c.lineWidth = 34 + more * 2
    c.beginPath()
    c.moveTo(108, 148)
    c.lineTo(144, 148)
    c.lineTo(152, 252)
    c.lineTo(100, 252)
    c.closePath()
    c.stroke()
    c.fill()
    limb(36, [100, 150], [86, 162], [80, 182])
    limb(36, [152, 150], [172, 152], [182, 138])
    limb(46, [107, 262], [104, 300], [102, 326])
    limb(46, [145, 262], [150, 300], [152, 326])
    // One arm down and the other up, with their hands
    limb(20, [80, 182], [66, 214], [66, 246])
    ball(66, 256, 13, 14)
    limb(20, [182, 138], [206, 112], [208, 78])
    ball(209, 64, 14, 15)
    // Legs and shoes
    limb(27, [102, 326], [100, 400], [102, 470])
    limb(27, [152, 326], [156, 400], [154, 470])
    limb(26, [102, 493], [94, 492], [84, 493])
    limb(26, [154, 493], [162, 492], [172, 493])
  }
  c.fillStyle = c.strokeStyle = '#f2fcff'
  body(4)
  const inside = c.createLinearGradient(0, 0, 0, SIZE.height)
  inside.addColorStop(0, '#39b7ec')
  inside.addColorStop(1, '#11638f')
  c.fillStyle = c.strokeStyle = inside
  body(-1.5)
  // The lines of the projector
  c.globalCompositeOperation = 'source-atop'
  c.fillStyle = 'rgb(200 244 255 / 0.13)'
  for (let y = 2; y < SIZE.height; y += 9) c.fillRect(0, y, SIZE.width, 3)
  return canvas
}
