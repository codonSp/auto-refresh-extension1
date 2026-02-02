// ============================================
// DOM Elements
// ============================================
const elements = {
  // Status
  statusBar: document.getElementById('statusBar'),
  statusText: document.getElementById('statusText'),
  statusDetail: document.getElementById('statusDetail'),
  
  // Refresh settings
  minInterval: document.getElementById('minInterval'),
  maxInterval: document.getElementById('maxInterval'),
  enableRefresh: document.getElementById('enableRefresh'),
  
  // Button click settings
  buttonText: document.getElementById('buttonText'),
  stopAfterClick: document.getElementById('stopAfterClick'),
  
  // Monitor settings
  monitorText: document.getElementById('monitorText'),
  optionFound: document.getElementById('optionFound'),
  optionNotFound: document.getElementById('optionNotFound'),
  stopOnNotify: document.getElementById('stopOnNotify'),
  playSound: document.getElementById('playSound'),
  
  // Stats
  statRefreshes: document.getElementById('statRefreshes'),
  statClicks: document.getElementById('statClicks'),
  statNotifications: document.getElementById('statNotifications'),
  
  // Log
  logBox: document.getElementById('logBox'),
  
  // Buttons
  startBtn: document.getElementById('startBtn'),
  stopBtn: document.getElementById('stopBtn'),
  
  // Countdown
  nextRefresh: document.getElementById('nextRefresh'),
  countdown: document.getElementById('countdown')
};

let countdownInterval = null;

// ============================================
// Settings Management
// ============================================
function getSettings() {
  const notifyMode = document.querySelector('input[name="notifyMode"]:checked').value;
  
  return {
    minInterval: Math.max(1, parseInt(elements.minInterval.value) || 5),
    maxInterval: Math.max(1, parseInt(elements.maxInterval.value) || 10),
    enableRefresh: elements.enableRefresh.checked,
    buttonText: elements.buttonText.value.trim(),
    stopAfterClick: elements.stopAfterClick.checked,
    monitorText: elements.monitorText.value.trim(),
    notifyMode: notifyMode, // 'found' or 'notfound'
    stopOnNotify: elements.stopOnNotify.checked,
    playSound: elements.playSound.checked
  };
}

async function saveSettings() {
  const settings = getSettings();
  
  // Validate: min should not exceed max
  if (settings.minInterval > settings.maxInterval) {
    elements.maxInterval.value = settings.minInterval;
    settings.maxInterval = settings.minInterval;
  }
  
  await chrome.storage.local.set({ settings });
  return settings;
}

async function loadSettings() {
  const result = await chrome.storage.local.get(['settings', 'state', 'stats', 'logs']);
  
  if (result.settings) {
    const s = result.settings;
    elements.minInterval.value = s.minInterval || 5;
    elements.maxInterval.value = s.maxInterval || 10;
    elements.enableRefresh.checked = s.enableRefresh !== false;
    elements.buttonText.value = s.buttonText || '';
    elements.stopAfterClick.checked = s.stopAfterClick || false;
    elements.monitorText.value = s.monitorText || '';
    elements.stopOnNotify.checked = s.stopOnNotify !== false;
    elements.playSound.checked = s.playSound !== false;
    
    // Set radio button
    if (s.notifyMode === 'notfound') {
      document.querySelector('input[name="notifyMode"][value="notfound"]').checked = true;
    } else {
      document.querySelector('input[name="notifyMode"][value="found"]').checked = true;
    }
    updateRadioStyles();
  }
  
  // Load stats
  if (result.stats) {
    elements.statRefreshes.textContent = result.stats.refreshes || 0;
    elements.statClicks.textContent = result.stats.clicks || 0;
    elements.statNotifications.textContent = result.stats.notifications || 0;
  }
  
  // Load logs
  if (result.logs && result.logs.length > 0) {
    renderLogs(result.logs);
  }
  
  // Update UI based on active state
  if (result.state && result.state.isActive) {
    updateUIActive(true, result.state.nextRefreshTime);
  } else {
    updateUIActive(false);
  }
}

// ============================================
// UI Updates
// ============================================
function updateUIActive(isActive, nextRefreshTime = null) {
  if (isActive) {
    elements.statusBar.className = 'status-bar active';
    elements.statusText.textContent = 'Monitoring Active';
    elements.statusDetail.textContent = 'Watching for changes...';
    elements.startBtn.style.display = 'none';
    elements.stopBtn.style.display = 'block';
    
    if (nextRefreshTime) {
      startCountdown(nextRefreshTime);
    }
  } else {
    elements.statusBar.className = 'status-bar inactive';
    elements.statusText.textContent = 'Ready to start';
    elements.statusDetail.textContent = 'Configure settings below';
    elements.startBtn.style.display = 'block';
    elements.stopBtn.style.display = 'none';
    elements.nextRefresh.style.display = 'none';
    
    if (countdownInterval) {
      clearInterval(countdownInterval);
      countdownInterval = null;
    }
  }
}

function startCountdown(nextRefreshTime) {
  elements.nextRefresh.style.display = 'block';
  
  if (countdownInterval) {
    clearInterval(countdownInterval);
  }
  
  function updateCountdown() {
    const now = Date.now();
    const remaining = Math.max(0, Math.ceil((nextRefreshTime - now) / 1000));
    elements.countdown.textContent = remaining;
    
    if (remaining <= 0) {
      elements.countdown.textContent = '...';
    }
  }
  
  updateCountdown();
  countdownInterval = setInterval(updateCountdown, 1000);
}

function updateRadioStyles() {
  const options = document.querySelectorAll('.radio-option');
  options.forEach(opt => {
    const input = opt.querySelector('input[type="radio"]');
    if (input.checked) {
      opt.classList.add('selected');
    } else {
      opt.classList.remove('selected');
    }
  });
}

function renderLogs(logs) {
  const recentLogs = logs.slice(-15);
  elements.logBox.innerHTML = recentLogs.map(log => `
    <div class="log-entry">
      <span class="log-time">${log.time}</span>
      <span class="log-msg ${log.type || ''}">${log.message}</span>
    </div>
  `).join('');
  elements.logBox.scrollTop = elements.logBox.scrollHeight;
}

function addLogEntry(message, type = '') {
  const time = new Date().toLocaleTimeString();
  const entry = document.createElement('div');
  entry.className = 'log-entry';
  entry.innerHTML = `
    <span class="log-time">${time}</span>
    <span class="log-msg ${type}">${message}</span>
  `;
  elements.logBox.appendChild(entry);
  elements.logBox.scrollTop = elements.logBox.scrollHeight;
  
  // Keep only last 15 entries in DOM
  while (elements.logBox.children.length > 15) {
    elements.logBox.removeChild(elements.logBox.firstChild);
  }
}

function updateStats(stats) {
  elements.statRefreshes.textContent = stats.refreshes || 0;
  elements.statClicks.textContent = stats.clicks || 0;
  elements.statNotifications.textContent = stats.notifications || 0;
}

// ============================================
// Actions
// ============================================
async function startMonitoring() {
  const settings = await saveSettings();
  
  // Get current tab
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  if (!tab) {
    addLogEntry('Error: No active tab found', 'error');
    return;
  }
  
  // Reset stats
  const stats = { refreshes: 0, clicks: 0, notifications: 0 };
  const logs = [{ time: new Date().toLocaleTimeString(), message: 'Monitoring started', type: 'success' }];
  
  await chrome.storage.local.set({ 
    stats, 
    logs,
    state: { isActive: true, tabId: tab.id, tabUrl: tab.url }
  });
  
  // Send start message to background
  chrome.runtime.sendMessage({ 
    action: 'start', 
    tabId: tab.id,
    settings 
  });
  
  updateUIActive(true);
  updateStats(stats);
  addLogEntry('Monitoring started', 'success');
}

async function stopMonitoring() {
  await chrome.storage.local.set({ 
    state: { isActive: false }
  });
  
  chrome.runtime.sendMessage({ action: 'stop' });
  
  updateUIActive(false);
  addLogEntry('Monitoring stopped', 'warning');
}

// ============================================
// Event Listeners
// ============================================

// Start/Stop buttons
elements.startBtn.addEventListener('click', startMonitoring);
elements.stopBtn.addEventListener('click', stopMonitoring);

// Save settings on change
const settingsInputs = [
  elements.minInterval, elements.maxInterval, elements.buttonText, elements.monitorText
];
settingsInputs.forEach(input => {
  input.addEventListener('change', saveSettings);
  input.addEventListener('blur', saveSettings);
});

const settingsCheckboxes = [
  elements.enableRefresh, elements.stopAfterClick, elements.stopOnNotify, elements.playSound
];
settingsCheckboxes.forEach(cb => {
  cb.addEventListener('change', saveSettings);
});

// Radio buttons
document.querySelectorAll('input[name="notifyMode"]').forEach(radio => {
  radio.addEventListener('change', () => {
    updateRadioStyles();
    saveSettings();
  });
});

// Radio option click handlers (for the whole label area)
document.querySelectorAll('.radio-option').forEach(opt => {
  opt.addEventListener('click', () => {
    const radio = opt.querySelector('input[type="radio"]');
    radio.checked = true;
    updateRadioStyles();
    saveSettings();
  });
});

// Listen for messages from background
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.action) {
    case 'statsUpdate':
      updateStats(message.stats);
      break;
      
    case 'log':
      addLogEntry(message.message, message.type);
      break;
      
    case 'stopped':
      updateUIActive(false);
      addLogEntry(message.reason || 'Stopped', 'warning');
      break;
      
    case 'nextRefresh':
      startCountdown(message.time);
      break;
  }
});

// ============================================
// Initialize
// ============================================
loadSettings();
updateRadioStyles();
