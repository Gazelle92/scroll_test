/**
 * v2 모션 시안(/home-v2, /about-v2) 글자 나누기 — 줄바꿈·글자 간격(커닝)이 원래와 같도록 글자마다 칸(box)과 움직이는 층(move)을 만든다.
 * (components/motion/Reveal의 나누기와 같은 원리. v2는 나눈 채로 두므로 화면 읽기용 원문을 남기고, 커닝 보정은 em 단위)
 * - box: 인라인 블록 칸. mode에 따라 잘라내기(clip-path)로 가림막이 된다
 *   - rise(큰 제목): 자르지 않음 — 투명도와 함께 아래에서 늘어나며 올라온다
 *   - roll(GNB 메뉴 굴리기): 위·아래 변을 모두 자름 — 글자가 위로 빠지고 복제가 아래에서 들어온다
 * - move: 인라인 블록. 등장 모션이 움직이는 층. roll이면 안에 원래 글자(a)와 아래에서 들어올 복제(b)를 둔다
 *   (블록으로 두면 글을 복사할 때 글자마다 줄이 바뀌어, 인라인 블록으로 둔다. 화면 읽기용 원문·복제는 복사되지 않게)
 * - 단어는 묶는다(영문·keep-all 구간은 단어 안에서 줄이 안 바뀌게 nowrap, 그 외 한글은 원래처럼 글자 사이에서 바뀔 수 있음)
 * - 공백은 움직이지 않는 글자 노드로 둔다
 */
export type SplitMode = "rise" | "roll";
export type Char = { box: HTMLElement; move: HTMLElement; a?: HTMLElement; b?: HTMLElement };

const CLIP: Record<SplitMode, string> = {
  rise: "",
  roll: "inset(0 -0.2em)",
};
// 화면에는 안 보이고 화면 읽기 프로그램만 읽는 원문(나눈 글자는 aria-hidden)
const SR_ONLY = "position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;user-select:none";

function makeChar(c: string, mode: SplitMode): Char {
  const box = document.createElement("span");
  box.style.display = "inline-block";
  if (CLIP[mode]) box.style.clipPath = CLIP[mode];
  const move = document.createElement("span");
  move.dataset.v2Move = "";
  move.style.display = "inline-block";
  box.append(move);
  if (mode !== "roll") {
    move.textContent = c;
    return { box, move };
  }
  move.style.position = "relative";
  const a = document.createElement("span");
  a.style.display = "inline-block";
  a.textContent = c;
  const b = document.createElement("span");
  b.style.cssText = "position:absolute;inset:0;user-select:none";
  b.textContent = c;
  move.append(a, b);
  return { box, move, a, b };
}

export function splitChars(root: HTMLElement, mode: SplitMode) {
  const chars: Char[] = [];
  const swaps: [Text, HTMLElement][] = [];
  const kern: { char: Char; node: Text; at: number; len: number; word: number }[] = [];
  let words = 0;
  const walk = (node: Node) => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === Node.TEXT_NODE) {
        const text = child.textContent ?? "";
        if (!/\S/.test(text)) continue;
        const keepAll = getComputedStyle(child.parentElement ?? root).wordBreak === "keep-all";
        const wrap = document.createElement("span");
        const sr = document.createElement("span");
        sr.style.cssText = SR_ONLY;
        sr.textContent = text;
        const shown = document.createElement("span");
        shown.setAttribute("aria-hidden", "true");
        wrap.append(sr, shown);
        let at = 0; // 원래 글자 노드 안의 위치(커닝 재기용)
        for (const t of text.split(/(\s+)/).filter(Boolean)) {
          if (/^\s+$/.test(t)) {
            shown.append(t);
            at += t.length;
            continue;
          }
          const word = document.createElement("span");
          words += 1;
          if (keepAll || !/[ㄱ-힝]/.test(t)) word.style.whiteSpace = "nowrap";
          for (const c of Array.from(t)) {
            const char = makeChar(c, mode);
            word.append(char.box);
            chars.push(char);
            kern.push({ char, node: child as Text, at, len: c.length, word: words });
            at += c.length;
          }
          shown.append(word);
        }
        swaps.push([child as Text, wrap]);
      } else if (child instanceof HTMLElement && !(child instanceof HTMLBRElement) && child.textContent?.trim()) {
        walk(child);
      }
    }
  };
  walk(root);

  // 커닝: 떼기 전 글자 위치를 재 두고, 뗀 뒤 같은 단어 안 앞 글자와의 간격이 원래와 같도록 칸 왼쪽 여백을 맞춘다
  // (읽기 → 바꾸기 → 읽기 → 쓰기, 번갈아 하지 않음). 여백은 em이라 화면 폭에 따라 글자 크기가 바뀌어도 맞다
  const range = document.createRange();
  const want = kern.map(({ node, at, len }) => {
    range.setStart(node, at);
    range.setEnd(node, at + len);
    return range.getBoundingClientRect();
  });
  for (const [node, wrap] of swaps) node.replaceWith(wrap);
  const got = kern.map(({ char }) => char.box.getBoundingClientRect());
  const fixes: [HTMLElement, number][] = [];
  for (let i = 1; i < kern.length; i++) {
    if (kern[i].word !== kern[i - 1].word) continue;
    if (Math.abs(want[i].top - want[i - 1].top) > 1 || Math.abs(got[i].top - got[i - 1].top) > 1) continue;
    const d = want[i].left - want[i - 1].left - (got[i].left - got[i - 1].left);
    if (Math.abs(d) > 0.05) fixes.push([kern[i].char.box, d / parseFloat(getComputedStyle(kern[i].char.box).fontSize)]);
  }
  for (const [box, em] of fixes) box.style.marginLeft = `${em.toFixed(4)}em`;

  return {
    chars,
    restore: () => {
      for (const [node, wrap] of swaps) wrap.replaceWith(node);
    },
  };
}
