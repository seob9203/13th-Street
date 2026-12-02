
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

    const starActive: boolean[] = [];
    const tinyActive: boolean[] = [];

    const starLife: number[] = [];
    const tinyLife: number[] = [];

    const starX: number[] = [];
    const starY: number[] = [];
    const tinyX: number[] = [];
    const tinyY: number[] = [];

    const starColours: string[] = [];
    const starSpeed: number[] = [];
    const tinySpeed: number[] = [];

    const createDiv = (width: number, height: number) => {
      const div = document.createElement("div");

      div.style.position = "fixed";
      div.style.width = `${width}px`;
      div.style.height = `${height}px`;
      div.style.pointerEvents = "none";
      div.style.zIndex = "99999";
      div.style.visibility = "hidden";

      document.body.appendChild(div);

      return div;
    };

    for (let i = 0; i < SPARKLES; i++) {
      const star = createDiv(9, 9);

      star.style.transform = "translate(-50%, -50%)";
      star.style.transformOrigin = "center";

      const vertical = document.createElement("div");
      vertical.style.position = "absolute";
      vertical.style.width = "2px";
      vertical.style.height = "9px";
      vertical.style.left = "3.5px";
      vertical.style.top = "0";

      const horizontal = document.createElement("div");
      horizontal.style.position = "absolute";
      horizontal.style.width = "9px";
      horizontal.style.height = "2px";
      horizontal.style.left = "0";
      horizontal.style.top = "3.5px";

      star.appendChild(vertical);
      star.appendChild(horizontal);

      stars[i] = star;
      tinies[i] = createDiv(3, 3);

      starActive[i] = false;
      tinyActive[i] = false;
      starLife[i] = 0;
      tinyLife[i] = 0;
    }

    const createSparkle = (x: number, y: number) => {
      const index = starActive.findIndex(
        (active) => !active
      );

      if (index === -1) return;

      const colour =
        COLOURS[
          Math.floor(Math.random() * COLOURS.length)
        ];

      starActive[index] = true;
      starLife[index] = 1600;

      starX[index] = x;
      starY[index] = y;

      starSpeed[index] = 0.008 + Math.random() * 0.012;
      starColours[index] = colour;

      const star = stars[index];

      star.style.left = `${x}px`;
      star.style.top = `${y}px`;
      star.style.opacity = "1";
      star.style.transform =
        "translate(-50%, -50%) scale(1)";
      star.style.visibility = "visible";

      (star.children[0] as HTMLDivElement).style.backgroundColor =
        colour;

      (star.children[1] as HTMLDivElement).style.backgroundColor =
        colour;
    };

    let lastSpawnX = 0;
    let lastSpawnY = 0;
    let hasSpawned = false;

    const mouseMove = (e: MouseEvent) => {
      const x = e.clientX;
      const y = e.clientY;

      if (!hasSpawned) {
        createSparkle(x, y);
        lastSpawnX = x;
        lastSpawnY = y;
        hasSpawned = true;
        return;
      }

      const distance = Math.hypot(
        x - lastSpawnX,
        y - lastSpawnY
      );

      if (distance >= 22) {
        createSparkle(x, y);
        lastSpawnX = x;
        lastSpawnY = y;
      }
    };

    let previousTime = 0;
    let animationId = 0;

    const animate = (time: number) => {
      const delta = previousTime
        ? Math.min(time - previousTime, 50)
        : 16;

      previousTime = time;

      for (let i = 0; i < SPARKLES; i++) {
        if (starActive[i]) {
          starLife[i] -= delta;

          starY[i] += starSpeed[i] * delta;

          starX[i] +=
            (Math.random() - 0.5) * 0.025 * delta;

          const progress = Math.max(
            0,
            starLife[i] / 1600
          );

          const star = stars[i];

          star.style.left = `${starX[i]}px`;
          star.style.top = `${starY[i]}px`;

          star.style.opacity = `${progress}`;
          star.style.transform =
            `translate(-50%, -50%) scale(${progress})`;

          if (starLife[i] <= 0) {
            starActive[i] = false;
            star.style.visibility = "hidden";

            tinyActive[i] = true;
            tinyLife[i] = 900;

            tinyX[i] = starX[i];
            tinyY[i] = starY[i];
            tinySpeed[i] = 0.012 + Math.random() * 0.008;

            const tiny = tinies[i];

            tiny.style.left = `${tinyX[i]}px`;
            tiny.style.top = `${tinyY[i]}px`;
            tiny.style.backgroundColor = starColours[i];
            tiny.style.opacity = "1";
            tiny.style.visibility = "visible";
          }
        }

        if (tinyActive[i]) {
          tinyLife[i] -= delta;

          tinyY[i] += tinySpeed[i] * delta;

          const progress = Math.max(
            0,
            tinyLife[i] / 900
          );

          const tiny = tinies[i];

          tiny.style.top = `${tinyY[i]}px`;
          tiny.style.opacity = `${progress}`;
          tiny.style.transform = `scale(${progress})`;

          if (tinyLife[i] <= 0) {
            tinyActive[i] = false;
            tiny.style.visibility = "hidden";
          }
        }
      }

      animationId = requestAnimationFrame(animate);
    };

    window.addEventListener("mousemove", mouseMove);

    animationId = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener("mousemove", mouseMove);
      cancelAnimationFrame(animationId);

      [...stars, ...tinies].forEach((el) => el.remove());
    };
  }, []);

  return null;
}
