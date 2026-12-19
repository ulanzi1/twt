// Story 11b.8 (Task 6; AC7 (a)(b)(c)(e)) — the audit LEGS, shared by the public (`web-audit.pw.ts`) and admin
// (`admin-web-audit.pw.ts`) harnesses. Each leg OBSERVES and RETURNS a record; ⛔ none asserts — a defect is a finding in
// `results.json`, dispositioned by the story (DL8), ⛔ a red test.
//
// ⚠ The accessible names here are an APPROXIMATION computed in the page (aria-labelledby → aria-label → associated <label>
//   → alt/title → visible text). The authoritative names are in the aria snapshots saved beside each result.
// ⛔ No `console` here.

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import type { BrowserContext, Page } from '@playwright/test';

// ─────────────────────────────────────────────────────────────────────────────
// (a) Keyboard walk + visible focus
// ─────────────────────────────────────────────────────────────────────────────

export interface FocusStop {
  readonly i: number;
  readonly tag: string;
  readonly role: string | null;
  readonly name: string;
  readonly href: string | null;
  /** What changed between the focused and the unfocused computed style (empty ⇒ ⛔ no visible indicator). */
  readonly indicator: string[];
  /** The focused outline as computed (style width colour), for the record. */
  readonly outline: string;
  /** Contrast of the outline colour against the page background (null when there is no outline). */
  readonly outlineContrast: number | null;
  readonly visibleIndicator: boolean;
}

export interface WalkResult {
  readonly forward: FocusStop[];
  /** The Shift+Tab walk's order (names), from the last stop back to the first. */
  readonly backwardNames: string[];
  readonly backwardMatchesReverse: boolean;
  readonly cycled: boolean;
  readonly noVisibleIndicator: FocusStop[];
  readonly lowContrastIndicator: FocusStop[];
}

/** In-page: describe `document.activeElement` (approximate accessible name) and tag it with a walk index. */
const DESCRIBE_ACTIVE = (idx: number): { tag: string; role: string | null; name: string; href: string | null; key: string; type: string | null } | null => {
  const el = document.activeElement as HTMLElement | null;
  if (el === null || el === document.body || el === document.documentElement) return null;
  const text = (n: Element | null): string => (n === null ? '' : ((n as HTMLElement).innerText ?? n.textContent ?? '').replace(/\s+/g, ' ').trim());
  let name = '';
  const labelledby = el.getAttribute('aria-labelledby');
  if (labelledby) name = labelledby.split(/\s+/).map((id) => text(document.getElementById(id))).join(' ').trim();
  if (!name) name = (el.getAttribute('aria-label') ?? '').trim();
  if (!name && 'labels' in el) {
    const labels = (el as HTMLInputElement).labels;
    if (labels && labels.length > 0) name = Array.from(labels).map((l) => text(l)).join(' ').trim();
  }
  if (!name) name = (el.getAttribute('alt') ?? el.getAttribute('title') ?? '').trim();
  if (!name) name = text(el);
  if (!name && el instanceof HTMLInputElement) name = `[${el.type}] value=${el.value}`;
  if (el.dataset['waIdx'] === undefined) el.dataset['waIdx'] = String(idx);
  const href = el.getAttribute('href');
  return { tag: el.tagName.toLowerCase(), role: el.getAttribute('role'), name: name.slice(0, 160), href, key: el.dataset['waIdx'], type: el.getAttribute('type') };
};

const STYLE_OF = (sel: string): Record<string, string> | null => {
  const el = document.querySelector(sel);
  if (el === null) return null;
  const cs = getComputedStyle(el);
  return {
    outlineStyle: cs.outlineStyle,
    outlineWidth: cs.outlineWidth,
    outlineColor: cs.outlineColor,
    outlineOffset: cs.outlineOffset,
    boxShadow: cs.boxShadow,
    borderColor: cs.borderColor,
    borderWidth: cs.borderWidth,
    backgroundColor: cs.backgroundColor,
    color: cs.color,
    textDecorationLine: cs.textDecorationLine,
    pageBg: getComputedStyle(document.body).backgroundColor,
  };
};

function parseRgb(c: string): [number, number, number, number] | null {
  const m = /rgba?\(([^)]+)\)/.exec(c);
  if (m === null) return null;
  const p = (m[1] ?? '').split(/[ ,/]+/).filter(Boolean).map(Number);
  return [p[0] ?? 0, p[1] ?? 0, p[2] ?? 0, p[3] ?? 1];
}

export function contrast(a: string, b: string): number | null {
  const x = parseRgb(a);
  const y = parseRgb(b);
  if (x === null || y === null) return null;
  const lum = (c: [number, number, number, number]): number => {
    const ch = [c[0], c[1], c[2]].map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * (ch[0] ?? 0) + 0.7152 * (ch[1] ?? 0) + 0.0722 * (ch[2] ?? 0);
  };
  // A transparent page background reads as white (the canvas).
  const yy: [number, number, number, number] = y[3] === 0 ? [255, 255, 255, 1] : y;
  const [l1, l2] = [lum(x), lum(yy)].sort((p, q) => q - p);
  return Math.round((((l1 ?? 0) + 0.05) / ((l2 ?? 0) + 0.05)) * 100) / 100;
}

/**
 * Press Tab from the top of the document until focus leaves the document or returns to the first stop (max `cap`),
 * recording every stop and its focused computed style; then Shift+Tab back the same number of stops; then compare each
 * stop's focused style with its UNFOCUSED style (focus parked on <body>).
 */
export async function keyboardWalk(page: Page, cap = 250, pixelDir?: { dir: string; prefix: string }): Promise<WalkResult> {
  // Start from the document top with nothing focused.
  await page.evaluate(() => {
    (document.activeElement as HTMLElement | null)?.blur();
    window.scrollTo(0, 0);
  });
  const stops: { tag: string; role: string | null; name: string; href: string | null; key: string; focused: Record<string, string> }[] = [];
  let cycled = false;
  let endedOutside = false;
  for (let i = 0; i < cap; i += 1) {
    await page.keyboard.press('Tab');
    const d = await page.evaluate(DESCRIBE_ACTIVE, i);
    if (d === null) {
      cycled = stops.length > 0;
      endedOutside = true;
      break;
    }
    if (stops.length > 0 && stops[0]?.key === d.key) {
      cycled = true;
      break;
    }
    const focused = (await page.evaluate(STYLE_OF, `[data-wa-idx="${d.key}"]`)) ?? {};
    stops.push({ ...d, focused });
  }
  // Shift+Tab back from the end of the document (⛔ a programmatic .focus() on the last stop: on a date / datetime input it lands on
  // the FIRST segment, so the backward walk would start in the wrong place). Focus is now outside the document (or back on the
  // first stop, in which case one Shift+Tab leaves the document first).
  const backwardNames: string[] = [];
  if (stops.length > 0) {
    if (!endedOutside) await page.keyboard.press('Shift+Tab');
    for (let i = 0; i < stops.length; i += 1) {
      await page.keyboard.press('Shift+Tab');
      const d = await page.evaluate(DESCRIBE_ACTIVE, 10_000 + i);
      backwardNames.push(d === null ? '<left document>' : d.name);
    }
  }
  const backwardMatchesReverse = JSON.stringify(backwardNames) === JSON.stringify([...stops].reverse().map((s) => s.name));
  // Unfocused styles.
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  const forward: FocusStop[] = [];
  for (const [i, s] of stops.entries()) {
    const base = (await page.evaluate(STYLE_OF, `[data-wa-idx="${s.key}"]`)) ?? {};
    const f = s.focused;
    const indicator: string[] = [];
    const hasOutline = f['outlineStyle'] !== 'none' && parseFloat(f['outlineWidth'] ?? '0') > 0;
    const baseOutline = base['outlineStyle'] !== 'none' && parseFloat(base['outlineWidth'] ?? '0') > 0;
    if (hasOutline && (!baseOutline || f['outlineColor'] !== base['outlineColor'] || f['outlineStyle'] !== base['outlineStyle'])) {
      indicator.push(`outline ${f['outlineStyle'] ?? ''} ${f['outlineWidth'] ?? ''}`);
    }
    for (const k of ['boxShadow', 'borderColor', 'backgroundColor', 'color', 'textDecorationLine'] as const) {
      if (f[k] !== base[k]) indicator.push(`${k}: ${base[k] ?? ''} → ${f[k] ?? ''}`);
    }
    const outlineContrast = hasOutline && f['outlineStyle'] !== 'auto' ? contrast(f['outlineColor'] ?? '', f['pageBg'] ?? '') : null;
    forward.push({
      i,
      tag: s.tag,
      role: s.role,
      name: s.name,
      href: s.href,
      indicator,
      outline: `${f['outlineStyle'] ?? ''} ${f['outlineWidth'] ?? ''} ${f['outlineColor'] ?? ''}`,
      outlineContrast,
      visibleIndicator: indicator.length > 0,
    });
  }
  // Pixel check for every stop whose computed style showed NO change (a UA / shadow-DOM ring the computed style cannot see —
  // e.g. a date input's calendar-picker button): re-reach it by Tab, crop it focused, park focus on <body>, crop again.
  if (pixelDir !== undefined) {
    for (const s of forward.filter((x) => !x.visibleIndicator)) {
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      for (let k = 0; k <= s.i; k += 1) await page.keyboard.press('Tab');
      const key = stops[s.i]?.key ?? '';
      const box = await page.locator(`[data-wa-idx="${key}"]`).boundingBox();
      if (box === null) continue;
      const clip = { x: Math.max(0, box.x - 8), y: Math.max(0, box.y - 8), width: box.width + 16, height: box.height + 16 };
      const focusedPng = await page.screenshot({ clip });
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      const plainPng = await page.screenshot({ clip });
      const differs = !focusedPng.equals(plainPng);
      const fileBase = `${pixelDir.prefix}.stop${String(s.i)}`;
      writeFileSync(join(pixelDir.dir, `${fileBase}.focused.png`), focusedPng);
      writeFileSync(join(pixelDir.dir, `${fileBase}.unfocused.png`), plainPng);
      (s as { pixelCheck?: unknown }).pixelCheck = { differs, files: [`${fileBase}.focused.png`, `${fileBase}.unfocused.png`] };
      if (differs) {
        s.indicator.push('pixels differ focused vs unfocused (UA/shadow rendering; inspect the crops)');
        (s as { visibleIndicator: boolean }).visibleIndicator = true;
      }
    }
  }
  return {
    forward,
    backwardNames,
    backwardMatchesReverse,
    cycled,
    noVisibleIndicator: forward.filter((s) => !s.visibleIndicator),
    lowContrastIndicator: forward.filter((s) => s.outlineContrast !== null && s.outlineContrast < 3 && s.indicator.length === 1),
  };
}

/** Tab (from the top) until `match` is focused; returns the number of presses, or -1. */
export async function tabTo(
  page: Page,
  match: (d: { tag: string; name: string; href: string | null; role?: string | null; type?: string | null }) => boolean,
  cap = 250,
  fromTop = true,
): Promise<number> {
  if (fromTop) await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  for (let i = 0; i < cap; i += 1) {
    await page.keyboard.press('Tab');
    const d = await page.evaluate(DESCRIBE_ACTIVE, 20_000 + i);
    if (d === null && fromTop) return -1;
    if (d !== null && match(d)) return i + 1;
  }
  return -1;
}

// ─────────────────────────────────────────────────────────────────────────────
// (b) Landmark + heading outline
// ─────────────────────────────────────────────────────────────────────────────

export interface OutlineResult {
  readonly mainCount: number;
  readonly mainNested: boolean;
  readonly navCount: number;
  readonly navNames: string[];
  readonly headings: { level: number; text: string }[];
  readonly skippedLevels: string[];
  readonly h1Count: number;
  readonly namedGroups: { name: string; topLevel: boolean; tag: string }[];
  readonly namedRegions: string[];
  readonly problems: string[];
}

export async function outline(page: Page, snapshotPath: string): Promise<OutlineResult> {
  const snapshot = await page.locator('body').ariaSnapshot();
  writeFileSync(snapshotPath, `${snapshot}\n`);
  const dom = await page.evaluate(() => {
    const visible = (el: Element): boolean => {
      const r = (el as HTMLElement).getClientRects();
      return r.length > 0 && getComputedStyle(el).visibility !== 'hidden';
    };
    const nameOf = (el: Element): string => {
      const lb = el.getAttribute('aria-labelledby');
      if (lb) return lb.split(/\s+/).map((id) => (document.getElementById(id)?.textContent ?? '').trim()).join(' ').replace(/\s+/g, ' ');
      return (el.getAttribute('aria-label') ?? '').trim();
    };
    const mains = Array.from(document.querySelectorAll('main, [role="main"]'));
    const navs = Array.from(document.querySelectorAll('nav, [role="navigation"]')).filter(visible);
    const headings = Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6,[role="heading"]'))
      .filter(visible)
      .map((h) => ({ level: Number(h.getAttribute('aria-level') ?? h.tagName.slice(1)), text: (h.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 100) }));
    const groups = Array.from(document.querySelectorAll('[role="group"]'))
      .filter((g) => nameOf(g) !== '')
      .map((g) => ({
        name: nameOf(g).slice(0, 100),
        tag: g.tagName.toLowerCase(),
        // "Top level" = no ancestor section/region/group/article between it and <main>.
        topLevel: (() => {
          let p = g.parentElement;
          while (p !== null && p.tagName !== 'MAIN' && p.getAttribute('role') !== 'main') {
            if (p.tagName === 'SECTION' || p.tagName === 'ARTICLE' || ['region', 'group'].includes(p.getAttribute('role') ?? '')) return false;
            p = p.parentElement;
          }
          return true;
        })(),
      }));
    const regions = Array.from(document.querySelectorAll('section:not([role]), [role="region"]'))
      .filter((r) => nameOf(r) !== '')
      .map((r) => nameOf(r).slice(0, 100));
    return {
      mainCount: mains.length,
      mainNested: mains.some((m) => m.parentElement?.closest('main, [role="main"]') !== null && m.parentElement?.closest('main, [role="main"]') !== undefined),
      navCount: navs.length,
      navNames: navs.map(nameOf),
      headings,
      groups,
      regions,
    };
  });
  const skippedLevels: string[] = [];
  let prev = 0;
  for (const h of dom.headings) {
    if (prev > 0 && h.level > prev + 1) skippedLevels.push(`h${String(prev)} → h${String(h.level)} ("${h.text}")`);
    if (prev === 0 && h.level !== 1) skippedLevels.push(`first heading is h${String(h.level)} ("${h.text}")`);
    prev = h.level;
  }
  const h1Count = dom.headings.filter((h) => h.level === 1).length;
  const problems: string[] = [];
  if (dom.mainCount !== 1) problems.push(`${String(dom.mainCount)} main landmarks (expected exactly one)${dom.mainNested ? ' — one <main> is nested inside another' : ''}`);
  if (h1Count !== 1) problems.push(`${String(h1Count)} h1 headings`);
  problems.push(...skippedLevels.map((s) => `heading level skipped: ${s}`));
  const topGroups = dom.groups.filter((g) => g.topLevel);
  if (topGroups.length > 0) problems.push(`top-level named section(s) carry role="group" (region downgraded): ${topGroups.map((g) => g.name).join(' | ')}`);
  return {
    mainCount: dom.mainCount,
    mainNested: dom.mainNested,
    navCount: dom.navCount,
    navNames: dom.navNames,
    headings: dom.headings,
    skippedLevels,
    h1Count,
    namedGroups: dom.groups,
    namedRegions: dom.regions,
    problems,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// (c) Zoom + vision deficiency screenshots; colour-status DOM check
// ─────────────────────────────────────────────────────────────────────────────

export interface ChromaticElement {
  readonly selector: string;
  readonly kind: 'text-colour' | 'background' | 'border';
  readonly colour: string;
  readonly ownText: string;
  /** The text of the nearest row / list item / cell / labelled container — the words that travel with the colour. */
  readonly contextText: string;
  readonly textCarried: boolean;
}

/**
 * Every element painted in a CHROMATIC colour (saturation ≥ 0.25 and not near-grey) — as text colour, background or
 * border — with its own text and its context's text. ⚠ `colourOnly` is a LIST, ⛔ not a verdict: `textCarried` is true whenever the
 * nearest row / cell / container holds ANY text, so it is empty on every page that has text anywhere near a colour — it cannot be
 * red (code review 2026-12-19). "No colour-only status" is judged by READING `chromatic` (own text beside context text), ⛔ by this
 * filter being empty. Links (underlined, carry their own text) are reported but are text by construction.
 */
export async function colourStatus(page: Page): Promise<{ chromatic: ChromaticElement[]; colourOnly: ChromaticElement[] }> {
  const chromatic = await page.evaluate(() => {
    const rgb = (c: string): number[] | null => {
      const m = /rgba?\(([^)]+)\)/.exec(c);
      if (m === null) return null;
      const p = (m[1] ?? '').split(/[ ,/]+/).filter(Boolean).map(Number);
      if ((p[3] ?? 1) < 0.2) return null;
      return p.slice(0, 3);
    };
    const sat = (p: number[]): number => {
      const [r, g, b] = p.map((v) => v / 255) as [number, number, number];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      if (max === min) return 0;
      const l = (max + min) / 2;
      return l > 0.5 ? (max - min) / (2 - max - min) : (max - min) / (max + min);
    };
    const chroma = (c: string): boolean => {
      const p = rgb(c);
      if (p === null) return false;
      const spread = Math.max(...p) - Math.min(...p);
      return sat(p) >= 0.25 && spread >= 40;
    };
    const path = (el: Element): string => {
      const parts: string[] = [];
      let e: Element | null = el;
      while (e !== null && e !== document.body && parts.length < 4) {
        const cls = typeof (e as HTMLElement).className === 'string' && (e as HTMLElement).className ? `.${(e as HTMLElement).className.trim().split(/\s+/).slice(0, 2).join('.')}` : '';
        parts.unshift(`${e.tagName.toLowerCase()}${cls}`);
        e = e.parentElement;
      }
      return parts.join(' > ');
    };
    const text = (el: Element | null): string => (el === null ? '' : ((el as HTMLElement).innerText ?? '').replace(/\s+/g, ' ').trim());
    const out: { selector: string; kind: 'text-colour' | 'background' | 'border'; colour: string; ownText: string; contextText: string; textCarried: boolean }[] = [];
    const seen = new Set<string>();
    for (const el of Array.from(document.body.querySelectorAll('*'))) {
      if ((el as HTMLElement).getClientRects().length === 0) continue;
      if (el.closest('[aria-hidden="true"]') !== null && el.tagName !== 'SPAN' && el.tagName !== 'DIV') continue;
      const cs = getComputedStyle(el);
      const own = text(el);
      const kinds: ['text-colour' | 'background' | 'border', string][] = [];
      if (own !== '' && chroma(cs.color) && Array.from(el.childNodes).some((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim() !== '')) kinds.push(['text-colour', cs.color]);
      if (chroma(cs.backgroundColor)) kinds.push(['background', cs.backgroundColor]);
      if (parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none' && chroma(cs.borderTopColor)) kinds.push(['border', cs.borderTopColor]);
      for (const [kind, colour] of kinds) {
        const ctx = el.closest('tr, li, dd, dt, td, p, [role="group"], section, div[class*="row"]') ?? el.parentElement;
        const key = `${path(el)}|${kind}|${colour}|${own.slice(0, 30)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const contextText = text(ctx).slice(0, 160);
        out.push({ selector: path(el), kind, colour, ownText: own.slice(0, 100), contextText, textCarried: own !== '' || contextText !== '' });
      }
    }
    return out;
  });
  return { chromatic, colourOnly: chromatic.filter((c) => !c.textCarried) };
}

export type Mode = 'zoom150' | 'deuteranopia' | 'protanopia';

/** One screenshot (full page, CSS scale) under a mode; returns the file name and the page's horizontal overflow. */
export async function modeShot(
  context: BrowserContext,
  page: Page,
  mode: Mode,
  file: string,
): Promise<{ file: string; scrollWidth: number; clientWidth: number; wide: string[]; deficiencyReset: boolean | null }> {
  const cdp = await context.newCDPSession(page);
  let deficiencyReset: boolean | null = null;
  if (mode !== 'zoom150') await cdp.send('Emulation.setEmulatedVisionDeficiency', { type: mode });
  // Let the deficiency filter paint.
  await page.waitForTimeout(150);
  const dims = await page.evaluate(() => {
    const cw = document.documentElement.clientWidth;
    const wide = Array.from(document.body.querySelectorAll('*'))
      .filter((el) => el.getBoundingClientRect().right > cw + 1 && !Array.from(el.children).some((ch) => ch.getBoundingClientRect().right > cw + 1))
      .filter((el) => el.closest('[role="region"][tabindex]') === null)
      .slice(0, 5)
      .map((el) => `${el.tagName.toLowerCase()}${typeof (el as HTMLElement).className === 'string' && (el as HTMLElement).className ? `.${(el as HTMLElement).className.split(' ')[0] ?? ''}` : ''} (right ${String(Math.round(el.getBoundingClientRect().right))})`);
    return { scrollWidth: document.documentElement.scrollWidth, clientWidth: cw, wide };
  });
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const vp = page.viewportSize();
  await page.screenshot({
    path: file,
    fullPage: height <= 3000,
    scale: 'css',
    ...(height > 3000 && vp !== null ? { clip: { x: 0, y: 0, width: vp.width, height: 3000 }, fullPage: true } : {}),
  });
  if (mode !== 'zoom150') {
    await cdp.send('Emulation.setEmulatedVisionDeficiency', { type: 'none' });
    deficiencyReset = true;
  }
  await cdp.detach();
  return { file, ...dims, deficiencyReset };
}

// ─────────────────────────────────────────────────────────────────────────────
// (e) Equivalence
// ─────────────────────────────────────────────────────────────────────────────

export interface ContentSnapshot {
  readonly mainText: string;
  readonly links: string[];
}

export async function contentOf(page: Page): Promise<ContentSnapshot> {
  return page.evaluate(() => {
    const main = document.querySelector('main') as HTMLElement | null;
    return {
      mainText: (main?.innerText ?? '').replace(/\s+/g, ' ').trim(),
      links: Array.from(document.querySelectorAll('a[href]')).map((a) => `${(a as HTMLElement).innerText.replace(/\s+/g, ' ').trim()} → ${a.getAttribute('href') ?? ''}`),
    };
  });
}

export function sameContent(a: ContentSnapshot, b: ContentSnapshot): { same: boolean; diff: string[] } {
  const diff: string[] = [];
  if (a.mainText !== b.mainText) diff.push(`main text differs (${String(a.mainText.length)} vs ${String(b.mainText.length)} chars)`);
  const la = new Set(a.links);
  const lb = new Set(b.links);
  for (const l of la) if (!lb.has(l)) diff.push(`link only in default: ${l}`);
  for (const l of lb) if (!la.has(l)) diff.push(`link only in variant: ${l}`);
  return { same: diff.length === 0, diff };
}

export function writeJson(dir: string, name: string, value: unknown): string {
  const p = join(dir, name);
  writeFileSync(p, `${JSON.stringify(value, null, 2)}\n`);
  return p;
}
