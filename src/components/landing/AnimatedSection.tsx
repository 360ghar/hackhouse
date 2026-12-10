import { ReactNode, useEffect, useRef } from "react";

interface AnimatedSectionProps {
  children: ReactNode;
  className?: string;
  animation?: "fade-up" | "fade-in" | "scale-in" | "slide-left" | "slide-right";
  delay?: number;
}

// Content is always opaque, including before/without JavaScript. Animate only
// sections still below the viewport when the client becomes ready.
const entryTransforms = {
  "fade-up": "translateY(8px)",
  "fade-in": "none",
  "scale-in": "scale(.985)",
  "slide-left": "translateX(8px)",
  "slide-right": "translateX(-8px)",
};

const AnimatedSection = ({
  children,
  className,
  animation = "fade-up",
  delay = 0,
}: AnimatedSectionProps) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element || !window.IntersectionObserver || !element.animate ||
        !window.matchMedia || element.getBoundingClientRect().top < window.innerHeight) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches || animation === "fade-in") return;
    let effect: Animation | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      if (!motion.matches) {
        effect = element.animate(
          [{ transform: entryTransforms[animation] }, { transform: "none" }],
          { duration: 300, delay, easing: "ease-out", fill: "backwards" },
        );
      }
    });
    const stopMotion = () => {
      if (motion.matches) {
        observer.disconnect();
        effect?.cancel();
      }
    };
    observer.observe(element);
    motion.addEventListener("change", stopMotion);
    return () => {
      observer.disconnect();
      effect?.cancel();
      motion.removeEventListener("change", stopMotion);
    };
  }, [animation, delay]);

  return <div ref={ref} className={className} data-animated-section="">{children}</div>;
};

export default AnimatedSection;
