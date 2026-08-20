import './style.css'
import {
  Chart,
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend
} from 'chart.js'

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend)

/* ============================================
   DOM REFERENCES
   ============================================ */
const btnStart = document.getElementById('btnStart')
const btnPause = document.getElementById('btnPause')
const btnResume = document.getElementById('btnResume')
const btnReset = document.getElementById('btnReset')

const totalFramesInput = document.getElementById('totalFrames')
const windowSizeInput = document.getElementById('windowSize')
const lossProbabilityInput = document.getElementById('lossProbability')
const txDelayInput = document.getElementById('txDelay')
const configInputs = [totalFramesInput, windowSizeInput, lossProbabilityInput, txDelayInput]

const errTotalFrames = document.getElementById('errTotalFrames')
const errWindowSize = document.getElementById('errWindowSize')
const errLossProbability = document.getElementById('errLossProbability')
const errTxDelay = document.getElementById('errTxDelay')

const senderFrames = document.getElementById('senderFrames')
const receiverFrames = document.getElementById('receiverFrames')
const channelPackets = document.getElementById('channelPackets')
const channelAckPackets = document.getElementById('channelAckPackets')

const eventLog = document.getElementById('eventLog')

const statTotalFrames = document.getElementById('statTotalFrames')
const statFramesSent = document.getElementById('statFramesSent')
const statSuccessfullyReceived = document.getElementById('statSuccessfullyReceived')
const statAcksReceived = document.getElementById('statAcksReceived')
const statLostFrames = document.getElementById('statLostFrames')
const statRetransmissions = document.getElementById('statRetransmissions')
const statCurrentWindow = document.getElementById('statCurrentWindow')
const statCurrentFrame = document.getElementById('statCurrentFrame')
const statSimStatus = document.getElementById('statSimStatus')
const statEfficiency = document.getElementById('statEfficiency')
const efficiencyFill = document.getElementById('efficiencyFill')

const wsPosition = document.getElementById('wsPosition')
const wsSize = document.getElementById('wsSize')
const wsCurrentFrame = document.getElementById('wsCurrentFrame')
const wsStatus = document.getElementById('wsStatus')

const completionOverlay = document.getElementById('completionOverlay')
const btnRunAgain = document.getElementById('btnRunAgain')
const transmissionChart = document.getElementById('transmissionChart')

const headerStatusEl = document.getElementById('headerStatus')
const sidebarEl = document.getElementById('sidebar')
const sidebarOverlayEl = document.getElementById('sidebarOverlay')
const mobileMenuBtnEl = document.getElementById('mobileMenuBtn')
const sidebarNavEl = document.getElementById('sidebarNav')
const sidebarCloseBtnEl = document.getElementById('sidebarCloseBtn')
const currentWindowDisplayEl = document.getElementById('currentWindowDisplay')

const overviewTotalFramesEl = document.getElementById('overviewTotalFrames')
const overviewCurrentWindowEl = document.getElementById('overviewCurrentWindow')
const overviewFramesTransmittedEl = document.getElementById('overviewFramesTransmitted')
const overviewAcksReceivedEl = document.getElementById('overviewAcksReceived')
const overviewLostFramesEl = document.getElementById('overviewLostFrames')
const overviewRetransmissionsEl = document.getElementById('overviewRetransmissions')

/* ============================================
   SIMULATION STATE
   ============================================ */
let frames = []
let sim = {
  running: false,
  paused: false,
  totalFrames: 0,
  windowSize: 0,
  txDelay: 0,
  lossProbability: 0,
  framesTransmitted: 0,
  acksReceived: 0,
  lostFrames: 0,
  retransmissions: 0,
  successfullyReceived: 0,
}

let chart = null
let simulationAbort = false

/* ============================================
   HEADER STATUS UPDATE
   ============================================ */
function updateHeaderStatus(state) {
  headerStatusEl.className = 'status-badge'
  switch (state) {
    case 'idle':
      headerStatusEl.classList.add('status-idle')
      headerStatusEl.innerHTML = '<span class="status-dot status-dot-idle"></span> READY'
      break
    case 'running':
      headerStatusEl.classList.add('status-running')
      headerStatusEl.innerHTML = '<span class="status-dot status-dot-running"></span> SIMULATING'
      break
    case 'paused':
      headerStatusEl.classList.add('status-paused')
      headerStatusEl.innerHTML = '<span class="status-dot status-dot-paused"></span> PAUSED'
      break
    case 'done':
      headerStatusEl.classList.add('status-done')
      headerStatusEl.innerHTML = '<span class="status-dot status-dot-done"></span> COMPLETED'
      break
  }
}

/* ============================================
   OVERVIEW CARDS UPDATE
   ============================================ */
function updateOverviewCards() {
  overviewTotalFramesEl.textContent = sim.totalFrames || parseInt(totalFramesInput.value) || 8
  overviewFramesTransmittedEl.textContent = sim.framesTransmitted
  overviewAcksReceivedEl.textContent = sim.acksReceived
  overviewLostFramesEl.textContent = sim.lostFrames
  overviewRetransmissionsEl.textContent = sim.retransmissions
}

/* ============================================
   SIDEBAR NAVIGATION
   ============================================ */
function initSidebarNav() {
  if (!sidebarNavEl) return

  function switchTab(targetId) {
    const sections = document.querySelectorAll('.content-section')
    const navItems = sidebarNavEl.querySelectorAll('.nav-item')

    sections.forEach(s => s.classList.remove('active'))
    navItems.forEach(n => n.classList.remove('active'))

    const target = document.getElementById(targetId)
    if (target) target.classList.add('active')

    navItems.forEach(n => {
      if (n.getAttribute('href') === '#' + targetId) n.classList.add('active')
    })

    const mainWrapper = document.querySelector('.main-wrapper')
    if (mainWrapper) mainWrapper.scrollTop = 0
  }

  function openSidebar() {
    sidebarEl.classList.add('open')
    sidebarOverlayEl.classList.add('active')
    document.body.classList.add('sidebar-open')
  }

  function closeSidebar() {
    sidebarEl.classList.remove('open')
    sidebarOverlayEl.classList.remove('active')
    document.body.classList.remove('sidebar-open')
  }

  function isMobileView() {
    return window.innerWidth <= 1024
  }

  sidebarNavEl.addEventListener('click', (e) => {
    const navItem = e.target.closest('.nav-item')
    if (!navItem) return
    e.preventDefault()
    const targetId = navItem.getAttribute('href').substring(1)
    switchTab(targetId)
    if (isMobileView()) closeSidebar()
  })

  if (mobileMenuBtnEl) {
    mobileMenuBtnEl.addEventListener('click', () => {
      if (sidebarEl.classList.contains('open')) {
        closeSidebar()
      } else {
        openSidebar()
      }
    })
  }

  if (sidebarOverlayEl) {
    sidebarOverlayEl.addEventListener('click', () => {
      closeSidebar()
    })
  }

  if (sidebarCloseBtnEl) {
    sidebarCloseBtnEl.addEventListener('click', () => {
      closeSidebar()
    })
  }

  let touchStartX = 0
  let touchStartY = 0
  let isSwiping = false

  sidebarEl.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0].clientX
    touchStartY = e.touches[0].clientY
    isSwiping = true
  }, { passive: true })

  sidebarEl.addEventListener('touchmove', (e) => {
    if (!isSwiping) return
    const deltaX = e.touches[0].clientX - touchStartX
    const deltaY = e.touches[0].clientY - touchStartY
    if (Math.abs(deltaY) > Math.abs(deltaX)) {
      isSwiping = false
    }
  }, { passive: true })

  sidebarEl.addEventListener('touchend', (e) => {
    if (!isSwiping) return
    isSwiping = false
    const deltaX = e.changedTouches[0].clientX - touchStartX
    if (deltaX < -60 && isMobileView()) {
      closeSidebar()
    }
  }, { passive: true })

  window.addEventListener('resize', () => {
    if (!isMobileView() && sidebarEl.classList.contains('open')) {
      closeSidebar()
    }
  })
}

initSidebarNav()

/* ============================================
   UTILITY FUNCTIONS
   ============================================ */
function getTimestamp() {
  const now = new Date()
  const m = String(now.getMinutes()).padStart(2, '0')
  const s = String(now.getSeconds()).padStart(2, '0')
  const ms = String(now.getMilliseconds()).padStart(3, '0')
  return `${m}:${s}.${ms}`
}

function addLog(message, type = 'info') {
  const entry = document.createElement('div')
  entry.className = `log-entry log-${type}`
  entry.innerHTML = `<span class="log-time">${getTimestamp()}</span><span class="log-msg">${message}</span>`
  eventLog.appendChild(entry)
  eventLog.scrollTop = eventLog.scrollHeight
}

function clearValidation() {
  ;[totalFramesInput, windowSizeInput, lossProbabilityInput, txDelayInput].forEach(el => {
    el.classList.remove('input-error')
  })
  ;[errTotalFrames, errWindowSize, errLossProbability, errTxDelay].forEach(el => {
    el.textContent = ''
  })
}

function validate() {
  clearValidation()
  let valid = true

  const totalFrames = parseInt(totalFramesInput.value)
  const windowSize = parseInt(windowSizeInput.value)
  const lossProb = parseInt(lossProbabilityInput.value)
  const txDelay = parseInt(txDelayInput.value)

  if (isNaN(totalFrames) || totalFrames < 1 || totalFrames > 50) {
    errTotalFrames.textContent = 'Must be between 1 and 50'
    totalFramesInput.classList.add('input-error')
    valid = false
  }

  if (isNaN(windowSize) || windowSize < 1 || windowSize > (totalFrames || 50)) {
    errWindowSize.textContent = `Must be between 1 and ${totalFrames || 50}`
    windowSizeInput.classList.add('input-error')
    valid = false
  }

  if (isNaN(lossProb) || lossProb < 0 || lossProb > 50) {
    errLossProbability.textContent = 'Must be between 0 and 50%'
    lossProbabilityInput.classList.add('input-error')
    valid = false
  }

  if (isNaN(txDelay) || txDelay < 100 || txDelay > 10000) {
    errTxDelay.textContent = 'Must be between 100 and 10,000 ms'
    txDelayInput.classList.add('input-error')
    valid = false
  }

  return valid
}

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function waitForResume() {
  if (!sim.paused) return Promise.resolve()
  return new Promise(resolve => {
    const poll = () => {
      if (!sim.running || simulationAbort) { resolve(); return }
      if (!sim.paused) { resolve(); return }
      setTimeout(poll, 60)
    }
    poll()
  })
}

function shouldLoseFrame() {
  return Math.random() * 100 < sim.lossProbability
}

/* ============================================
   INPUT LOCKING
   ============================================ */
function lockInputs(lock) {
  configInputs.forEach(el => {
    el.disabled = lock
  })
  if (lock) {
    configInputs.forEach(el => el.classList.add('input-locked'))
  } else {
    configInputs.forEach(el => el.classList.remove('input-locked'))
  }
}

/* ============================================
   BUTTON STATE MANAGEMENT
   ============================================ */
function setButtonStates(state) {
  switch (state) {
    case 'idle':
      btnStart.disabled = false
      btnPause.disabled = true
      btnResume.disabled = true
      break
    case 'running':
      btnStart.disabled = true
      btnPause.disabled = false
      btnResume.disabled = true
      break
    case 'paused':
      btnStart.disabled = true
      btnPause.disabled = true
      btnResume.disabled = false
      break
    case 'done':
      btnStart.disabled = true
      btnPause.disabled = true
      btnResume.disabled = true
      break
    case 'resetting':
      btnStart.disabled = false
      btnPause.disabled = true
      btnResume.disabled = true
      break
  }
}

/* ============================================
   FRAME ELEMENT CREATION
   ============================================ */
function createSenderFrameEl(frame) {
  const el = document.createElement('div')
  el.id = `s-f${frame.id}`
  el.className = 'frame-item frame-waiting'
  el.innerHTML = `<span class="frame-label">F${frame.id}</span><span class="frame-status status-waiting">WAITING</span>`
  return el
}

function createReceiverFrameEl(frame) {
  const el = document.createElement('div')
  el.id = `r-f${frame.id}`
  el.className = 'frame-item frame-waiting'
  el.innerHTML = `<span class="frame-label">F${frame.id}</span><span class="frame-status status-waiting">WAITING</span>`
  return el
}

function setSenderState(frameNum, state) {
  const el = document.getElementById(`s-f${frameNum}`)
  if (!el) return
  const statusEl = el.querySelector('.frame-status')

  el.className = 'frame-item'

  switch (state) {
    case 'ACTIVE':
      el.classList.add('frame-active')
      statusEl.className = 'frame-status status-active'
      statusEl.textContent = 'ACTIVE'
      break
    case 'SENDING':
      el.classList.add('frame-sending')
      statusEl.className = 'frame-status status-sending'
      statusEl.textContent = 'SENDING'
      break
    case 'SENT':
      el.classList.add('frame-sent')
      statusEl.className = 'frame-status status-sent'
      statusEl.textContent = 'SENT'
      break
    case 'LOST':
      el.classList.add('frame-lost')
      statusEl.className = 'frame-status status-lost'
      statusEl.textContent = 'LOST'
      el.classList.add('frame-flash-lost')
      setTimeout(() => el.classList.remove('frame-flash-lost'), 600)
      break
    case 'ACKNOWLEDGED':
      el.classList.add('frame-acknowledged')
      statusEl.className = 'frame-status status-acknowledged'
      statusEl.textContent = "ACK'D"
      el.classList.add('frame-flash-ack')
      setTimeout(() => el.classList.remove('frame-flash-ack'), 500)
      break
    case 'RETRANSMITTING':
      el.classList.add('frame-retransmitting')
      statusEl.className = 'frame-status status-retransmitting'
      statusEl.textContent = 'RETX'
      break
    case 'WAITING':
    default:
      el.classList.add('frame-waiting')
      statusEl.className = 'frame-status status-waiting'
      statusEl.textContent = 'WAITING'
      break
  }
}

function setReceiverState(frameNum, state) {
  const el = document.getElementById(`r-f${frameNum}`)
  if (!el) return
  const statusEl = el.querySelector('.frame-status')

  el.className = 'frame-item'

  switch (state) {
    case 'ACTIVE':
      el.classList.add('frame-active')
      statusEl.className = 'frame-status status-active'
      statusEl.textContent = 'ACTIVE'
      break
    case 'RECEIVED':
      el.classList.add('frame-received')
      statusEl.className = 'frame-status status-received'
      statusEl.textContent = 'RECEIVED'
      break
    case 'DISCARDED':
      el.classList.add('frame-discarded')
      statusEl.className = 'frame-status status-discarded'
      statusEl.textContent = 'DISCARD'
      setTimeout(() => {
        if (el.classList.contains('frame-discarded')) {
          el.classList.remove('frame-discarded')
          el.classList.add('frame-active')
          statusEl.className = 'frame-status status-active'
          statusEl.textContent = 'ACTIVE'
        }
      }, 800)
      break
    case 'WAITING':
    default:
      el.classList.add('frame-waiting')
      statusEl.className = 'frame-status status-waiting'
      statusEl.textContent = 'WAITING'
      break
  }
}

/* ============================================
   WINDOW & STATUS UPDATES
   ============================================ */
function clearWindowHighlights() {
  document.querySelectorAll('.frame-in-window').forEach(el => {
    el.classList.remove('frame-in-window')
  })
}

function highlightWindow(windowStart) {
  clearWindowHighlights()
  const windowEnd = Math.min(windowStart + sim.windowSize, sim.totalFrames)
  for (let i = windowStart; i < windowEnd; i++) {
    const senderEl = document.getElementById(`s-f${i + 1}`)
    const receiverEl = document.getElementById(`r-f${i + 1}`)
    if (senderEl) senderEl.classList.add('frame-in-window')
    if (receiverEl) receiverEl.classList.add('frame-in-window')
  }
}

function activateWindow(windowStart) {
  const windowEnd = Math.min(windowStart + sim.windowSize, sim.totalFrames)

  for (let i = 0; i < sim.totalFrames; i++) {
    const frame = frames[i]
    if (i >= windowStart && i < windowEnd) {
      if (frame.state === 'WAITING') {
        frame.state = 'ACTIVE'
        setSenderState(frame.id, 'ACTIVE')
        setReceiverState(frame.id, 'ACTIVE')
      }
    }
  }

  highlightWindow(windowStart)
}

function mapStatusClass(wsClass) {
  if (wsClass === 'ws-status-done') return 'stat-status-done'
  if (wsClass === 'ws-status-paused') return 'stat-status-paused'
  if (wsClass === 'ws-status-idle') return 'stat-status-idle'
  return 'stat-status-running'
}

function updateWindowStatus(rangeText, size, currentFrame, statusText, statusClass) {
  wsPosition.textContent = rangeText
  wsSize.textContent = size
  wsCurrentFrame.textContent = currentFrame
  wsStatus.textContent = statusText
  wsStatus.className = `ws-value ${statusClass}`

  statCurrentWindow.textContent = rangeText
  statCurrentFrame.textContent = currentFrame
  statSimStatus.textContent = statusText
  statSimStatus.className = `stat-value ${mapStatusClass(statusClass)}`

  if (currentWindowDisplayEl) {
    currentWindowDisplayEl.textContent = rangeText
  }

  if (overviewCurrentWindowEl) {
    overviewCurrentWindowEl.textContent = rangeText
  }
}

/* ============================================
   CHANNEL PACKETS
   ============================================ */
function showChannelPacket(frameNum, isLost) {
  channelPackets.innerHTML = ''
  const pkt = document.createElement('div')
  pkt.className = isLost ? 'channel-packet channel-packet-lost' : 'channel-packet'
  pkt.textContent = `F${frameNum}`
  channelPackets.appendChild(pkt)
  setTimeout(() => {
    if (pkt.parentNode) pkt.remove()
  }, 1200)
}

function showAckPacket(frameNum) {
  channelAckPackets.innerHTML = ''
  const pkt = document.createElement('div')
  pkt.className = 'channel-ack-packet'
  pkt.textContent = `ACK${frameNum}`
  channelAckPackets.appendChild(pkt)
  setTimeout(() => {
    if (pkt.parentNode) pkt.remove()
  }, 1000)
}

/* ============================================
   FRAME GENERATION
   ============================================ */
function generateAllFrames() {
  senderFrames.innerHTML = ''
  receiverFrames.innerHTML = ''
  frames = []

  for (let i = 1; i <= sim.totalFrames; i++) {
    const frame = { id: i, state: 'WAITING' }
    frames.push(frame)
    senderFrames.appendChild(createSenderFrameEl(frame))
    receiverFrames.appendChild(createReceiverFrameEl(frame))
  }

  statTotalFrames.textContent = sim.totalFrames
}

/* ============================================
   STATS UPDATE
   ============================================ */
function updateStats() {
  statFramesSent.textContent = sim.framesTransmitted
  statSuccessfullyReceived.textContent = sim.successfullyReceived
  statAcksReceived.textContent = sim.acksReceived
  statLostFrames.textContent = sim.lostFrames
  statRetransmissions.textContent = sim.retransmissions

  if (sim.framesTransmitted > 0) {
    const efficiency = (sim.totalFrames / sim.framesTransmitted) * 100
    statEfficiency.textContent = efficiency.toFixed(2) + '%'
    efficiencyFill.style.width = Math.min(efficiency, 100) + '%'

    efficiencyFill.className = 'efficiency-fill'
    if (efficiency >= 80) {
      efficiencyFill.classList.add('eff-high')
    } else if (efficiency >= 50) {
      efficiencyFill.classList.add('eff-medium')
    } else {
      efficiencyFill.classList.add('eff-low')
    }
  } else {
    statEfficiency.textContent = '0.00%'
    efficiencyFill.style.width = '0%'
    efficiencyFill.className = 'efficiency-fill'
  }

  updateOverviewCards()
  updateChart()
}

/* ============================================
   CHART.JS
   ============================================ */
function initChart() {
  if (chart) {
    chart.destroy()
    chart = null
  }

  const ctx = transmissionChart.getContext('2d')
  chart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Successful', 'Lost', 'Retransmitted', 'ACKs Received'],
      datasets: [{
        label: 'Frame Count',
        data: [0, 0, 0, 0],
        backgroundColor: [
          'rgba(34, 197, 94, 0.8)',
          'rgba(239, 68, 68, 0.8)',
          'rgba(245, 158, 11, 0.8)',
          'rgba(99, 102, 241, 0.8)',
        ],
        borderColor: [
          'rgb(34, 197, 94)',
          'rgb(239, 68, 68)',
          'rgb(245, 158, 11)',
          'rgb(99, 102, 241)',
        ],
        borderWidth: 2,
        borderRadius: 6,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: {
        duration: 400,
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(15, 23, 42, 0.9)',
          titleFont: { family: 'Inter', weight: '600', size: 13 },
          bodyFont: { family: 'Inter', weight: '500', size: 12 },
          padding: 10,
          cornerRadius: 8,
          callbacks: {
            label: function (context) {
              return context.parsed.y + ' frames'
            }
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            stepSize: 1,
            font: { family: 'Inter', weight: '500', size: 12 },
            color: '#64748b',
          },
          grid: { color: 'rgba(0,0,0,0.05)' },
          border: { display: false },
        },
        x: {
          ticks: { font: { family: 'Inter', weight: '600', size: 12 }, color: '#475569' },
          grid: { display: false },
          border: { display: false },
        }
      }
    }
  })

  requestAnimationFrame(() => {
    if (chart) chart.resize()
  })
}

function updateChart() {
  if (!chart) return
  chart.data.datasets[0].data = [
    sim.successfullyReceived,
    sim.lostFrames,
    sim.retransmissions,
    sim.acksReceived,
  ]
  chart.update('none')
}

/* ============================================
   TRANSMISSION LOGIC
   ============================================ */
async function transmitFrame(frame, receiverExpects, isRetransmission) {
  if (simulationAbort || !sim.running) return false

  const { txDelay } = sim

  setSenderState(frame.id, isRetransmission ? 'RETRANSMITTING' : 'SENDING')
  showChannelPacket(frame.id, false)

  if (isRetransmission) {
    addLog(`Retransmitting F${frame.id}`, 'retransmit')
  } else {
    addLog(`F${frame.id} transmitted`, 'send')
  }

  await wait(txDelay)
  await waitForResume()
  if (simulationAbort || !sim.running) return false

  const lost = shouldLoseFrame()

  if (lost) {
    frame.state = 'LOST'
    setSenderState(frame.id, 'LOST')
    showChannelPacket(frame.id, true)
    addLog(`F${frame.id} lost in transit`, 'loss')

    sim.lostFrames++
    sim.framesTransmitted++
    updateStats()
    return false
  }

  frame.state = 'SENT'
  setSenderState(frame.id, 'SENT')

  if (frame.id === receiverExpects) {
    setReceiverState(frame.id, 'RECEIVED')
    addLog(`F${frame.id} received by receiver`, 'ack')

    await wait(Math.min(250, txDelay / 4))
    await waitForResume()
    if (simulationAbort || !sim.running) return false

    showAckPacket(frame.id)
    addLog(`ACK ${frame.id} sent back`, 'ack')

    await wait(Math.min(250, txDelay / 4))
    await waitForResume()
    if (simulationAbort || !sim.running) return false

    frame.state = 'ACKNOWLEDGED'
    setSenderState(frame.id, 'ACKNOWLEDGED')
    addLog(`ACK ${frame.id} received by sender`, 'ack')

    sim.acksReceived++
    sim.framesTransmitted++
    sim.successfullyReceived++
    updateStats()
    return true
  } else {
    setReceiverState(frame.id, 'DISCARDED')
    addLog(`F${frame.id} discarded (expecting F${receiverExpects})`, 'loss')

    sim.framesTransmitted++
    updateStats()
    return false
  }
}

async function runSimulation() {
  const { totalFrames, windowSize } = sim
  let windowStart = 0
  let windowNum = 0

  while (windowStart < totalFrames && sim.running && !simulationAbort) {
    await waitForResume()
    if (!sim.running || simulationAbort) break

    windowNum++
    const windowEnd = Math.min(windowStart + windowSize, totalFrames)
    const activeCount = windowEnd - windowStart

    activateWindow(windowStart)

    updateWindowStatus(
      `F${windowStart + 1}\u2013F${windowEnd}`,
      activeCount,
      '\u2014',
      `Window ${windowNum}`,
      'ws-status-running'
    )

    addLog(`Window ${windowNum} active: F${windowStart + 1}\u2013F${windowEnd}`, 'info')

    let receiverExpects = windowStart + 1
    let firstLostIndex = -1

    for (let i = windowStart; i < windowEnd; i++) {
      await waitForResume()
      if (!sim.running || simulationAbort) break

      const frame = frames[i]

      updateWindowStatus(
        `F${windowStart + 1}\u2013F${windowEnd}`,
        activeCount,
        `F${frame.id}`,
        'Transmitting',
        'ws-status-running'
      )

      const acked = await transmitFrame(frame, receiverExpects, false)

      if (acked) {
        receiverExpects++
      } else if (frame.state === 'LOST' && firstLostIndex === -1) {
        firstLostIndex = i
      } else if (frame.state === 'SENT' && !acked) {
        if (firstLostIndex === -1) firstLostIndex = i
      }
    }

    if (!sim.running || simulationAbort) break

    if (firstLostIndex !== -1) {
      const lostFrame = frames[firstLostIndex]
      addLog(`Timeout \u2014 ACK for F${lostFrame.id} not received`, 'loss')
      addLog(`Go-Back-N: retransmitting from F${lostFrame.id} to F${windowEnd}`, 'retransmit')

      updateWindowStatus(
        `F${windowStart + 1}\u2013F${windowEnd}`,
        activeCount,
        '\u2014',
        'Timeout',
        'ws-status-paused'
      )

      await wait(700)

      for (let i = firstLostIndex; i < windowEnd; i++) {
        await waitForResume()
        if (!sim.running || simulationAbort) break

        const frame = frames[i]
        if (frame.state === 'ACKNOWLEDGED') continue

        updateWindowStatus(
          `F${windowStart + 1}\u2013F${windowEnd}`,
          activeCount,
          `F${frame.id}`,
          'Retransmitting',
          'ws-status-running'
        )

        const acked = await transmitFrame(frame, receiverExpects, true)

        if (acked) {
          receiverExpects++
        }

        sim.retransmissions++
        updateStats()
      }
    }

    if (!sim.running || simulationAbort) break

    const allAcked = frames.slice(windowStart, windowEnd).every(f => f.state === 'ACKNOWLEDGED')

    if (allAcked) {
      windowStart = windowEnd

      if (windowStart < totalFrames) {
        const nextEnd = Math.min(windowStart + windowSize, totalFrames)

        clearWindowHighlights()

        updateWindowStatus(
          `F${windowStart + 1}\u2013F${nextEnd}`,
          nextEnd - windowStart,
          '\u2014',
          'Window Sliding',
          'ws-status-running'
        )

        addLog(`Window slides to F${windowStart + 1}\u2013F${nextEnd}`, 'info')
        await wait(600)
      }
    }
  }

  if (sim.running && !simulationAbort) {
    addLog(`All ${totalFrames} frames transmitted and acknowledged`, 'ack')
    updateWindowStatus('Complete', totalFrames, '\u2014', 'Done', 'ws-status-done')
    clearWindowHighlights()
    sim.running = false
    setButtonStates('done')
    lockInputs(false)
    updateHeaderStatus('done')
    showCompletion()
  }
}

/* ============================================
   COMPLETION
   ============================================ */
function showCompletion() {
  document.getElementById('csTotalFrames').textContent = sim.totalFrames
  document.getElementById('csFramesTransmitted').textContent = sim.framesTransmitted
  document.getElementById('csSuccessful').textContent = sim.successfullyReceived
  document.getElementById('csAcksReceived').textContent = sim.acksReceived
  document.getElementById('csLostFrames').textContent = sim.lostFrames
  document.getElementById('csRetransmissions').textContent = sim.retransmissions

  const efficiency = sim.framesTransmitted > 0
    ? ((sim.totalFrames / sim.framesTransmitted) * 100).toFixed(2)
    : '0.00'
  document.getElementById('csEfficiency').textContent = efficiency + '%'

  const subtitle = document.getElementById('completionSubtitle')
  if (subtitle) {
    subtitle.textContent = `All ${sim.totalFrames} frames successfully acknowledged`
  }

  completionOverlay.classList.add('active')
}

function hideCompletion() {
  completionOverlay.classList.remove('active')
}

/* ============================================
   FULL RESET
   ============================================ */
function performReset() {
  simulationAbort = true
  sim.running = false
  sim.paused = false
  sim.framesTransmitted = 0
  sim.acksReceived = 0
  sim.lostFrames = 0
  sim.retransmissions = 0
  sim.successfullyReceived = 0
  frames = []

  setButtonStates('resetting')
  lockInputs(false)

  hideCompletion()
  updateHeaderStatus('idle')
  clearValidation()
  clearWindowHighlights()

  senderFrames.innerHTML = '<div class="frame-empty-msg">Configure and press Start to generate frames</div>'
  receiverFrames.innerHTML = '<div class="frame-empty-msg">Waiting for frames...</div>'
  channelPackets.innerHTML = ''
  channelAckPackets.innerHTML = ''

  statTotalFrames.textContent = parseInt(totalFramesInput.value) || 8
  statFramesSent.textContent = '0'
  statSuccessfullyReceived.textContent = '0'
  statAcksReceived.textContent = '0'
  statLostFrames.textContent = '0'
  statRetransmissions.textContent = '0'
  statCurrentWindow.textContent = '\u2014'
  statCurrentFrame.textContent = '\u2014'
  statSimStatus.textContent = 'Idle'
  statSimStatus.className = 'stat-value stat-status-idle'
  statEfficiency.textContent = '0.00%'
  efficiencyFill.style.width = '0%'
  efficiencyFill.className = 'efficiency-fill'

  wsPosition.textContent = '\u2014'
  wsSize.textContent = '\u2014'
  wsCurrentFrame.textContent = '\u2014'
  wsStatus.textContent = 'Idle'
  wsStatus.className = 'ws-value ws-status-idle'

  if (currentWindowDisplayEl) {
    currentWindowDisplayEl.textContent = '\u2014'
  }

  if (overviewCurrentWindowEl) {
    overviewCurrentWindowEl.textContent = '\u2014'
  }

  updateOverviewCards()

  if (chart) {
    chart.destroy()
    chart = null
  }

  eventLog.innerHTML = ''
  addLog('Simulation reset \u2014 ready for new configuration', 'info')

  setTimeout(() => { simulationAbort = false }, 100)
}

/* ============================================
   EVENT HANDLERS
   ============================================ */
btnStart.addEventListener('click', () => {
  if (!validate()) return

  simulationAbort = false
  sim.running = true
  sim.paused = false
  sim.totalFrames = parseInt(totalFramesInput.value)
  sim.windowSize = parseInt(windowSizeInput.value)
  sim.txDelay = parseInt(txDelayInput.value)
  sim.lossProbability = parseInt(lossProbabilityInput.value)
  sim.framesTransmitted = 0
  sim.acksReceived = 0
  sim.lostFrames = 0
  sim.retransmissions = 0
  sim.successfullyReceived = 0

  setButtonStates('running')
  lockInputs(true)

  hideCompletion()
  updateHeaderStatus('running')
  eventLog.innerHTML = ''
  channelPackets.innerHTML = ''
  channelAckPackets.innerHTML = ''
  generateAllFrames()
  initChart()
  updateStats()

  addLog(`Simulation started \u2014 ${sim.totalFrames} frames, window size ${sim.windowSize}`, 'info')
  addLog(`Delay: ${sim.txDelay}ms | Loss: ${sim.lossProbability}%`, 'info')

  runSimulation()
})

btnPause.addEventListener('click', () => {
  if (!sim.running || sim.paused) return
  sim.paused = true
  setButtonStates('paused')
  wsStatus.textContent = 'Paused'
  wsStatus.className = 'ws-value ws-status-paused'
  statSimStatus.textContent = 'Paused'
  statSimStatus.className = 'stat-value stat-status-paused'
  updateHeaderStatus('paused')
  addLog('Simulation paused', 'info')
})

btnResume.addEventListener('click', () => {
  if (!sim.paused) return
  sim.paused = false
  setButtonStates('running')
  wsStatus.textContent = 'Transmitting'
  wsStatus.className = 'ws-value ws-status-running'
  statSimStatus.textContent = 'Transmitting'
  statSimStatus.className = 'stat-value stat-status-running'
  updateHeaderStatus('running')
  addLog('Simulation resumed', 'info')
})

btnReset.addEventListener('click', () => {
  performReset()
})

btnRunAgain.addEventListener('click', () => {
  performReset()
})

totalFramesInput.addEventListener('input', () => {
  const val = parseInt(totalFramesInput.value) || 0
  if (val > 0) {
    windowSizeInput.max = val
    statTotalFrames.textContent = val
  }
})

windowSizeInput.addEventListener('input', () => {
  const tf = parseInt(totalFramesInput.value) || 50
  const ws = parseInt(windowSizeInput.value) || 0
  if (ws > tf) {
    errWindowSize.textContent = `Must be between 1 and ${tf}`
    windowSizeInput.classList.add('input-error')
  } else {
    errWindowSize.textContent = ''
    windowSizeInput.classList.remove('input-error')
  }
})
