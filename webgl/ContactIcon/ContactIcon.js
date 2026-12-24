import {useEffect, useMemo, useRef} from 'react';
import {useFrame, useThree} from '@react-three/fiber';
import {CanvasTexture, Color, LinearFilter} from 'three';
import useMediaQuery from '@/hooks/useMediaQuery';
import {getContactIcon, requestGlow} from '@/webgl/sceneStatus';
import {contactIconFragment, contactIconVertex} from '@/webgl/shaders/contactIcon';
import {contactIconConfig} from './contactIconConfig';

// the same width where the page styles switch to their phone layout (app/styles/_breakpoints.scss)
const MOBILE_QUERY = '(max-width: 767.98px)';
// the size of the picture the icon is painted into, and the empty margin around the icon, as a share of it
const PICTURE = 256;
const MARGIN = 0.1;

// paints a 24 by 24 SVG icon white on transparent, filled or as a line drawing
function paint(texture, icon) {
  const canvas = texture.image;
  const context = canvas.getContext('2d');
  context.clearRect(0, 0, PICTURE, PICTURE);
  if(icon) {
    const scale = PICTURE * (1 - MARGIN * 2) / 24;
    context.save();
    context.translate(PICTURE * MARGIN, PICTURE * MARGIN);
    context.scale(scale, scale);
    const path = new Path2D(icon.path);
    if(icon.stroke) {
      context.strokeStyle = '#ffffff';
      context.lineWidth = 2;
      context.lineJoin = 'round';
      context.lineCap = 'round';
      context.stroke(path);
    } else {
      context.fillStyle = '#ffffff';
      context.fill(path);
    }
    context.restore();
  }
  texture.needsUpdate = true;
}

function makePicture() {
  const canvas = document.createElement('canvas');
  canvas.width = PICTURE;
  canvas.height = PICTURE;
  const texture = new CanvasTexture(canvas);
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = false;
  texture.flipY = true;
  return texture;
}

// The contacts page icon: the icon of the contact chosen in the terminal (see sceneStatus setContactIcon), drawn with
// the site's symbols on a flat square over the scene. A new choice takes over cell by cell; "open" and "copy" send a
// pulse of light out from the center (sendContactPulse).
export default function ContactIcon() {
  const size = useThree((state) => state.size);
  const mobile = useMediaQuery(MOBILE_QUERY);
  const square = useRef();
  const pictures = useRef(null);
  const state = useRef({icon: undefined, mix: 1, time: 0});

  useEffect(() => {
    pictures.current = {from: makePicture(), to: makePicture()};
    state.current.icon = undefined;
    return () => {
      pictures.current.from.dispose();
      pictures.current.to.dispose();
      pictures.current = null;
    };
  }, []);

  const uniforms = useMemo(() => ({
    uRect: {value: [0, 0, 1, 1]},
    uFrom: {value: null},
    uTo: {value: null},
    uMix: {value: 1},
    uGrid: {value: 32},
    uTime: {value: 0},
    uPulse: {value: -1},
    uPulseGlow: {value: contactIconConfig.pulseGlow},
    uColor: {value: new Color(contactIconConfig.color)},
  }), []);

  useFrame((_, delta) => {
    const textures = pictures.current;
    if(!square.current || !textures) return;
    const current = state.current;
    const {icon, pulse} = getContactIcon();
    if(icon !== current.icon) {
      // the shown icon becomes the one to switch from, and the new one is painted to switch to
      const first = current.icon === undefined;
      paint(textures.from, first ? icon : current.icon);
      paint(textures.to, icon);
      current.icon = icon;
      current.mix = first ? 1 : 0;
    }
    current.mix = Math.min(1, current.mix + delta / contactIconConfig.morph);
    current.time += delta;

    const layout = mobile ? contactIconConfig.mobile : contactIconConfig.desktop;
    const side = mobile ? Math.min(size.width, size.height) * layout.side : size.height * layout.side;
    const [cx, cy] = layout.center;
    const since = (performance.now() - pulse) / 1000;
    const material = square.current.material;
    material.uniforms.uRect.value = [cx * 2 - 1, 1 - cy * 2, side / size.width, side / size.height];
    material.uniforms.uFrom.value = textures.from;
    material.uniforms.uTo.value = textures.to;
    material.uniforms.uMix.value = current.mix;
    material.uniforms.uGrid.value = Math.max(12, Math.round(side / layout.cell));
    material.uniforms.uTime.value = current.time;
    material.uniforms.uPulse.value = pulse && since < contactIconConfig.pulse ? since / contactIconConfig.pulse : -1;
    // only the ring of the pulse goes above 1
    if(material.uniforms.uPulse.value >= 0) requestGlow();
  });

  return (
    // placed in screen space by the shader, so the camera and culling don't apply
    <mesh ref={square} frustumCulled={false} renderOrder={5}>
      <planeGeometry args={[2, 2]}/>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={contactIconVertex}
        fragmentShader={contactIconFragment}
        transparent
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  );
}
