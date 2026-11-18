import React from 'react'
import ReactDOM from 'react-dom/client'
import ChampionshipGrid from './ChampionshipGrid.jsx'
import { setBaked } from './lib/readNext.js'

// What to read next as the prerender baked it, so the hydrate starts from the same list
const readNext = document.getElementById('readnext-data')
if (readNext) setBaked(JSON.parse(readNext.textContent))

// hydrateRoot, not createRoot: dist/index.html carries the prerendered page
// (scripts/prerender.mjs) and createRoot would throw that DOM away.
ReactDOM.hydrateRoot(
  document.getElementById('root'),
  <React.StrictMode>
    <ChampionshipGrid />
  </React.StrictMode>,
)
