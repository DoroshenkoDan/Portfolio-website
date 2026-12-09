import {useRef} from 'react';
import {useFrame} from '@react-three/fiber';

// While the first-visit intro runs (html[data-intro], see components/layout/Intro), only the background field shows
// through it; the figures under this group wait until it has gone.
export default function HiddenDuringIntro({children}) {
  const group = useRef();

  useFrame(() => {
    if(group.current) group.current.visible = !('intro' in document.documentElement.dataset);
  });

  return <group ref={group}>{children}</group>;
}
