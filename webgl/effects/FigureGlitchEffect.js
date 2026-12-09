import {NearestFilter, RepeatWrapping, RGBAFormat, Uniform, Vector2} from 'three';
import {BlendFunction, Effect, EffectAttribute, NoiseTexture} from 'postprocessing';
import {getStatus} from '@/webgl/sceneStatus';

// The glitch of the postprocessing library (GlitchEffect, sporadic mode), limited to the figure.
// The library moves the reading point of the whole frame; here the moved point is used only where
// the figure is: the figure is the only thing that writes depth (the background plane does not),
// so depth < 1 marks it on screen.
const fragment = /* glsl */ `
  uniform lowp sampler2D perturbationMap;
  uniform float active;
  uniform float columns;
  uniform float random;
  uniform vec2 seeds;
  uniform vec2 distortion;

  // the library's glitch.frag as is: a mirrored row and column stripe and blocky offsets from a noise map
  vec2 glitchUv(vec2 uv) {
    if(uv.y < distortion.x + columns && uv.y > distortion.x - columns * random) {
      float sx = clamp(ceil(seeds.x), 0.0, 1.0);
      uv.y = sx * (1.0 - (uv.y + distortion.y)) + (1.0 - sx) * distortion.y;
    }
    if(uv.x < distortion.y + columns && uv.x > distortion.y - columns * random) {
      float sy = clamp(ceil(seeds.y), 0.0, 1.0);
      uv.x = sy * distortion.x + (1.0 - sy) * (1.0 - (uv.x + distortion.x));
    }
    vec2 normal = texture2D(perturbationMap, uv * random * random).rg;
    return uv + normal * seeds * (random * 0.2);
  }

  void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
    outputColor = inputColor;
    if(active < 0.5) return;

    vec2 source = glitchUv(uv);
    bool sourceIsFigure = readDepth(source) < 0.9999;
    bool hereIsFigure = depth < 0.9999;

    // a piece of the figure lands here, or the figure moved away and what the glitch brings shows
    if(sourceIsFigure || hereIsFigure) outputColor = texture2D(inputBuffer, source);
  }
`;

const random = (min, max) => min + Math.random() * (max - min);

export default class FigureGlitchEffect extends Effect {
  // same values the scene used with the library's Glitch
  constructor({delay = [6, 14], duration = [0.1, 0.3], strength = [0.05, 0.2], columns = 0.05, ratio = 0.85} = {}) {
    const map = new NoiseTexture(64, 64, RGBAFormat);
    map.minFilter = map.magFilter = NearestFilter;
    map.wrapS = map.wrapT = RepeatWrapping;
    map.generateMipmaps = false;

    super('FigureGlitchEffect', fragment, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.DEPTH | EffectAttribute.CONVOLUTION,
      uniforms: new Map([
        ['perturbationMap', new Uniform(map)],
        ['active', new Uniform(0)],
        ['columns', new Uniform(columns)],
        ['random', new Uniform(1)],
        ['seeds', new Uniform(new Vector2())],
        ['distortion', new Uniform(new Vector2())],
      ]),
    });
    this.map = map;
    this.delay = delay;
    this.duration = duration;
    this.strength = strength;
    this.ratio = ratio;
    this.time = 0;
    this.wait = random(...delay);
    this.length = random(...duration);
  }

  // the library's sporadic mode: after a pause, a burst with new random values every frame;
  // most frames are weak, a frame is strong when the random value is above the ratio
  update(renderer, inputBuffer, deltaTime) {
    const uniforms = this.uniforms;
    // the effect stays in the chain on every page: taking it out drops the shared depth texture
    // and breaks the composer's buffers, so without the avatar it just stays off
    if(!getStatus().hasFigure) {
      uniforms.get('active').value = 0;
      return;
    }
    this.time += deltaTime;
    const trigger = this.time > this.wait;
    if(this.time >= this.wait + this.length) {
      this.time = 0;
      this.wait = random(...this.delay);
      this.length = random(...this.duration);
    }

    const r = Math.random();
    uniforms.get('random').value = r;
    uniforms.get('active').value = trigger ? 1 : 0;
    if(!trigger) return;

    const s = r > this.ratio ? this.strength[1] : this.strength[0];
    uniforms.get('seeds').value.set(random(-s, s), random(-s, s));
    uniforms.get('distortion').value.set(random(0, 1), random(0, 1));
  }

  dispose() {
    this.map.dispose();
    super.dispose();
  }
}
