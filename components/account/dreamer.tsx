"use client";

import { useEffect, useRef, useState } from "react";

/** Where she's looking. "rest" is exactly how she was drawn. */
export type Gaze = "rest" | "form" | "away" | "dreaming" | "happy";

const PICTURE = "/character/girl.webp";
/** Her hair is painted separately: most of it goes behind the picture, and a few soft hairs in front. */
const HAIR = { x: -500, y: -880, width: 3160, height: 2520 };
/** The edge of her face and glasses in the picture. The dark hair in the first drawing is left out. */
const FACE = "M842 5L842 6L764 60L673 120L590 175L490 234L400 230L290 230L200 245L120 270L70 305L40 350L31 400L33 480L46 570L63 700L81 800L106 880L141 950L191 1005L232 1022L270 1026L308 1060L359 1100L410 1130L445 1148L445 1150L1680 1150L1680 1148L1716 1130L1765 1100L1820 1060L1848 1040L1870 1037L1930 1025L1974 1001L2010 958L2030 900L2042 815L2042 299L1950 280L1860 262L1800 256L1700 188L1605 120L1519 60L1444 6L1444 5ZM380 299L270 303L190 316L140 342L108 380L96 425L96 480L116 467L165 438L235 390L310 338ZM1942 338L2000 350L2036 364L2048 392L2046 470L2034 560L2026 540L2023 484L1996 425L1966 384Z";
const Whole = () => <image href={PICTURE} width={2048} height={1152} />;

/**
 * Traced over the drawing. `opening` is the inside of the eye, `pupil` is cut out of the
 * same picture so it can move, and `lower` is the edge the lid comes down to.
 */
const EYES = [
  {
    id: "left", x: 240, y: 380, width: 640, height: 550,
    opening: "M265 604C300 540 360 480 470 433C520 412 600 408 660 422C760 450 845 560 851 660C850 790 720 904 565 904C400 904 262 770 265 604Z",
    pupil: "M470 433C440 480 432 560 455 630C480 720 580 818 680 818C760 818 820 780 842 715C860 620 830 520 760 455C680 395 540 380 470 433Z",
    lid: "M240 -200H880V660C850 800 720 890 565 890C400 890 275 790 240 640Z",
    cheek: "M240 940V850Q560 660 880 830V940Z",
  },
  {
    id: "right", x: 1340, y: 340, width: 620, height: 560,
    opening: "M1364 690C1375 590 1440 470 1545 415C1620 372 1760 355 1840 405C1920 460 1935 590 1905 690C1860 800 1740 879 1610 879C1480 879 1355 800 1364 690Z",
    pupil: "M1545 415C1510 470 1508 570 1535 635C1565 720 1650 782 1735 782C1810 782 1875 750 1905 690C1940 590 1920 460 1840 405C1760 350 1600 350 1545 415Z",
    lid: "M1340 -200H1960V640C1890 790 1740 866 1610 866C1480 866 1370 800 1340 690Z",
    cheek: "M1340 940V820Q1640 650 1960 800V940Z",
  },
];

const between = (low: number, high: number) => low + Math.random() * (high - low);

/**
 * The girl from the owner's own drawing. The picture itself never changes: her pupils and
 * eyelids are thin layers on top of it, made from pieces of the same picture.
 */
export function Dreamer({ gaze }: { gaze: Gaze }) {
  const [blinking, setBlinking] = useState(false);
  const [drifting, setDrifting] = useState(false);
  const still = useRef(true);
  const idle = gaze === "rest";

  useEffect(() => {
    still.current = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still.current) return;
    let timer: ReturnType<typeof setTimeout>;
    const blink = (again: boolean) => {
      setBlinking(true);
      timer = setTimeout(() => {
        setBlinking(false);
        // Now and then she blinks twice, the way people do.
        timer = setTimeout(() => blink(!again && Math.random() < 0.2), again ? 190 : between(2400, 6800));
      }, 150);
    };
    timer = setTimeout(() => blink(false), 1600);
    return () => clearTimeout(timer);
  }, []);

  // Left alone, she looks up and imagines something for a while.
  useEffect(() => {
    if (!idle || still.current) return;
    let timer: ReturnType<typeof setTimeout>;
    const wait = () => (timer = setTimeout(() => {
      setDrifting(true);
      timer = setTimeout(() => { setDrifting(false); wait(); }, between(2600, 4200));
    }, between(3200, 6000)));
    wait();
    return () => { clearTimeout(timer); setDrifting(false); };
  }, [idle]);

  return (
    <svg className="dreamer" viewBox={`${HAIR.x} ${HAIR.y} ${HAIR.width} ${HAIR.height}`} role="img" aria-label="An illustrated girl with big dark eyes and thick black glasses"
      data-gaze={idle && drifting ? "dreaming" : gaze} data-blinking={blinking || undefined}>
      <defs>
        {EYES.map((e) => (
          <g key={e.id}>
            <clipPath id={`${e.id}-opening`}><path d={e.opening} /></clipPath>
            {/* A touch bigger, so no white shows around a closed lid. */}
            <clipPath id={`${e.id}-whole`}><path d={e.opening} transform={`translate(${e.x + e.width / 2} 640) scale(1.028) translate(${-e.x - e.width / 2} -640)`} /></clipPath>
            <clipPath id={`${e.id}-pupil`}><path d={e.pupil} /></clipPath>
            <clipPath id={`${e.id}-lid`}><path d={e.lid} /></clipPath>
            <clipPath id={`${e.id}-cheek`}><path d={e.cheek} /></clipPath>
          </g>
        ))}
        <linearGradient id="lid-shade" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#8a4526" stopOpacity=".5" /><stop offset=".45" stopColor="#b9683f" stopOpacity=".12" /><stop offset="1" stopColor="#b9683f" stopOpacity=".3" />
        </linearGradient>
      </defs>
      <image href="/character/hair-back.webp" {...HAIR} />
      <clipPath id="face"><path d={FACE} clipRule="evenodd" /></clipPath>
      <g clipPath="url(#face)"><Whole /></g>
      {EYES.map((e) => {
        // Her own forehead, so the lids have the same paper grain as the rest of her.
        const skin = <svg x={e.x} y={e.y} width={e.width} height={e.height} viewBox="890 70 370 300" preserveAspectRatio="none"><Whole /></svg>;
        return (
          <g key={e.id}>
            <g className="gazing" clipPath={`url(#${e.id}-opening)`}>
              <path d={e.pupil} fill="#f7f4f3" stroke="#f7f4f3" strokeWidth={18} />
              <g className="pupil"><g clipPath={`url(#${e.id}-pupil)`}><Whole /></g></g>
            </g>
            <g clipPath={`url(#${e.id}-whole)`}>
            <g className="cheek">
              <g clipPath={`url(#${e.id}-cheek)`}>{skin}<rect x={e.x} y={e.y} width={e.width} height={600} fill="#d9694f" opacity=".18" /></g>
              <path d={e.cheek} fill="none" stroke="#3a1a10" strokeWidth={9} />
            </g>
            <g className="lid">
              <g clipPath={`url(#${e.id}-lid)`}>{skin}<rect x={e.x} y={e.y} width={e.width} height={e.height} fill="url(#lid-shade)" /></g>
              <path d={e.lid} fill="none" stroke="#0c0807" strokeWidth={22} />
            </g>
            </g>
          </g>
        );
      })}
      <image href="/character/hair-front.webp" {...HAIR} />
    </svg>
  );
}
