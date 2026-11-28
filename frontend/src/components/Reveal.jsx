import React, { useEffect, useRef, useState } from 'react';

/**
 * Lightweight scroll-reveal wrapper using IntersectionObserver.
 * Animates once when the element enters the viewport.
 */
export default function Reveal({
  children,
  className = '',
  delay = 0,
  variant = 'up',
  as: Component = 'div',
}) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -30px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const hiddenClass =
    variant === 'scale'
      ? 'reveal-hidden-scale'
      : variant === 'fade'
      ? 'reveal-hidden-fade'
      : 'reveal-hidden-up';

  return (
    <Component
      ref={ref}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
      className={`reveal-base ${visible ? 'reveal-visible' : hiddenClass} ${className}`}
    >
      {children}
    </Component>
  );
}
