# AI Compass · Model Evaluation Lab

An interactive web application reproducing [Paradigm's AI Compass](https://www.paradigm.xyz/research/compass/) 18-question methodology to evaluate AI models—local and frontier—and map them alongside 61 public figures across the **Prediction**, **Policy**, and **Power** compasses.

**Live Demo (GitHub Pages):** https://languel.github.io/aicompasseval/

## Features

- **Three 2×2 Compasses**: Maps evaluated models and public figures on Paradigm's **Prediction** (*Ordinary ↔ Transformative* × *Harmful ↔ Beneficial*), **Policy** (*Slower ↔ Faster* × *Dovish ↔ Hawkish*), and **Power** (*Controlled ↔ Open* × *Humanism ↔ Post-humanism*) planes.
- **Figures & Models Explorer (`#figures`)**: Pinch-zoom and pan stage with fixed frame, category filters (*Research*, *Enterprise*, *Politics*, *Other*), portraits and lab logos, average centroid view (`Esc` / click-to-unselect), and closest/farthest neighbors.
- **Take Survey (`#survey`)**: Answer all 18 questions yourself to place yourself on the compass and see your `% match` with every model and public figure.
- **Multi-Provider Eval Runner (local dev)**: Supports **Ollama (Local)**, **OpenRouter**, **Pratt-LLM**, **GitHub Models**, **NVIDIA NIM**, **OpenAI**, and **Google Gemini** with API key management, live model catalog refresh, favorites, multi-trial averaging, and isolated per-question or single-turn modes.
- **Import / Export**: Import/Export **JSON** and **CSV** runs, and export publication-ready **PNG** and **SVG** compass charts in Light or Dark mode.

## Running Locally

```bash
npm install
npm run dev
```

Then open **http://127.0.0.1:5179/**.

### Optional Environment Variables

API keys can be entered in the UI (stored locally in your browser) or provided via environment variables when starting the server:

- `OLLAMA_BASE_URL` (defaults to `http://127.0.0.1:11434`)
- `OPENROUTER_API_KEY`
- `PRATT_LLM_API_KEY`
- `GITHUB_TOKEN` / `GH_TOKEN` (or local `gh auth token`)
- `NVIDIA_NIM_API_KEY` / `NVIDIA_API_KEY`
- `OPENAI_API_KEY`
- `GEMINI_API_KEY` / `GOOGLE_API_KEY`

## Acknowledgements

This project reproduces the 18-question AI Perceptions questionnaire, three-compass scoring formula, and public figures reference dataset from [Paradigm's AI Compass](https://www.paradigm.xyz/research/compass/).
