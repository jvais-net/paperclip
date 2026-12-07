// jvais: Claude Code 2.1.31x redraws only the cells that change (cursor moves), so the raw `setup-token` stream
// misses characters that were already on screen ("Stor this tok n securely"), and the token anchor never matches.
// Replay the whole stream on a sparse screen and return its text, for the same parser to read again.
// shortcut: width fixed at 80, the size Claude Code assumes on the bridge PTY (no TIOCSWINSZ); revisit if Paperclip sets one.
export function renderPtyScreen(raw: string, cols = 80): string {
  const rows = new Map<number, string[]>();
  let r = 0;
  let c = 0;
  let saved: [number, number] = [0, 0];
  const row = (i: number): string[] => {
    let x = rows.get(i);
    if (!x) {
      x = [];
      rows.set(i, x);
    }
    return x;
  };
  const s = raw.replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g, "");
  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i]!;
    if (ch === "\x1b") {
      const m = /^\x1b\[([?>=<]?)([0-9;]*)[ -/]*([@-~])/.exec(s.slice(i, i + 40));
      if (!m) {
        const nx = s[i + 1];
        if (nx === "7") saved = [r, c];
        else if (nx === "8") [r, c] = saved;
        i += nx === "(" || nx === ")" ? 2 : 1;
        continue;
      }
      i += m[0].length - 1;
      if (m[1]) continue;
      const p = m[2]!.split(";").map((v) => parseInt(v, 10));
      const n = p[0] || 1;
      const mode = p[0] || 0;
      switch (m[3]) {
        case "A": r -= n; break;
        case "B": r += n; break;
        case "C": c += n; break;
        case "D": c = Math.max(0, c - n); break;
        case "E": r += n; c = 0; break;
        case "F": r -= n; c = 0; break;
        case "G": c = n - 1; break;
        case "H":
        case "f": r = (p[0] || 1) - 1; c = (p[1] || 1) - 1; break;
        case "K": {
          const x = row(r);
          if (mode === 0) x.length = Math.min(x.length, c);
          else if (mode === 2) x.length = 0;
          else for (let k = 0; k <= c && k < x.length; k += 1) x[k] = " ";
          break;
        }
        case "J":
          if (mode === 2 || mode === 3) rows.clear();
          else if (mode === 0) {
            const x = row(r);
            x.length = Math.min(x.length, c);
            for (const k of [...rows.keys()]) if (k > r) rows.delete(k);
          }
          break;
      }
      continue;
    }
    if (ch === "\r") { c = 0; continue; }
    if (ch === "\n") { r += 1; continue; }
    if (ch === "\b") { c = Math.max(0, c - 1); continue; }
    if (ch < " " || ch === "\x7f") continue;
    if (c >= cols) { r += 1; c = 0; } // autowrap: Claude Code relies on it for full-width rows
    const x = row(r);
    while (x.length < c) x.push(" ");
    x[c] = ch;
    c += 1;
  }
  const keys = [...rows.keys()];
  if (keys.length === 0) return "";
  const out: string[] = [];
  for (let k = Math.min(...keys); k <= Math.max(...keys); k += 1) {
    out.push(Array.from(rows.get(k) ?? [], (v) => v ?? " ").join(""));
  }
  return out.join("\n");
}
