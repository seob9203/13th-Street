
"use client";

import { useEffect } from "react";

const SPARKLES = 50;
const COLOURS = [
  "#ABD0D8", // 하늘색
  "#D4EDF2", // 밝은 하늘
  "#FFFFFF", // 흰색
]; // 원하는 색상: "#ffb6c1", "#ffffff" 등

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
    let frame = 0;
    let animationId: number;

    const newColour = () => {
      const c = [255, Math.floor(Math.random() * 256),
        Math.floor(Math.random() * 128)];
      return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
    };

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

    for (let i = 0; i < SPARKLES; i++) {
      tinies[i] = createDiv(3, 3);
      stars[i] = createDiv(5, 5);

      const left = createDiv(1, 5);
      const down = createDiv(5, 1);

      left.style.top = "2px";
      down.style.left = "2px";

      stars[i].appendChild(left);
      stars[i].appendChild(down);

      starV[i] = 0;
      tinyV[i] = 0;
    }

    const mouseMove = (e: MouseEvent) => {
      x = e.clientX;
      y = e.clientY;
    };

    const sparkle = () => {
      if (Math.abs(x - ox) > 1 || Math.abs(y - oy) > 1) {
        ox = x;
        oy = y;

        for (let c = 0; c < SPARKLES; c++) {
          if (!starV[c]) {
            stars[c].style.left = `${starX[c] = x}px`;
            stars[c].style.top = `${starY[c] = y}px`;
            stars[c].style.backgroundColor = "transparent";
            stars[c].children[0].setAttribute("style",
              `position:absolute;top:2px;left:0;width:1px;height:5px;background:${colour()}`);
            stars[c].children[1].setAttribute("style",
              `position:absolute;top:0;left:2px;width:5px;height:1px;background:${stars[c].children[0].getAttribute("style")?.match(/background:([^;]+)/)?.[1]}`);
            stars[c].style.visibility = "visible";
            starV[c] = 50;
            break;
          }
        }
      }

      for (let c = 0; c < SPARKLES; c++) {
        if (starV[c] > 0) {
          starV[c]--;
          starY[c] += 1 + Math.random() * 3;
          starX[c] += (c % 5 - 2) / 5;
          stars[c].style.left = `${starX[c]}px`;
          stars[c].style.top = `${starY[c]}px`;

          if (!starV[c]) {
            stars[c].style.visibility = "hidden";
            tinyV[c] = 50;
            tinyX[c] = starX[c];
            tinyY[c] = starY[c];
            tinies[c].style.left = `${tinyX[c]}px`;
            tinies[c].style.top = `${tinyY[c]}px`;
            tinies[c].style.backgroundColor = (stars[c].children[0] as HTMLDivElement).style.backgroundColor;
            tinies[c].style.visibility = "visible";
          }
        }

        if (tinyV[c] > 0) {
          tinyV[c]--;
          tinyY[c] += 1 + Math.random() * 3;
          tinyX[c] += (c % 5 - 2) / 5;
          tinies[c].style.left = `${tinyX[c]}px`;
          tinies[c].style.top = `${tinyY[c]}px`;
          if (!tinyV[c]) tinies[c].style.visibility = "hidden";
        }
      }

      animationId = window.setTimeout(sparkle, 40);
    };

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
