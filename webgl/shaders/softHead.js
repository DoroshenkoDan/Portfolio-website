// The figure's toon shading has a few hard light levels (the material's gradientMap). Across the face their edges
// draw sharp lines, down the nose and under the chin, which read as a cross. Above the neck the same levels blend
// smoothly into each other instead; the body keeps its hard steps, and a short band at the neck goes from one to the
// other. The height is measured in the model root's space (toRoot), so every part agrees on where the neck is.
// Chains after any shader changes the material already has.
export function applySoftHead(material, toRoot, {neck, blend}) {
  const previous = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    previous?.call(material, shader, renderer);
    shader.uniforms.uSoftHeadToRoot = {value: toRoot};
    shader.uniforms.uSoftHeadNeck = {value: [neck, blend]};
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        uniform mat4 uSoftHeadToRoot;
        varying float vSoftHeadHeight;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vSoftHeadHeight = (uSoftHeadToRoot * vec4(position, 1.0)).y;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <gradientmap_pars_fragment>', `
        uniform sampler2D gradientMap;
        uniform vec2 uSoftHeadNeck;
        varying float vSoftHeadHeight;

        vec3 getGradientIrradiance(vec3 normal, vec3 lightDirection) {
          float x = dot(normal, lightDirection) * 0.5 + 0.5;
          float stepped = texture2D(gradientMap, vec2(x, 0.0)).r;
          // the same levels, blended between the centers of their texels
          float levels = float(textureSize(gradientMap, 0).x);
          float t = clamp(x * levels - 0.5, 0.0, levels - 1.0);
          float index = min(floor(t), levels - 2.0);
          float low = texture2D(gradientMap, vec2((index + 0.5) / levels, 0.0)).r;
          float high = texture2D(gradientMap, vec2((index + 1.5) / levels, 0.0)).r;
          float smoothed = mix(low, high, t - index);
          float head = smoothstep(uSoftHeadNeck.x - uSoftHeadNeck.y, uSoftHeadNeck.x + uSoftHeadNeck.y, vSoftHeadHeight);
          return vec3(mix(stepped, smoothed, head));
        }`);
  };
}
