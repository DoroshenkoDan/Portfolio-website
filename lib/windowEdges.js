const TOLERANCE = 2;

const maxScroll = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

const toBottom = () => window.scrollTo({top: maxScroll(), behavior: "instant"});

export const windowEdges = {
  atStart: () => window.scrollY <= TOLERANCE,
  atEnd: () => window.scrollY >= maxScroll() - TOLERANCE,
  enter(side, source) {
    if(side === "start") {
      window.scrollTo({top: 0, behavior: source === "current" ? "smooth" : "instant"});
      return;
    }
    toBottom();
    requestAnimationFrame(() => {
      toBottom();
      requestAnimationFrame(toBottom);
    });
  },
};
