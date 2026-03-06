/* ============================================================
   OPERATION: DARKGATE — Shared Game Logic & Data
   Puzzle definitions, utilities, sound engine, connection helpers
   ============================================================ */

/* ──────────────────────────────────────────────
   GAME CONSTANTS
   ────────────────────────────────────────────── */

/** All stage names used by both PC and phones */
const STAGE = {
  LOBBY:    'LOBBY',
  BRIEFING: 'BRIEFING',
  S1: 'S1',   // Access Terminal
  S2: 'S2',   // Disable Firewall
  S3: 'S3',   // Data Decryption
  S4: 'S4',   // System Countermeasures (timed)
  S5: 'S5',   // Final Mainframe Hack (cooperative)
  VICTORY:  'VICTORY',
  FAILURE:  'FAILURE',
};

/** Stage metadata shown on PC screen */
const STAGE_META = {
  S1: { num: '01', title: 'ACCESS TERMINAL',       desc: 'Establishing initial connection to remote system' },
  S2: { num: '02', title: 'DISABLE FIREWALL',       desc: 'Bypassing perimeter security nodes' },
  S3: { num: '03', title: 'DATA DECRYPTION',        desc: 'Decoding encrypted file system' },
  S4: { num: '04', title: 'SYSTEM COUNTERMEASURES', desc: 'ALERT: Security response detected' },
  S5: { num: '05', title: 'FINAL MAINFRAME HACK',   desc: 'Coordinated strike on the core system' },
};

/** Symbols used in puzzles */
const SYMBOLS = ['▲', '■', '●', '◆', '★'];

/** Mission briefing text (typed out on PC) */
const BRIEFING_LINES = [
  '> OPERATION DARKGATE — MISSION BRIEFING',
  '> ─────────────────────────────────────',
  '> TARGET: NEXUS CORPORATION MAINFRAME',
  '> LOCATION: ENCRYPTED REMOTE SERVER',
  '> ',
  '> INTEL: NEXUS holds classified data in a',
  '> five-layer secured system. You will need',
  '> TWO operatives working in sync to breach it.',
  '> ',
  '> SIGNAL DECODER handles data intercepts.',
  '> FIREWALL BREAKER handles security nodes.',
  '> ',
  '> MOVE FAST. LEAVE NO TRACE.',
  '> ',
  '> AUTHORISATION CODE: ALPHA-7 CONFIRMED',
  '> COMMENCING BREACH IN 3... 2... 1...',
];

/* ──────────────────────────────────────────────
   PUZZLE DATA
   ────────────────────────────────────────────── */

/** Stage 1 Phone 2: Binary to decimal questions */
const BINARY_QUESTIONS = [
  { binary: '1010', correct: 10, options: [6, 10, 12, 14]  },
  { binary: '0110', correct: 6,  options: [4, 6,  11, 14]  },
  { binary: '1100', correct: 12, options: [3, 9,  12, 15]  },
  { binary: '0111', correct: 7,  options: [5, 7,  11, 13]  },
  { binary: '1001', correct: 9,  options: [7, 9,  11, 15]  },
];

/** Stage 2 Phone 1: Codes to memorise then reconstruct */
const ANAGRAM_CODES = [
  { code: 'LOCK' },
  { code: 'BYTE' },
  { code: 'GATE' },
  { code: 'ROOT' },
  { code: 'HACK' },
];

/**
 * Stage 2 Phone 2: Circuit grid path
 * 4x4 grid (indices 0–15), row-major order
 * correct path: nodes to tap in order (excluding start/end visual nodes)
 */
const CIRCUIT_PATHS = [
  {
    size: 4,
    start: 0,   // top-left
    end:   15,  // bottom-right
    path: [0, 1, 2, 3, 7, 11, 15],
  },
  {
    size: 4,
    start: 0,
    end: 15,
    path: [0, 4, 8, 9, 10, 11, 15],
  },
];

/** Stage 3 Phone 2: Number sequences to memorise */
const NUMBER_SEQUENCES = [
  [4, 7, 2, 9],
  [3, 8, 1, 5],
  [6, 0, 4, 8],
  [9, 2, 7, 3],
];

/** Stage 4 Phone 1: Code fragment pairs to match */
const CODE_FRAGMENTS = [
  { left: 'SYS',  right: 'TEM'   },
  { left: 'NET',  right: 'WORK'  },
  { left: 'PRO',  right: 'GRAM'  },
  { left: 'CON',  right: 'NECT'  },
];

/* ──────────────────────────────────────────────
   UTILITY FUNCTIONS
   ────────────────────────────────────────────── */

/**
 * Shuffle an array in-place using Fisher-Yates algorithm.
 * @param {Array} arr
 * @returns {Array} the same array, shuffled
 */
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Pick n random items from an array (without duplicates).
 * @param {Array} arr
 * @param {number} n
 * @returns {Array}
 */
function pickRandom(arr, n) {
  return shuffle([...arr]).slice(0, n);
}

/**
 * Generate a random alphanumeric room code (uppercase, 6 chars).
 * Avoids ambiguous characters like 0/O, 1/I.
 * @returns {string}
 */
function generateRoomCode() {
  const chars = 'ACDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

/**
 * Format seconds as MM:SS string.
 * @param {number} seconds
 * @returns {string}
 */
function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
}

/**
 * Generate a random symbol sequence of length n from SYMBOLS array.
 * @param {number} n
 * @returns {Array<string>}
 */
function randomSymbolSequence(n) {
  const seq = [];
  for (let i = 0; i < n; i++) {
    seq.push(SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]);
  }
  return seq;
}

/**
 * Delay for a given number of milliseconds.
 * @param {number} ms
 * @returns {Promise}
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/* ──────────────────────────────────────────────
   SOUND ENGINE (Web Audio API)
   Generates synthesised beeps — no audio files needed.
   ────────────────────────────────────────────── */
const Sound = (() => {
  let ctx = null;

  /** Lazily create AudioContext on first use (browser policy). */
  function getCtx() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    return ctx;
  }

  /**
   * Play a tone.
   * @param {number} freq      - frequency in Hz
   * @param {number} duration  - duration in seconds
   * @param {string} type      - oscillator type: sine/square/sawtooth/triangle
   * @param {number} gain      - volume 0–1
   * @param {number} [delay=0] - delay before starting, in seconds
   */
  function tone(freq, duration, type = 'sine', gain = 0.3, delay = 0) {
    try {
      const c  = getCtx();
      const osc = c.createOscillator();
      const env = c.createGain();
      osc.connect(env);
      env.connect(c.destination);
      osc.type = type;
      osc.frequency.value = freq;
      env.gain.setValueAtTime(gain, c.currentTime + delay);
      env.gain.exponentialRampToValueAtTime(0.001, c.currentTime + delay + duration);
      osc.start(c.currentTime + delay);
      osc.stop(c.currentTime + delay + duration + 0.05);
    } catch (e) { /* silently ignore sound errors */ }
  }

  return {
    /** Short high beep: correct answer / button press */
    correct() { tone(880, 0.12, 'sine', 0.25); },

    /** Low buzz: wrong answer */
    wrong()   { tone(160, 0.3, 'sawtooth', 0.3); },

    /** Ascending trio: stage complete */
    stageComplete() {
      tone(523, 0.15, 'sine', 0.25, 0.00);
      tone(659, 0.15, 'sine', 0.25, 0.15);
      tone(784, 0.30, 'sine', 0.25, 0.30);
    },

    /** Victory fanfare */
    victory() {
      [523,659,784,1047].forEach((f, i) => tone(f, 0.2, 'sine', 0.3, i * 0.18));
    },

    /** Alarm pulse: failure / intrusion */
    alarm() {
      tone(220, 0.2, 'sawtooth', 0.3, 0.0);
      tone(180, 0.2, 'sawtooth', 0.3, 0.25);
      tone(220, 0.2, 'sawtooth', 0.3, 0.5);
    },

    /** Click/tick: node tapped */
    click() { tone(1200, 0.06, 'sine', 0.15); },

    /** Countdown tick */
    tick() { tone(440, 0.08, 'square', 0.1); },

    /** Sequence symbol flash */
    flash(i) { tone(440 + i * 110, 0.15, 'sine', 0.2); },
  };
})();

/* ──────────────────────────────────────────────
   MESSAGE BUILDER
   Consistent message objects sent between devices.
   ────────────────────────────────────────────── */
const Msg = {
  // Phone → PC
  ready:          (role) => ({ type: 'READY',        role }),
  puzzleComplete: (stage, role) => ({ type: 'PUZZLE_COMPLETE', stage, role }),
  puzzleFail:     (stage, role) => ({ type: 'PUZZLE_FAIL',     stage, role }),
  progress:       (stage, role, value) => ({ type: 'PROGRESS', stage, role, value }),
  finalTap:       (symbol) => ({ type: 'FINAL_TAP', symbol }),

  // PC → Phone
  stageStart:     (stage, data) => ({ type: 'STAGE_START', stage, data: data || {} }),
  stageComplete:  (stage) => ({ type: 'STAGE_COMPLETE', stage }),
  gameVictory:    ()    => ({ type: 'GAME_VICTORY' }),
  gameFailure:    ()    => ({ type: 'GAME_FAILURE' }),
  finalSeq:       (seq) => ({ type: 'FINAL_SEQUENCE', sequence: seq }),
  finalTapResult: (ok, pos, done) => ({ type: 'FINAL_TAP_RESULT', correct: ok, position: pos, done }),
  alarmUpdate:    (level) => ({ type: 'ALARM_LEVEL', level }),
};
