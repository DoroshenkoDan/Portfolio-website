// Hidden prints that show up only under the UV lamp. All values are in model units:
// the figure stands on y = 0, is about 1 tall and faces +Z (front) toward the camera at rest.
// Entries with the same id would count as one find.
export const prints = [
  // the brand mark across the back (logo aspect 2095x1317)
  {id: 'logo', label: 'DD', type: 'image', image: '/textures/dd-logo.png', side: 'back', center: [0, 0.75], size: [0.2, 0.2 * 1317 / 2095]},
  // the React mark over the heart, on the figure's left side of the chest (icon aspect 1:1)
  {id: 'react', label: 'REACT', type: 'image', image: '/textures/prints/react.svg', side: 'front', center: [0.085, 0.735], size: [0.065, 0.065]},
  // a hand print on the back of the right thigh, as if someone touched it in the dark (hand aspect 256x263)
  {id: 'hand', label: 'HAND', type: 'image', image: '/textures/prints/hand.png', side: 'back', center: [-0.06, 0.37], size: [0.065, 0.067]},
  // a tiny pixel creature low on the right trouser leg, just above the shoe (alien aspect 11x8);
  // on the white shoe itself a glowing print would be lost
  {id: 'alien', label: 'ALIEN', type: 'image', image: '/textures/prints/alien.png', side: 'front', center: [0.095, 0.15], size: [0.07, 0.051]},
];

export const printImages = [...new Set(prints.filter((print) => print.type === 'image').map((print) => print.image))];

export const printLabels = Object.fromEntries(prints.map((print) => [print.id, print.label]));

export const printCount = new Set(prints.map((print) => print.id)).size;

// whether the lamp hit (in model coordinates, with the face normal) lands on this print
export function hitsPrint(print, point, normal) {
  const facing = print.side === 'front' ? normal.z : -normal.z;
  return facing > 0.2
    && Math.abs(point.x - print.center[0]) < print.size[0] / 2
    && Math.abs(point.y - print.center[1]) < print.size[1] / 2;
}
