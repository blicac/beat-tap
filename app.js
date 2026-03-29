import { Engine } from './game/engine.js'
import { gradeTap } from './game/scoring.js'
import { patterns } from './game/patterns.js'
import { TapButton } from './components/button.js'
import { BeatIndicator } from './components/beatIndicator.js'
import { ScoreboardView } from './components/scoreboard.js'
import * as storage from './utils/storage.js'
import { now } from './utils/helpers.js'

const APP = {
  root: document.getElementById('app'),
  screens: {},
  engine: null,
  score: 0,
  streak: 0,
  bestStreak: 0,
  events: {},
}

function $(sel){return document.querySelector(sel)}

function showScreen(id){
  const current = document.querySelector('.screen:not(.hidden)')
  const next = document.getElementById(id)
  if(current === next) return

  const doShowNext = ()=>{
    // show next with fade-in
    next.classList.remove('hidden')
    next.classList.add('fade-in')
    setTimeout(()=> next.classList.remove('fade-in'), 260)
  }

  if(current){
    current.classList.add('fade-out')
    setTimeout(()=>{
      current.classList.remove('fade-out')
      current.classList.add('hidden')
      doShowNext()
    }, 220)
  } else {
    doShowNext()
  }
}

function updateTopBar(){
  $('#top-score').textContent = `Score: ${APP.score}`
  $('#top-streak').textContent = `Streak: ${APP.streak}`
}

function populatePlayers(){
  const names = storage.getPlayers()
  const dl = $('#players-list')
  dl.innerHTML = ''
  names.forEach(n=>{
    const opt = document.createElement('option'); opt.value=n; dl.appendChild(opt)
  })
}

function bindUI(){
  $('#to-setup').addEventListener('click', ()=>{
    populatePlayers(); showScreen('screen-setup')
  })
  $('#back-home').addEventListener('click', ()=> showScreen('screen-home'))
  $('#view-scores').addEventListener('click', ()=>{
    renderScoreboard(); showScreen('screen-scoreboard')
  })
  $('#exit-game').addEventListener('click', ()=>{
    // allow early exit: stop engine and show results
    if(heartbeatInterval) { clearInterval(heartbeatInterval); heartbeatInterval = null }
    if(APP.engine) APP.engine.stop()
    // show results for current session
    showResults()
  })
  $('#scoreboard-back').addEventListener('click', ()=> showScreen('screen-home'))

  $('#start-game').addEventListener('click', ()=> startRound())
  $('#save-score').addEventListener('click', ()=> saveScore())
  $('#play-again').addEventListener('click', ()=> startRound())
  $('#results-home').addEventListener('click', ()=> showScreen('screen-home'))
}

let heartbeatInterval = null

function startRound(){
  const name = $('#player-name').value.trim() || 'Guest'
  const tempo = Number(document.querySelector('input[name="tempo"]:checked').value)
  const patternLen = Number($('#pattern-select').value)
  const selectedPattern = patterns.find(p=>p.length===patternLen) || patterns[2]

  APP.player = name
  APP.score = 0
  APP.streak = 0
  APP.bestStreak = 0
  updateTopBar()

  // prep UI
  const indicatorsRoot = $('#beat-indicators')
  indicatorsRoot.innerHTML = ''
  // BeatIndicator expects an array; pass the pattern array explicitly
  APP.beatIndicator = new BeatIndicator(selectedPattern.pattern || selectedPattern)
  indicatorsRoot.appendChild(APP.beatIndicator.render())

  // create tap button
  const tapRoot = document.getElementById('tap-button')
  APP.tapButton = new TapButton()
  const newBtn = APP.tapButton.render()
  tapRoot.replaceWith(newBtn)
  newBtn.id = 'tap-button'
  newBtn.addEventListener('click', onPlayerTap)

  // create engine
  if(APP.engine) APP.engine.stop()
  APP.engine = new Engine({bpm: tempo, pattern: selectedPattern, onBeat: onEngineBeat})
  APP.engine.start()

  // timer
  const duration = 20
  let endAt = now() + duration
  $('#game-timer').textContent = `${duration}`
  showScreen('screen-game')

  clearInterval(heartbeatInterval)
  heartbeatInterval = setInterval(()=>{
    const t = Math.max(0, Math.ceil(endAt - now()))
    $('#game-timer').textContent = `${t}`
    if(t<=0){
      clearInterval(heartbeatInterval)
      endRound()
    }
  }, 200)
}

function onEngineBeat(index, isStrong, beatTime){
  APP.beatIndicator.pulse(index, isStrong)
}

function onPlayerTap(){
  const t = now()
  APP.tapButton.animateTap()
  const nearest = APP.engine.getNearestBeatForTap(t)
  const grade = gradeTap(t, nearest.time)

  if(grade.result === 'PERFECT'){ APP.score += 10; APP.streak +=1 }
  else if(grade.result === 'GOOD'){ APP.score += 5; APP.streak +=1 }
  else { APP.streak = 0 }
  APP.bestStreak = Math.max(APP.bestStreak, APP.streak)
  updateTopBar()
  showFeedback(grade.result)
}

function showFeedback(kind){
  const fb = $('#game-feedback')
  fb.textContent = kind
  fb.className = 'feedback'
  if(kind==='PERFECT') fb.classList.add('perfect')
  if(kind==='GOOD') fb.classList.add('good')
  if(kind==='MISS') fb.classList.add('miss')
  setTimeout(()=> fb.textContent='', 500)
}

function endRound(){
  if(heartbeatInterval) { clearInterval(heartbeatInterval); heartbeatInterval = null }
  if(APP.engine) APP.engine.stop()
  showResults()
}

function showResults(){
  $('#result-summary').innerHTML = `
    <div>Player: ${APP.player}</div>
    <div>Score: ${APP.score}</div>
    <div>Best streak: ${APP.bestStreak}</div>
  `
  showScreen('screen-results')
}

function saveScore(){
  storage.addScore({name: APP.player, score: APP.score, date: new Date().toISOString()})
  populatePlayers()
  renderScoreboard()
  showScreen('screen-scoreboard')
}

function renderScoreboard(){
  const root = document.getElementById('scoreboard-root')
  const view = new ScoreboardView()
  root.innerHTML = ''
  root.appendChild(view.render(storage.getTopScores(20)))
}

window.addEventListener('DOMContentLoaded', ()=>{
  bindUI()
  populatePlayers()
  renderScoreboard()
  showScreen('screen-home')
})

export default APP
