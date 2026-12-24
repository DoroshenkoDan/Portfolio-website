import {useEffect, useMemo} from 'react';
import {usePathname} from 'next/navigation';
import {Canvas} from '@react-three/fiber';
import {EffectComposer, Noise, ToneMapping, Vignette} from '@react-three/postprocessing';
import {ToneMappingMode} from 'postprocessing';
import useMediaQuery from '@/hooks/useMediaQuery';
import {stripLocale} from '@/lib/i18n/config';
import FigureGlitchEffect from '@/webgl/effects/FigureGlitchEffect';
import GatedBloomEffect from '@/webgl/effects/GatedBloomEffect';
import StageContent from './StageContent';
import Warmup from './Warmup';
import {allowGlow} from '@/webgl/sceneStatus';

// the same width where the page styles switch to their phone layout (app/styles/_breakpoints.scss)
const MOBILE_QUERY = '(max-width: 767.98px)';

export default function StageScene(){
const pathname = usePathname();
const mobile = useMediaQuery(MOBILE_QUERY);
// on phones the home page has no glow (the UV lamp is off there). Bloom stays in the chain and is only kept from
// running: taking it out and back in would rebuild the whole effect shader on every move to and from that page
const bloom = !(mobile && stripLocale(pathname) === '/');
useEffect(() => allowGlow(bloom), [bloom]);
const figureGlitch = useMemo(() => new FigureGlitchEffect(), []);
useEffect(() => () => figureGlitch.dispose(), [figureGlitch]);
const glowBloom = useMemo(() => new GatedBloomEffect({mipmapBlur: true, luminanceThreshold: 1, luminanceSmoothing: 0.2, intensity: 1.2}), []);
useEffect(() => () => glowBloom.dispose(), [glowBloom]);

return(
// the canvas listens on body, so the cursor still reaches it under the page content
// outside development three doesn't read back every new shader's compile log: each read makes the page wait for the
// graphics card to finish all work queued before it, on the very frame the shader is first drawn
<Canvas
  dpr={[1, 2]}
  camera={{position: [0, 0, 2.6], fov: 30}}
  eventSource={document.body}
  eventPrefix="client"
  onCreated={({gl}) => { gl.debug.checkShaderErrors = process.env.NODE_ENV === 'development'; }}
>
<ambientLight intensity={0.12}/>
<directionalLight position={[2, 3, 2]} intensity={1.6}/>
<StageContent pathname={pathname}/>
{/* compiles in idle time the shaders that transitions would otherwise stop to compile */}
<Warmup pathname={pathname} bloom={glowBloom}/>
<EffectComposer multisampling={4}>
  {/* only what is brighter than 1 glows: the print, specks under UV; it runs only on frames that have such pixels */}
  <primitive object={glowBloom}/>
  {/* rare short glitch on the avatar only: every 6-14 s, for 0.1-0.3 s; off where there is no avatar */}
  <primitive object={figureGlitch}/>
  {/* the composer disables the renderer's tone mapping, so the same ACES is restored here */}
  <ToneMapping mode={ToneMappingMode.ACES_FILMIC}/>
  {/* film grain scaled by brightness (premultiply), so the dark background stays almost clean */}
  <Noise premultiply opacity={0.6}/>
  {/* darker frame edges lead the eye to the center */}
  <Vignette offset={0.3} darkness={0.6}/>
</EffectComposer>
</Canvas>

)

}
