// Story 11b.8 (Task 4.1; DL3 — the AI-11a-3 revisit) — the checklist family 13 (a) JSX walker, MOVED here verbatim from
// `memorial-a11y-scan.test.ts` (Story 11b.4 R5, T11, V14 (c), W10, X7 — read that file's header for why each rule exists) so a
// second scan can share it. ⛔ Not a test file (vitest collects only `*.test.ts`). Behaviour-neutral: the memorial scan imports
// these and its suite is unchanged. Added here (11b.8): `rangeRolesWithoutValue` — family 13 (b).

import * as ts from 'typescript'

/**
 * Accessibility elements BY DEFAULT in React Native / tamagui: text, text inputs, buttons. Everything else is a plain view.
 * ⚠ Known limits of this allow-list (no logic here handles them): it would FALSE-FLAG a future labelled `Switch`, `Checkbox`
 * or `Spinner` (accessible by default, but not listed), and an element given `accessible` through a spread
 * (`{...props}`) reads as not saying it. When that happens, add the tag to this set (after checking that RN really makes it
 * an accessibility element), or write `accessible` on the element itself — do not weaken the scan to "any label passes".
 */
export const ACCESSIBLE_BY_DEFAULT = new Set(['Button', 'Input', 'TextInput', 'Text', 'Paragraph', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'Pressable', 'TouchableOpacity', 'WideButton'])

/** Text elements: RN flattens one nested inside another into a single accessibility element (T11). */
export const TEXT_TAGS = new Set(['Text', 'Paragraph', 'SizableText', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6'])

/** Ancestors that swallow a nested text element's label: any text element, and a tamagui `Button` (V14 (c)). */
export const FLATTENING_ANCESTORS = new Set([...TEXT_TAGS, 'Button'])

export interface Labelled {
  readonly tag: string
  readonly line: number
  readonly accessible: boolean
  readonly attrs: ReadonlySet<string>
  /** SOME enclosing JSX element, at any depth (Fragments looked through), is a text element or a `Button` — T11 / V14 (c). */
  readonly nestedInText: boolean
}

/**
 * W10 — does a function draw its JSX IN PLACE where it is written? Only when it is called right there: an argument of a call
 * (`xs.map((x) => …)`, `flatMap`, …) or the callee of an IIFE. Any other function (a prop value, an object property, a
 * variable) draws its JSX wherever it is later called — its lexical JSX ancestors say nothing about that.
 */
function drawsInPlace(fn: ts.Node): boolean {
  let child: ts.Node = fn
  let up = fn.parent
  while (ts.isParenthesizedExpression(up)) {
    child = up
    up = up.parent
  }
  return ts.isCallExpression(up) && (up.arguments.some((a) => a === child) || up.expression === child)
}

/**
 * The tags of EVERY JSX element enclosing `node` through children, nearest first, Fragments left out (V14 (c) — ⛔ only the
 * nearest). W10 — the walk stops at a JSX attribute and at a function boundary that does not draw in place; X7 — but goes on
 * through a `children={…}` attribute (its value IS the element's children).
 */
function enclosingTags(node: ts.Node, file: ts.SourceFile): string[] {
  const tags: string[] = []
  const push = (tag: string): void => {
    if (tag !== 'Fragment' && tag !== 'React.Fragment') tags.push(tag)
  }
  // `node` is the opening / self-closing element; for an opening element, start above its own JsxElement.
  let at: ts.Node | undefined = ts.isJsxOpeningElement(node) ? node.parent.parent : node.parent
  while (at !== undefined) {
    if (ts.isJsxSpreadAttribute(at)) break
    if (ts.isJsxAttribute(at) && at.name.getText(file) !== 'children') break
    if ((ts.isArrowFunction(at) || ts.isFunctionExpression(at) || ts.isFunctionDeclaration(at)) && !drawsInPlace(at)) break
    if (ts.isJsxElement(at)) push(at.openingElement.tagName.getText(file))
    // Reached only through a `children={…}` attribute (the walk starts ABOVE the labelled element itself): its owner.
    if (ts.isJsxSelfClosingElement(at)) push(at.tagName.getText(file))
    at = at.parent
  }
  return tags
}

/** Every JSX element in `source` that carries a label, with whether it says `accessible` (and not `accessible={false}`). */
export function labelledElements(source: string): Labelled[] {
  const file = ts.createSourceFile('x.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const out: Labelled[] = []
  const visit = (node: ts.Node): void => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const attrs = node.attributes.properties.filter(ts.isJsxAttribute)
      const names = new Set(attrs.map((a) => a.name.getText(file)))
      if (names.has('accessibilityLabel') || names.has('aria-label')) {
        const accessible = attrs.find((a) => a.name.getText(file) === 'accessible')
        // bare `accessible` or `accessible={true}`; not `accessible={false}` and not any other expression
        const saysTrue =
          accessible !== undefined &&
          (accessible.initializer === undefined ||
            (ts.isJsxExpression(accessible.initializer) && accessible.initializer.expression?.kind === ts.SyntaxKind.TrueKeyword))
        const ancestors = enclosingTags(node, file)
        out.push({
          tag: node.tagName.getText(file),
          line: file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1,
          accessible: saysTrue,
          attrs: names,
          nestedInText: ancestors.some((tag) => FLATTENING_ANCESTORS.has(tag)),
        })
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(file)
  return out
}

/**
 * The labels that are never announced — the defect: a labelled plain view that does NOT say `accessible`, and (T11) a
 * labelled TEXT element nested in another text element (flattened into its parent: `accessible` cannot save it).
 */
export function unannounced(source: string): string[] {
  return labelledElements(source)
    .filter((e) => (TEXT_TAGS.has(e.tag) && e.nestedInText) || (!ACCESSIBLE_BY_DEFAULT.has(e.tag) && !e.accessible))
    .map((e) => `<${e.tag}> at line ${e.line}${e.nestedInText ? ' (nested in text)' : ''}`)
}

/** Family 13 (b) — the roles whose state IS a value: a screen reader has nothing to say for them without one. */
export const RANGE_ROLES = new Set(['progressbar', 'adjustable', 'slider'])

export interface RangeRoleHit {
  readonly tag: string
  readonly line: number
  readonly role: string
}

/**
 * Story 11b.8 — family 13 (b): every JSX element whose `accessibilityRole` OR `role` names a range role (a string literal
 * anywhere in the attribute's value — `"progressbar"`, `{'slider'}`, `{x ? 'progressbar' : 'none'}`) and that supplies NO
 * value — neither `accessibilityValue` nor `aria-valuenow` / `aria-valuetext`. ⚠ A role given through a spread or a variable
 * with no literal is not seen (the scan reads source, ⛔ runtime props).
 */
export function rangeRolesWithoutValue(source: string): RangeRoleHit[] {
  const file = ts.createSourceFile('x.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const out: RangeRoleHit[] = []
  const literals = (n: ts.Node, acc: string[]): string[] => {
    if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) acc.push(n.text)
    ts.forEachChild(n, (c) => void literals(c, acc))
    return acc
  }
  const visit = (node: ts.Node): void => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const attrs = node.attributes.properties.filter(ts.isJsxAttribute)
      const names = new Set(attrs.map((a) => a.name.getText(file)))
      for (const a of attrs) {
        const name = a.name.getText(file)
        if ((name !== 'accessibilityRole' && name !== 'role') || a.initializer === undefined) continue
        const role = literals(a.initializer, []).find((v) => RANGE_ROLES.has(v))
        if (role === undefined) continue
        if (names.has('accessibilityValue') || names.has('aria-valuenow') || names.has('aria-valuetext')) continue
        out.push({ tag: node.tagName.getText(file), line: file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1, role })
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(file)
  return out
}
