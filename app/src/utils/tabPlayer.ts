// Plays a drill's plain-text tab, so you can hear a pattern before trying it.
import { GrooveEngine, type Feel, type GuideNote } from './grooveEngine'

const OPEN: Record<string, number> = { e: 64, B: 59, G: 55, D: 50, A: 45, E: 40 }

const nearest = (cols: number[], c: number) => cols.reduce((m, x) => (Math.abs(x - c) < Math.abs(m - c) ? x : m))

// A tab with a beat row ("1 & 2 & ...") plays where it's written. Without one,
// each column is held for two beats, so chords and bends have time to ring.
export function parseTab(tab: string): { bars: GuideNote[][]; timed: boolean } {
    const lines = tab.split('\n')
    const head = lines.find(l => /^[\s1-4&]*[1-4][\s1-4&]*$/.test(l))
    const at = new Map<number, { midi: number; bend?: number }[]>()
    for (const l of lines) {
        const open = OPEN[l[0]]
        if (open === undefined || !l.includes('|')) continue
        for (const m of l.matchAll(/(\d+)(?:b(\d+))?/g)) {
            const col = at.get(m.index) ?? []
            col.push({ midi: open + Number(m[1]), bend: m[2] ? Number(m[2]) - Number(m[1]) : undefined })
            at.set(m.index, col)
        }
    }
    const cols = [...at.keys()].sort((a, b) => a - b)
    let beat = -1
    const times = new Map<number, number>()
    if (head) for (const m of head.matchAll(/[1-4&]/g)) {
        if (m[0] === '&') times.set(m.index, beat + 2 / 3)
        else times.set(m.index, beat = Number(m[0]) - 1)
    }
    const when = cols.map((c, i) => (head ? times.get(nearest([...times.keys()], c))! : i * 2))
    const bars: GuideNote[][] = Array.from({ length: Math.max(1, Math.ceil((when[when.length - 1] ?? 0) / 4 + 0.01)) }, () => [])
    cols.forEach((c, i) => {
        const beats = (when[i + 1] ?? bars.length * 4) - when[i]
        const b = Math.floor(when[i] + 0.01)
        const sub = when[i] - b > 0.5 ? 2 : 0
        for (const n of at.get(c)!) bars[Math.floor(b / 4)].push({ beat: b % 4, sub, midi: n.midi, bend: n.bend, beats })
    })
    return { bars, timed: !!head }
}

let engine: GrooveEngine | null = null
let onStop: (() => void) | null = null

export function stopTab() {
    engine?.stop()
    const done = onStop
    onStop = null
    done?.()
}

// A pattern twice, or a chord or bend once. Returns a stop for this
// tab only: it does nothing once another tab has taken over.
export function playTab(tab: string, bpm: number, feel: Feel, done: () => void): () => void {
    stopTab()
    const { bars, timed } = parseTab(tab)
    const times = timed ? 2 : 1
    onStop = done
    engine ??= new GrooveEngine()
    engine.start({
        bpm, feel,
        clickMode: timed ? 'all' : 'off', clickVolume: 0.4,
        drums: 'off', drumVolume: 0, bassVolume: 0, keys: 'off', keysVolume: 0,
        form: bars.map(() => ({ rootPc: 0, bass: [0, 0, 0, 0, 0, 0, 0, 0], voicing: [0] })),
        leadInBeats: 0, introBars: 0, partMutes: [], loop: null, ramp: null,
        guideVolume: 0.6,
        guide: (chorus, bar) => (chorus < times ? bars[bar] : []),
    }, pos => { if (pos.chorus >= times) stopTab() })
    return () => { if (onStop === done) stopTab() }
}
