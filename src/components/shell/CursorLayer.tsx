'use client';
// 커스텀 마우스 커서 적용 (5.1 v1.1 · v1.9 애니메이션) — 상태별 등록 이미지를 전역 스타일로 주입.
// 등록 안 한 상태는 기본 커서 폴백 · 전체 끄면 스타일 제거.
// .ani(윈도우 애니메이션 커서)는 프레임을 뽑아 CSS cursor를 교체하며 재생 (lib/aniCursor).
// .cur는 파일에 내장된 핫스팟을 그대로 사용 (CSS 좌표 생략).
// 13th-street: 애니메이션 깜박임 수정(프레임 선로딩·규칙 분리·간격 하한) + 전체 커서 크기 배율.
//              브라우저는 커서를 파일 크기 그대로 그리므로, 배율이 100%가 아니면 캔버스로 다시 그려 PNG로 쓴다.
import { useEffect } from 'react';
import { useCursorSettings, CursorState } from '@/lib/cursorStore';
import { getBlob } from '@/lib/blobStore';
import { parseAni, isCur } from '@/lib/aniCursor';

// 상태 → 전역 CSS 변수 (v1.9) — globals.css·인라인 스타일의 cursor:var(--cur-pointer,pointer) /
// var(--cur-grab,grab) 사용처 전부에 자동 적용. 셀렉터 나열로 못 잡던 div+onClick 요소
// (로고·알림 종·프로필 등)도 이 변수로 커버 — 미등록 상태면 fallback 키워드로 동작.
const VAR_NAME: Partial<Record<CursorState, string>> = {
  default: '--cur-default', pointer: '--cur-pointer', grab: '--cur-grab', active: '--cur-active',
  // 크기조절 4방향 (v1.9) — .rs 핸들·드래그 중 전역 고정 규칙이 사용
  rsNwse: '--cur-rs-nwse', rsNesw: '--cur-rs-nesw', rsEw: '--cur-rs-ew', rsNs: '--cur-rs-ns',
};

// 상태 → 적용 셀렉터 (커서 폴백 포함)
const RULES: Record<CursorState, { sel: string; fallback: string }> = {
  default: { sel: 'body, .page, .panel', fallback: 'auto' },
  pointer: {
    sel: [
      'a', 'button', 'label', '.btn', '.tag', '.pill', '.k-select', '.k-toggle', '.k-check', '.k-radio',
      '.rp-room', '.thr-item', '.memo-list-item', '.fc', '.g-item', '.char-card', '.rel-card',
      '.cm-card', '.dt-card', '.tc-card', '.list-item', '.brow', '.ap-row', '.ticket', '.more', '.cur',
    ].join(', '),
    fallback: 'pointer',
  },
  text: { sel: 'input, textarea, [contenteditable="true"], .re-content', fallback: 'text' },
  active: { sel: 'body:active, *:active', fallback: 'auto' },
  // .wgt는 편집모드에서만 드래그 가능 — 평상시 배너 등 위젯 위에서 grab이 뜨던 문제 수정 (v1.9)
  // 편집모드에선 메인 영역 전체 grab 통일 — 드래그 중 내부 요소를 지나며 커서가 튀지 않게
  // 편집 핸들(.rs 크기조절 · .rr 기울기)은 제외 — 전체 grab 규칙(!important)이 핸들 커서를 덮어
  // 시스템 커서와 커스텀 커서가 섞여 깨져 보이던 문제 (v1.9 사용자 발견)
  grab: { sel: '.drag-h, .postit:not(.ro), [draggable="true"], body.edit-on .page-main-wrap, body.edit-on .page-main-wrap *:not(.rs):not(.rr)', fallback: 'grab' },
  // 크기조절 4방향 (v1.9 사용자 요청) — nwse는 위젯 우하단 핸들, 나머지는 예약 클래스(향후 사용처)
  rsNwse: { sel: '.wgt .rs, .cur-rs-nwse', fallback: 'nwse-resize' },
  rsNesw: { sel: '.cur-rs-nesw', fallback: 'nesw-resize' },
  rsEw: { sel: '.cur-rs-ew', fallback: 'ew-resize' },
  rsNs: { sel: '.cur-rs-ns', fallback: 'ns-resize' },
};

interface Frame { url: string; hs: string }          // hs = 핫스팟 CSS 조각(' x y') — 내장 핫스팟이면 ''
interface AnimState { key: CursorState; frames: Frame[]; delays: number[] }

/** 프레임 사이 최소 간격(ms) — 너무 빠른 프레임은 깜박임과 부하만 키운다 */
const FRAME_MIN_MS = 60;
/** 브라우저가 커서로 쓰는 최대 크기(px) */
const MAX_PX = 128;

/** 프레임 이미지를 미리 받아 둔다 — 안 그러면 프레임을 바꿀 때마다 이미지가 준비될 때까지 기본 커서가 번쩍인다 */
function preload(u: string, keep: HTMLImageElement[]) {
  return new Promise<void>(res => {
    const im = new Image();
    im.onload = () => res();
    im.onerror = () => res();
    im.src = u;
    keep.push(im);   // 참조를 붙들어 두어 캐시에서 빠지지 않게
  });
}

/** .cur 첫 항목에 내장된 핫스팟 */
function curHotspot(buf: ArrayBuffer): { hx: number; hy: number } | null {
  if (!isCur(buf) || buf.byteLength < 22) return null;
  const dv = new DataView(buf);
  return { hx: dv.getUint16(10, true), hy: dv.getUint16(12, true) };
}

function loadImg(blob: Blob): Promise<HTMLImageElement | null> {
  return new Promise(res => {
    const u = URL.createObjectURL(blob);
    const im = new Image();
    im.onload = () => { URL.revokeObjectURL(u); res(im); };
    im.onerror = () => { URL.revokeObjectURL(u); res(null); };
    im.src = u;
  });
}

/** 커서를 배율만큼 다시 그려 PNG로 — 128px을 넘지 않게 멈추고, 핫스팟도 같은 비율로 옮긴다 */
async function scaleCursor(blob: Blob, scale: number, hot: { hx: number; hy: number }) {
  const im = await loadImg(blob);
  if (!im || !im.naturalWidth || !im.naturalHeight) return null;
  const k = Math.min(scale, MAX_PX / Math.max(im.naturalWidth, im.naturalHeight));
  const w = Math.max(1, Math.round(im.naturalWidth * k));
  const h = Math.max(1, Math.round(im.naturalHeight * k));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(im, 0, 0, w, h);
  const out = await new Promise<Blob | null>(r => c.toBlob(r, 'image/png'));
  if (!out) return null;
  return { blob: out, hx: Math.round(hot.hx * k), hy: Math.round(hot.hy * k) };
}

export function CursorLayer() {
  const [st] = useCursorSettings();

  useEffect(() => {
    const staticId = 'ohome-cursor-style';
    const animId = 'ohome-cursor-anim';
    const styleOf = (id: string) => {
      let el = document.getElementById(id) as HTMLStyleElement | null;
      if (!el) {
        el = document.createElement('style');
        el.id = id;
        document.head.appendChild(el);
      }
      return el;
    };
    const removeAll = () => {
      document.getElementById(staticId)?.remove();
      document.getElementById(animId)?.remove();
    };
    if (!st.enabled || Object.keys(st.states).length === 0) {
      removeAll();
      return;
    }
    let cancelled = false;
    const urls: string[] = [];
    const timers: number[] = [];
    const keep: HTMLImageElement[] = [];
    const scale = (st.size ?? 100) / 100;
    const doScale = Math.abs(scale - 1) > 0.001;

    /** 이미지 하나를 커서로 쓸 URL·핫스팟으로 — 배율이 100%가 아니면 다시 그린다 */
    const make = async (b: Blob, entryHot: { hx: number; hy: number } | null): Promise<Frame> => {
      const raw = await b.arrayBuffer();
      const cur = isCur(raw);
      if (doScale) {
        const s = await scaleCursor(b, scale, curHotspot(raw) ?? entryHot ?? { hx: 0, hy: 0 });
        if (s) {
          const u = URL.createObjectURL(s.blob);
          urls.push(u);
          return { url: u, hs: ` ${s.hx} ${s.hy}` };
        }
      }
      const u = URL.createObjectURL(b);
      urls.push(u);
      // .cur는 내장 핫스팟 사용 — CSS 좌표를 붙이면 무시되는 브라우저가 있어 생략
      return { url: u, hs: cur || !entryHot ? '' : ` ${entryHot.hx} ${entryHot.hy}` };
    };

    (async () => {
      const staticParts: string[] = [];
      const anims: AnimState[] = [];
      for (const key of Object.keys(st.states) as CursorState[]) {
        const entry = st.states[key];
        if (!entry) continue;
        const blob = await getBlob(entry.imgId);
        if (!blob || cancelled) continue;
        const buf = await blob.arrayBuffer();
        if (cancelled) return;
        const ani = parseAni(buf);
        if (ani) {
          // 프레임마다 크기를 맞춘 뒤, 스텝 순서대로 배열 — 타이머가 이 순서로 커서를 교체
          const made: Frame[] = [];
          for (const f of ani.frames) {
            made.push(await make(f, null));
            if (cancelled) return;
          }
          anims.push({ key, frames: ani.steps.map(i => made[i]), delays: ani.delays });
        } else {
          const f = await make(blob, { hx: entry.hx, hy: entry.hy });
          if (cancelled) return;
          const rule = RULES[key];
          staticParts.push(`${rule.sel}{cursor:url("${f.url}")${f.hs}, ${rule.fallback} !important}`);
          const vn = VAR_NAME[key];
          if (vn) staticParts.push(`:root{${vn}:url("${f.url}")${f.hs}, ${rule.fallback}}`);
        }
      }
      if (cancelled) return;
      // 정적 커서는 먼저 적용 — 애니메이션 준비를 기다리지 않는다
      styleOf(staticId).textContent = staticParts.join('\n');

      // 애니메이션 규칙은 별도 스타일에 — 프레임마다 이 스타일만 다시 쓴다
      const animEl = styleOf(animId);
      const stepIdx: Partial<Record<CursorState, number>> = {};
      const render = () => {
        animEl.textContent = anims.flatMap(a => {
          const rule = RULES[a.key];
          const f = a.frames[stepIdx[a.key] ?? 0];
          const vn = VAR_NAME[a.key];
          return [
            `${rule.sel}{cursor:url("${f.url}")${f.hs}, ${rule.fallback} !important}`,
            ...(vn ? [`:root{${vn}:url("${f.url}")${f.hs}, ${rule.fallback}}`] : []),
          ];
        }).join('\n');
      };
      render();   // 첫 프레임부터 바로 보이게

      // 나머지 프레임을 전부 받아 둔 뒤에 재생을 시작한다
      await Promise.all([...new Set(anims.flatMap(a => a.frames.map(f => f.url)))].map(u => preload(u, keep)));
      if (cancelled) return;

      for (const a of anims) {
        if (a.frames.length < 2) continue;
        let i = 0;
        const tick = () => {
          if (cancelled) return;
          i = (i + 1) % a.frames.length;
          stepIdx[a.key] = i;
          render();
          timers.push(window.setTimeout(tick, Math.max(FRAME_MIN_MS, a.delays[i] ?? 100)));
        };
        timers.push(window.setTimeout(tick, Math.max(FRAME_MIN_MS, a.delays[0] ?? 100)));
      }
    })();
    return () => {
      cancelled = true;
      timers.forEach(t => clearTimeout(t));
      urls.forEach(u => URL.revokeObjectURL(u));
      keep.length = 0;
      removeAll();
    };
  }, [st]);

  return null;
}
