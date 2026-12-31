// scripts/deploy-settings/settings-read.ts — Story 14.9 (AC3).
//
// Which settings does a server read? Every name that `apps/<app>/src` and the workspace packages it depends on (directly or through
// another) take from the environment, read from the syntax tree. The shapes it follows, wherever the name stands:
//   · `process.env['X']`, `process.env.X`, `import.meta.env.X`, and the same on anything NAMED `env` (or `…Env`) or given `process.env`;
//   · `const { X } = env`, the same in a parameter given the environment (typed `ProcessEnv`, or handed it by a call), and `'X' in env`;
//   · a constant, in this file or another, a value of a constant object, both sides of `??` and `? :`;
//   · an argument: `intEnv(env, 'X', 5)`, also through a second function, or through one inside another.
// ⛔ A read whose name it cannot follow is not skipped: it is returned in `unreadable`, and the test must name it.
// ⚠ Not seen: a setting a library reads by itself (Google's own, Node's), and one read by a page's build (`astro.config.mjs`).

import fs from 'node:fs';
import path from 'node:path';

import ts from 'typescript';

export interface SettingsRead {
  /** Setting → the files that read it, relative to the root. */
  names: ReadonlyMap<string, ReadonlySet<string>>;
  /** Reads whose name could not be followed. */
  unreadable: readonly { file: string; text: string }[];
}

/** One source file: its path from the root, and its text. */
export interface Source {
  file: string;
  text: string;
}

interface Manifest {
  name: string;
  dependencies?: Record<string, string>;
}

const NAME = /^[A-Z][A-Z0-9_]*$/;

/** The folders of the app and of every workspace package it needs outside its tests. */
export function foldersOf(root: string, app: string): string[] {
  const manifest = (dir: string): Manifest => JSON.parse(fs.readFileSync(path.join(root, dir, 'package.json'), 'utf8')) as Manifest;
  const folderOf = new Map<string, string>();
  for (const parent of ['apps', 'packages']) {
    for (const entry of fs.readdirSync(path.join(root, parent))) {
      const dir = `${parent}/${entry}`;
      if (fs.existsSync(path.join(root, dir, 'package.json'))) folderOf.set(manifest(dir).name, dir);
    }
  }
  const needed = new Set<string>();
  const visit = (dir: string): void => {
    if (needed.has(dir)) return;
    needed.add(dir);
    for (const [name, version] of Object.entries(manifest(dir).dependencies ?? {})) {
      if (!version.startsWith('workspace:')) continue;
      const folder = folderOf.get(name);
      if (folder === undefined) throw new Error(`${dir}: ${name} is not in the workspace`);
      visit(folder);
    }
  };
  visit(app);
  return [...needed].sort();
}

/** Every source file under the folders' `src`. */
export function sourcesOf(root: string, folders: readonly string[]): Source[] {
  const files = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) return files(full);
      return /\.(ts|tsx|mts|js|mjs|astro)$/.test(entry.name) && !/\.(test|spec|d)\.ts$/.test(entry.name) ? [full] : [];
    });
  return folders.flatMap((folder) => {
    const src = path.join(root, folder, 'src');
    return fs.existsSync(src) ? files(src).map((full) => ({ file: path.relative(root, full), text: fs.readFileSync(full, 'utf8') })) : [];
  });
}

type Fn = ts.FunctionLikeDeclaration;

export function settingsIn(sources: readonly Source[]): SettingsRead {
  const names = new Map<string, Set<string>>();
  const unreadable: { file: string; text: string }[] = [];
  const trees = new Map<string, ts.SourceFile>();

  const treeOf = ({ file, text }: Source): ts.SourceFile => {
    const known = trees.get(file);
    if (known) return known;
    // An Astro page: the part between the two `---` lines is TypeScript; what stands after it is asked below.
    const code = file.endsWith('.astro') ? (/^\s*---\n([\s\S]*?)\n---/.exec(text)?.[1] ?? '') : text;
    const kind = /\.tsx$/.test(file) ? ts.ScriptKind.TSX : /\.m?js$/.test(file) ? ts.ScriptKind.JS : ts.ScriptKind.TS;
    const tree = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, kind);
    trees.set(file, tree);
    return tree;
  };
  const fileOf = (node: ts.Node): string => node.getSourceFile().fileName;
  const found = (name: string, node: ts.Node | string): void => {
    const file = typeof node === 'string' ? node : fileOf(node);
    names.set(name, (names.get(name) ?? new Set()).add(file));
  };

  /** Parameters that were given the environment under another name. */
  const givenEnv = new Set<ts.Node>();

  const declarationOf = (id: ts.Identifier): ts.VariableDeclaration | ts.ParameterDeclaration | undefined => {
    for (let scope: ts.Node | undefined = id.parent; scope; scope = scope.parent) {
      if (ts.isFunctionLike(scope)) {
        const parameter = scope.parameters.find((p) => ts.isIdentifier(p.name) && p.name.text === id.text);
        if (parameter) return parameter;
      }
      if (ts.isBlock(scope) || ts.isSourceFile(scope)) {
        for (const statement of scope.statements) {
          if (!ts.isVariableStatement(statement)) continue;
          const declaration = statement.declarationList.declarations.find((d) => ts.isIdentifier(d.name) && d.name.text === id.text);
          if (declaration) return declaration;
        }
      }
    }
    return undefined;
  };

  const bare = (node: ts.Expression): ts.Expression =>
    ts.isAsExpression(node) || ts.isNonNullExpression(node) || ts.isParenthesizedExpression(node) || ts.isSatisfiesExpression(node)
      ? bare(node.expression)
      : node;

  const isEnv = (raw: ts.Expression): boolean => {
    const node = bare(raw);
    if (ts.isPropertyAccessExpression(node)) {
      const whole = node.getText().replace(/\s|\?/g, '');
      return whole === 'process.env' || whole === 'globalThis.process.env' || whole === 'import.meta.env' || node.name.text === 'env';
    }
    if (!ts.isIdentifier(node)) return false;
    if (/^env$|Env$/.test(node.text)) return true;
    const declaration = declarationOf(node);
    if (!declaration) return false;
    if (givenEnv.has(declaration)) return true;
    return declaration.initializer !== undefined && !ts.isIdentifier(bare(declaration.initializer)) && isEnv(declaration.initializer);
  };

  /** `export const X = …` in any file, for a constant used elsewhere. */
  const constantElsewhere = (name: string): ts.Expression | undefined => {
    for (const source of sources) {
      if (!source.text.includes(`const ${name}`)) continue;
      for (const statement of treeOf(source).statements) {
        if (!ts.isVariableStatement(statement)) continue;
        const declaration = statement.declarationList.declarations.find((d) => ts.isIdentifier(d.name) && d.name.text === name);
        if (declaration?.initializer) return declaration.initializer;
      }
    }
    return undefined;
  };

  /** The function's name, where it is called by, and whether another file can call it. */
  const nameOfFunction = (fn: Fn): { name: string; exported: boolean } | undefined => {
    const exported = (node: ts.HasModifiers): boolean => (ts.getModifiers(node) ?? []).some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
    if (ts.isFunctionDeclaration(fn) && fn.name) return { name: fn.name.text, exported: exported(fn) };
    if (ts.isMethodDeclaration(fn) && ts.isIdentifier(fn.name)) return { name: fn.name.text, exported: true };
    const parent = fn.parent;
    if (ts.isVariableDeclaration(parent) && ts.isIdentifier(parent.name)) {
      const statement = parent.parent.parent;
      return { name: parent.name.text, exported: ts.isVariableStatement(statement) && exported(statement) };
    }
    return undefined;
  };

  const callsOf = (fn: Fn): ts.CallExpression[] => {
    const named = nameOfFunction(fn);
    if (!named) return [];
    const calls: ts.CallExpression[] = [];
    for (const source of named.exported ? sources : sources.filter((s) => s.file === fileOf(fn))) {
      if (!source.text.includes(named.name)) continue;
      const walk = (node: ts.Node): void => {
        if (ts.isCallExpression(node)) {
          const callee = node.expression;
          if ((ts.isIdentifier(callee) && callee.text === named.name) || (ts.isPropertyAccessExpression(callee) && callee.name.text === named.name)) calls.push(node);
        }
        ts.forEachChild(node, walk);
      };
      walk(treeOf(source));
    }
    return calls;
  };

  /** The texts an expression can be. `null`: it cannot be followed. */
  const valuesOf = (raw: ts.Expression, seen: ReadonlySet<ts.Node> = new Set()): { value: string; at: ts.Node }[] | null => {
    const node = bare(raw);
    if (seen.has(node)) return [];
    const next = new Set(seen).add(node);
    const all = (parts: readonly ts.Expression[]): { value: string; at: ts.Node }[] | null => {
      const values = parts.map((part) => valuesOf(part, next));
      return values.some((v) => v === null) ? null : values.flatMap((v) => v!);
    };
    if (ts.isStringLiteralLike(node)) return [{ value: node.text, at: node }];
    if (ts.isConditionalExpression(node)) return all([node.whenTrue, node.whenFalse]);
    if (ts.isBinaryExpression(node) && (node.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken || node.operatorToken.kind === ts.SyntaxKind.BarBarToken)) {
      return all([node.left, node.right]);
    }
    if (ts.isElementAccessExpression(node) || ts.isPropertyAccessExpression(node)) {
      const base = bare(node.expression);
      const object = ts.isIdentifier(base) ? objectOf(base) : undefined;
      if (object) {
        const wanted = ts.isPropertyAccessExpression(node) ? node.name.text : ts.isStringLiteralLike(node.argumentExpression) ? node.argumentExpression.text : undefined;
        const properties = object.properties.filter(ts.isPropertyAssignment).filter((p) => wanted === undefined || p.name.getText().replace(/['"]/g, '') === wanted);
        return properties.length === 0 ? null : all(properties.map((p) => p.initializer));
      }
      // `namespace.CONSTANT`
      const constant = ts.isPropertyAccessExpression(node) && NAME.test(node.name.text) ? constantElsewhere(node.name.text) : undefined;
      return constant ? valuesOf(constant, next) : null;
    }
    if (ts.isIdentifier(node)) {
      const declaration = declarationOf(node);
      if (declaration && ts.isParameter(declaration)) {
        const fn = declaration.parent as Fn;
        const index = fn.parameters.indexOf(declaration);
        const calls = callsOf(fn);
        const given = calls.map((call) => call.arguments[index] ?? declaration.initializer);
        return calls.length === 0 || given.some((g) => g === undefined) ? null : all(given as ts.Expression[]);
      }
      const value = declaration?.initializer ?? constantElsewhere(node.text);
      return value ? valuesOf(value, next) : null;
    }
    return null;
  };

  const objectOf = (id: ts.Identifier): ts.ObjectLiteralExpression | undefined => {
    const value = declarationOf(id)?.initializer ?? constantElsewhere(id.text);
    const inner = value && bare(value);
    return inner && ts.isObjectLiteralExpression(inner) ? inner : undefined;
  };

  const withEnv = sources.filter((s) => /env/i.test(s.text));

  // A function given the environment reads it under the name of its own parameter: follow until nothing new is found.
  for (let before = -1; before !== givenEnv.size; ) {
    before = givenEnv.size;
    for (const source of withEnv) {
      const walk = (node: ts.Node): void => {
        if (ts.isParameter(node) && node.initializer && isEnv(node.initializer)) givenEnv.add(node);
        if (ts.isFunctionLike(node) && 'body' in node && node.parameters.length > 0) {
          const fn = node as Fn;
          const open = fn.parameters.map((p, i) => ({ p, i })).filter(({ p }) => ts.isIdentifier(p.name) && !givenEnv.has(p) && /string \| undefined|ProcessEnv|Env\b/.test(p.type?.getText() ?? ''));
          if (open.length > 0) {
            for (const call of callsOf(fn)) {
              for (const { p, i } of open) if (call.arguments[i] && isEnv(call.arguments[i])) givenEnv.add(p);
            }
          }
        }
        ts.forEachChild(node, walk);
      };
      walk(treeOf(source));
    }
  }

  /** `{ X, Y: y }` taken out of the environment. */
  const taken = (pattern: ts.ObjectBindingPattern, node: ts.Node, file: string): void => {
    for (const element of pattern.elements) {
      const name = (element.propertyName ?? element.name).getText().replace(/['"]/g, '');
      // `{ ...rest }` and `{ [key]: v }` take names nobody can follow.
      if (element.dotDotDotToken || (element.propertyName && ts.isComputedPropertyName(element.propertyName))) unreadable.push({ file, text: node.getText() });
      else if (NAME.test(name)) found(name, node);
    }
  };

  for (const source of sources) {
    const tree = /env/i.test(source.text) || givenEnv.size > 0 ? treeOf(source) : undefined;
    const walk = (node: ts.Node): void => {
      if (ts.isPropertyAccessExpression(node) && isEnv(node.expression) && NAME.test(node.name.text)) found(node.name.text, node);
      if (ts.isElementAccessExpression(node) && isEnv(node.expression)) {
        const values = valuesOf(node.argumentExpression);
        if (values === null) unreadable.push({ file: source.file, text: node.getText() });
        else {
          for (const { value, at } of values) {
            if (!NAME.test(value)) continue;
            found(value, at); // where the name is written …
            found(value, node); // … and where it is read
          }
        }
      }
      if (ts.isVariableDeclaration(node) && ts.isObjectBindingPattern(node.name) && node.initializer && isEnv(node.initializer)) {
        taken(node.name, node, source.file);
      }
      if (ts.isParameter(node) && ts.isObjectBindingPattern(node.name)) {
        const fn = node.parent as Fn;
        const index = fn.parameters.indexOf(node);
        const isTheEnvironment =
          /^(NodeJS\.)?ProcessEnv$/.test(node.type?.getText() ?? '') ||
          (node.initializer && isEnv(node.initializer)) ||
          callsOf(fn).some((call) => call.arguments[index] !== undefined && isEnv(call.arguments[index]));
        if (isTheEnvironment) taken(node.name, node, source.file);
      }
      if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.InKeyword && isEnv(node.right)) {
        const values = valuesOf(node.left);
        if (values === null) unreadable.push({ file: source.file, text: node.getText() });
        else for (const { value, at } of values.filter((v) => NAME.test(v.value))) [at, node].forEach((where) => found(value, where));
      }
      ts.forEachChild(node, walk);
    };
    if (tree) walk(tree);
    if (source.file.endsWith('.astro')) {
      for (const read of source.text.matchAll(/(?:process|import\.meta)\.env\??\.?(?:\[['"])?([A-Z][A-Z0-9_]*)/g)) found(read[1]!, source.file);
    }
  }
  return { names, unreadable };
}
