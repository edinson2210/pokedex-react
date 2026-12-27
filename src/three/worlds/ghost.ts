import {
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Shape,
} from 'three'
import type { Object3D } from 'three'
import type { CreateWorld } from '../types'
import { base, finish, hills, particles, rnd, sky, terrain } from './kit'
import type { Triple } from './kit'

const height = hills(3, 0.2, 0.3, 2.2, 12)

const TREES: Triple[] = [
  [-4.6, -5, 2.6],
  [4.8, -6.5, 3],
  [-8.5, -10, 3.4],
  [9.5, -11, 3.2],
  [1.6, -14, 3.4],
  [-3.4, -15, 3],
]
const TOMBS: Triple[] = [
  [-2.9, -2.4, 0.2],
  [3.2, -2.9, -0.25],
  [-5.6, -3.6, 0.35],
  [1.9, -5, 0.1],
  [5.8, -4.6, -0.4],
  [-1.9, -6, -0.1],
]

/** Adds a limb and its branches as empty objects: only their matrices matter */
function grow(parent: Object3D, length: number, radius: number, depth: number, seed: number): void {
  const limb = new Group()
  limb.name = 'limb'
  limb.scale.set(radius, length, radius)
  parent.add(limb)
  if (depth === 0) return
  for (let i = 0; i < 3; i++) {
    const branch = new Group()
    branch.position.y = length * (0.62 + i * 0.16)
    branch.rotation.set(0.5 + rnd(seed, i) * 0.6, rnd(seed + 3, i) * 6.28, 0, 'YXZ')
    parent.add(branch)
    const next = length * (0.52 + rnd(seed, i + 5) * 0.2)
    grow(branch, next, radius * 0.52, depth - 1, seed * 1.7 + i)
  }
}

function leaflessTrees(): InstancedMesh {
  const forest = new Group()
  for (const [x, z, length] of TREES) {
    const tree = new Group()
    tree.position.set(x, height(x, z) - 0.1, z)
    grow(tree, length, length * 0.075, 3, x * 3 + 50)
    forest.add(tree)
  }
  forest.updateMatrixWorld(true)
  const limbs: Matrix4[] = []
  forest.traverse((o) => {
    if (o.name === 'limb') limbs.push(o.matrixWorld)
  })
  // One draw call instead of 240
  const mesh = new InstancedMesh(
    new CylinderGeometry(0.6, 1, 1, 6).translate(0, 0.5, 0),
    new MeshStandardMaterial({ color: '#17101f', roughness: 1 }),
    limbs.length,
  )
  limbs.forEach((matrix, i) => mesh.setMatrixAt(i, matrix))
  return mesh
}

function tombs(): Group {
  const outline = new Shape()
  outline.moveTo(-0.3, 0)
  outline.lineTo(-0.3, 0.65)
  outline.absarc(0, 0.65, 0.3, Math.PI, 0, true)
  outline.lineTo(0.3, 0)
  const geometry = new ExtrudeGeometry(outline, {
    depth: 0.14,
    bevelSize: 0.02,
    bevelThickness: 0.02,
    bevelSegments: 2,
  })
  const material = new MeshStandardMaterial({ color: '#5a5470', roughness: 0.95 })
  const group = new Group()
  for (const [x, z, turn] of TOMBS) {
    const stone = new Mesh(geometry, material)
    stone.position.set(x, height(x, z) - 0.06, z)
    stone.rotation.set(-0.06, turn, turn * 0.25)
    stone.castShadow = true
    group.add(stone)
  }
  return group
}

/** A graveyard under a huge moon, with creeping mist */
const create: CreateWorld = (quality) => {
  const scene = base(quality, {
    fog: '#2a1a4a',
    density: 0.042,
    hemi: ['#a890ff', '#1c1034', 1.1],
    key: ['#d8d0ff', 2.6, [2, 5, 5]],
    points: [
      ['#b040ff', 24, [-2.4, 1.2, -1.8]],
      ['#40ffd0', 9, [2.6, 0.6, -0.8]],
    ],
  })
  scene.add(
    sky({
      top: '#07040f',
      mid: '#1c1040',
      low: '#5a3a90',
      sun: [0.3, 0.2, -1],
      sunColor: '#e8dcff',
      sunSize: 0.09,
      halo: 0.35,
      clouds: 0.8,
      cloudColor: '#6a4aa0',
      stars: 1,
    }),
    terrain(
      quality,
      height,
      '#2c2440',
      `diffuseColor.rgb*=.5+.9*fbm(wp.xz*2.4);
    float mist=fbm(wp.xz*.55+vec2(time*.09,time*.04));totalEmissiveRadiance+=vec3(.16,.07,.34)*smoothstep(.4,.8,mist)*smoothstep(1.2,5.,length(wp.xz));`,
    ),
    leaflessTrees(),
    tombs(),
    particles(quality, {
      count: 90,
      color: '#a050ff',
      color2: '#50ffd8',
      size: 15,
      spread: 7,
      height: 3,
      speed: 0.16,
      sway: 0.7,
      inner: 1.4,
    }),
  )
  return finish(scene, { lift: 0.28, float: 0.05, bloom: 0.3 })
}

export default create
