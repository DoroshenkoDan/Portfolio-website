// UV lamp: adds a violet glow around the cursor to a standard three.js material
// and hidden prints that are visible only under the "lamp".
// All coordinates are in model space (before scale/position/rotation).

// one block of GLSL per print, so each print reads its own uniforms
function printCode(print, index) {
  const name = `uPrint${index}`;
  const dir = print.side === 'front' ? '1.0' : '-1.0';
  // seen from behind, x runs the other way, so back prints are mirrored to read correctly
  const mask = `texture2D(${name}Map, uv${index}).a`;
  return `
        vec2 uv${index} = vec2(
          0.5 + ${dir} * (vObjPos.x - ${name}Center.x) / ${name}Size.x,
          0.5 + (vObjPos.y - ${name}Center.y) / ${name}Size.y
        );
        float in${index} = step(0.0, uv${index}.x) * step(uv${index}.x, 1.0) * step(0.0, uv${index}.y) * step(uv${index}.y, 1.0);
        float face${index} = smoothstep(0.2, 0.6, ${dir} * normalize(vObjNormal).z);
        prints = max(prints, ${mask} * in${index} * face${index});`;
}

function printUniforms(prints) {
  return prints.map((print, index) => `
        uniform vec2 uPrint${index}Center;
        uniform vec2 uPrint${index}Size;
        ${print.type === 'image' ? `uniform sampler2D uPrint${index}Map;` : ''}`).join('');
}

export function applyUvLamp(material, uniforms, prints) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vObjPos;
        varying vec3 vObjNormal;`
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vObjPos = position;
        vObjNormal = normal;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform vec3 uLampPos;
        uniform float uLampRadius;
        uniform float uLampStrength;
        uniform float uTime;
        ${printUniforms(prints)}
        varying vec3 vObjPos;
        varying vec3 vObjNormal;

        float uvHash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        float uvNoise(vec3 p) {
          vec3 i = floor(p);
          vec3 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(uvHash(i), uvHash(i + vec3(1, 0, 0)), f.x),
                mix(uvHash(i + vec3(0, 1, 0)), uvHash(i + vec3(1, 1, 0)), f.x), f.y),
            mix(mix(uvHash(i + vec3(0, 0, 1)), uvHash(i + vec3(1, 0, 1)), f.x),
                mix(uvHash(i + vec3(0, 1, 1)), uvHash(i + vec3(1, 1, 1)), f.x), f.y),
            f.z);
        }
`
      )
      .replace(
        "#include <dithering_fragment>",
        `#include <dithering_fragment>

        // uneven edge that slowly "breathes"
        float d = distance(vObjPos, uLampPos);
        float radius = uLampRadius * (1.0 + (uvNoise(vObjPos * 40.0 + uTime * 0.4) - 0.5) * 0.3);
        float falloff = 1.0 - smoothstep(0.0, radius, d);
        float lamp = uLampStrength * falloff * falloff;
        // barely noticeable lamp flicker
        lamp *= 0.93 + 0.07 * sin(uTime * 37.0) * sin(uTime * 13.0);

        // the light itself comes from the SpotLight in the scene; this is just the "dark room":
        // while the lamp is on, everything outside the beam is dimmed
        gl_FragColor.rgb *= 1.0 - uLampStrength * 0.45 * (1.0 - clamp(lamp * 1.5, 0.0, 1.0));

        // fluorescent specks and dust on the fabric
        float speck = step(0.99, uvHash(floor(vObjPos * 300.0)));
        gl_FragColor.rgb += vec3(0.7, 0.6, 1.0) * speck * lamp * 2.0;

        float prints = 0.0;
        ${prints.map(printCode).join('\n')}
        prints *= clamp(lamp * 1.5, 0.0, 1.0);

        // fluorescent glow of the prints (bloom picks up values > 1)
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.85, 0.7, 1.0) * 2.5, prints);`
      );
  };
  // the generated shader depends on the list of prints
  material.customProgramCacheKey = () => `uv-lamp-${prints.map((print) => `${print.type}-${print.side}`).join('_')}`;
  material.needsUpdate = true;
}
