# QuizForge — PDF & Word MCQ Quiz Studio

A modular, browser-based interactive quiz application that parses MCQ question banks from **PDF (`.pdf`)**, **Word (`.docx`)**, and **Text (`.txt`)** files, lets users configure up to **6 custom quiz sections** with independent **time limits**, **positive marks**, and **negative marking**, and provides a complete **evaluation & analytics dashboard**.

## Project Structure

```text
quizforge-source/
├── index.html            # Main application shell & modal templates
├── css/
│   └── styles.css        # Design tokens, dropzone, tactile cards, timer animations
├── js/
│   ├── state.js          # Centralized app state, built-in 18-MCQ demo bank, Web Audio feedback
│   ├── parser.js         # Client-side PDF.js & Mammoth.js extractors + regex MCQ parser
│   ├── configurator.js   # Dynamic 1–6 section builder, custom marks/negative marks & timers
│   ├── quizEngine.js     # Interactive arena, per-section/overall timers, palette & shortcuts
│   ├── evaluator.js      # Scoring engine, Chart.js analytics, review filters & CSV export
│   └── app.js            # Event orchestration, drag-and-drop upload, question bank editor
└── README.md
```

## Running Locally

Because all modules use clean browser-safe scripts without build-step bundlers, you can simply open `index.html` directly in any modern browser (Chrome, Edge, Firefox, Safari) or serve the folder with any static server:

```bash
npx serve .
# or
python3 -m http.server 8000
```

## Supported MCQ Document Format

```text
1. Which normal form eliminates transitive dependencies?
A) 1NF
B) 2NF
C) 3NF
D) BCNF
Answer: C
Explanation: 3NF removes transitive functional dependencies on candidate keys.
```

Also supports inline options (`A) ...  B) ...`), `*` markers on correct options, and a trailing `Answer Key:` block at the end of the document.
