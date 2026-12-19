import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/** Bandeau infini dont la vitesse et le sens suivent la vitesse du scroll. */
export function marquees() {
  gsap.utils.toArray<HTMLElement>('[data-marquee]').forEach((root) => {
    const track = root.querySelector<HTMLElement>('[data-marquee-track]')!;
    const loop = gsap.to(track, { xPercent: -50, duration: 28, ease: 'none', repeat: -1 });

    let dir = 1;
    const boost = { v: 1 };
    ScrollTrigger.create({
      trigger: root,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (self) => (self.isActive ? loop.play() : loop.pause()),
      onUpdate: (self) => {
        const v = self.getVelocity();
        dir = self.direction;
        const target = gsap.utils.clamp(1, 7, 1 + Math.abs(v) / 350);
        gsap.to(boost, {
          v: target,
          duration: 0.25,
          overwrite: true,
          onUpdate: () => loop.timeScale(boost.v * dir),
          onComplete: () => {
            gsap.to(boost, { v: 1, duration: 1.2, ease: 'power2.out', onUpdate: () => loop.timeScale(boost.v * dir) });
          },
        });
      },
    });
  });
}
