import {useEffect, useMemo} from 'react';
import {usePathname} from 'next/navigation';
import {Canvas} from '@react-three/fiber';
import {EffectComposer, Bloom, HueSaturation, Noise, ToneMapping, Vignette} from '@react-three/postprocessing';
import {ToneMappingMode} from 'postprocessing';
import useMediaQuery from '@/hooks/useMediaQuery';
import {stripLocale} from '@/lib/i18n/config';
import FigureGlitchEffect from '@/webgl/effects/FigureGlitchEffect';import StageContent from './StageContent';

// the same width where the page styles switch to their phone layout (app/styles/_breakpoints.scss)
const MOBILE_QUERY = '(max-width: 767.98px)';

export default function StageScene(){
const pathname = usePathname();
const mobile = useMediaQuery(MOBILE_QUERY);
// on phones the home page has nothing brighter than 1 (the UV lamp is off there), so Bloom would only cost time
const bloom = !(mobile && stripLocale(pathname) === '/');
const figureGlitch = useMemo(() => new FigureGlitchEffect(), []);
useEffect(() => () => figureGlitch.dispose(), [figureGlitch]);

return(
// the canvas listens on body, so the cursor still reaches it under the page content
// phones get at most 1.5 device pixels per CSS pixel: the full-screen background shader and the effects
// run for every pixel, and above 1.5 the difference is hard to see on a small screen
<Canvas dpr={mobile ? [1, 1.5] : [1, 2]}camera={{position: [0, 0, 2.6], fov: 30}} eventSource={document.body} eventPrefix="client">
<ambientLight intensity={0.12}/>
<directionalLight position={[2, 3, 2]} intensity={1.6}/>
<StageContent pathname={pathname}/>
{/* phones skip the 4x antialiasing of the effect buffers: it multiplies the cost of every effect pass */}
<EffectComposer multisampling={mobile ? 0 : 4}>
  {/* only what is brighter than 1 glows: the print, specks under UV */}
  {bloom && <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.2} intensity={1.2}/>}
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
