# 🔄 Auto Refresh & Click Pro

A Chrome extension that automatically refreshes pages at random intervals, clicks buttons by their text content, and monitors for specific text with smart notification options.

## ✨ Features

### 1. Randomized Auto-Refresh
- Set a **minimum** and **maximum** interval (e.g., 5-10 seconds)
- Each refresh uses a random value in that range
- Makes your browsing pattern appear more human-like
- Countdown timer shows when next refresh will occur

### 2. Auto-Click Button by Text
- Enter the **exact text** shown on the button
- Extension finds and clicks matching buttons automatically
- Works with: `<button>`, `<a>`, `<input type="button">`, `[role="button"]`, etc.
- Visual highlight shows which button was clicked
- Option to stop monitoring after successful click

### 3. Smart Content Monitoring
- Enter text to watch for on the page
- **Two notification modes:**
  - **Notify when text IS found** — e.g., alert when "In Stock" appears
  - **Notify when text IS NOT found** — e.g., alert when "Sold Out" disappears
- Desktop notifications with optional sound
- Option to stop monitoring when notification triggers

## 📦 Installation

1. Download/clone this extension folder
2. Open Chrome and go to `chrome://extensions/`
3. Enable **Developer mode** (toggle in top-right corner)
4. Click **Load unpacked**
5. Select the `auto-refresh-extension` folder
6. The 🔄 icon will appear in your toolbar

## 🚀 Usage

### Basic Setup

1. Navigate to the page you want to monitor
2. Click the extension icon
3. Configure your settings:

### Refresh Settings
| Setting | Description |
|---------|-------------|
| Min (seconds) | Minimum refresh interval |
| Max (seconds) | Maximum refresh interval |
| Enable auto-refresh | Toggle refreshing on/off |

**Example:** Min=5, Max=15 → refreshes randomly every 5-15 seconds

### Button Click Settings
| Setting | Description |
|---------|-------------|
| Button Text | Exact text on the button to click |
| Stop after clicking | Stop all monitoring after button is clicked |

**Examples:**
- `Add to Cart`
- `Buy Now`
- `Submit`
- `Reserve`

### Content Monitor Settings
| Setting | Description |
|---------|-------------|
| Text to Monitor | Exact text to search for on page |
| Notify when found | Alert when text appears |
| Notify when NOT found | Alert when text disappears |
| Stop when notified | Stop monitoring after notification |
| Play sound alert | Audible notification |

**Use Cases:**

| Scenario | Text to Monitor | Mode |
|----------|-----------------|------|
| Product restocks | "In Stock" | Notify when found |
| Ticket availability | "Sold Out" | Notify when NOT found |
| Form submission | "Success" | Notify when found |
| Error monitoring | "Error" | Notify when found |

## 💡 Tips

### For Ticket/Product Drops
1. Set refresh interval: 3-8 seconds
2. Button text: "Add to Cart" or "Buy"
3. Enable "Stop after clicking"
4. Monitor text: "In Stock" with "Notify when found"

### For Monitoring Status Changes
1. Set refresh interval: 30-60 seconds
2. Monitor text: Current status text
3. Use "Notify when NOT found" to detect changes

### Button Text Matching
- Matching is **case-insensitive**
- Partial matches work (e.g., "Add" matches "Add to Cart")
- For best results, use unique text

## ⚠️ Important Notes

- The extension only works on the tab where you start monitoring
- Closing the monitored tab stops the extension
- Browser notifications require permission (prompted automatically)
- Very short intervals (< 3s) may trigger rate limiting on some sites

## 🔧 Troubleshooting

**Button not clicking:**
- Verify the exact button text (inspect element if needed)
- Some buttons may be in iframes (not supported)
- Dynamic content may need longer intervals

**Notifications not showing:**
- Check Chrome notification permissions
- Ensure "Do Not Disturb" is off in your OS

**Extension stops unexpectedly:**
- Tab may have been closed
- Page may have redirected to different domain
- Check the activity log for details

## 📊 Activity Tracking

The extension tracks:
- **Refreshes** — Total page refreshes
- **Clicks** — Successful button clicks
- **Alerts** — Notifications sent

Recent actions appear in the Activity Log section.

## 🛡️ Permissions

| Permission | Purpose |
|------------|---------|
| storage | Save your settings |
| notifications | Send desktop alerts |
| activeTab | Access current tab |
| scripting | Inject script to find/click elements |
| tabs | Monitor tab status |

---

Made for power users who need automated page monitoring. Use responsibly!
