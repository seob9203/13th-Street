
"use client";

import { useEffect } from "react";

const COLOURS = [
  "#ABD0D8", // 하늘색
  "#D4EDF2", // 밝은 하늘
  "#FFFFFF", // 흰색
];

export default function Sparkles() {
  useEffect(() => {
    let lastX = 0;
    let lastY = 0;
    let hasLast = false;

    const createSparkle = (x: number, y: number) => {
      const star = document.createElement("div");
      const colour =
        COLOURS[Math.floor(Math.random() * COLOURS.length)];

      star.style.position = "fixed";
      star.style.left = `${x}px`;
      star.style.top = `${y}px`;
      star.style.width = "9px";
      star.style.height = "9px";
      star.style.pointerEvents = "none";
      star.style.zIndex = "99999";
      star.style.transform = "translate(-50%, -50%)";

      const vertical = document.createElement("div");
      vertical.style.position = "absolute";
      vertical.style.width = "2px";
      vertical.style.height = "9px";
      vertical.style.left = "3.5px";
      vertical.style.top = "0";
      vertical.style.backgroundColor = colour;

      const horizontal = document.createElement("div");
      horizontal.style.position = "absolute";
      horizontal.style.width = "9px";
      horizontal.style.height = "2px";
      horizontal.style.left = "0";
      horizontal.style.top = "3.5px";
      horizontal.style.backgroundColor = colour;

      star.appendChild(vertical);
      star.appendChild(horizontal);
      document.body.appendChild(star);

      const animation = star.animate(
        [
          {
            opacity: 1,
            transform: "translate(-50%, -50%) scale(1)",
          },
          {
            opacity: 0,
            transform: "translate(-50%, calc(-50% + 18px)) scale(0.4)",
          },
        ],
        {
          duration: 600,
          easing: "ease-out",
          fill: "forwards",
        }
      );

      animation.onfinish = () => star.remove();
    };

    const mouseMove = (e: MouseEvent) => {
      const x = e.clientX;
      const y = e.clientY;

      if (!hasLast) {
        lastX = x;
        lastY = y;
        hasLast = true;
        createSparkle(x, y);
        return;
      }

      const distance = Math.hypot(x - lastX, y - lastY);
      const steps = Math.min(12, Math.floor(distance / 7));

      for (let i = 1; i <= steps; i++) {
        const ratio = i / steps;
        createSparkle(
          lastX + (x - lastX) * ratio,
          lastY + (y - lastY) * ratio
        );
      }

      lastX = x;
      lastY = y;
    };

    window.addEventListener("mousemove", mouseMove);

    return () => {
      window.removeEventListener("mousemove", mouseMove);
      document
        .querySelectorAll("body > div")
        .forEach((el) => {
          if (el instanceof HTMLDivElement &&
              el.style.zIndex === "99999") {
            el.remove();
          }
        });
    };
  }, []);

  return null;
}
