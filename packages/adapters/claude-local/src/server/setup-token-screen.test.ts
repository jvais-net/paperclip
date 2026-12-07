import { describe, expect, it } from "vitest";
import {
  SETUP_TOKEN_AFTER_ANCHOR,
  SETUP_TOKEN_BEFORE_ANCHOR,
  SETUP_TOKEN_PREFIX,
  parseSetupTokenCredential,
} from "./setup-token-parse.js";
import { renderPtyScreen } from "./setup-token-screen.js";

const TOKEN = `${SETUP_TOKEN_PREFIX}AAAABBBBCCCCDDDDEEEE11112222FFFFGGGG_HHHH-IIII`;

// Claude Code 2.1.31x redraws only the changed cells: the two "e" of "Store this token" are already on screen,
// so the second frame skips them with a cursor move and the raw stream reads "Stor this tokn securely".
function differentialSuccessStream(tokenLine: string): string {
  return [
    "\x1b[H",
    `${SETUP_TOKEN_BEFORE_ANCHOR}\r\n`,
    `${tokenLine}\r\n`,
    "    e         e",
    `\rStor\x1b[1C this tok\x1b[1C${SETUP_TOKEN_AFTER_ANCHOR.slice(15)}`,
  ].join("");
}

describe("renderPtyScreen", () => {
  it("recovers the exact token that the raw stream parse misses", () => {
    const raw = differentialSuccessStream(TOKEN);
    expect(parseSetupTokenCredential(raw)).toBeNull();
    expect(parseSetupTokenCredential(renderPtyScreen(raw))).toBe(TOKEN);
  });

  it("refuses a token with a cell that was never drawn", () => {
    const holed = `${TOKEN.slice(0, 30)}\x1b[1C${TOKEN.slice(31)}`;
    expect(parseSetupTokenCredential(renderPtyScreen(differentialSuccessStream(holed)))).toBeNull();
  });
});
