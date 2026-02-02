// ============================================
// Background Service Worker
// ============================================

let refreshTimeoutId = null;
let currentTabId = null;
let currentSettings = null;

// ============================================
// Initialization
// ============================================
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({
    state: { isActive: false },
    stats: { refreshes: 0, clicks: 0, notifications: 0 },
    logs: []
  });
});

// ============================================
// Message Handling
// ============================================
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.action) {
    case 'start':
      startMonitoring(message.tabId, message.settings);
      break;
      
    case 'stop':
      stopMonitoring('Manually stopped');
      break;
      
    case 'contentScriptResult':
      handleContentScriptResult(message.result);
      break;
  }
  
  return true;
});

// ============================================
// Core Logic
// ============================================
async function startMonitoring(tabId, settings) {
  currentTabId = tabId;
  currentSettings = settings;
  
  // Clear any existing timeout
  if (refreshTimeoutId) {
    clearTimeout(refreshTimeoutId);
  }
  
  addLog('Started monitoring', 'success');
  
  // Schedule first refresh
  scheduleNextRefresh();
}

function stopMonitoring(reason = 'Stopped') {
  if (refreshTimeoutId) {
    clearTimeout(refreshTimeoutId);
    refreshTimeoutId = null;
  }
  
  currentTabId = null;
  
  chrome.storage.local.set({ state: { isActive: false } });
  
  // Notify popup
  chrome.runtime.sendMessage({ action: 'stopped', reason }).catch(() => {});
  
  addLog(reason, 'warning');
}

function scheduleNextRefresh() {
  if (!currentSettings || !currentSettings.enableRefresh) {
    return;
  }
  
  // Calculate random interval
  const min = currentSettings.minInterval * 1000;
  const max = currentSettings.maxInterval * 1000;
  const interval = Math.floor(Math.random() * (max - min + 1)) + min;
  
  const nextRefreshTime = Date.now() + interval;
  
  // Update state with next refresh time
  chrome.storage.local.set({
    state: { 
      isActive: true, 
      tabId: currentTabId,
      nextRefreshTime 
    }
  });
  
  // Notify popup about countdown
  chrome.runtime.sendMessage({ 
    action: 'nextRefresh', 
    time: nextRefreshTime 
  }).catch(() => {});
  
  addLog(`Next refresh in ${(interval/1000).toFixed(1)}s`, 'info');
  
  // Set timeout for refresh
  refreshTimeoutId = setTimeout(() => {
    performRefresh();
  }, interval);
}

async function performRefresh() {
  // Check if still active
  const { state } = await chrome.storage.local.get(['state']);
  if (!state || !state.isActive) {
    return;
  }
  
  try {
    // Check if tab still exists
    const tab = await chrome.tabs.get(currentTabId).catch(() => null);
    if (!tab) {
      stopMonitoring('Target tab was closed');
      return;
    }
    
    // Refresh the tab
    await chrome.tabs.reload(currentTabId);
    
    // Update stats
    await incrementStat('refreshes');
    
    addLog('Page refreshed', 'success');
    
    // Wait for page to load, then inject content script
    // We use tabs.onUpdated to detect when loading is complete
    
  } catch (error) {
    addLog(`Refresh error: ${error.message}`, 'error');
    scheduleNextRefresh();
  }
}

// Listen for tab updates to inject content script after refresh
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  // Only process our target tab
  if (tabId !== currentTabId) return;
  
  // Only process when loading is complete
  if (changeInfo.status !== 'complete') return;
  
  // Check if monitoring is active
  const { state } = await chrome.storage.local.get(['state']);
  if (!state || !state.isActive) return;
  
  // Small delay to ensure page is fully rendered
  setTimeout(() => {
    injectContentScript(tabId);
  }, 500);
});

async function injectContentScript(tabId) {
  try {
    // Get current settings
    const { settings } = await chrome.storage.local.get(['settings']);
    if (!settings) return;
    
    currentSettings = settings;
    
    // Inject and execute content script
    const results = await chrome.scripting.executeScript({
      target: { tabId },
      func: contentScriptFunction,
      args: [settings]
    });
    
    // Process result
    if (results && results[0] && results[0].result) {
      handleContentScriptResult(results[0].result);
    }
    
  } catch (error) {
    addLog(`Injection error: ${error.message}`, 'error');
    scheduleNextRefresh();
  }
}

// ============================================
// Content Script Function (injected into page)
// ============================================
function contentScriptFunction(settings) {
  const result = {
    buttonFound: false,
    buttonClicked: false,
    textFound: false,
    monitorText: settings.monitorText
  };
  
  // ========== FIND AND CLICK BUTTON BY TEXT ==========
  if (settings.buttonText) {
    const buttonText = settings.buttonText.trim().toLowerCase();
    
    // Search all clickable elements
    const clickables = document.querySelectorAll('button, input[type="button"], input[type="submit"], a, [role="button"], [onclick]');
    
    for (const el of clickables) {
      // Get element text content
      let elText = '';
      
      if (el.tagName === 'INPUT') {
        elText = (el.value || '').trim().toLowerCase();
      } else {
        elText = (el.textContent || el.innerText || '').trim().toLowerCase();
      }
      
      // Check for exact match (case insensitive)
      if (elText === buttonText || elText.includes(buttonText)) {
        result.buttonFound = true;
        
        // Check if visible and enabled
        const rect = el.getBoundingClientRect();
        const style = window.getComputedStyle(el);
        const isVisible = rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden';
        const isEnabled = !el.disabled && !el.hasAttribute('disabled');
        
        if (isVisible && isEnabled) {
          // Visual feedback
          const originalOutline = el.style.outline;
          const originalBackground = el.style.background;
          el.style.outline = '3px solid #22c55e';
          el.style.background = 'rgba(34, 197, 94, 0.2)';
          
          // Click after brief highlight
          setTimeout(() => {
            el.click();
            el.style.outline = originalOutline;
            el.style.background = originalBackground;
          }, 150);
          
          result.buttonClicked = true;
          break;
        }
      }
    }
  }
  
  // ========== SEARCH FOR MONITOR TEXT ==========
  if (settings.monitorText) {
    const searchText = settings.monitorText.trim().toLowerCase();
    const bodyText = (document.body.innerText || document.body.textContent || '').toLowerCase();
    
    result.textFound = bodyText.includes(searchText);
    
    // Highlight if found
    if (result.textFound) {
      try {
        const walker = document.createTreeWalker(
          document.body,
          NodeFilter.SHOW_TEXT,
          null,
          false
        );
        
        let node;
        let highlighted = 0;
        while ((node = walker.nextNode()) && highlighted < 3) {
          if (node.nodeValue.toLowerCase().includes(searchText)) {
            const parent = node.parentElement;
            if (parent && parent.style) {
              parent.style.outline = '2px solid #3b82f6';
              parent.style.backgroundColor = 'rgba(59, 130, 246, 0.2)';
              highlighted++;
            }
          }
        }
      } catch (e) {
        // Ignore highlight errors
      }
    }
  }
  
  // ========== ADD VISUAL INDICATOR ==========
  const indicator = document.createElement('div');
  indicator.id = 'auto-refresh-indicator';
  indicator.innerHTML = '🔄 Auto-Refresh Active';
  indicator.style.cssText = `
    position: fixed;
    top: 10px;
    right: 10px;
    background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
    color: #22c55e;
    padding: 8px 16px;
    border-radius: 20px;
    font-family: -apple-system, BlinkMacSystemFont, sans-serif;
    font-size: 12px;
    font-weight: 600;
    z-index: 2147483647;
    box-shadow: 0 4px 12px rgba(0,0,0,0.4);
    border: 1px solid rgba(34, 197, 94, 0.3);
    pointer-events: none;
  `;
  
  // Remove existing indicator if present
  const existing = document.getElementById('auto-refresh-indicator');
  if (existing) existing.remove();
  
  document.body.appendChild(indicator);
  
  // Fade out indicator after 2 seconds
  setTimeout(() => {
    indicator.style.transition = 'opacity 0.5s';
    indicator.style.opacity = '0.3';
  }, 2000);
  
  return result;
}

// ============================================
// Handle Content Script Results
// ============================================
async function handleContentScriptResult(result) {
  const { settings, stats } = await chrome.storage.local.get(['settings', 'stats']);
  
  // Handle button click
  if (result.buttonClicked) {
    await incrementStat('clicks');
    addLog(`Clicked button: "${settings.buttonText}"`, 'success');
    
    if (settings.stopAfterClick) {
      stopMonitoring('Button clicked - stopping as configured');
      return;
    }
  } else if (settings.buttonText && !result.buttonFound) {
    addLog(`Button not found: "${settings.buttonText}"`, 'info');
  }
  
  // Handle content monitoring
  if (settings.monitorText) {
    const shouldNotify = 
      (settings.notifyMode === 'found' && result.textFound) ||
      (settings.notifyMode === 'notfound' && !result.textFound);
    
    if (shouldNotify) {
      await incrementStat('notifications');
      
      const notifyMsg = settings.notifyMode === 'found'
        ? `Text found: "${settings.monitorText}"`
        : `Text NOT found: "${settings.monitorText}"`;
      
      addLog(notifyMsg, 'success');
      
      // Send browser notification
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon128.png',
        title: '🔔 Auto Refresh Alert!',
        message: notifyMsg,
        priority: 2,
        requireInteraction: true
      });
      
      // Play sound if enabled
      if (settings.playSound) {
        playNotificationSound();
      }
      
      if (settings.stopOnNotify) {
        stopMonitoring('Notification triggered - stopping as configured');
        return;
      }
    } else {
      const statusMsg = result.textFound 
        ? `Text present: "${settings.monitorText}"`
        : `Text absent: "${settings.monitorText}"`;
      addLog(statusMsg, 'info');
    }
  }
  
  // Schedule next refresh
  scheduleNextRefresh();
}

// ============================================
// Utility Functions
// ============================================
async function incrementStat(key) {
  const { stats } = await chrome.storage.local.get(['stats']);
  const newStats = { ...stats, [key]: (stats[key] || 0) + 1 };
  await chrome.storage.local.set({ stats: newStats });
  
  // Notify popup
  chrome.runtime.sendMessage({ action: 'statsUpdate', stats: newStats }).catch(() => {});
}

async function addLog(message, type = '') {
  const time = new Date().toLocaleTimeString();
  const { logs = [] } = await chrome.storage.local.get(['logs']);
  
  logs.push({ time, message, type });
  
  // Keep only last 50 logs
  if (logs.length > 50) {
    logs.splice(0, logs.length - 50);
  }
  
  await chrome.storage.local.set({ logs });
  
  // Notify popup
  chrome.runtime.sendMessage({ action: 'log', message, type }).catch(() => {});
}

async function playNotificationSound() {
  // Create offscreen document if it doesn't exist
  const existingContexts = await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT']
  });
  
  if (existingContexts.length === 0) {
    // Create offscreen document for audio playback
    await chrome.offscreen.createDocument({
      url: 'offscreen.html',
      reasons: ['AUDIO_PLAYBACK'],
      justification: 'Playing alert sound for content match notification'
    });
  }
  
  // Send message to offscreen document to play sound
  chrome.runtime.sendMessage({ action: 'playSound' }).catch(() => {
    // Offscreen document might not be ready, retry once
    setTimeout(() => {
      chrome.runtime.sendMessage({ action: 'playSound' }).catch(() => {});
    }, 100);
  });
}

// ============================================
// Tab Removal Handler
// ============================================
chrome.tabs.onRemoved.addListener((tabId) => {
  if (tabId === currentTabId) {
    stopMonitoring('Target tab was closed');
  }
});

// ============================================
// Service Worker Wake-up
// ============================================
chrome.runtime.onStartup.addListener(async () => {
  // Reset state on browser restart
  await chrome.storage.local.set({ state: { isActive: false } });
});
