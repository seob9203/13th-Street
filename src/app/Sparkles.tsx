
"use client";

import { useEffect } from "react";

const SPARKLES = 50;

const COLOURS = [
  "#ABD0D8",
  "#D4EDF2",
  "#FFFFFF",
];

export default function Sparkles() {
  useEffect(() => {
    const stars: HTMLDivElement[] = [];
    const tinies: HTMLDivElement[] = [];

    const starV: number[] = [];
    const tinyV: number[] = [];

    const starX: number[] = [];
    const starY: number[] = [];
    const tinyX: number[] = [];
    const tinyY: number[] = [];

    let x = 400;
    let y = 300;
    let ox = x;
    let oy = y;
    let animationId: number;

    const colour = () =>
      COLOURS[Math.floor(Math.random() * COLOURS.length)];

    const createDiv = (width: number, height: number) => {
      const div = document.createElement("div");
      div.style.position = "fixed";
      div.style.width = `${width}px`;
      div.style.height = `${height}px`;
      div.style.overflow = "hidden";
      div.style.pointerEvents = "none";
      div.style.zIndex = "99999";
      div.style.visibility = "hidden";
      document.body.appendChild(div);
      return div;
    };

    // 십자 모양 별 생성
    for (let i = 0; i < SPARKLES; i++) {
      tinies[i] = createDiv(3, 3);
      stars[i] = createDiv(7, 7);

      const vertical = createDiv(2, 7);
      const horizontal = createDiv(7, 2);

      vertical.style.position = "absolute";
      vertical.style.top = "0px";
      vertical.style.left = "2px";

      horizontal.style.position = "absolute";
      horizontal.style.top = "2px";
      horizontal.style.left = "0px";

      stars[i].appendChild(vertical);
      stars[i].appendChild(horizontal);

      starV[i] = 0;
      tinyV[i] = 0;
    }

    const mouseMove = (e: MouseEvent) => {
      x = e.clientX;
      y = e.clientY;
    };

    function updateStar(i: number) {
      starV[i]--;

      // 별이 작아지는 효과
      if (starV[i] === 25) {
        stars[i].style.transform = "scale(0.6)";
      }

      if (starV[i] > 0) {
        starY[i] += 1 + Math.random() * 3;
        starX[i] += (i % 5 - 2) / 5;

        stars[i].style.top = `${starY[i]}px`;
        stars[i].style.left = `${starX[i]}px`;
      } else {
        tinyV[i] = 50;

        tinyY[i] = starY[i];
        tinyX[i] = starX[i];

        tinies[i].style.top = `${tinyY[i]}px`;
        tinies[i].style.left = `${tinyX[i]}px`;
        tinies[i].style.width = "2px";
        tinies[i].style.height = "2px";

        tinies[i].style.backgroundColor =
          (stars[i].children[0] as HTMLDivElement).style.backgroundColor;

        stars[i].style.visibility = "hidden";
        tinies[i].style.visibility = "visible";
      }
    }

    function updateTiny(i: number) {
      tinyV[i]--;

      if (tinyV[i] === 25) {
        tinies[i].style.width = "1px";
        tinies[i].style.height = "1px";
      }

      if (tinyV[i] > 0) {
        tinyY[i] += 1 + Math.random() * 3;
        tinyX[i] += (i % 5 - 2) / 5;

        tinies[i].style.top = `${tinyY[i]}px`;
        tinies[i].style.left = `${tinyX[i]}px`;
      } else {
        tinies[i].style.visibility = "hidden";
      }
    }

    function sparkle() {
      if (Math.abs(x - ox) > 1 || Math.abs(y - oy) > 1) {
        ox = x;
        oy = y;

        for (let c = 0; c < SPARKLES; c++) {
          if (!starV[c]) {
            const starColour = colour();

            starX[c] = x;
            starY[c] = y + 1;

            stars[c].style.left = `${starX[c]}px`;
            stars[c].style.top = `${starY[c]}px`;
            stars[c].style.transform = "scale(1)";
            stars[c].style.visibility = "visible";

            (stars[c].children[0] as HTMLDivElement)
              .style.backgroundColor = starColour;

            (stars[c].children[1] as HTMLDivElement)
              .style.backgroundColor = starColour;

            starV[c] = 50;
            break;
          }
        }
      }

      for (let c = 0; c < SPARKLES; c++) {
        if (starV[c] > 0) updateStar(c);
        if (tinyV[c] > 0) updateTiny(c);
      }

      animationId = window.setTimeout(sparkle, 40);
    }

    window.addEventListener("mousemove", mouseMove);
    sparkle();

    return () => {
      window.removeEventListener("mousemove", mouseMove);
      window.clearTimeout(animationId);

      [...stars, ...tinies].forEach((el) => el.remove());
    };
  }, []);

  return null;
}
