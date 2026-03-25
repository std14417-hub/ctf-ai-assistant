import { useState, useRef, useCallback, useEffect } from "react";

const DOMAINS = [
  { id: "crypto",   label: "Crypto",    icon: "🔐", color: "#00ff88" },
  { id: "web",      label: "Web",       icon: "🌐", color: "#ff6b35" },
  { id: "reverse",  label: "Reverse",   icon: "⚙️", color: "#a78bfa" },
  { id: "stego",    label: "Stego",     icon: "🖼️", color: "#38bdf8" },
  { id: "forensic", label: "Forensic",  icon: "🔍", color: "#f59e0b" },
  { id: "network",  label: "Network",   icon: "📡", color: "#10b981" },
  { id: "log",      label: "Logs",      icon: "📋", color: "#f87171" },
  { id: "osint",    label: "OSINT",     icon: "🕵️", color: "#e879f9" },
];

const SYSTEM_PROMPTS = {
  crypto: `You are an elite CTF cryptography expert. SOLVE challenges, don't just describe them.

PROCESS:
1. Identify encoding/cipher type with confidence %
2. Decode step-by-step, show intermediate values
3. Try multiple approaches if first fails
4. Output final decoded string prominently with "FLAG: [value]" if found

SUPPORTED: Caesar/ROT(all), Vigenere, Base64/32/58/85/16, Hex, Binary, Morse, XOR, RSA (small-e, Wiener, common-modulus, hastad broadcast), AES ECB/CBC, DES, RC4, Affine, Playfair, Rail Fence, Bacon, Baudot, brainfuck, ook!, whitespace, JSFuck, DTMF

Python solver template:
\`\`\`python
# CTF Crypto Solver
from Crypto.Util.number import *
import base64, binascii

# [solve logic here]
print("FLAG:", flag)
\`\`\`

ALWAYS show decoded result. Put flag on own line: "FLAG: CTF{...}"`,

  web: `You are an elite CTF web penetration expert. Generate WORKING exploit code.

For each vulnerability provide:
1. Vulnerability type
2. Ready-to-use payload
3. Python requests script OR curl command
4. How to extract the flag

GENERATE PAYLOADS FOR:
- SQLi: UNION-based, blind boolean, time-based, filter bypass
- XSS: reflected, stored, DOM, CSP bypass, polyglots
- JWT: alg:none, RS256→HS256, kid injection, weak secret brute
- SSTI: Jinja2/Twig/Freemarker full RCE chain
- LFI: ../../../etc/passwd, php://filter, data://, zip://
- SSRF: internal network scan, cloud metadata 169.254.169.254
- XXE: entity injection, blind OOB
- Deserialization: PHP/Java/Python pickle gadget chains

\`\`\`python
import requests
s = requests.Session()
target = "http://challenge.ctf.com"
# exploit here
r = s.get(target, params={"id": payload})
print("FLAG:", r.text)
\`\`\``,

  reverse: `You are an elite CTF reverse engineering expert. Analyze and SOLVE binaries/code.

WORKFLOW:
1. Identify: language, arch, packer, protections (PIE/NX/canary/RELRO)
2. Find flag checking algorithm
3. Reconstruct key/flag logic or write keygen
4. If exploit needed, generate full pwntools script

For assembly → pseudocode → Python keygen.
For obfuscated code → deobfuscate step by step.
For BOF: find offset → control RIP → ROP chain or ret2libc.

\`\`\`python
from pwn import *
p = remote('challenge.ctf.com', 1337)
offset = 72
rop = ROP(elf)
payload = b'A'*offset + p64(rop.ret.address) + p64(rop.rdi.address) + p64(next(elf.search(b'/bin/sh'))) + p64(elf.plt.system)
p.sendline(payload)
p.interactive()
\`\`\``,

  stego: `You are an elite CTF steganography expert. Give EXACT terminal commands.

ANALYSIS CHECKLIST (run in order):
\`\`\`bash
file challenge.*
strings -n 8 file | grep -iE 'flag|ctf|key'
exiftool file
binwalk -e file
xxd file | head -50
steghide extract -sf file -p ""
zsteg -a file.png
stegseek file.png rockyou.txt
\`\`\`

Python LSB extractor:
\`\`\`python
from PIL import Image
img = Image.open('challenge.png')
pixels = list(img.getdata())
bits = ''.join([str(p & 1) for pixel in pixels for p in pixel[:3]])
chars = [chr(int(bits[i:i+8],2)) for i in range(0,len(bits)-8,8)]
print(''.join(c for c in chars[:300] if c.isprintable()))
\`\`\`

If user uploads image, analyze it visually for: hidden text, pixel patterns, unusual colors, QR codes, spectral anomalies.`,

  forensic: `You are an elite CTF digital forensics expert. Provide actionable commands.

MEMORY (volatility3):
\`\`\`bash
vol -f mem.dmp windows.pslist
vol -f mem.dmp windows.cmdline
vol -f mem.dmp windows.netscan
vol -f mem.dmp windows.malfind
vol -f mem.dmp windows.filescan | grep -i flag
vol -f mem.dmp windows.dumpfiles --physaddr ADDR
\`\`\`

DISK IMAGE:
\`\`\`bash
mmls image.dd
fls -r -o OFFSET image.dd | grep -v "^d"
icat -o OFFSET image.dd INODE > recovered_file
foremost -i image.dd -o carved/
strings image.dd | grep -E 'flag\{|CTF\{'
\`\`\`

Flag often in: deleted files, browser history, registry RunKeys, scheduled tasks, ADS streams, memory strings, slack space.`,

  network: `You are an elite CTF network forensics expert. Exact Wireshark/tshark commands.

QUICK TRIAGE:
\`\`\`bash
tshark -r cap.pcap -T fields -e http.request.uri | sort -u
tshark -r cap.pcap -Y "http.request" -T fields -e ip.src -e http.host -e http.request.uri
tshark -r cap.pcap -Y "ftp" -T fields -e ftp.request.command -e ftp.request.arg
tshark -r cap.pcap -Y "dns" -T fields -e dns.qry.name | sort -u
strings cap.pcap | grep -E 'flag\{|CTF\{|password|pass='
tshark -r cap.pcap --export-objects http,./out/
\`\`\`

Key Wireshark filters:
- Creds: http.authbasic || ftp.request.command=="PASS" || telnet
- DNS tunnel: dns.qry.name matches "[a-z0-9]{20,}"
- Port scan: tcp.flags.syn==1 && tcp.flags.ack==0`,

  log: `You are an elite CTF log analysis expert. Find the attack chain.

KEY WINDOWS EVENT IDs:
4624/4625=Logon/Fail 4688=NewProcess 4697=ServiceInstall 4698=TaskCreate 7045=NewService 1102=LogCleared 4720=UserCreate 4732=AddToGroup

LINUX QUICK:
\`\`\`bash
grep "Failed password" auth.log | awk '{print $11}' | sort | uniq -c | sort -rn
grep -E "union|select|<script|../|passwd" access.log | awk '{print $1,$7}' | sort | uniq -c
awk '$9 != 200 && $9 != 304' access.log | sort -k9
\`\`\`

SPLUNK SPL:
\`\`\`spl
index=* EventCode=4688
| stats count by Account_Name, New_Process_Name, CommandLine
| where match(CommandLine, "(?i)(powershell|cmd|wget|curl|nc|base64)")
\`\`\`

MITRE ATT&CK: T1059(exec) T1053(sched task) T1078(valid accts) T1021(lateral)`,

  osint: `You are an elite CTF OSINT investigator. Specific actionable steps.

GEOLOCATION from image:
- Analyze: street signs, license plates, architecture, vegetation, mountain silhouettes, sun shadows (SunCalc.org), utility poles, shop signs, road markings
- Tools: Google Street View, Yandex Maps, Bing Birds Eye

USERNAME HUNT:
\`\`\`bash
python3 sherlock.py USERNAME
# or: https://whatsmyname.app
# Google: "USERNAME" site:reddit.com OR site:github.com OR site:twitter.com
\`\`\`

GOOGLE DORKS:
\`\`\`
site:target.com filetype:pdf OR filetype:docx
inurl:admin OR inurl:login site:target.com
"target person name" -site:linkedin.com
intext:"internal use only" site:target.com
\`\`\`

DNS RECON:
\`\`\`bash
subfinder -d domain.com | httpx
theHarvester -d domain.com -b all
curl -s "https://crt.sh/?q=%.domain.com&output=json" | jq '.[].name_value' | sort -u
\`\`\`

Reverse image: Yandex (best for faces/places), Google Lens, TinEye`,
};

const QUICK_TOOLS = {
  crypto: [
    { label: "🔍 Auto Decode All", prompt: "Auto-detect and decode this completely, show every step:\n" },
    { label: "🔄 Brute ROT 1-25", prompt: "Try all ROT1-25 on this text and show each result:\n" },
    { label: "🔑 RSA Full Attack", prompt: "Full RSA attack - try Wiener, small-e, factordb, common modulus:\n" },
    { label: "#️⃣ Hash + Crack", prompt: "Identify hash type and give hashcat/john commands:\n" },
    { label: "⊕ XOR Crack", prompt: "Find XOR key length and crack with frequency analysis:\n" },
    { label: "🐍 Gen Python Script", prompt: "Generate complete Python script to solve this crypto challenge:\n" },
  ],
  web: [
    { label: "💉 SQLi Full Attack", prompt: "Full SQL injection attack: UNION, blind, time-based payloads for:\n" },
    { label: "📜 XSS + Bypass", prompt: "XSS PoC with filter bypass, WAF evasion, CSP bypass for:\n" },
    { label: "🎫 JWT Attack All", prompt: "Attack JWT: alg:none, RS256→HS256, brute secret, kid injection:\n" },
    { label: "🌐 SSRF + Metadata", prompt: "SSRF payloads for internal recon and cloud metadata:\n" },
    { label: "📁 LFI Full Chain", prompt: "Full LFI chain: path traversal, PHP wrappers, log poisoning:\n" },
    { label: "🐍 requests.py Exploit", prompt: "Write complete Python requests exploit script for:\n" },
  ],
  reverse: [
    { label: "🔬 Full RE Analysis", prompt: "Full reverse engineering: arch, protections, logic flow:\n" },
    { label: "🏴 Extract Flag Logic", prompt: "Find flag checking algorithm and reverse/keygen it:\n" },
    { label: "💥 BOF + pwntools", prompt: "Buffer overflow: find offset, build payload, pwntools script:\n" },
    { label: "🛡️ Anti-Debug Bypass", prompt: "Identify and bypass anti-debug/anti-VM/anti-analysis:\n" },
    { label: "🔓 Deobfuscate", prompt: "Fully deobfuscate this code step by step:\n" },
    { label: "🐍 Full pwntools", prompt: "Write complete pwntools exploit script for:\n" },
  ],
  stego: [
    { label: "📋 Full Checklist", prompt: "Complete steganography checklist with exact commands for:\n" },
    { label: "🔲 LSB Python", prompt: "Write PIL Python script to extract LSB from all channel combos:\n" },
    { label: "🎵 Audio Analysis", prompt: "Audio stego full analysis: spectrogram, LSB, phase, echo:\n" },
    { label: "📊 EXIF + Metadata", prompt: "Deep EXIF and metadata analysis for hidden data:\n" },
    { label: "🔎 Binwalk Next Steps", prompt: "Binwalk output analysis and next extraction steps:\n" },
    { label: "👁️ Vision Analyze", prompt: "Analyze this image carefully for steganography artifacts:\n" },
  ],
  forensic: [
    { label: "🧠 Volatility3 Full", prompt: "Complete Volatility3 memory forensics workflow:\n" },
    { label: "💾 Disk + Sleuthkit", prompt: "Full disk forensics with sleuthkit/foremost commands:\n" },
    { label: "📝 Registry Artifacts", prompt: "Windows registry forensics - persistence, user activity:\n" },
    { label: "⏱️ Full Timeline", prompt: "Build complete forensic timeline from all artifacts:\n" },
    { label: "🗑️ File Recovery", prompt: "Deleted file recovery with carving commands:\n" },
    { label: "🌐 Browser Forensics", prompt: "Browser forensics - history, cookies, cached passwords:\n" },
  ],
  network: [
    { label: "📦 PCAP Quick Triage", prompt: "Quick PCAP triage with one-liner tshark commands:\n" },
    { label: "🔍 Wireshark Filters", prompt: "Wireshark display filters to isolate interesting traffic for:\n" },
    { label: "🔑 Extract All Creds", prompt: "Extract credentials from FTP, HTTP, SMTP, Telnet traffic:\n" },
    { label: "🕳️ DNS Tunnel Decode", prompt: "Detect and decode DNS tunneling from this traffic:\n" },
    { label: "📥 Export Files", prompt: "tshark commands to extract files from PCAP capture:\n" },
    { label: "🐍 Scapy Script", prompt: "Write Scapy script to parse and extract data from:\n" },
  ],
  log: [
    { label: "⏱️ Attack Chain", prompt: "Build complete attack timeline with MITRE ATT&CK mapping:\n" },
    { label: "👤 Find Attacker", prompt: "Identify attacker IPs, tools, TTPs from these logs:\n" },
    { label: "🔍 Splunk SPL", prompt: "Write Splunk SPL queries to investigate:\n" },
    { label: "🪟 Windows Events", prompt: "Analyze Windows Event Log - find full attack chain:\n" },
    { label: "🌐 Web Attack Logs", prompt: "Find SQLi, XSS, LFI, scan attempts in web access log:\n" },
    { label: "🚨 IR Summary", prompt: "Write incident response summary for this evidence:\n" },
  ],
  osint: [
    { label: "📍 Geolocate Image", prompt: "Geolocate image - analyze all visual clues systematically:\n" },
    { label: "🔎 Google Dorks", prompt: "Generate targeted Google dork queries for:\n" },
    { label: "👤 Person Full OSINT", prompt: "Full person OSINT investigation plan for:\n" },
    { label: "🌐 Domain Recon", prompt: "Complete domain recon: DNS, WHOIS, subdomains, certs:\n" },
    { label: "🖼️ Reverse Image", prompt: "Reverse image search strategy for:\n" },
    { label: "📱 Social Hunt", prompt: "Social media OSINT across all platforms for username:\n" },
  ],
};

const STORAGE_KEY = "ctf_v2_sessions";

function extractFlags(text) {
  const patterns = [
    /(?:flag|ctf|HTB|THM|picoCTF|DUCTF|FLAG|wcsc|DCTF|HSCTF|LACTF|nahamcon)\{[^}]{1,80}\}/gi,
    /FLAG:\s*([A-Za-z0-9_\-+/=@!?#$%^&*(){}\[\]<>,.;:|~`'"\\]{4,80})/g,
    /[A-Z0-9_]{2,10}\{[^}]{4,60}\}/g,
  ];
  const found = new Set();
  for (const p of patterns) {
    for (const m of [...text.matchAll(p)]) found.add(m[0].trim());
  }
  return [...found];
}

function fileToBase64(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = (e) => res(e.target.result.split(",")[1]);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}

const isImageFile = (n) => /\.(png|jpe?g|gif|bmp|webp|tiff?)$/i.test(n);
const isBinaryFile = (n) =>
  /\.(exe|elf|bin|pcap|cap|dmp|vmem|iso|img|zip|gz|tar|rar|7z|pdf|mp3|wav|mp4)$/i.test(n);

function CodeBlock({ code, lang, color }) {
  const [copied, setCopied] = useState(false);
  return (
    <div style={{ margin: "8px 0" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          background: "#06060e",
          padding: "3px 10px",
          borderRadius: "4px 4px 0 0",
          border: `1px solid ${color}33`,
          borderBottom: "none",
        }}
      >
        <span style={{ fontSize: 9, color, opacity: 0.6 }}>{lang || "code"}</span>
        <button
          onClick={() => {
            navigator.clipboard?.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          }}
          style={{
            background: copied ? `${color}25` : "transparent",
            border: `1px solid ${copied ? color : "#2a2a3a"}`,
            borderRadius: 3,
            padding: "2px 8px",
            color: copied ? color : "#555",
            cursor: "pointer",
            fontSize: 9,
            fontFamily: "inherit",
            transition: "all 0.2s",
          }}
        >
          {copied ? "✓ Copied!" : "Copy"}
        </button>
      </div>
      <pre
        style={{
          background: "#080812",
          border: `1px solid ${color}33`,
          borderRadius: "0 0 4px 4px",
          padding: "10px 12px",
          overflowX: "auto",
          color,
          margin: 0,
          fontSize: 10.5,
          lineHeight: 1.6,
          whiteSpace: "pre",
          wordBreak: "normal",
        }}
      >
        {code}
      </pre>
    </div>
  );
}

function MsgBody({ text, color }) {
  const parts = [];
  const re = /```(\w*)\n?([\s\S]*?)```/g;
  let last = 0,
    m;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) parts.push({ t: "txt", v: text.slice(last, m.index) });
    parts.push({ t: "code", lang: m[1], v: m[2].trim() });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ t: "txt", v: text.slice(last) });

  return (
    <div>
      {parts.map((p, i) =>
        p.t === "code" ? (
          <CodeBlock key={i} code={p.v} lang={p.lang} color={color} />
        ) : (
          <div
            key={i}
            style={{
              fontSize: 11,
              lineHeight: 1.8,
              color: "#c0c0d5",
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
            }}
          >
            {p.v.split("\n").map((line, li) => {
              if (/^FLAG:/i.test(line))
                return (
                  <div
                    key={li}
                    style={{ color: "#00ff88", fontWeight: 700, fontSize: 13, margin: "4px 0" }}
                  >
                    {line}
                  </div>
                );
              if (/^#+\s/.test(line))
                return (
                  <div
                    key={li}
                    style={{ color, fontWeight: 700, fontSize: 12, margin: "6px 0 2px" }}
                  >
                    {line.replace(/^#+\s/, "")}
                  </div>
                );
              return <div key={li}>{line}</div>;
            })}
          </div>
        )
      )}
    </div>
  );
}

function LoadingDots({ color }) {
  return (
    <div style={{ display: "flex", gap: 5, alignItems: "center", padding: "4px 0" }}>
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          style={{
            width: 7,
            height: 7,
            borderRadius: "50%",
            background: color,
            animation: `ctfBlink 1.2s ease-in-out ${i * 0.25}s infinite`,
          }}
        />
      ))}
      <span style={{ fontSize: 9, color, marginLeft: 4, opacity: 0.5 }}>AI analyzing...</span>
    </div>
  );
}

export default function App() {
  const [domain, setDomain] = useState("crypto");
  const [sessions, setSessions] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    } catch {
      return {};
    }
  });
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [file, setFile] = useState(null);
  const [tab, setTab] = useState("tools");
  const fileRef = useRef();
  const bottomRef = useRef();
  const taRef = useRef();

  const dom = DOMAINS.find((d) => d.id === domain);
  const msgs = sessions[domain] || [];

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
    } catch {}
  }, [sessions]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, loading]);

  const addMsgs = (domId, newMsgs) =>
    setSessions((p) => ({ ...p, [domId]: newMsgs }));

  const send = useCallback(
    async (override) => {
      const text = override ?? input;
      if (!text.trim() && !file) return;
      setLoading(true);

      let userContent;
      if (file?.isImage) {
        userContent = [
          {
            type: "image",
            source: { type: "base64", media_type: file.mediaType, data: file.b64 },
          },
          {
            type: "text",
            text: text || "Analyze this image for steganography, hidden data, OSINT clues.",
          },
        ];
      } else if (file?.text) {
        userContent = `${text}\n\n[File: ${file.name}]\n\`\`\`\n${file.text.slice(0, 12000)}\n\`\`\``;
      } else if (file?.isBinary) {
        userContent = `${text}\n\n[Binary file: ${file.name}, ${(file.size / 1024).toFixed(1)}KB]\nSuggest analysis commands for this file type.`;
      } else {
        userContent = text;
      }

      const userMsg = {
        role: "user",
        content: userContent,
        display: text,
        fileName: file?.name,
        isImg: file?.isImage,
        imgB64: file?.b64,
        imgMime: file?.mediaType,
        ts: Date.now(),
      };
      const cur = sessions[domain] || [];
      const next = [...cur, userMsg];
      addMsgs(domain, next);
      setInput("");
      setFile(null);

      try {
        const r = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "claude-sonnet-4-20250514",
            max_tokens: 1000,
            system: SYSTEM_PROMPTS[domain],
            messages: next.map((m) => ({ role: m.role, content: m.content })),
          }),
        });
        const data = await r.json();
        const reply = data.content?.[0]?.text || "⚠️ No response.";
        const flags = extractFlags(reply);
        addMsgs(domain, [
          ...next,
          { role: "assistant", content: reply, display: reply, flags, ts: Date.now() },
        ]);
      } catch (e) {
        addMsgs(domain, [
          ...next,
          {
            role: "assistant",
            content: `Error: ${e.message}`,
            display: `❌ ${e.message}`,
            flags: [],
            ts: Date.now(),
          },
        ]);
      }
      setLoading(false);
    },
    [input, file, domain, sessions]
  );

  const handleFile = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const n = f.name;
    if (isImageFile(n)) {
      const b64 = await fileToBase64(f);
      setFile({ name: n, isImage: true, b64, mediaType: f.type || "image/png", size: f.size });
    } else if (isBinaryFile(n)) {
      setFile({ name: n, isBinary: true, size: f.size });
    } else if (f.size < 900000) {
      const text = await f.text();
      setFile({ name: n, text, size: f.size });
    } else {
      setFile({ name: n, isBinary: true, size: f.size });
    }
    fileRef.current.value = "";
  };

  const allFlags = msgs.filter((m) => m.flags?.length).flatMap((m) => m.flags);
  const allSessionFlags = Object.values(sessions).flatMap((ms) =>
    ms.filter((m) => m.flags?.length).flatMap((m) => m.flags)
  );

  const c = dom?.color;

  return (
    <div
      style={{
        fontFamily: "'JetBrains Mono',monospace",
        background: "#07070f",
        color: "#ddd",
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      {/* HEADER */}
      <div
        style={{
          padding: "7px 14px",
          borderBottom: "1px solid #181828",
          background: "#0c0c1a",
          display: "flex",
          alignItems: "center",
          gap: 10,
          flexShrink: 0,
        }}
      >
        <span style={{ fontSize: 16 }}>⚡</span>
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#00ff88", letterSpacing: 3 }}>
            CTF·AI·ASSISTANT
          </div>
          <div style={{ fontSize: 8, color: "#333", letterSpacing: 1 }}>
            v2 · CHAT MODE · AUTO-SAVE · VISION
          </div>
        </div>
        <div
          style={{
            flex: 1,
            display: "flex",
            gap: 4,
            flexWrap: "wrap",
            marginLeft: 10,
            overflow: "hidden",
          }}
        >
          {[...new Set(allFlags)].slice(0, 3).map((f, i) => (
            <FlagChip key={i} flag={f} color={c} />
          ))}
        </div>
        <button
          onClick={() => {
            if (window.confirm("Clear this domain's chat?")) addMsgs(domain, []);
          }}
          style={{
            padding: "3px 9px",
            background: "transparent",
            border: "1px solid #f8717133",
            borderRadius: 3,
            color: "#f87171",
            cursor: "pointer",
            fontSize: 9,
            fontFamily: "inherit",
          }}
        >
          🗑 Clear
        </button>
      </div>

      {/* DOMAIN TABS */}
      <div
        style={{
          display: "flex",
          overflowX: "auto",
          gap: 2,
          padding: "5px 6px",
          background: "#0c0c1a",
          borderBottom: "1px solid #181828",
          flexShrink: 0,
        }}
      >
        {DOMAINS.map((d) => (
          <button
            key={d.id}
            onClick={() => setDomain(d.id)}
            style={{
              padding: "4px 10px",
              borderRadius: 4,
              border: domain === d.id ? `1px solid ${d.color}` : "1px solid #1c1c2e",
              background: domain === d.id ? `${d.color}15` : "transparent",
              color: domain === d.id ? d.color : "#4a4a6a",
              cursor: "pointer",
              fontSize: 10,
              whiteSpace: "nowrap",
              fontFamily: "inherit",
              transition: "all 0.15s",
            }}
          >
            {d.icon} {d.label}
            {(sessions[d.id]?.filter((m) => m.role === "user").length || 0) > 0 && (
              <span
                style={{
                  marginLeft: 4,
                  fontSize: 8,
                  opacity: 0.5,
                  background: `${d.color}22`,
                  borderRadius: 8,
                  padding: "0 3px",
                }}
              >
                {sessions[d.id].filter((m) => m.role === "user").length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* BODY */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        {/* SIDEBAR */}
        <div
          style={{
            width: 188,
            flexShrink: 0,
            borderRight: "1px solid #181828",
            background: "#0b0b18",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div style={{ display: "flex", borderBottom: "1px solid #181828", flexShrink: 0 }}>
            {["tools", "flags"].map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                style={{
                  flex: 1,
                  padding: "6px 0",
                  border: "none",
                  background: tab === t ? `${c}12` : "transparent",
                  color: tab === t ? c : "#333",
                  cursor: "pointer",
                  fontSize: 9,
                  fontFamily: "inherit",
                  borderBottom: tab === t ? `2px solid ${c}` : "2px solid transparent",
                }}
              >
                {t === "tools" ? "⚡ TOOLS" : "🚩 FLAGS"}
              </button>
            ))}
          </div>

          <div style={{ flex: 1, overflow: "auto", padding: "8px 6px" }}>
            {tab === "tools" && (
              <>
                <div
                  style={{ fontSize: 8, color: "#2a2a4a", letterSpacing: 1, marginBottom: 5 }}
                >
                  {dom?.icon} {dom?.label?.toUpperCase()}
                </div>
                {(QUICK_TOOLS[domain] || []).map((t) => (
                  <button
                    key={t.label}
                    onClick={() => {
                      setInput(t.prompt);
                      taRef.current?.focus();
                    }}
                    style={{
                      display: "block",
                      width: "100%",
                      textAlign: "left",
                      padding: "6px 7px",
                      marginBottom: 3,
                      borderRadius: 3,
                      border: `1px solid ${c}20`,
                      background: "transparent",
                      color: c,
                      cursor: "pointer",
                      fontSize: 9.5,
                      fontFamily: "inherit",
                      lineHeight: 1.3,
                      transition: "all 0.1s",
                    }}
                    onMouseOver={(e) => (e.currentTarget.style.background = `${c}12`)}
                    onMouseOut={(e) => (e.currentTarget.style.background = "transparent")}
                  >
                    {t.label}
                  </button>
                ))}
                <div
                  style={{
                    marginTop: 10,
                    padding: 7,
                    background: "#080814",
                    borderRadius: 4,
                    border: `1px solid ${c}15`,
                    fontSize: 8,
                    color: "#222",
                    lineHeight: 1.9,
                  }}
                >
                  {activeDomainHint(domain)}
                </div>
              </>
            )}
            {tab === "flags" && (
              <>
                <div
                  style={{ fontSize: 8, color: "#00ff8866", letterSpacing: 1, marginBottom: 8 }}
                >
                  ALL CAPTURED FLAGS
                </div>
                {allSessionFlags.length === 0 && (
                  <div style={{ fontSize: 9, color: "#2a2a3a" }}>No flags found yet.</div>
                )}
                {[...new Set(allSessionFlags)].map((f, i) => (
                  <div
                    key={i}
                    onClick={() => navigator.clipboard?.writeText(f)}
                    style={{
                      padding: "5px 7px",
                      marginBottom: 4,
                      borderRadius: 3,
                      background: "#00ff8808",
                      border: "1px solid #00ff8825",
                      fontSize: 9,
                      color: "#00ff88",
                      cursor: "pointer",
                      wordBreak: "break-all",
                    }}
                    title="Click to copy"
                  >
                    {f}
                  </div>
                ))}
                <div style={{ marginTop: 10, fontSize: 8, color: "#333", lineHeight: 1.8 }}>
                  {DOMAINS.map((d) => {
                    const fc = (sessions[d.id] || [])
                      .filter((m) => m.flags?.length)
                      .flatMap((m) => m.flags).length;
                    if (!fc) return null;
                    return (
                      <div key={d.id}>
                        {d.icon} {d.label}:{" "}
                        <span style={{ color: d.color }}>{fc}</span>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {/* CHAT */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          {/* Messages */}
          <div style={{ flex: 1, overflow: "auto", padding: "12px 14px" }}>
            {msgs.length === 0 && <Welcome dom={dom} c={c} />}
            {msgs.map((m, i) => (
              <div
                key={i}
                style={{
                  marginBottom: 14,
                  display: "flex",
                  flexDirection: m.role === "user" ? "row-reverse" : "row",
                  gap: 8,
                  alignItems: "flex-start",
                }}
              >
                <div
                  style={{
                    width: 25,
                    height: 25,
                    borderRadius: "50%",
                    flexShrink: 0,
                    background: m.role === "user" ? "#14142a" : `${c}18`,
                    border: `1px solid ${m.role === "user" ? "#252545" : c + "55"}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 11,
                  }}
                >
                  {m.role === "user" ? "👤" : dom?.icon}
                </div>
                <div style={{ maxWidth: "82%", minWidth: 0 }}>
                  {m.fileName && (
                    <div
                      style={{
                        fontSize: 8,
                        color: "#555",
                        marginBottom: 4,
                        padding: "2px 7px",
                        background: "#111",
                        borderRadius: 3,
                        border: "1px solid #1e1e2e",
                        display: "inline-block",
                      }}
                    >
                      {m.isImg ? "🖼️" : "📄"} {m.fileName}
                    </div>
                  )}
                  {m.isImg && m.imgB64 && (
                    <img
                      src={`data:${m.imgMime};base64,${m.imgB64}`}
                      alt="uploaded"
                      style={{
                        maxWidth: 180,
                        maxHeight: 130,
                        borderRadius: 4,
                        display: "block",
                        marginBottom: 4,
                        border: `1px solid ${c}33`,
                      }}
                    />
                  )}
                  <div
                    style={{
                      background: m.role === "user" ? "#111128" : "#0c0c1c",
                      border:
                        m.role === "user" ? "1px solid #1e1e3a" : `1px solid ${c}28`,
                      borderRadius:
                        m.role === "user" ? "8px 2px 8px 8px" : "2px 8px 8px 8px",
                      padding: "9px 12px",
                    }}
                  >
                    {m.role === "user" ? (
                      <div
                        style={{
                          fontSize: 11,
                          color: "#9090c0",
                          whiteSpace: "pre-wrap",
                          lineHeight: 1.6,
                        }}
                      >
                        {m.display}
                      </div>
                    ) : (
                      <>
                        {m.flags?.map((f, fi) => (
                          <div
                            key={fi}
                            style={{
                              background: "#00ff880e",
                              border: "1px solid #00ff8840",
                              borderRadius: 4,
                              padding: "5px 10px",
                              marginBottom: 8,
                              display: "flex",
                              alignItems: "center",
                              gap: 8,
                            }}
                          >
                            <span>🚩</span>
                            <span
                              style={{ color: "#00ff88", fontSize: 12, fontWeight: 700, flex: 1 }}
                            >
                              {f}
                            </span>
                            <button
                              onClick={() => navigator.clipboard?.writeText(f)}
                              style={{
                                background: "transparent",
                                border: "1px solid #00ff8833",
                                borderRadius: 2,
                                color: "#00ff88",
                                cursor: "pointer",
                                fontSize: 8,
                                padding: "2px 6px",
                                fontFamily: "inherit",
                              }}
                            >
                              COPY
                            </button>
                          </div>
                        ))}
                        <MsgBody text={m.display} color={c} />
                      </>
                    )}
                  </div>
                  <div
                    style={{
                      fontSize: 8,
                      color: "#222",
                      marginTop: 2,
                      textAlign: m.role === "user" ? "right" : "left",
                    }}
                  >
                    {new Date(m.ts).toLocaleTimeString()}
                  </div>
                </div>
              </div>
            ))}
            {loading && (
              <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                <div
                  style={{
                    width: 25,
                    height: 25,
                    borderRadius: "50%",
                    background: `${c}18`,
                    border: `1px solid ${c}55`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 11,
                    flexShrink: 0,
                  }}
                >
                  {dom?.icon}
                </div>
                <div
                  style={{
                    background: "#0c0c1c",
                    border: `1px solid ${c}28`,
                    borderRadius: "2px 8px 8px 8px",
                    padding: "10px 14px",
                  }}
                >
                  <LoadingDots color={c} />
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* INPUT */}
          <div
            style={{
              borderTop: "1px solid #181828",
              padding: "9px 12px",
              background: "#0b0b18",
              flexShrink: 0,
            }}
          >
            {file && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 7,
                  padding: "4px 10px",
                  marginBottom: 7,
                  background: "#0e0e1e",
                  border: `1px solid ${c}33`,
                  borderRadius: 4,
                  fontSize: 9,
                }}
              >
                <span>{file.isImage ? "🖼️" : file.isBinary ? "⚙️" : "📄"}</span>
                <span style={{ color: c }}>{file.name}</span>
                {file.isImage && <span style={{ color: "#38bdf8" }}>→ Vision AI will analyze</span>}
                {file.isBinary && (
                  <span style={{ color: "#f59e0b" }}>→ Binary: commands suggested</span>
                )}
                {file.text && (
                  <span style={{ color: "#888" }}>{(file.text.length / 1024).toFixed(1)}KB text</span>
                )}
                <button
                  onClick={() => setFile(null)}
                  style={{
                    marginLeft: "auto",
                    background: "transparent",
                    border: "1px solid #f8717133",
                    borderRadius: 2,
                    color: "#f87171",
                    cursor: "pointer",
                    fontSize: 9,
                    padding: "1px 5px",
                    fontFamily: "inherit",
                  }}
                >
                  ✕
                </button>
              </div>
            )}
            <div style={{ display: "flex", gap: 7, alignItems: "flex-end" }}>
              <textarea
                ref={taRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.ctrlKey && e.key === "Enter") {
                    e.preventDefault();
                    send();
                  }
                }}
                placeholder={`[${dom?.label}] Ask AI, paste ciphertext/code/logs/challenge... (Ctrl+Enter to send)`}
                style={{
                  flex: 1,
                  minHeight: 65,
                  maxHeight: 150,
                  background: "#0e0e1c",
                  border: `1px solid ${c}38`,
                  borderRadius: 5,
                  color: "#b0b0c8",
                  padding: "8px 10px",
                  fontFamily: "inherit",
                  fontSize: 11,
                  resize: "vertical",
                  outline: "none",
                  boxSizing: "border-box",
                  lineHeight: 1.5,
                }}
              />
              <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                <button
                  onClick={() => fileRef.current?.click()}
                  title="Attach file (image/text/binary)"
                  style={{
                    padding: "7px 9px",
                    background: "transparent",
                    border: "1px solid #1c1c2e",
                    borderRadius: 4,
                    color: "#555",
                    cursor: "pointer",
                    fontSize: 13,
                  }}
                >
                  📎
                </button>
                <button
                  onClick={() => send()}
                  disabled={loading || (!input.trim() && !file)}
                  style={{
                    padding: "7px 14px",
                    background: loading ? "#111" : `${c}18`,
                    border: `1px solid ${loading ? "#222" : c}`,
                    borderRadius: 4,
                    color: loading ? "#333" : c,
                    cursor: loading ? "not-allowed" : "pointer",
                    fontSize: 12,
                    fontFamily: "inherit",
                    fontWeight: 700,
                    transition: "all 0.15s",
                  }}
                >
                  ⚡
                </button>
              </div>
            </div>
            <input
              type="file"
              ref={fileRef}
              onChange={handleFile}
              style={{ display: "none" }}
              accept=".txt,.log,.pcap,.cap,.bin,.exe,.elf,.py,.js,.php,.sql,.png,.jpg,.jpeg,.gif,.bmp,.webp,.wav,.mp3,.csv,.json,.xml,.md,*"
            />
            <div style={{ fontSize: 8, color: "#1e1e3a", marginTop: 4 }}>
              Ctrl+Enter · Chat memory: {msgs.filter((m) => m.role === "user").length} messages ·
              Auto-saved to browser
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;700&display=swap');
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 4px; height: 4px; }
        ::-webkit-scrollbar-track { background: #07070f; }
        ::-webkit-scrollbar-thumb { background: #181828; border-radius: 2px; }
        textarea::placeholder { color: #1e1e3a; font-style: italic; }
        @keyframes ctfBlink { 0%,100%{opacity:.15} 50%{opacity:1} }
        @keyframes ctfPop { 0%{transform:scale(.8);opacity:0} 100%{transform:scale(1);opacity:1} }
      `}</style>
    </div>
  );
}

function FlagChip({ flag, color }) {
  const [cp, setCp] = useState(false);
  return (
    <div
      onClick={() => {
        navigator.clipboard?.writeText(flag);
        setCp(true);
        setTimeout(() => setCp(false), 1500);
      }}
      style={{
        background: "#00ff880c",
        border: "1px solid #00ff8833",
        borderRadius: 4,
        padding: "2px 8px",
        color: "#00ff88",
        fontSize: 9,
        cursor: "pointer",
        maxWidth: 200,
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
        animation: "ctfPop 0.3s ease",
      }}
    >
      🚩 {cp ? "Copied!" : flag.length > 25 ? flag.slice(0, 22) + "…" : flag}
    </div>
  );
}

function Welcome({ dom, c }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        height: "100%",
        textAlign: "center",
        padding: 40,
      }}
    >
      <div style={{ fontSize: 48, marginBottom: 8 }}>{dom?.icon}</div>
      <div
        style={{ fontSize: 15, color: c, fontWeight: 700, letterSpacing: 2, marginBottom: 6 }}
      >
        {dom?.label?.toUpperCase()}
      </div>
      <div style={{ fontSize: 10, color: "#2a2a4a", maxWidth: 360, lineHeight: 1.9 }}>
        AI remembers full conversation context. Paste data, upload files, or use Quick Tools →
      </div>
      <div
        style={{
          marginTop: 16,
          padding: "10px 16px",
          background: "#0a0a16",
          border: `1px solid ${c}15`,
          borderRadius: 6,
          fontSize: 9,
          color: "#1e1e3a",
          lineHeight: 2.1,
          textAlign: "left",
        }}
      >
        <span style={{ color: c, opacity: 0.4 }}>v2 FEATURES:</span>
        <br />
        🧠 Chat memory — multi-step solving
        <br />
        👁️ Vision AI — analyze images directly
        <br />
        🐍 Exploit scripts — Python/pwntools
        <br />
        📋 One-click copy per code block
        <br />
        🚩 Auto flag detection &amp; collection
        <br />
        💾 All sessions auto-saved locally
      </div>
    </div>
  );
}

function activeDomainHint(id) {
  const hints = {
    crypto: "Base64·Hex·ROT·RSA·AES·XOR·Vigenere·Morse·Bacon·brainfuck",
    web: "SQLi·XSS·JWT·SSRF·SSTI·LFI·XXE·IDOR·Deserial·RCE",
    reverse: "x86·ARM·BOF·ROP·Format Str·Anti-Debug·Pwntools",
    stego: "LSB·EXIF·Audio·DCT·Whitespace·Polyglot·Appended",
    forensic: "Memory·NTFS·EXT4·Registry·Browser·Email·Docker",
    network: "PCAP·Wireshark·FTP·HTTP·DNS·SMB·WiFi·Scapy",
    log: "WinEvents·Apache·auth.log·Splunk·ELK·MITRE ATT&CK",
    osint: "Geo·Social·DNS·WHOIS·Dorks·Username·RevImg",
  };
  return hints[id] || "";
}
