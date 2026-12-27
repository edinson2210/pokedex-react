import { Color } from 'three'
import type { MeshStandardMaterial } from 'three'
import { time } from './worlds/kit'

/** What the hologram shader of one subject reads, shared by all its materials */
export interface HologramUniforms {
  /** 1 while any of it is a hologram */
  uOn: { value: number }
  /** World height of the scan line: colours below, hologram above */
  uSweep: { value: number }
  /** How much of it the projector has drawn, 0 to 1 */
  uShow: { value: number }
  uTint: { value: Color }
}

export const hologramUniforms = (): HologramUniforms => ({
  uOn: { value: 1 },
  uSweep: { value: -9 },
  uShow: { value: 0 },
  uTint: { value: new Color('#3cc8ff') },
})

/** `fire` paints the grey masks of flames; `picture` is flat, so its hologram needs its own glow */
export type Surface = 'plain' | 'fire' | 'picture'

/** Turns the grey masks of a fire shader into fire. See `isFireMask` in models.ts. */
const FIRE = `float heat=smoothstep(.05,.95,diffuseColor.r);
  float lick=.5+.5*sin(hW.y*9.-time*7.+sin(hW.x*7.+time*3.)*1.6);
  heat=clamp(heat*.75+lick*.3,0.,1.);
  vec3 fire=mix(vec3(.72,.07,.004),mix(vec3(.95,.26,.01),vec3(1.2,.72,.16),smoothstep(.5,1.,heat)),smoothstep(0.,.5,heat));
  diffuseColor.rgb=fire*.2;`

/** Adds the hologram to a standard material. It costs nothing visible once `uOn` is 0. */
export function addHologram(
  material: MeshStandardMaterial,
  uniforms: HologramUniforms,
  surface: Surface = 'plain',
): void {
  const fire = surface === 'fire'
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms, { time })
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 hW;uniform float uOn,uShow,time;',
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        hW=(inverse(viewMatrix)*mvPosition).xyz;
        float gl=step(.992-.25*(1.-uShow),fract(sin(floor(time*7.)*12.9)*4375.))*step(.5,fract(hW.y*2.3+time))*uOn;
        gl_Position.x+=gl*.05*gl_Position.w;`,
      )
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 hW;uniform float uOn,uSweep,uShow,time;uniform vec3 uTint;',
      )
      .replace('#include <map_fragment>', `#include <map_fragment>\n${fire ? FIRE : ''}`)
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>\n${fire ? 'totalEmissiveRadiance+=fire*.95;' : ''}`,
      )
      .replace(
        '#include <dithering_fragment>',
        `#include <dithering_fragment>
        if(uOn>0.){
          float band=fract(sin(floor(hW.y*64.)*12.9898)*43758.5453);
          if(uShow<1.&&band>uShow*1.1)discard;
          float k=smoothstep(uSweep-.02,uSweep+.02,hW.y);
          float fr=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),2.);
          float lum=dot(gl_FragColor.rgb,vec3(.3,.59,.11));
          float line=.72+.28*sin(hW.y*190.-time*6.);
          vec3 hc=(mix(uTint*(lum*1.7+${surface === 'picture' ? '.34' : '.05'}),gl_FragColor.rgb,.4)+uTint*(fr*1.5+(1.-uShow)*.9))*line;
          gl_FragColor.rgb=mix(gl_FragColor.rgb,hc,k);
          gl_FragColor.a=mix(gl_FragColor.a,clamp(.5+fr*.5+lum*.3,0.,1.)*line,k);
          gl_FragColor.rgb+=uTint*3.*(1.-smoothstep(0.,.035,abs(hW.y-uSweep)));
        }`,
      )
  }
  // three tells patched materials apart by the source of the function, equal for all the variants
  material.customProgramCacheKey = () => `hologram ${surface}`
}
