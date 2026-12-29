// Licks for the coach's echo choruses: the band's guitarist plays two bars,
// you play the next two. Licks come from the pack's "blues.licks" (PACKS.md).

import { BLUES } from '../packs'
import type { GuideNote } from '../utils/grooveEngine'
import { homeFret, type BluesForm } from './bluesForms'
import { LICK_NOTE, type LickNote } from './lickNotation'

export type { LickNote }

export interface Lick {
    id: string
    name: string
    over: string[] // two-bar chord pairs it fits, e.g. "I7 IV7"
    notes: LickNote[]
}

interface PackLick { id: string; name: string; over: string[]; notes: string }

const OPEN_MIDI = [64, 59, 55, 50, 45, 40] // strings 1..6
const REFERENCE_FRET = 5 // licks are written in A, at the 5th fret
const BAR_BEATS = 4

function parseNotes(text: string): LickNote[] {
    const notes = text.split(',').map(raw => {
        const m = LICK_NOTE.exec(raw.trim())
        if (!m) throw new Error(`Bad lick note "${raw.trim()}"`)
        return {
            bar: Number(m[1]) - 1,
            beat: Number(m[2]) - 1,
            sub: (m[3] === '&' ? 2 : m[3] === 't' ? 1 : 0) as 0 | 1 | 2,
            string: Number(m[4]),
            fret: Number(m[5]),
            bend: m[6] ? Number(m[6]) : 0,
            vibrato: !!m[7],
            beats: 0,
        }
    })
    const at = (n: LickNote) => n.bar * BAR_BEATS + n.beat + n.sub / 3
    // Each note rings until the next one; the last one is held.
    return notes.map((n, i) => ({ ...n, beats: Math.min(2, i + 1 < notes.length ? at(notes[i + 1]) - at(n) : 2) }))
}

export const LICKS: Lick[] = ((BLUES as { licks?: PackLick[] } | null)?.licks ?? [])
    .map(l => ({ ...l, notes: parseNotes(l.notes) }))

// Bends need fretted strings, so keys whose home position is the nut play the
// same shapes at the 12th fret.
export const lickHome = (key: string) => {
    const h = homeFret(key)
    return h < 2 ? h + 12 : h
}

// The lick for the four-bar line that `bar` belongs to. `set` steps through the library.
export function lickForLine(form: BluesForm, bar: number, set: number): Lick | null {
    const line = Math.floor(bar / 4) * 4
    if (!form.bars[line + 1]) return null
    const pair = `${form.bars[line].roman} ${form.bars[line + 1].roman}`
    const fits = LICKS.filter(l => l.over.includes(pair))
    return fits.length ? fits[set % fits.length] : null
}

// How many sets before the same licks come round again.
export function lickSetCount(form: BluesForm): number {
    let n = 0
    for (let bar = 0; bar < form.bars.length; bar += 4) {
        const pair = `${form.bars[bar].roman} ${form.bars[bar + 1]?.roman}`
        n = Math.max(n, LICKS.filter(l => l.over.includes(pair)).length)
    }
    return n
}

// Bars 1–2 of each line are the band's call; bars 3–4 are yours.
export const isCallBar = (bar: number) => bar % 4 < 2

export function lickBar(lick: Lick | null, key: string, bar: number): GuideNote[] {
    if (!lick || !isCallBar(bar)) return []
    const shift = lickHome(key) - REFERENCE_FRET
    return lick.notes
        .filter(n => n.bar === bar % 4)
        .map(n => ({
            beat: n.beat,
            sub: n.sub,
            midi: OPEN_MIDI[n.string - 1] + n.fret + shift,
            beats: n.beats,
            bend: n.bend || undefined,
            vibrato: n.vibrato,
        }))
}

export function lickTab(lick: Lick, key: string): LickNote[] {
    const shift = lickHome(key) - REFERENCE_FRET
    return lick.notes.map(n => ({ ...n, fret: n.fret + shift }))
}
