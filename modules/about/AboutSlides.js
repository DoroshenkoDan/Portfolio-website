"use client";

import CursorAxes from "./CursorAxes";
import useSlides from "./useSlides";
import styles from "./AboutSection.module.scss";

const place = (position, index) => (position === index ? "active" : position < index ? "before" : "after");

export default function AboutSlides({ slides, label }) {
  const {root, index, show} = useSlides(slides.length);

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
    </>
  );
}
