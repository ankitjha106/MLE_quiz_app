/**
 * QuizForge Document Parser (PDF, DOCX, TXT & Raw Text)
 * Extracts text via PDF.js and Mammoth.js, then parses MCQs with robust regex heuristics.
 */
window.QuizForge = window.QuizForge || {};

window.QuizForge.Parser = {
  async parseFile(file) {
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    let rawText = '';

    if (ext === 'pdf') {
      rawText = await this.extractPdfText(file);
    } else if (ext === 'docx') {
      rawText = await this.extractDocxText(file);
    } else if (ext === 'txt' || ext === 'md') {
      rawText = await file.text();
    } else if (ext === 'doc') {
      throw new Error('Legacy .doc binary format is not supported in browser. Please save as .docx or .pdf.');
    } else {
      throw new Error('Unsupported file type. Please upload a .pdf, .docx, or .txt file.');
    }

    const questions = this.extractMCQsFromText(rawText);
    if (!questions.length) {
      throw new Error('No MCQ questions detected. Ensure questions are numbered (e.g., 1. or Q1.) with options A), B), C), D).');
    }
    return { questions, rawText };
  },

  async extractPdfText(file) {
    if (typeof window.pdfjsLib === 'undefined') {
      throw new Error('PDF parser library is still loading. Please try again in a moment.');
    }
    window.pdfjsLib.GlobalWorkerOptions.workerSrc =
      'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

    const arrayBuffer = await file.arrayBuffer();
    const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const pageTexts = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();
      let lastY = null;
      let lines = [];
      let currentLine = '';

      for (const item of content.items) {
        const y = item.transform ? Math.round(item.transform[5]) : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
          lines.push(currentLine.trim());
          currentLine = item.str;
        } else {
          currentLine += (currentLine && !currentLine.endsWith(' ') && !item.str.startsWith(' ') ? ' ' : '') + item.str;
        }
        lastY = y;
      }
      if (currentLine.trim()) lines.push(currentLine.trim());
      pageTexts.push(lines.join('\n'));
    }

    return pageTexts.join('\n\n');
  },

  async extractDocxText(file) {
    if (typeof window.mammoth === 'undefined') {
      throw new Error('Word (.docx) parser library is still loading. Please try again in a moment.');
    }
    const arrayBuffer = await file.arrayBuffer();
    const result = await window.mammoth.extractRawText({ arrayBuffer });
    return result.value || '';
  },

  extractMCQsFromText(rawText) {
    const normalized = rawText
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/\u00a0/g, ' ')
      .trim();

    if (!normalized) return [];

    // Check for a trailing global Answer Key section (e.g., "Answer Key:\n1. B 2. C ...")
    const globalAnswers = {};
    let bodyText = normalized;
    const answerKeyMatch = normalized.match(/\n\s*(?:ANSWER\s*KEY|ANSWERS|SOLUTIONS)\s*:?\s*\n([\s\S]+)$/i);
    if (answerKeyMatch) {
      const keyBlock = answerKeyMatch[1];
      const pairRegex = /(?:Q\.?\s*)?(\d+)\s*[.):\-]\s*\(?([A-Da-d])\)?/g;
      let match;
      let foundCount = 0;
      while ((match = pairRegex.exec(keyBlock)) !== null) {
        globalAnswers[parseInt(match[1], 10)] = match[2].toUpperCase().charCodeAt(0) - 65;
        foundCount++;
      }
      if (foundCount >= 2) {
        bodyText = normalized.slice(0, answerKeyMatch.index).trim();
      }
    }

    // Split text into question blocks by numbered headers: "1.", "1)", "Q1.", "Q.1)", "Question 1:"
    const lines = bodyText.split('\n');
    const blocks = [];
    let currentBlock = null;
    const qStartRegex = /^\s*(?:Question\s+|Q\.?\s*)?(\d{1,3})\s*[.):\-]\s+(.+)$/i;

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      const qMatch = trimmed.match(qStartRegex);
      // Avoid confusing option lines or answer lines with question starts
      if (qMatch && !/^(?:Answer|Ans|Correct|Explanation|Exp)\b/i.test(trimmed)) {
        if (currentBlock) blocks.push(currentBlock);
        currentBlock = {
          num: parseInt(qMatch[1], 10),
          lines: [qMatch[2].trim()]
        };
      } else if (currentBlock) {
        currentBlock.lines.push(trimmed);
      }
    }
    if (currentBlock) blocks.push(currentBlock);

    const parsed = [];

    for (let idx = 0; idx < blocks.length; idx++) {
      const block = blocks[idx];
      const fullBlockText = block.lines.join('\n');

      // Extract optional explanation
      let explanation = '';
      let cleanText = fullBlockText;
      const expMatch = cleanText.match(/(?:^|\n)\s*(?:Explanation|Exp|Note|Solution)\s*[:\-]\s*([\s\S]+?)$/i);
      if (expMatch) {
        explanation = expMatch[1].trim();
        cleanText = cleanText.slice(0, expMatch.index).trim();
      }

      // Extract inline answer marker: "Answer: B", "Ans: (C)", "Correct Answer: a"
      let correctIndex = null;
      const ansMatch = cleanText.match(/(?:^|\n)\s*(?:Correct\s*Answer|Answer|Ans|Key)\s*[:\-]\s*\(?([A-Da-d])\)?.*$/im);
      if (ansMatch) {
        correctIndex = ansMatch[1].toUpperCase().charCodeAt(0) - 65;
        cleanText = cleanText.replace(ansMatch[0], '').trim();
      }

      // Parse options A-D (supports both multi-line and inline options like "A) foo  B) bar")
      // Normalize inline options onto new lines when preceded by 2+ spaces or newline
      const optionPrepared = cleanText.replace(/(?:\s{2,}|\t+)(?=\(?[A-Da-d][).:]\s+)/g, '\n');
      const blockLines = optionPrepared.split('\n').map(l => l.trim()).filter(Boolean);

      const questionParts = [];
      const options = [];
      const optRegex = /^\(?([A-Da-d])\s*[).:]\s+(.+)$/;

      for (const l of blockLines) {
        const m = l.match(optRegex);
        if (m) {
          let optText = m[2].trim();
          // Detect asterisk-marked correct option, e.g., "*Paris" or "Paris *"
          if (/^\*\s*/.test(optText) || /\s*\*$/.test(optText)) {
            if (correctIndex === null) correctIndex = options.length;
            optText = optText.replace(/^\*\s*|\s*\*$/g, '').trim();
          }
          options.push(optText);
        } else if (options.length === 0) {
          questionParts.push(l);
        } else {
          // Continuation of previous option
          options[options.length - 1] += ' ' + l;
        }
      }

      const questionText = questionParts.join(' ').trim();
      if (questionText && options.length >= 2) {
        if (correctIndex === null && typeof globalAnswers[block.num] === 'number') {
          correctIndex = globalAnswers[block.num];
        }
        if (correctIndex === null || correctIndex < 0 || correctIndex >= options.length) {
          correctIndex = 0; // Default to A if no answer key found; user can review/edit in bank
        }
        parsed.push({
          id: 'q_' + (idx + 1) + '_' + Math.random().toString(36).slice(2, 6),
          question: questionText,
          options: options.slice(0, 6),
          correctIndex,
          explanation
        });
      }
    }

    return parsed;
  },

  getSampleFormatText() {
    return `1. Which protocol is used to securely transfer web pages over HTTPS?
A) FTP
B) TLS/SSL
C) SMTP
D) SNMP
Answer: B
Explanation: HTTPS uses TLS (formerly SSL) to encrypt HTTP communication.

2. What is the default port number for PostgreSQL?
A) 3306
B) 27017
C) 5432
D) 6379
Answer: C
Explanation: PostgreSQL listens on TCP port 5432 by default.

3. Which HTTP method is idempotent and used to replace a resource completely?
A) POST
B) PUT
C) CONNECT
D) PATCH
Answer: B`;
  }
};
