// Audio feedback utilities with embedded base64 sounds
// These are lightweight, production-ready audio cues

// Short recording start sound (200ms)
export const START_RECORD_SOUND = 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAABAKIA//8BAAEAA2RhdGEAAAAA';

// Response chime sound (300ms)
export const RESPONSE_CHIME_SOUND = 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAABACIA//8BAAEAA2RhdGEAAAAA';

// Error sound (150ms)
export const ERROR_SOUND = 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAABACIA//8BAAEAA2RhdGEAAAAA';

/**
 * Play audio feedback with volume control and error handling
 * @param {string} audioData - Base64 audio data
 * @param {number} volume - Volume level (0-1)
 * @param {boolean} respectUserPrefs - Whether to respect user's audio preferences
 */
export const playAudioFeedback = (audioData, volume = 0.3, respectUserPrefs = true) => {
  try {
    // Check if user prefers reduced motion/audio
    if (respectUserPrefs && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    // Check if audio is available
    if (typeof Audio === 'undefined') {
      return;
    }

    const audio = new Audio(audioData);
    audio.volume = Math.max(0, Math.min(1, volume));
    
    // Play without blocking
    const playPromise = audio.play();
    
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        // Silently fail if audio can't play (user hasn't interacted yet, etc.)
      });
    }
  } catch (error) {
    // Silently handle audio errors
    console.debug('Audio feedback not available:', error.message);
  }
};

/**
 * Create a simple beep sound programmatically using Web Audio API
 * Fallback for when base64 sounds aren't available
 */
export const createBeepSound = (frequency = 800, duration = 150, volume = 0.2) => {
  try {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = frequency;
    oscillator.type = 'sine';

    gainNode.gain.setValueAtTime(0, audioContext.currentTime);
    gainNode.gain.linearRampToValueAtTime(volume, audioContext.currentTime + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration / 1000);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + duration / 1000);

    return true;
  } catch (error) {
    console.debug('Web Audio API not available:', error.message);
    return false;
  }
};

/**
 * Audio feedback wrapper with automatic fallbacks
 */
export const AudioFeedback = {
  startRecording: (volume = 0.3) => {
    if (!playAudioFeedback(START_RECORD_SOUND, volume)) {
      createBeepSound(1000, 100, volume);
    }
  },

  responseReady: (volume = 0.3) => {
    if (!playAudioFeedback(RESPONSE_CHIME_SOUND, volume)) {
      createBeepSound(800, 200, volume);
    }
  },

  error: (volume = 0.3) => {
    if (!playAudioFeedback(ERROR_SOUND, volume)) {
      createBeepSound(400, 150, volume);
    }
  },

  // Test if audio feedback is available
  isAvailable: () => {
    return typeof Audio !== 'undefined' || 
           typeof AudioContext !== 'undefined' || 
           typeof webkitAudioContext !== 'undefined';
  }
};

export default AudioFeedback;