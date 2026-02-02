// Offscreen document for playing alert sounds
// This runs in a document context where Web Audio API is available

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'playSound') {
    playAlertSound();
    sendResponse({ success: true });
  }
  return true;
});

function playAlertSound() {
  const audioContext = new AudioContext();
  
  // Create a loud, attention-grabbing alert sound
  // We'll play a sequence of beeps that's impossible to miss
  
  const masterGain = audioContext.createGain();
  masterGain.gain.value = 1.0; // Max volume
  masterGain.connect(audioContext.destination);
  
  const now = audioContext.currentTime;
  
  // Alert pattern: 3 sets of rapid beeps with pauses
  // Total duration: ~3 seconds
  
  const frequencies = [880, 1100, 880, 1100, 880]; // A5, C#6 alternating
  const beepDuration = 0.15;
  const pauseBetweenBeeps = 0.1;
  const pauseBetweenSets = 0.4;
  
  let currentTime = now;
  
  // Play 3 sets of beeps
  for (let set = 0; set < 3; set++) {
    for (let i = 0; i < frequencies.length; i++) {
      createBeep(audioContext, masterGain, frequencies[i], currentTime, beepDuration);
      currentTime += beepDuration + pauseBetweenBeeps;
    }
    currentTime += pauseBetweenSets;
  }
  
  // Add a final long tone
  createBeep(audioContext, masterGain, 1320, currentTime, 0.5); // E6, half second
}

function createBeep(audioContext, destination, frequency, startTime, duration) {
  // Oscillator for the tone
  const oscillator = audioContext.createOscillator();
  oscillator.type = 'square'; // Square wave is louder and more attention-grabbing
  oscillator.frequency.value = frequency;
  
  // Gain envelope for the beep
  const gainNode = audioContext.createGain();
  gainNode.gain.setValueAtTime(0, startTime);
  gainNode.gain.linearRampToValueAtTime(0.8, startTime + 0.01); // Quick attack
  gainNode.gain.setValueAtTime(0.8, startTime + duration - 0.02);
  gainNode.gain.linearRampToValueAtTime(0, startTime + duration); // Quick release
  
  // Add some harmonics for a richer, louder sound
  const oscillator2 = audioContext.createOscillator();
  oscillator2.type = 'sawtooth';
  oscillator2.frequency.value = frequency * 2; // Octave up
  
  const gainNode2 = audioContext.createGain();
  gainNode2.gain.setValueAtTime(0, startTime);
  gainNode2.gain.linearRampToValueAtTime(0.3, startTime + 0.01);
  gainNode2.gain.setValueAtTime(0.3, startTime + duration - 0.02);
  gainNode2.gain.linearRampToValueAtTime(0, startTime + duration);
  
  // Connect everything
  oscillator.connect(gainNode);
  gainNode.connect(destination);
  
  oscillator2.connect(gainNode2);
  gainNode2.connect(destination);
  
  // Start and stop
  oscillator.start(startTime);
  oscillator.stop(startTime + duration);
  
  oscillator2.start(startTime);
  oscillator2.stop(startTime + duration);
}

console.log('Offscreen audio player ready');
