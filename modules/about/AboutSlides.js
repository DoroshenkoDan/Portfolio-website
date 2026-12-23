"use client";

import {useEffect, useState} from "react";
import ScrollHint from "@/components/ui/ScrollHint";
import {getPageTransitioner} from "@/lib/pageTransition";
import CursorAxes from "./CursorAxes";
import useSlides from "./useSlides";
import styles from "./AboutSection.module.scss";

const END_MIN = 24;

const place = (position, index) => (position === index ? "active" : position < index ? "before" : "after");

export default function AboutSlides({ slides, label }) {
  const {root, index, show} = useSlides(slides.length);
  const [listEnd, setListEnd] = useState(false);
  const last = slides.length - 1;

  useEffect(() => {
    const slide = root.current.children[last];
    const update = () => setListEnd(slide.scrollTop + slide.clientHeight >= slide.scrollHeight - END_MIN);
    const size = new ResizeObserver(update);
    size.observe(slide);
    slide.addEventListener("scroll", update, {passive: true});
    return () => {
      size.disconnect();
      slide.removeEventListener("scroll", update);
    };
  }, [root, last]);

  const next = () => {
    if(index === last) getPageTransitioner()?.go(1);
    else show(index + 1);
  };

  return (
    <>
      <div ref={root} className={styles.slides}>
        {slides.map(({id, content}, position) => (
          <div key={id} data-slide={id} inert={position !== index} data-place={place(position, index)} className={styles.slide}>
            {position === 0 && <CursorAxes active={index === 0} />}
            {content}
          </div>
        ))}
      </div>
      <nav aria-label={label} className={styles.marks}>
        {slides.map(({id, title}, position) => (
          <button
            key={id}
            type="button"
            aria-label={title}
            aria-current={position === index ? "true" : undefined}
            onClick={() => show(position)}
            className={styles.tick}
          />
        ))}
      </nav>
      <ScrollHint visible={index === 0 || (index === last && listEnd)} onClick={next} className={styles.hint} />
    </>
  );
}
