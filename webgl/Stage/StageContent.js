import {Suspense} from 'react';
import {stripLocale} from '@/lib/i18n/config';
import AsciiHead from '@/webgl/About/AsciiHead';
import AvatarModel from '@/webgl/Avatar/AvatarModel';
import BackgroundPlane from '@/webgl/Background/BackgroundPlane';
import ProjectDevice from '@/webgl/Device/ProjectDevice';
import HiddenDuringIntro from './HiddenDuringIntro';
import ContactIcon from '@/webgl/ContactIcon/ContactIcon';
import StoryText from '@/webgl/Story/StoryText';

// the avatar and the about head stay ready on both routes, so moving between them doesn't have to build either one
const AVATAR_ROUTES = ['/', '/about'];

// what the canvas shows on each route: the background is always there
export default function StageContent({pathname}) {
  return (
    <>
      <BackgroundPlane/>
      <BackgroundPlane overlay/>
      <HiddenDuringIntro>
        {AVATAR_ROUTES.includes(stripLocale(pathname)) && (
          <Suspense fallback={null}>
            <AvatarModel shown={stripLocale(pathname) === '/'}/>
            <AsciiHead shown={stripLocale(pathname) === '/about'} mobileFade={0.13}/>
          </Suspense>
        )}
        {/* its own boundary: the figure doesn't wait for the font */}
        {AVATAR_ROUTES.includes(stripLocale(pathname)) && (
          <Suspense fallback={null}>
            <StoryText/>
          </Suspense>
        )}
        {stripLocale(pathname) === '/projects' && (
          <Suspense fallback={null}>
            <ProjectDevice/>
          </Suspense>
        )}
        {stripLocale(pathname) === '/contacts' && (
          <ContactIcon/>
        )}
      </HiddenDuringIntro>
    </>
  );
}
