import { useEffect, useRef, useState } from 'react'
import type { DrillTab, Guide } from '../data/bluesPractice'
import { playTab } from '../utils/tabPlayer'
import './DrillGuide.css'

interface TabBlockProps {
    tab: DrillTab
    hear?: { bpm: number; feel: 'shuffle' | 'straight' }
    now?: boolean
}

export function TabBlock({ tab, hear, now }: TabBlockProps) {
    const [playing, setPlaying] = useState(false)
    const stop = useRef(() => {})
    useEffect(() => () => stop.current(), [])
    const toggle = () => {
        if (playing) return stop.current()
        stop.current = playTab(tab.tab, hear!.bpm, hear!.feel, () => setPlaying(false))
        setPlaying(true)
    }
    return (
        <figure className={`drill-tab ${now ? 'is-now' : ''}`}>
            <figcaption>
                {tab.title}
                {hear && (
                    <button type="button" className="btn btn-ghost" onClick={toggle} aria-label={`${playing ? 'Stop' : 'Hear'} ${tab.title}`}>
                        {playing ? 'Stop' : '▶ Hear it'}
                    </button>
                )}
            </figcaption>
            <pre>{tab.tab}</pre>
        </figure>
    )
}

interface DrillGuideProps {
    guide: Guide
    bpm: number
    feel: 'shuffle' | 'straight'
    fold?: boolean // tuck the tab and steps behind a click, for lists of drills
    open?: boolean
}

// What a drill or session step is for, what to play, and how to go about it.
function DrillGuide({ guide, bpm, feel, fold, open }: DrillGuideProps) {
    const steps = (
        <>
            {guide.tabs && <div className="drill-tabs">{guide.tabs.map(t => <TabBlock key={t.title + t.tab} tab={t} hear={{ bpm, feel }} />)}</div>}
            <ol>{guide.how.map((step, i) => <li key={i}>{step}</li>)}</ol>
        </>
    )
    return (
        <div className="drill-guide">
            <dl>
                {guide.improves && <div><dt>Improves</dt><dd>{guide.improves}</dd></div>}
                <div><dt>Play</dt><dd>{guide.goal}</dd></div>
                {guide.doneWhen && <div><dt>Done when</dt><dd>{guide.doneWhen}</dd></div>}
            </dl>
            {fold ? <details open={open}><summary>Steps</summary>{steps}</details> : steps}
        </div>
    )
}

export default DrillGuide
