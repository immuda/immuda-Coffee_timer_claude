# ☕ The Brew Timer

A precision coffee brewing timer with a water ratio calculator, optional bloom step, per-stage audio beeps, and an AI-powered AeroPress recipe builder.

![React](https://img.shields.io/badge/React-18-61dafb?logo=react)
![Vite](https://img.shields.io/badge/Vite-5-646cff?logo=vite)
![License](https://img.shields.io/badge/license-MIT-green)

---

## Features

- **5 brew methods** — Pour Over, French Press, Espresso, AeroPress, Cold Brew
- **Water calculator** — automatically scales water to your coffee grams
- **Editable ratio** — tap the ratio pill to customise the coffee-to-water ratio
- **Bloom toggle** — optional pre-wet step with automatic water redistribution
- **Stage timer** — step-by-step countdown with dual progress bars
- **Audio beeps** — distinct sounds at stage start, 3-second warning, and completion
- **Mute button** — silence all beeps without stopping the timer
- **AI recipe builder** (AeroPress only) — describe your recipe in plain English and Claude parses it into stages

---

## Project Structure

```
coffee-timer/
├── public/
│   └── coffee.svg          # Favicon
├── src/
│   ├── App.jsx             # Main application component
│   └── main.jsx            # React entry point
├── docs/                   # Additional documentation (optional)
├── .env.example            # Environment variable template
├── .gitignore
├── CHANGELOG.md
├── CONTRIBUTING.md
├── index.html
├── package.json
├── README.md
└── vite.config.js
```

---

## Getting Started

### Prerequisites

Make sure you have **Node.js 18+** installed.

| OS | How to install |
|----|----------------|
| **Windows** | Download from [nodejs.org](https://nodejs.org) or `winget install OpenJS.NodeJS` |
| **macOS** | `brew install node` or download from [nodejs.org](https://nodejs.org) |
| **Ubuntu / Debian** | `sudo apt install nodejs npm` |
| **Arch / CachyOS / Manjaro** | `sudo pacman -S nodejs npm` |
| **Fedora** | `sudo dnf install nodejs npm` |

Verify your install:
```bash
node --version   # should be v18+
npm --version
```

---

### Installation

**1. Clone the repository**
```bash
git clone https://github.com/immuda/Coffee_timer_claude.git
cd Coffee_timer_claude
```

**2. Install dependencies**
```bash
npm install
```

**3. Set up your environment**
```bash
cp .env.example .env
```

Open `.env` and add your Anthropic API key:
```
VITE_ANTHROPIC_API_KEY=your_key_here
```

> Get your API key at [console.anthropic.com](https://console.anthropic.com). The app works without it — the key is only needed for the AeroPress AI recipe parser.

**4. Start the development server**
```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start local dev server at localhost:5173 |
| `npm run build` | Build for production (outputs to `/dist`) |
| `npm run preview` | Preview the production build locally |

---

## Platform-Specific Notes

### Windows
- Use **PowerShell** or **Windows Terminal** for best results
- If you get an execution policy error: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`
- If port 5173 is blocked, Vite will auto-pick the next available port

### macOS
- If `node` is not found after install, restart your terminal or run `source ~/.zshrc`
- On Apple Silicon (M1/M2), everything works natively — no Rosetta needed

### Linux (Ubuntu / Debian)
- If `npm run dev` fails with EACCES, avoid using `sudo`. Instead fix npm permissions:
  ```bash
  mkdir ~/.npm-global
  npm config set prefix '~/.npm-global'
  export PATH=~/.npm-global/bin:$PATH
  ```

### Linux (Arch / CachyOS / Manjaro)
- Node packages on Arch are cutting-edge — no extra steps needed
- You can also use `yay` or `paru`: `yay -S nodejs npm`

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_ANTHROPIC_API_KEY` | Optional | Powers the AeroPress AI recipe parser |

> **Never commit your `.env` file.** It is already listed in `.gitignore`.

---

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines on submitting pull requests and reporting bugs.

---

## Changelog

See [CHANGELOG.md](./CHANGELOG.md) for a full list of changes.

---

## License

MIT — free to use, modify, and distribute.
# immuda-Coffee_timer_claude
