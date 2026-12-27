import { Color, Vector2 } from 'three'
import type { MeshStandardMaterial, Texture } from 'three'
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
  /** 0: it can be recognised. 1: only its shape. 2: that shape as a mask, for `uMask`. */
  uVeil: { value: number }
  /** Where its shape is on screen, to find its outline: nothing inside it can be told apart */
  uMask: { value: Texture | null }
  /** Size of the drawing, in pixels */
  uScreen: { value: Vector2 }
  /** Its feet and its top on screen, in pixels from the bottom */
  uSpan: { value: Vector2 }
}

export const hologramUniforms = (): HologramUniforms => ({
  uOn: { value: 1 },
  uSweep: { value: -9 },
  uShow: { value: 0 },
  uTint: { value: new Color('#3cc8ff') },
  uVeil: { value: 0 },
  uMask: { value: null },
  uScreen: { value: new Vector2(1, 1) },
  uSpan: { value: new Vector2(0, 1) },
})

/**
 * The bloom takes for a lamp whatever is brighter than 1, and the light of a world takes white and
 * pale skins over it. What somebody reflects gets near 1 and never there: from `from` on it is
 * squeezed into `room`. Only what it gives off by itself, such as fire, may glow.
 */
export const REFLECTED = { from: 0.62, room: 0.34 }

/** The same as in the shader, for its tests */
export function reflected(light: number): number {
  const { from, room } = REFLECTED
  return light <= from ? light : from + room * (1 - Math.exp((from - light) / room))
}

const SQUEEZE = `{vec3 lit=outgoingLight-totalEmissiveRadiance;
  float bright=dot(lit,vec3(.2126,.7152,.0722)),over=max(bright-${REFLECTED.from},0.);
  if(over>0.)lit*=(${REFLECTED.from}+${REFLECTED.room}*(1.-exp(-over/${REFLECTED.room})))/bright;
  outgoingLight=lit+totalEmissiveRadiance;}`

/** `fire` paints the grey masks of flames; `picture` is flat, so its hologram needs its own glow */
export type Surface = 'plain' | 'fire' | 'picture'

/** Turns the grey masks of a fire shader into fire. See `isFireMask` in models.ts. */
const FIRE = `float heat=smoothstep(.05,.95,diffuseColor.r);
  float lick=.5+.5*sin(hW.y*9.-time*7.+sin(hW.x*7.+time*3.)*1.6);
  heat=clamp(heat*.75+lick*.3,0.,1.);
  vec3 fire=mix(vec3(.72,.07,.004),mix(vec3(.95,.26,.01),vec3(1.2,.72,.16),smoothstep(.5,1.,heat)),smoothstep(0.,.5,heat));
  diffuseColor.rgb=fire*.2;`

/**
 * The shape of somebody in disguise. Everything comes from the position on screen and nothing from
 * the surface, or the arms, the eyes and the mouth would draw themselves over the body.
 */
const VEIL = `if(uVeil>1.5){gl_FragColor=vec4(1.);return;}
  vec2 at=gl_FragCoord.xy/uScreen;
  float near=0.,far=0.;
  for(int i=0;i<12;i++){
    float a=float(i)*.5236;
    vec2 d=vec2(cos(a)*uScreen.y/uScreen.x,sin(a));
    near+=texture2D(uMask,at+d*.0045).r;
    far+=texture2D(uMask,at+d*.017).r;
  }
  float rim=1.-near/12.,glow=1.-far/12.;
  float up=clamp((gl_FragCoord.y-uSpan.x)/max(uSpan.y-uSpan.x,1.),0.,1.);
  float rows=.9+.1*sin(gl_FragCoord.y/uScreen.y*620.-time*5.);
  hc=(uTint*mix(.62,.36,up)+uTint*glow*.55+(uTint+.25)*smoothstep(.12,.62,rim)*1.5+uTint*(1.-uShow)*1.4)*rows;
  ha=1.;`

/** Adds the hologram to a standard material. It costs nothing visible once `uOn` is 0. */
export function addHologram(
  material: MeshStandardMaterial,
  uniforms: HologramUniforms,
  surface: Surface = 'plain',
): void {
  const fire = surface === 'fire'
  // Whoever copies it for a program that has no shaders has to paint it: see ar/arFile.ts
  material.userData.surface = surface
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
        '#include <common>\nvarying vec3 hW;uniform float uOn,uSweep,uShow,uVeil,time;uniform vec3 uTint;uniform vec2 uScreen,uSpan;uniform sampler2D uMask;',
      )
      .replace('#include <map_fragment>', `#include <map_fragment>\n${fire ? FIRE : ''}`)
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>\n${fire ? 'totalEmissiveRadiance+=fire*.95;' : ''}`,
      )
      .replace('#include <opaque_fragment>', `${SQUEEZE}\n#include <opaque_fragment>`)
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
          float ha=clamp(.5+fr*.5+lum*.3,0.,1.)*line;
          if(uVeil>0.){
            if(k>.5&&diffuseColor.a<.35)discard;
            ${VEIL}
          }
          gl_FragColor.rgb=mix(gl_FragColor.rgb,hc,k);
          gl_FragColor.a=mix(gl_FragColor.a,ha,k);
          gl_FragColor.rgb+=uTint*3.*(1.-smoothstep(0.,.035,abs(hW.y-uSweep)));
        }`,
      )
  }
  // three tells patched materials apart by the source of the function, equal for all the variants
  material.customProgramCacheKey = () => `hologram ${surface}`
}
