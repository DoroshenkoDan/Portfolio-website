"use client";

import {useSyncExternalStore} from 'react';
import {printCount} from '@/webgl/Avatar/prints';
import {getStatus, subscribeStatus} from '@/webgl/sceneStatus';

const SERVER_STATUS = {hasFigure: false, lampOn: false, printsFound: 0, printsTotal: printCount};
const getServerStatus = () => SERVER_STATUS;

export default function useSceneStatus() {
  return useSyncExternalStore(subscribeStatus, getStatus, getServerStatus);
}
