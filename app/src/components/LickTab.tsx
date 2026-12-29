import type { LickNote } from '../data/lickNotation'

interface LickTabProps {
    notes: LickNote[]
    bar: number | null // 0 or 1 while the lick (or its copy) is sounding
    beat: number
}

const STRINGS = ['E', 'B', 'G', 'D', 'A', 'E']
const W = 380
const LEFT = 22
const GAP = 22
const TOP = 28
const BOTTOM = TOP + GAP * 5
const BEAT_W = (W - LEFT - 26) / 4
const xFor = (beat: number, sub: number) => LEFT + 20 + (beat + sub / 3) * BEAT_W

// Two bars of tab, notes spaced by when they're played. One drawing per bar,
// so they stack on a phone instead of shrinking.
function LickTab({ notes, bar, beat }: LickTabProps) {
    return (
        <div className="lick-tab">
            {[0, 1].map(b => (
                <svg key={b} className={bar === b ? 'is-now' : ''} viewBox={`0 0 ${W} ${BOTTOM + 12}`} role="img" aria-label={`Lick tab, bar ${b + 1}`}>
                    {bar === b && (
                        <rect x={xFor(beat, 0) - 14} y={TOP - 10} width={BEAT_W} height={GAP * 5 + 20} fill="var(--color-accent-purple-glow)" />
                    )}
                    {STRINGS.map((s, i) => (
                        <g key={i}>
                            <text x={4} y={TOP + i * GAP + 4} fontSize={13} fill="var(--color-text-muted)">{s}</text>
                            <line x1={LEFT} x2={W - 2} y1={TOP + i * GAP} y2={TOP + i * GAP} stroke="var(--color-fret-wire)" />
                        </g>
                    ))}
                    {[LEFT, W - 2].map(x => (
                        <line key={x} x1={x} x2={x} y1={TOP} y2={BOTTOM} stroke="var(--color-fret-wire)" strokeWidth={2} />
                    ))}
                    {[0, 1, 2, 3].map(bt => (
                        <text key={bt} x={xFor(bt, 0)} y={13} textAnchor="middle" fontSize={13} fill="var(--color-text-muted)">{bt + 1}</text>
                    ))}
                    {notes.filter(n => n.bar === b).map((n, i) => {
                        const label = `${n.fret}${n.bend === 1 ? '↑½' : n.bend === 2 ? '↑1' : ''}${n.vibrato ? '~' : ''}`
                        const cx = xFor(n.beat, n.sub)
                        const cy = TOP + (n.string - 1) * GAP
                        const lead = n.fret > 9 ? 10 : 5
                        return (
                            <g key={i}>
                                <rect x={cx - lead - 2} y={cy - 10} width={label.length * 10 + 4} height={20} fill="var(--color-bg-card)" />
                                <text x={cx - lead} y={cy + 6} fontSize={17} fontWeight={600} fill="var(--color-text-primary)">{label}</text>
                            </g>
                        )
                    })}
                </svg>
            ))}
        </div>
    )
}

export default LickTab
