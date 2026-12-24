import {BlendFunction, BloomEffect} from 'postprocessing';
import {takeGlow} from '@/webgl/sceneStatus';

// Bloom that runs only on frames where something on screen is brighter than 1.
// Its luminance mask is smoothstep(threshold, threshold + smoothing, luminance) with the threshold at 1, so without
// such pixels it adds exactly nothing, yet the luminance pass and the whole mip chain (about 16 full-screen passes)
// would still run. Whatever draws above 1 calls requestGlow() in its frame callback (see webgl/sceneStatus.js);
// the composer renders after those callbacks, so the flag is already set when this runs.
// On a frame without glow the passes are skipped and the intensity drops to 0: the merged effect shader still reads
// the bloom texture, which holds the last glow, and with 0 it adds nothing. Changing a uniform needs no recompile.
export default class GatedBloomEffect extends BloomEffect {
  constructor({intensity = 1, ...options} = {}) {
    // the same blending the <Bloom> component of @react-three/postprocessing uses
    super({blendFunction: BlendFunction.ADD, intensity, ...options});
    this.glowIntensity = intensity;
  }

  // the materials of the skipped passes: they compile only on the first glow, so they are compiled ahead
  // (see webgl/Stage/Warmup.js)
  get passMaterials() {
    return [this.luminanceMaterial, this.mipmapBlurPass.downsamplingMaterial, this.mipmapBlurPass.upsamplingMaterial];
  }

  update(renderer, inputBuffer, deltaTime) {
    const glowing = takeGlow();
    this.intensity = glowing ? this.glowIntensity : 0;
    if(glowing) super.update(renderer, inputBuffer, deltaTime);
  }
}
