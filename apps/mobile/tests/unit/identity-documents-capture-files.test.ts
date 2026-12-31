// Story 3.16 (DL3, I2, AC 3) — no copy of an identity photo is left on the phone: a camera still is MOVED into the flow's own
// cache folder, a file is deleted on demand, and the start-up sweep empties BOTH `Paths.cache/identity-documents/` and
// `Paths.cache/Camera/` once per process. On a NEW `expo-file-system` fake that extends the memorial mocks with `Paths.cache`,
// `Directory` and listing a folder (F28 — the memorial fakes have neither).

import { beforeEach, describe, expect, it, vi } from 'vitest'

const fs = vi.hoisted(() => {
  const files = new Set<string>()
  const CACHE = 'file:///data/app/cache'
  const join = (...parts: (string | { uri: string })[]) =>
    parts.map((p) => (typeof p === 'string' ? p : p.uri)).join('/')
  class Directory {
    readonly uri: string
    constructor(...parts: (string | { uri: string })[]) {
      this.uri = join(...parts)
    }
    get exists(): boolean {
      return [...files].some((f) => f.startsWith(this.uri + '/')) || dirs.has(this.uri)
    }
    create(): void {
      dirs.add(this.uri)
    }
    list(): File[] {
      return [...files].filter((f) => f.startsWith(this.uri + '/') && !f.slice(this.uri.length + 1).includes('/')).map((f) => new File(f))
    }
  }
  class File {
    readonly uri: string
    constructor(...parts: (string | { uri: string })[]) {
      this.uri = join(...parts)
    }
    get exists(): boolean {
      return files.has(this.uri)
    }
    delete(): void {
      if (!files.has(this.uri)) throw new Error('missing')
      files.delete(this.uri)
    }
    static async downloadFileAsync(url: string, to: { uri: string }): Promise<{ uri: string }> {
      if (files.has(to.uri)) throw new Error('exists') // the installed version's rule without `idempotent`
      files.add(to.uri)
      if (url.includes('drops')) throw new Error('the line dropped') // … and a dropped line leaves a part of the file
      return to
    }
    move(to: { uri: string }): void {
      if (!files.has(this.uri)) throw new Error('missing')
      files.delete(this.uri)
      files.add(to.uri)
    }
  }
  const dirs = new Set<string>()
  return { files, dirs, Directory, File, Paths: { cache: { uri: CACHE } }, CACHE }
})

vi.mock('expo-file-system', () => ({ Directory: fs.Directory, File: fs.File, Paths: fs.Paths }))

import {
  deleteCapture,
  emptyIdentityDocumentCaches,
  fetchIntoFlow,
  moveCaptureIntoFlow,
  newFetchedFileUri,
  newFlowFileUri,
  resetIdentityDocumentCacheSweepForTests,
  sweepIdentityDocumentCaches,
} from '../../components/identity-documents/capture-files'

const CAMERA = `${fs.CACHE}/Camera`
const FLOW = `${fs.CACHE}/identity-documents`

beforeEach(() => {
  fs.files.clear()
  fs.dirs.clear()
  resetIdentityDocumentCacheSweepForTests()
})

describe('Story 3.16 — the identity-photo cache files (I2)', () => {
  it('a camera still is MOVED into the flow folder — the camera folder no longer holds it', () => {
    fs.files.add(`${CAMERA}/abc.jpg`)
    const moved = moveCaptureIntoFlow(`${CAMERA}/abc.jpg`)
    expect(moved.startsWith(`${FLOW}/`)).toBe(true)
    expect(fs.files.has(`${CAMERA}/abc.jpg`)).toBe(false)
    expect(fs.files.has(moved)).toBe(true)
  })

  it('the blanked output is written inside the flow folder', () => {
    expect(newFlowFileUri().startsWith(`${FLOW}/`)).toBe(true)
  })

  it('deleteCapture removes the file; a missing file or null is fine', () => {
    fs.files.add(`${FLOW}/x.jpg`)
    deleteCapture(`${FLOW}/x.jpg`)
    expect(fs.files.has(`${FLOW}/x.jpg`)).toBe(false)
    expect(() => deleteCapture(`${FLOW}/x.jpg`)).not.toThrow()
    expect(() => deleteCapture(null)).not.toThrow()
  })

  it('⭐ the start-up sweep empties BOTH folders and nothing else; once per process', () => {
    fs.files.add(`${FLOW}/a.jpg`)
    fs.files.add(`${FLOW}/b-blanked.jpg`)
    fs.files.add(`${CAMERA}/c.jpg`)
    fs.files.add(`${fs.CACHE}/other/keep.jpg`)
    expect(sweepIdentityDocumentCaches()).toBe(3)
    expect([...fs.files]).toEqual([`${fs.CACHE}/other/keep.jpg`])
    fs.files.add(`${CAMERA}/later.jpg`)
    expect(sweepIdentityDocumentCaches()).toBe(0) // the second call in the same process is a no-op
    expect(fs.files.has(`${CAMERA}/later.jpg`)).toBe(true)
  })

  it('the sweep never throws (a missing folder, a file that will not delete)', () => {
    expect(() => sweepIdentityDocumentCaches()).not.toThrow()
  })
})

describe('Story 13.9a — a photo fetched to be looked at, and the end of a worker’s session (AC12)', () => {
  it('each try has a new path in the flow’s own folder; what a dropped fetch leaves is deleted by its path', async () => {
    const [a, b] = [newFetchedFileUri(), newFetchedFileUri()]
    expect(a).not.toBe(b)
    for (const uri of [a, b]) expect(uri.startsWith(`${fs.CACHE}/identity-documents/`)).toBe(true)
    await fetchIntoFlow('https://store.test/ok', a)
    await expect(fetchIntoFlow('https://store.test/drops', b)).rejects.toThrow()
    expect([fs.files.has(a), fs.files.has(b)]).toEqual([true, true])
    for (const uri of [a, b]) deleteCapture(uri)
    expect([fs.files.has(a), fs.files.has(b)]).toEqual([false, false])
  })

  it('empties BOTH folders every time it is asked, also after the start-up sweep has run', () => {
    sweepIdentityDocumentCaches()
    for (let n = 0; n < 2; n += 1) {
      fs.files.add(`${CAMERA}/left.jpg`)
      fs.files.add(`${fs.CACHE}/identity-documents/left.jpg`)
      expect(emptyIdentityDocumentCaches()).toBe(2)
      expect([...fs.files].filter((f) => f.includes('left'))).toEqual([])
    }
  })
})

