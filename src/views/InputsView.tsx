import { InputsPanel } from '../components/inputs/InputsPanel'

export function InputsView() {
  return (
    <main id="main-content" tabIndex={-1} className="view-wrap view-scroll view-inputs">
      <div className="inputs-view-inner">
        <header className="inputs-view-lead">
          <h1 className="inputs-view-title">Your inputs</h1>
          <p className="inputs-view-intro">edit anything, everything updates</p>
        </header>
        <InputsPanel layout="grid" />
      </div>
    </main>
  )
}
