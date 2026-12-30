import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
gsap.registerPlugin(ScrollTrigger);
export function enhance() {
  const desktop = matchMedia("(pointer:fine)").matches;
  const smooth = desktop
    ? new Lenis({
        lerp: 0.115,
        smoothWheel: true,
        anchors: true,
        autoRaf: false,
      })
    : null;
  const frame = (t: number) => smooth?.raf(t * 1000);
  if (smooth) {
    smooth.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(frame);
  }
  const ctx = gsap.context(() => {
    if (document.querySelector(".intro")) {
      gsap.from(".identity>*", {
        duration: 0.64,
        opacity: 0.58,
        y: 18,
        stagger: 0.055,
        ease: "power3.out",
        clearProps: "opacity,transform",
      });
      gsap.to(".identity", {
        yPercent: -35,
        opacity: 0,
        ease: "none",
        scrollTrigger: {
          trigger: ".intro",
          start: "top top",
          end: "65% top",
          scrub: true,
        },
      });
      gsap.to(".scroll,.position", {
        autoAlpha: 0,
        y: 15,
        scrollTrigger: {
          trigger: ".intro",
          start: "top top",
          end: "24% top",
          scrub: true,
        },
      });
      if (document.querySelector(".cover")) {
        gsap.from(".cover", {
          scale: 0.78,
          rotationY: -18,
          rotationX: 14,
          opacity: 0.15,
          ease: "power1.out",
          scrollTrigger: {
            trigger: ".listing",
            start: "top 103%",
            end: "top 36%",
            scrub: 0.32,
          },
        });
        gsap.from(".row", {
          x: -28,
          stagger: 0.11,
          scrollTrigger: {
            trigger: ".listing",
            start: "top 95%",
            end: "top 44%",
            scrub: 0.28,
          },
        });
      }
      if (document.querySelector("#about .lead"))
        gsap.from("#about .lead", {
          clipPath: "inset(0 0 100% 0)",
          y: 32,
          scrollTrigger: {
            trigger: "#about",
            start: "top 80%",
            end: "top 15%",
            scrub: 0.35,
          },
        });
      document.querySelectorAll("details").forEach((el) =>
        gsap.from(el, {
          x: 16,
          opacity: 0.65,
          scrollTrigger: {
            trigger: el,
            start: "top 94%",
            end: "top 63%",
            scrub: 0.25,
          },
        }),
      );
      document.querySelectorAll("blockquote").forEach((el) =>
        gsap.fromTo(
          el,
          { opacity: 0.34 },
          {
            opacity: 1,
            scrollTrigger: {
              trigger: el,
              start: "top 90%",
              end: "center 58%",
              scrub: true,
            },
          },
        ),
      );
      gsap.from("#contact>*", {
        y: 34,
        opacity: 0.12,
        stagger: 0.1,
        scrollTrigger: {
          trigger: "#contact",
          start: "top 91%",
          end: "top 32%",
          scrub: 0.25,
        },
      });
    } else if (document.querySelector(".full")) {
      gsap.from(".full", {
        scale: 0.95,
        clipPath: "inset(0 5% 15% 5% round 12px)",
        scrollTrigger: {
          trigger: ".full",
          start: "top 99%",
          end: "top 27%",
          scrub: true,
        },
      });
    }
  });
  return () => {
    ctx.revert();
    gsap.ticker.remove(frame);
    smooth?.destroy();
  };
}
