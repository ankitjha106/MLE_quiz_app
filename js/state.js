/**
 * QuizForge State Store & Built-in Sample MCQ Bank
 * Centralized in-memory state with safe localStorage persistence for preferences.
 */
window.QuizForge = window.QuizForge || {};

window.QuizForge.SAMPLE_MCQS = [
  {
    id: 'q1',
    question: 'Which normal form eliminates transitive functional dependencies between non-key attributes?',
    options: ['First Normal Form (1NF)', 'Second Normal Form (2NF)', 'Third Normal Form (3NF)', 'Boyce-Codd Normal Form (BCNF)'],
    correctIndex: 2,
    explanation: '3NF requires a relation to be in 2NF and have no non-prime attribute transitively dependent on any candidate key.'
  },
  {
    id: 'q2',
    question: 'What is the worst-case time complexity of searching for an element in a balanced Binary Search Tree (AVL Tree)?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    correctIndex: 1,
    explanation: 'AVL trees maintain a height balance factor of -1, 0, or +1, guaranteeing O(log n) height and lookup time.'
  },
  {
    id: 'q3',
    question: 'In HTTP/1.1, which status code indicates that the server successfully processed the request and created a new resource?',
    options: ['200 OK', '201 Created', '204 No Content', '304 Not Modified'],
    correctIndex: 1,
    explanation: 'HTTP 201 Created specifically signals that a request has succeeded and resulted in one or more new resources being created.'
  },
  {
    id: 'q4',
    question: 'Which SQL clause is used to filter grouped records after aggregation functions like COUNT() or SUM() are applied?',
    options: ['WHERE', 'GROUP BY', 'HAVING', 'ORDER BY'],
    correctIndex: 2,
    explanation: 'WHERE filters rows before grouping, whereas HAVING filters groups created by GROUP BY.'
  },
  {
    id: 'q5',
    question: 'Which data structure is primarily used to implement Breadth-First Search (BFS) on a graph?',
    options: ['Stack', 'Queue', 'Priority Queue', 'Hash Map'],
    correctIndex: 1,
    explanation: 'BFS explores vertices level by level using a First-In-First-Out (FIFO) Queue.'
  },
  {
    id: 'q6',
    question: 'In JavaScript, what does the Array.prototype.reduce() method return?',
    options: ['A new array of the same length', 'A boolean indicating if all elements pass', 'A single accumulated value', 'The index of the first matching element'],
    correctIndex: 2,
    explanation: 'reduce() executes a reducer callback on each element, resulting in a single output value.'
  },
  {
    id: 'q7',
    question: 'Which ACID property ensures that a committed transaction persists even after a power failure or system crash?',
    options: ['Atomicity', 'Consistency', 'Isolation', 'Durability'],
    correctIndex: 3,
    explanation: 'Durability guarantees that once a transaction is committed, its effects are permanently recorded in non-volatile storage.'
  },
  {
    id: 'q8',
    question: 'Which CSS layout module is specifically designed for two-dimensional (rows AND columns simultaneously) page layouts?',
    options: ['Flexbox', 'CSS Grid', 'Inline-Block', 'Float Layout'],
    correctIndex: 1,
    explanation: 'Flexbox is one-dimensional (row or column), while CSS Grid handles both rows and columns together.'
  },
  {
    id: 'q9',
    question: 'What is the primary purpose of a B+ Tree index in relational database management systems?',
    options: ['Encrypting sensitive columns', 'Accelerating range queries and disk-block lookups', 'Compressing binary large objects', 'Preventing SQL injection'],
    correctIndex: 1,
    explanation: 'B+ Trees store all data pointers in linked leaf nodes, making sequential range scans and disk I/O highly efficient.'
  },
  {
    id: 'q10',
    question: 'In Operating Systems, which condition is NOT one of the four Coffman conditions required for a deadlock?',
    options: ['Mutual Exclusion', 'Hold and Wait', 'Preemption', 'Circular Wait'],
    correctIndex: 2,
    explanation: 'The four Coffman conditions are Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait.'
  },
  {
    id: 'q11',
    question: 'Which sorting algorithm has an average-case time complexity of O(n log n) and is inherently stable?',
    options: ['Quick Sort', 'Heap Sort', 'Merge Sort', 'Selection Sort'],
    correctIndex: 2,
    explanation: 'Merge Sort consistently runs in O(n log n) time and preserves the relative order of equal elements.'
  },
  {
    id: 'q12',
    question: 'What does CORS stand for in modern web security?',
    options: ['Cross-Origin Resource Sharing', 'Client-Object Request Standard', 'Cross-Object Routing Service', 'Cached Origin Response System'],
    correctIndex: 0,
    explanation: 'Cross-Origin Resource Sharing (CORS) is an HTTP-header based mechanism allowing a server to indicate permitted origins.'
  },
  {
    id: 'q13',
    question: 'Which TCP/IP layer is responsible for logical addressing (IP addresses) and packet routing across networks?',
    options: ['Application Layer', 'Transport Layer', 'Internet (Network) Layer', 'Link Layer'],
    correctIndex: 2,
    explanation: 'The Internet/Network layer uses IP addresses to route packets between hosts across interconnected networks.'
  },
  {
    id: 'q14',
    question: 'In React, which hook is used to perform side effects such as fetching data or subscribing to DOM events?',
    options: ['useMemo', 'useState', 'useEffect', 'useRef'],
    correctIndex: 2,
    explanation: 'useEffect synchronizes a component with external systems and runs side effects after rendering.'
  },
  {
    id: 'q15',
    question: 'Which Git command combines changes from a feature branch into the current branch while preserving branch history?',
    options: ['git merge', 'git reset --hard', 'git stash', 'git clean'],
    correctIndex: 0,
    explanation: 'git merge integrates changes from another branch into the active branch, creating a merge commit when histories diverge.'
  },
  {
    id: 'q16',
    question: 'What is the space complexity of Depth-First Search (DFS) on a tree with height h?',
    options: ['O(1)', 'O(h)', 'O(n^2)', 'O(2^h)'],
    correctIndex: 1,
    explanation: 'DFS uses a call stack (or explicit stack) proportional to the maximum depth/height h of the tree.'
  },
  {
    id: 'q17',
    question: 'Which SQL JOIN returns all rows from the left table and matched rows from the right table, filling unmatched right columns with NULL?',
    options: ['INNER JOIN', 'LEFT OUTER JOIN', 'RIGHT OUTER JOIN', 'CROSS JOIN'],
    correctIndex: 1,
    explanation: 'A LEFT OUTER JOIN preserves every row from the left table even when no matching row exists in the right table.'
  },
  {
    id: 'q18',
    question: 'In machine learning evaluation, which metric is the harmonic mean of Precision and Recall?',
    options: ['ROC-AUC', 'R-Squared', 'F1-Score', 'Mean Absolute Error'],
    correctIndex: 2,
    explanation: 'The F1-Score balances Precision and Recall using their harmonic mean: 2 * (Precision * Recall) / (Precision + Recall).'
  }
];

window.QuizForge.SECTION_LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];

window.QuizForge.State = {
  view: 'setup', // 'setup' | 'quiz' | 'results'
  sourceName: 'Sample CS & Tech Bank (Built-in)',
  questions: [], // Parsed MCQ objects
  config: {
    sectionCount: 3,
    timerMode: 'per-section', // 'per-section' | 'overall'
    shuffleQuestions: false,
    shuffleOptions: false,
    soundEnabled: true,
    sections: [
      { id: 'sec-0', name: 'Section A', questionCount: 6, marksPerCorrect: 1, negativeMarks: 0, timeMinutes: 5 },
      { id: 'sec-1', name: 'Section B', questionCount: 6, marksPerCorrect: 2, negativeMarks: 0.5, timeMinutes: 8 },
      { id: 'sec-2', name: 'Section C', questionCount: 6, marksPerCorrect: 4, negativeMarks: 1, timeMinutes: 10 }
    ]
  },
  session: null, // Active quiz runtime state
  evaluation: null, // Computed evaluation result
  reviewFilter: 'all', // 'all' | 'incorrect' | 'correct' | 'skipped' | 'flagged'
  editingQuestionId: null,
  charts: {
    sectionChart: null,
    distChart: null
  }
};

window.QuizForge.Sound = {
  ctx: null,
  play(type) {
    if (!window.QuizForge.State.config.soundEnabled) return;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      const now = this.ctx.currentTime;

      if (type === 'select') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(660, now + 0.06);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.08);
      } else if (type === 'flag') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.setValueAtTime(560, now + 0.05);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.start(now);
        osc.stop(now + 0.12);
      } else if (type === 'complete') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.1);
        osc.frequency.setValueAtTime(783.99, now + 0.2);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
        osc.start(now);
        osc.stop(now + 0.4);
      }
    } catch (e) {
      // Ignore audio errors silently
    }
  }
};
