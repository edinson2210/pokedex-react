// Mr. Rime
import { eye, line, mix } from '../paint.mjs'

const [NIGHT, BLUE, ICE, SKIN] = ['#4b4169', '#4c86ea', '#82caf0', '#fbdadd']

export default {
  file: 'pm0866_00_31',
  look: '0,0.74,0.3,0.5',
  pose: { turn: { RArm: [0, 0, -28], RForeArm: [0, 10, -40], LArm: [0, -8, -14] } },
  size: ({ material }) => (/Eye/.test(material) ? 1024 : 512),
  paint({ node, material }, p) {
    const x = Math.abs(p.x)
    if (/Eye/.test(material)) {
      return eye(SKIN, x, p.y, {
        at: [0.071, 0.746],
        white: [0.038, 0.046],
        iris: [0.022, 0.028, '#f3c230', -0.004],
        pupil: [0.0085, 0.0125, '#fff4c4', -0.004],
        edge: [0.004, '#3a3350'],
      })
    }
    if (material === 'BodyVco01') return '#b8476b'
    if (material === 'BodyVco00') return '#f2b93a'
    if (material === 'Mouth') return '#ffffff'
    if (material === 'Body03') return '#fdfdfd'
    if (material === 'Body02') return SKIN
    if (/Env/.test(material)) return ICE
    if (material === 'Body00')
      return /Legs/.test(node) &&
        p.z > 0.2 &&
        line(
          p.x,
          0,
          [
            [0, -1],
            [0, 1],
          ],
          0.004,
          0.001,
        ) > 0.5
        ? '#2f58ad'
        : BLUE
    return NIGHT
  },
  move({ material }, p) {
    // Its cane waits behind in the file
    if (material === 'BodyEnvVco') {
      p.x += 0.5
      p.z += 0.62
      p.y -= 0.19
    }
  },
}
