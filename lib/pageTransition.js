let transitioner = null;

export const getPageTransitioner = () => transitioner;

export function setPageTransitioner(next) {
  transitioner = next;
}
