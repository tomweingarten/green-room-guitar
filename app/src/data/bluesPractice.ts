// Types and helpers for the chorus-coach scripts and the blues training plan.
// The content itself comes from a pack's "blues" section (app/packs/blues by default; see PACKS.md).
// Scripts drive the per-chorus assignments on the Blues Trainer;
// the plan drives the checkable curriculum on the Blues Plan page.

import type { ActiveSession, LogEntry, SessionSegment } from '../utils/practiceLog'
import { BLUES } from '../packs'

export type CoachOverlay =
    | 'chord-tones'
    | 'chord-mixolydian'
    | 'blues-scale'
    | 'bb-box'
    | 'minor-pent'
    | 'major-pent'
    | 'bass-line'
    | 'off'

export type ChorusRole = 'comp' | 'bass' | 'solo'

export interface ChorusAssignment {
    label: string
    detail: string
    overlay: CoachOverlay
    role?: ChorusRole // the backing band drops out of the part you're playing
    callResponse?: boolean // shade alternate 2-bar groups play/rest
    echo?: 'copy' | 'answer' // the band plays a 2-bar lick, you play the next two bars
}

export interface PracticeScript {
    id: string
    name: string
    description: string
    noBacking?: boolean // your own loop is the band — keep the app's bass/organ silent
    choruses: ChorusAssignment[]
}

// ---------------------------------------------------------------------------
// Training plan
// ---------------------------------------------------------------------------

export interface DrillTab {
    title: string
    tab: string // plain text tab, one string per line
    chord?: string // while playing, shown when this chord comes round
}

// What to practise and why. Drills have one, and so does every session step.
export interface Guide {
    improves?: string // the skill it builds
    goal: string // what you play
    tabs?: DrillTab[]
    how: string[] // steps, in order
    doneWhen?: string
    cue?: string // the one thing to think about, shown while playing
    grips?: boolean // show chord shapes while playing instead of a scale
}

export interface Drill extends Guide {
    id: string
    title: string
    doneWhen: string
    targetBpm?: number // the tempo "done when" asks for
    trainerLink?: string
}

export interface Phase {
    id: string
    name: string
    weeks: string
    focus: string
    why: string
    drills: Drill[]
}

// ---------------------------------------------------------------------------
// Session builder: review → main drill → licks by ear → free play.
// Mixing several things in one session, and changing the drill between
// sessions, sticks better than one long block of the same thing.
// ---------------------------------------------------------------------------

export const SESSION_LENGTHS = [15, 30, 45] as const
export type SessionLength = (typeof SESSION_LENGTHS)[number]

// Review / main / ear / free-play minutes for each total length.
const SESSION_SPLITS: Record<SessionLength, [number, number, number, number]> = {
    15: [2, 7, 4, 2],
    30: [5, 14, 7, 4],
    45: [8, 21, 10, 6],
}

const WARM_UP: Guide = {
    improves: 'Getting your hands and timing going.',
    goal: 'Easy rhythm guitar through the 12 bars.',
    how: [
        'Follow the chart. Strum each chord once on beat 1 and let it ring.',
        'After two choruses, add more: strum on every beat, or play a shuffle if you know one.',
        'Stay relaxed. If you miss a chord, rejoin on the next bar.',
    ],
    cue: 'Strum on beat 1. Stay relaxed.',
    grips: true,
}

const EAR: Guide = {
    improves: 'Your ear, and a stock of phrases to use in solos.',
    goal: 'The band’s guitarist plays two bars. You play the same thing back in the next two.',
    how: [
        'When the screen says Listen, don’t play. Hum the lick.',
        'When it says Copy it, play back what you remember. Rhythm first, then the notes.',
        'The second chorus repeats the same licks. In the third, answer them with your own.',
        'Stuck? Press L to see the tab.',
    ],
}

const FREE_PLAY: Guide = {
    improves: 'Using what you practised, without help from the screen.',
    goal: 'Your own solo over the band.',
    how: [
        'Take one idea from today, such as a lick or landing on a 3rd, and use it in every chorus.',
        'Leave gaps. Stop for a bar or two between phrases.',
        'The neck shows every note in the first chorus, only roots and 3rds in the second, and nothing in the third. Then it starts again.',
    ],
    cue: 'Use one idea from today. Leave gaps.',
}

// The drill you've left alone the longest (never practised counts as longest).
function leastRecent(drills: Drill[], log: LogEntry[]): Drill | undefined {
    const last = (d: Drill) => log.reduce((m, e) => (e.drillId === d.id ? Math.max(m, e.ts) : m), 0)
    return drills.filter(d => d.trainerLink).sort((a, b) => last(a) - last(b))[0]
}

export function buildTodaySession(done: Record<string, boolean>, length: SessionLength = 30, log: LogEntry[] = []): ActiveSession {
    if (!TRAINING_PLAN.length) {
        return { startedAt: Date.now(), idx: 0, segments: [{ label: 'Free play', minutes: length, link: '/blues', playedMs: 0 }] }
    }
    const curIdx = TRAINING_PLAN.findIndex(p => p.drills.some(d => !done[d.id]))
    const phase = TRAINING_PLAN[curIdx === -1 ? TRAINING_PLAN.length - 1 : curIdx]
    const main =
        leastRecent(phase.drills.filter(d => !done[d.id]), log) ??
        leastRecent(phase.drills, log) ??
        TRAINING_PLAN.flatMap(p => p.drills).find(d => d.trainerLink)
    if (!main) {
        return { startedAt: Date.now(), idx: 0, segments: [{ label: 'Free play', minutes: length, link: '/blues', playedMs: 0 }] }
    }
    const review = leastRecent(TRAINING_PLAN.slice(0, curIdx === -1 ? undefined : curIdx).flatMap(p => p.drills).filter(d => d.id !== main.id), log)
    const [reviewMin, mainMin, earMin, freeMin] = SESSION_SPLITS[length]

    const mainParams = new URLSearchParams(main.trainerLink!.split('?')[1])
    const mainKey = encodeURIComponent(mainParams.get('key') ?? 'A')
    const echo = PRACTICE_SCRIPTS.find(s => s.choruses.some(c => c.echo))
    const mainIsEcho = !!echo && mainParams.get('script') === echo.id

    const segments: SessionSegment[] = [
        {
            label: review ? `Review — ${review.title}` : 'Warm-up — easy rhythm',
            minutes: reviewMin,
            link: review?.trainerLink ?? '/blues?form=quick-change&key=E&bpm=80&overlay=chord-tones',
            drillId: review?.id,
            guide: review ? undefined : WARM_UP,
            playedMs: 0,
        },
        {
            label: `Main drill — ${main.title}`,
            minutes: mainMin + (echo && !mainIsEcho ? 0 : earMin),
            link: main.trainerLink!,
            drillId: main.id,
            playedMs: 0,
        },
    ]
    if (echo && !mainIsEcho) {
        segments.push({
            label: 'Ear — copy licks',
            minutes: earMin,
            link: `/blues?form=standard&key=${mainKey}&bpm=70&script=${echo.id}`,
            guide: EAR,
            playedMs: 0,
        })
    }
    segments.push({
        label: 'Free play — neck fades to memory',
        minutes: freeMin,
        link: `/blues?form=quick-change&key=${mainKey}&bpm=80&overlay=bb-box&fade=1`,
        guide: FREE_PLAY,
        playedMs: 0,
    })
    return { startedAt: Date.now(), idx: 0, segments }
}

// Pick up where you left off: the tempo you last used for a drill, 5 BPM up if
// that was clean (as far as the drill asks for), 10 down if it was rough.
export function drillBpm(drill: Drill, log: LogEntry[]): number | undefined {
    const last = log.reduce<LogEntry | undefined>((m, e) => (e.drillId === drill.id && (!m || e.ts >= m.ts) ? e : m), undefined)
    if (!last) return undefined
    if (last.rating === 1) return Math.max(40, last.bpm - 10)
    if (last.rating === 3 && drill.targetBpm) return Math.max(last.bpm, Math.min(drill.targetBpm, last.bpm + 5))
    return last.bpm
}

export function findDrill(id: string | undefined): { drill: Drill; phase: Phase; phaseIdx: number } | null {
    if (!id) return null
    for (const [phaseIdx, phase] of TRAINING_PLAN.entries()) {
        const drill = phase.drills.find(d => d.id === id)
        if (drill) return { drill, phase, phaseIdx }
    }
    return null
}

export interface JamTune {
    title: string
    artist: string
    key: string
    form: string
    feel: string
    bpm: number
    note: string
    trainer: { form: string; drums: 'shuffle' | 'twelve8' | 'straight'; feel?: 'straight' }
}

// Deep link that sets the trainer up for a tune: key, form, tempo, and groove.
export function tuneTrainerLink(t: JamTune): string {
    const key = t.key.replace(/m$/, '')
    const feel = `&feel=${t.trainer.feel ?? 'shuffle'}`
    return `/blues?key=${encodeURIComponent(key)}&form=${t.trainer.form}&bpm=${t.bpm}&drums=${t.trainer.drums}${feel}&overlay=${t.key.endsWith('m') ? 'minor-pent' : 'bb-box'}`
}

interface BluesContent { scripts: PracticeScript[]; plan: Phase[]; repertoire: JamTune[]; etiquette: string[] }
const content = (BLUES ?? {}) as Partial<BluesContent>

export const PRACTICE_SCRIPTS: PracticeScript[] = content.scripts ?? []
export const TRAINING_PLAN: Phase[] = content.plan ?? []
export const REPERTOIRE: JamTune[] = content.repertoire ?? []
export const JAM_ETIQUETTE: string[] = content.etiquette ?? []
