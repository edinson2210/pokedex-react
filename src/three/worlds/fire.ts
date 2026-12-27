import type { CreateWorld } from '../types'
import { base, camera, fbm, finish, particles, rocks, sky, smooth, terrain } from './kit'
import type { Height } from './kit'

/** Where the volcano is */
const VX = -15
const VZ = -36

const height: Height = (x, z) => {
  const r = Math.hypot(x, z)
  const d = Math.hypot(x - VX, z - VZ)
  const cone = d < 2.4 ? 15 - (2.4 - d) * 0.8 : 19.5 * Math.exp(-d / 9.2)
  const ground = smooth(2.6, 12, r) * (fbm(x * 0.22, z * 0.22) - 0.32) * 4.2
  return camera(z, ground + cone * smooth(8, 20, r) - 0.02)
}

/** Cooled lava with glowing cracks, and a volcano */
const create: CreateWorld = (quality) => {
  const scene = base(quality, {
    fog: '#4a1710',
    density: 0.02,
    hemi: ['#ff9a6a', '#3a1008', 0.9],
    key: ['#ffd2a4', 3.2, [3, 5, 5]],
    points: [
      ['#ff4a10', 26, [-2.6, 0.5, -1.8]],
      ['#ff7a20', 18, [2.8, 0.4, -1.4]],
    ],
  })
  scene.add(
    sky({
      top: '#160a12',
      mid: '#5a1a14',
      low: '#c8431a',
      sun: [-0.42, 0.2, -1],
      sunColor: '#ff7a30',
      sunSize: 0.001,
      halo: 0.7,
      clouds: 0.85,
      cloudColor: '#8a3020',
    }),
    terrain(
      quality,
      height,
      '#241d20',
      `
    float d0=length(wp.xz-vec2(${VX}.,${VZ}.));float cone=1.-smoothstep(5.,17.,d0);
    float cr=cracks(wp.xz*.62+fbm(wp.xz*1.3)*.55);
    float w=mix(.05,.13,smoothstep(1.4,6.,length(wp.xz)));
    float heat=.45+.55*sin(time*.7+fbm(wp.xz*.7+time*.06)*9.);
    float lava=(1.-smoothstep(0.,w,cr))*(1.-cone);
    float glow=(1.-smoothstep(0.,w*4.5,cr))*(1.-cone);
    float an=atan(wp.x-(${VX}.),wp.z-(${VZ}.));
    lava+=cone*smoothstep(.56,.72,noise(vec2(an*4.5,d0*.16-time*.05)+fbm(wp.xz*.4)))*1.3;
    lava+=(1.-smoothstep(1.6,3.1,d0))*2.;
    diffuseColor.rgb*=.55+.9*fbm(wp.xz*3.);
    totalEmissiveRadiance+=vec3(1.9,.34,.03)*lava*(.7+heat)+vec3(.5,.05,.0)*glow*glow*(.4+heat*.6);`,
    ),
    rocks({ count: 46, color: '#2a2023', min: 5, max: 20, size: 0.75, height }),
    particles(quality, {
      count: 420,
      color: '#ff5a14',
      color2: '#ffc060',
      size: 6,
      spread: 9,
      height: 6,
      speed: 0.7,
      sway: 0.5,
    }),
  )
  return finish(scene, { lift: 0, float: 0, bloom: 0.3 })
}

export default create
