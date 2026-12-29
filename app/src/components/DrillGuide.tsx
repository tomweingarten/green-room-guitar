import type { DrillTab, Guide } from '../data/bluesPractice'
import './DrillGuide.css'

export function TabBlock({ tab }: { tab: DrillTab }) {
    return (
        <figure className="drill-tab">
            <figcaption>{tab.title}</figcaption>
            <pre>{tab.tab}</pre>
        </figure>
    )
}

// What a drill or session step is for, what to play, and how to go about it.
// `fold` tucks the tab and steps behind a click, for lists of drills.
function DrillGuide({ guide, fold, open }: { guide: Guide; fold?: boolean; open?: boolean }) {
    const steps = (
        <>
            {guide.tabs && <div className="drill-tabs">{guide.tabs.map(t => <TabBlock key={t.title} tab={t} />)}</div>}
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
