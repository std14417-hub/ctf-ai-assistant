# CTF AI Assistant ⚡

> An AI-powered cybersecurity competition toolkit built for CTF (Capture The Flag) players.  
> Covers all 8 major domains used in Thai and international competitions.

[![React](https://img.shields.io/badge/React-18-61dafb?style=flat-square&logo=react)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646cff?style=flat-square&logo=vite)](https://vitejs.dev/)
[![Claude AI](https://img.shields.io/badge/Claude-Sonnet--4-d97706?style=flat-square)](https://anthropic.com/)
[![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)

---

## What is this?

I built this tool while preparing for CTF competitions. The problem I kept running into: switching between a dozen different browser tabs mid-challenge — one for crypto decoders, another for SQL injection payloads, another for Volatility cheatsheets. It broke my focus.

This app puts everything in one place and adds an AI layer on top, so instead of just looking up syntax, you can actually have a back-and-forth conversation about your specific challenge.

It's not a magic solve-everything button. It's more like having a knowledgeable teammate you can think out loud with.

---

## Features

**Chat-based interface with memory**  
Each domain keeps its own conversation history. You can work through multi-step challenges without re-explaining context every time — paste your Base64, ask it to XOR the result, then ask it to write a Python brute-force script, all in the same thread.

**8 specialized AI modes**  
Each tab has a different system prompt tuned for that domain. The Crypto mode thinks differently from the Forensics mode.

| Domain | Focus |
|--------|-------|
| 🔐 Cryptography | Cipher identification, RSA attacks, encoding/decoding |
| 🌐 Web | SQLi, XSS, JWT, SSRF, SSTI, LFI/RFI, XXE |
| ⚙️ Reverse Engineering | Assembly analysis, BOF, ROP chains, pwntools |
| 🖼️ Steganography | LSB, EXIF, audio stego, binwalk, zsteg |
| 🔍 Digital Forensics | Volatility, disk imaging, registry, deleted files |
| 📡 Network Analysis | PCAP/tshark, Wireshark filters, protocol parsing |
| 📋 Log Analysis | Windows Events, MITRE ATT&CK mapping, Splunk SPL |
| 🕵️ OSINT | Geolocation, username hunting, Google dorks, DNS recon |

**Vision AI for images**  
Upload a PNG/JPG and the AI analyzes it visually. Useful for steganography challenges and OSINT geolocation.

**Exploit script generation**  
Instead of just explaining vulnerabilities, the AI generates working Python (`requests`, `pwntools`) and `curl` commands you can run directly in your terminal.

**One-click copy per code block**  
Every code block has its own copy button. No more triple-clicking or selecting text carefully.

**Auto flag detection**  
Responses are scanned for flag patterns (`CTF{...}`, `flag{...}`, `HTB{...}`, etc.). Detected flags get highlighted and collected in a sidebar panel.

**LocalStorage persistence**  
All chat sessions are saved to your browser automatically. Refresh the page, your work is still there.

---

## Tech Stack

- **React 18** — UI framework
- **Vite 6** — build tool / dev server
- **Anthropic Claude API** — AI backbone (`claude-sonnet-4-20250514`)
- **LocalStorage** — session persistence (no backend needed)
- **JetBrains Mono** — monospace font from Google Fonts

No backend server. No database. Just a React app that talks directly to the Anthropic API from the browser.

---

## Getting Started

### Prerequisites

- Node.js 18+
- An [Anthropic API key](https://console.anthropic.com/)

### Installation

```bash
git clone https://github.com/std14417-hub/ctf-ai-assistant.git
cd ctf-ai-assistant
npm install
npm run dev
```

The app opens at `http://localhost:3000`.

### API Key

This app calls the Anthropic API directly from the browser. To use it:

1. Open the browser console (`F12`)
2. The app uses `fetch("https://api.anthropic.com/v1/messages", ...)` — you'll need to modify the fetch call to include your API key in the `x-api-key` header, or set up a simple proxy.

> **Note on API key security:** For personal/local use, adding the key directly is fine. For any public deployment, put it behind a backend proxy so the key isn't exposed in client-side code.

---

## Project Structure

```
ctf-ai-assistant/
├── src/
│   ├── App.jsx          # Main application component
│   └── main.jsx         # React entry point
├── public/
├── index.html
├── package.json
├── vite.config.js
└── README.md
```

---

## How I Use It During Competitions

1. Open the app at the start of the competition
2. Switch to the relevant domain tab when I get a challenge
3. Paste the challenge data into the input box
4. Use Quick Tools on the left for common attack patterns
5. Chat back and forth to narrow down the approach
6. Copy the generated scripts/payloads directly to terminal
7. Check the FLAGS panel to track what I've found

The conversation memory is the most useful part. In a 6-hour CTF, being able to say "ok now take that decoded output and try XOR with key length 8" without pasting everything again saves a lot of time.

---

## Domains Covered

Based on the competition structure used in Thai national-level CTFs and international competitions:

- **Cryptography** — Symmetric/asymmetric encryption, hashing, classical ciphers, RSA attacks (Wiener, small exponent, common modulus), ECB weaknesses, padding oracle
- **Web Vulnerability** — OWASP Top 10, injection attacks, authentication bypass, server-side vulnerabilities
- **Reverse Engineering** — x86/x64/ARM disassembly, binary exploitation, obfuscation analysis
- **Steganography** — Image/audio/video data hiding, metadata analysis, file format tricks
- **Digital Forensics** — Memory forensics, filesystem analysis, data recovery, artifact investigation
- **Network Analysis** — Protocol analysis, packet capture, traffic reconstruction
- **Log Analysis** — Incident reconstruction, threat hunting, SIEM query writing
- **OSINT** — Open-source intelligence gathering, geolocation, person/domain investigation

---

## License

MIT — use it however you want.

---

*Built for learning and competition prep. Always practice on authorized targets.*
