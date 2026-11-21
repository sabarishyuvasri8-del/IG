import React from 'react';
import { cn } from '../utils/cn';

/* ==========================================================================
 * Motion kit — components ported from animos.app's animation system.
 * See index.css for the keyframes/easings (values match the source site).
 * ========================================================================== */

/* inView hook — IntersectionObserver gate, same trigger geometry animos
 * uses for its reveal items (rootMargin 0px 0px -14% 0px, threshold 0.12). */
export function useInView<T extends HTMLElement>(): {
  ref: React.RefObject<T>;
  inView: boolean;
} {
  const ref = React.useRef<T>(null);
  const [inView, setInView] = React.useState(false);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -14% 0px', threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return { ref, inView };
}

/* --- Staggered blur-in reveal ------------------------------------------ */

export interface RevealProps {
  children: React.ReactNode;
  className?: string;
  /** Delay for this item when it is a stagger *item*, e.g. "95ms". */
  delay?: string;
  as?: 'div' | 'li' | 'span';
  item?: boolean;
}

/** Container: fires its `.stag-item` children in once, when scrolled to. */
export const Reveal: React.FC<RevealProps> = ({ children, className }) => {
  const { ref, inView } = useInView<HTMLDivElement>();
  return (
    <div ref={ref} className={cn('stag-host', inView && 'in-view', className)}>
      {children}
    </div>
  );
};

/** Item: single element that reveals itself (use `item` + `delay`). */
export const RevealItem: React.FC<RevealProps> = ({
  children,
  className,
  delay,
  as: Tag = 'div',
}) => {
  const { ref, inView } = useInView<HTMLElement>();
  const style = delay ? ({ '--stagger-delay': delay } as React.CSSProperties) : undefined;
  return (
    <Tag
      ref={ref as never}
      className={cn('stag-item', inView && 'in-view', className)}
      style={style}
    >
      {children}
    </Tag>
  );
};

/** Convenience: wrap the direct children of a list with rising delays. */
export const Stagger: React.FC<{
  children: React.ReactNode;
  className?: string;
  stepMs?: number;
  itemClassName?: string;
}> = ({ children, className, stepMs = 95, itemClassName }) => {
  const { ref, inView } = useInView<HTMLDivElement>();
  return (
    <div ref={ref} className={cn('stag-host', inView && 'in-view', className)}>
      {React.Children.map(children, (child, i) =>
        child ? (
          <div
            className={cn(
              'stag-item',
              inView && 'in-view',
              itemClassName,
            )}
            style={{ '--stagger-delay': `${i * stepMs}ms` } as React.CSSProperties}
          >
            {child}
          </div>
        ) : null,
      )}
    </div>
  );
};

/* --- 2. Section reveal -------------------------------------------------- */

export const SectionReveal: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className }) => {
  const { ref, inView } = useInView<HTMLDivElement>();
  return (
    <div ref={ref} className={cn('section-reveal', inView && 'in-view', className)}>
      {children}
    </div>
  );
};

/* --- 3. Scroll-driven "words snap into focus" --------------------------- */
/* Each word interpolates blur(6px) -> 0, opacity .12 -> 1, scale .92 -> 1,
 * translateY(16px) -> 0, rotateX(24deg) -> 0 based on scroll progress,
 * smoothed by a per-word 0.2s ease-out transition — exactly animos.app's
 * hero-word system. */

export interface FocusWordsProps {
  text: string;
  className?: string;
  /** How many words of "lag" separate neighbouring words. */
  stride?: number;
}

export const FocusWords: React.FC<FocusWordsProps> = ({ text, className, stride = 4 }) => {
  const ref = React.useRef<HTMLParagraphElement>(null);
  const [progress, setProgress] = React.useState(0);
  const words = React.useMemo(() => text.split(/\s+/).filter(Boolean), [text]);

  React.useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight;
      // progress: 0 when the block's top enters the lower viewport,
      // 1 when its top reaches the upper third of the viewport.
      const span = vh * 0.35;
      const raw = (vh * 0.85 - rect.top) / span;
      setProgress(Math.max(0, Math.min(1, raw)));
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const n = words.length;
  return (
    <p ref={ref} className={className} aria-label={text}>
      {words.map((word, i) => {
        const w = Math.max(0, Math.min(1, (progress * (n + stride) - i) / stride));
        return (
          <span key={i} aria-hidden style={{ display: 'inline-block' }}>
            <span
              style={{
                display: 'inline-block',
                filter: `blur(${6 * (1 - w)}px)`,
                opacity: 0.12 + 0.88 * w,
                transform: `scale(${0.92 + 0.08 * w}) translateY(${16 * (1 - w)}px) rotateX(${
                  24 * (1 - w)
                }deg)`,
                transition: 'filter 0.2s ease-out, opacity 0.2s ease-out, transform 0.2s ease-out',
              }}
            >
              {word}
            </span>
            {i < n - 1 ? ' ' : ''}
          </span>
        );
      })}
    </p>
  );
};

/* --- 4. Infinite marquee ------------------------------------------------ */

export interface MarqueeProps {
  children: React.ReactNode;
  className?: string;
  duration?: string;
  vertical?: boolean;
  reverse?: boolean;
  /** Render an edge-fade mask on both ends. */
  fadeEdges?: boolean;
  'aria-label'?: string;
}

/* Content is rendered twice; the track translates -50% of itself, so the
 * duplicated half makes the loop seamless — same trick as animos.app. */
export const Marquee: React.FC<MarqueeProps> = ({
  children,
  className,
  duration = '55s',
  vertical = false,
  fadeEdges = true,
  ...rest
}) => (
  <div
    className={cn(
      'marquee-host relative overflow-hidden',
      fadeEdges &&
        (vertical
          ? '[mask-image:linear-gradient(to_bottom,transparent,#000_24px,#000_calc(100%-24px),transparent)]'
          : '[mask-image:linear-gradient(to_right,transparent,#000_24px,#000_calc(100%-24px),transparent)]'),
      className,
    )}
    {...rest}
  >
    <div
      className={cn('flex w-max', vertical ? 'flex-col marquee-track-y' : 'marquee-track')}
      style={{ animationDuration: duration } as React.CSSProperties}
    >
      <div className={vertical ? 'w-max' : 'flex'}>{children}</div>
      <div className={vertical ? 'w-max' : 'flex'} aria-hidden>
        {children}
      </div>
    </div>
  </div>
);

/* --- 5. Border beam ------------------------------------------------------ */

export interface BorderBeamProps {
  children: React.ReactNode;
  className?: string;
  /** Beam color (any CSS color). */
  color?: string;
  /** Seconds for one full orbit. */
  duration?: number;
  style?: React.CSSProperties;
}

/* Wraps a rounded card; the beams inherit the border-radius. Core is a 1px
 * conic ring (masked center), bloom is a blurred copy behind it. Blend the
 * beam onto the card edge with screen/lighten-ish stacking. */
export const BorderBeam: React.FC<BorderBeamProps> = ({
  children,
  className,
  color = '#22d3ee',
  duration = 6,
  style,
}) => {
  const hostRef = React.useRef<HTMLDivElement>(null);
  const [active, setActive] = React.useState(false);
  React.useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setActive(true);
      return;
    }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setActive(true);
        io.disconnect();
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const beamVars: React.CSSProperties = {
    ...(style ?? {}),
    ...(active
      ? ({
          '--beam-color': color,
          '--beam-duration': `${duration}s`,
          '--beam-opacity': 1,
        } as React.CSSProperties)
      : {}),
  };

  return (
    <div ref={hostRef} className={cn('beam-host', className)} style={beamVars}>
      {children}
      {active && (
        <>
          {/* tolerance layer so the ring hugs rounded corners exactly */}
          <span aria-hidden className="beam-core" />
          <span aria-hidden className="beam-bloom" />
        </>
      )}
    </div>
  );
};
