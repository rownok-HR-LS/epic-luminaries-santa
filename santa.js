// Talk to Santa: one-minute voice + text call, then off to the wishlist.
(() => {
  const CALL_SECONDS = 60;
  const NEXT_URL = "wishlist.html?from=santa"; // change to the landing page's wishlist when it has one
  const API_TIMEOUT_MS = 15000;
  const ENDPOINT = (window.SANTA_CONFIG && window.SANTA_CONFIG.endpoint) || "";

  const $ = (id) => document.getElementById(id);
  const intro = $("intro"), call = $("call"), farewell = $("farewell");
  const orb = $("orb"), chip = $("state-chip"), timerEl = $("timer"), ring = $("timer-progress");
  const capSanta = $("caption-santa"), capYou = $("caption-you");
  const micBtn = $("mic"), micLabel = $("mic-label"), typeForm = $("type-form"), typeInput = $("type-input");
  const voiceNote = $("voice-note");

  const TEXT = {
    en: {
      greet: (n) => `Ho ho ho! Hello, ${n}! It's Santa, calling all the way from the North Pole. What would you like to talk about?`,
      bye: (n) => `Oh my, the reindeer are stamping their hooves, ${n}! I have to fly. But my wise old friends at Epic Luminaries would love to talk with you. Merry Christmas!`,
      states: { idle: "On the line", listening: "Listening", thinking: "Thinking", speaking: "Speaking", connecting: "Connecting" },
      tap: "Tap to talk", stop: "Listening… tap to send",
      noVoiceIn: "Voice input isn't available in this browser, so type to Santa below. Chrome or Edge lets you talk out loud.",
      micBlocked: "Your microphone is blocked. Allow it in the address bar, or type to Santa below.",
      noVoiceOut: "",
    },
    bn: {
      greet: (n) => `হো হো হো! হ্যালো, ${n}! আমি সান্তা, উত্তর মেরু থেকে ফোন করছি। বলো তো, কী নিয়ে গল্প করবে?`,
      bye: (n) => `ওহ, আমার হরিণেরা তাড়া দিচ্ছে, ${n}! এখন উড়ে যেতে হবে। কিন্তু Epic Luminaries-এ আমার জ্ঞানী বন্ধুরা তোমার সাথে কথা বলতে চায়। মেরি ক্রিসমাস!`,
      states: { idle: "লাইনে আছেন", listening: "শুনছেন", thinking: "ভাবছেন", speaking: "বলছেন", connecting: "সংযোগ হচ্ছে" },
      tap: "কথা বলতে চাপুন", stop: "শুনছি… পাঠাতে চাপুন",
      noVoiceIn: "এই ব্রাউজারে ভয়েস ইনপুট নেই, তাই নিচে টাইপ করুন। Chrome বা Edge-এ মুখে বলা যায়।",
      micBlocked: "মাইক্রোফোন বন্ধ আছে। অ্যাড্রেস বারে অনুমতি দিন, অথবা টাইপ করুন।",
      noVoiceOut: "এই ডিভাইসে বাংলা ভয়েস নেই, তাই সান্তার কথা লেখায় দেখানো হচ্ছে।",
    },
  };

  // Scripted replies, used when the AI is not configured or does not answer in time.
  const SCRIPT = {
    en: [
      [/real|robot|\bai\b|fake|computer/i, "Ho ho ho! I'm Santa as Epic Luminaries imagines him, an AI character. But the kindness you share at Christmas is very real. What kind thing will you do this week?"],
      [/gift|present|want|wish|toy|bring|get me/i, "Ho ho ho, what a lovely wish! I've asked the elves to write it down in the big book. What else makes you happy at Christmas?"],
      [/reindeer|rudolph|sleigh|fly/i, "The reindeer are wonderful! Rudolph's nose is extra bright this year, and Dasher keeps showing off. Which reindeer is your favourite?"],
      [/elf|elves|workshop|make/i, "The elves are busy painting toy trains and wrapping a mountain of presents. They sing while they work! What would you make if you were an elf?"],
      [/mrs|wife/i, "Mrs. Claus says hello! She's baking her famous gingerbread right now, and the whole workshop smells sweet. Do you like gingerbread?"],
      [/cookie|milk|eat|food|hungry|cake/i, "Cookies and milk are my favourite fuel for the long ride! Chocolate chip is hard to beat. What treat would you leave out for me?"],
      [/nice|naughty|good|list|behave/i, "I've checked my list, and I can see you're trying your best. Being kind to others is the best thing of all. Who have you helped lately?"],
      [/snow|cold|north pole|weather/i, "It's snowing softly here at the North Pole, and the stars are bright. Is it cold where you are tonight?"],
      [/sad|scared|hurt|afraid|lonely/i, "I'm sorry you feel that way. Please talk to a parent, teacher or another grown-up you trust right away. They care about you, and so do I."],
      [/hello|hi\b|hey|how are you/i, "Ho ho ho, I'm jolly as ever, thank you for asking! Getting ready for the big night. How are you feeling about Christmas?"],
    ],
    enDefault: [
      "Ho ho ho! That's wonderful to hear. Tell me, what's your favourite thing about Christmas?",
      "My, my, you have a lot to say, and I love it! What song makes you feel the most Christmassy?",
      "That made me chuckle into my beard! What would you like to ask the elves?",
      "Ho ho ho! Christmas is all about sharing joy. Who would you like to surprise this year?",
    ],
    bn: [
      [/সত্যি|রোবট|এআই|ai/i, "হো হো হো! আমি Epic Luminaries-এর কল্পনার সান্তা, একটা এআই চরিত্র। কিন্তু ক্রিসমাসের ভালোবাসা একদম সত্যি! এই সপ্তাহে তুমি কার জন্য ভালো কিছু করবে?"],
      [/উপহার|গিফট|চাই|খেলনা|ইচ্ছা/i, "হো হো হো, কী সুন্দর ইচ্ছা! এলফদের বলেছি বড় খাতায় লিখে রাখতে। ক্রিসমাসে আর কী তোমাকে খুশি করে?"],
      [/হরিণ|রুডলফ|স্লেজ/i, "আমার হরিণেরা দারুণ! এবার রুডলফের নাক আরও উজ্জ্বল। তোমার প্রিয় কোনটা?"],
      [/মন খারাপ|ভয়|কষ্ট|একা/i, "শুনে খারাপ লাগছে। এখনই বাবা-মা, শিক্ষক বা বিশ্বাসী কোনো বড়দের সাথে কথা বলো। তারা তোমাকে ভালোবাসে, আমিও।"],
      [/হ্যালো|হাই|কেমন/i, "হো হো হো, আমি খুব ভালো আছি! বড় রাতের প্রস্তুতি চলছে। তুমি কেমন আছো?"],
    ],
    bnDefault: [
      "হো হো হো! শুনে খুব ভালো লাগলো। বলো তো, ক্রিসমাসের কোন জিনিসটা তোমার সবচেয়ে প্রিয়?",
      "বাহ, দারুণ বলেছো! এলফদের কিছু জিজ্ঞেস করতে চাও?",
      "হো হো হো! ক্রিসমাস মানে আনন্দ ভাগ করে নেওয়া। এবার কাকে চমকে দিতে চাও?",
    ],
  };
  let defaultTurn = 0;
  function scriptedReply(text, lang) {
    for (const [re, line] of SCRIPT[lang]) if (re.test(text)) return line;
    const pool = SCRIPT[lang + "Default"];
    return pool[defaultTurn++ % pool.length];
  }

  // ---------- state ----------
  let name = "friend", lang = "en", t = TEXT.en;
  let history = [];
  let endAt = 0, tick = null, ended = false;
  let pending = null; // AbortController for the in-flight reply
  let lastInputWasVoice = false;
  let speakToken = 0;

  // ---------- portraits ----------
  const tpl = $("santa-tpl");
  document.querySelectorAll(".portrait").forEach((p) => p.appendChild(tpl.content.cloneNode(true)));

  function setState(s) {
    orb.dataset.state = s;
    call.dataset.live = s;
    chip.textContent = t.states[s] || s;
  }

  // ---------- lip sync ----------
  // Santa's mouth follows the letters he is saying. Each letter maps to a mouth shape (viseme):
  // m/b/p close the lips, f/v touch the teeth, o/u/w round them, a opens wide, the rest sit half open.
  // Timing comes from the voice's word boundaries when the browser sends them, otherwise from an
  // estimate that is re-measured after every sentence.
  const lips = (() => {
    const PAUSE = { " ": 0.6, ",": 4, ";": 4, ":": 4, ".": 6, "!": 6, "?": 6, "।": 6, "—": 3, "-": 1 };
    const BN = { a: "অআা", e: "ইঈিীএঐেৈয়", o: "উঊুূওঔোৌ", m: "পবভম", f: "ফ" };
    let unit = 64;           // ms per letter at rate 1
    let raf = 0, vis = [], cum = [], rate = 1;
    let anchorIdx = 0, anchorAt = 0, capIdx = Infinity, sawBoundary = false, startedAt = 0;
    let shown = "rest", shownAt = 0, owner = 0;

    function visemeOf(ch, prev) {
      if (PAUSE[ch] !== undefined || /\s/.test(ch)) return "rest";
      const c = ch.toLowerCase();
      if ("mbp".includes(c)) return "m";
      if ("fv".includes(c)) return "f";
      if ("ouwq".includes(c)) return "o";
      if (c === "r") return "o";
      if (c === "a") return "a";
      if (c === "h") return prev === "rest" ? "a" : "e";
      if (/[a-z]/.test(c)) return "e";
      for (const k in BN) if (BN[k].includes(ch)) return k;
      if (ch === "্") return null;              // Bangla hasant: no sound of its own
      if (/[\u0980-\u09FF]/.test(ch)) return "a"; // other Bangla letters carry the inherent vowel
      return "e";
    }

    function prepare(text) {
      vis = []; cum = [];
      let total = 0, prev = "rest";
      for (const ch of text) {
        const v = visemeOf(ch, prev);
        const w = v === null ? 0 : PAUSE[ch] ?? (v === "rest" ? 0.6 : 1);
        vis.push(v || prev);
        total += w;
        cum.push(total);
        prev = v || prev;
      }
      return total;
    }

    function show(v, now) {
      if (v === shown) return;
      if (now - shownAt < 55 && v !== "rest") return; // hold each shape a moment, no flicker
      shown = v; shownAt = now;
      orb.dataset.viseme = v;
    }

    function frame(now) {
      const base = anchorIdx > 0 ? cum[anchorIdx - 1] : 0;
      const target = base + ((now - anchorAt) * rate) / unit;
      let i = anchorIdx;
      while (i < cum.length - 1 && cum[i] < target) i++;
      if (i >= capIdx) {
        // speech is slower than the estimate: keep the word's last shape briefly, then rest
        show(now - anchorAt > 900 ? "rest" : vis[Math.max(anchorIdx, capIdx - 1)], now);
      } else if (target > cum[cum.length - 1]) {
        show("rest", now);
      } else {
        show(vis[i], now);
      }
      raf = requestAnimationFrame(frame);
    }

    return {
      start(text, r, who) {
        cancelAnimationFrame(raf);
        owner = who;
        rate = r || 1;
        prepare(text);
        anchorIdx = 0; capIdx = Infinity; sawBoundary = false;
        anchorAt = startedAt = performance.now();
        raf = requestAnimationFrame(frame);
      },
      word(charIndex, charLength, text) {
        const now = performance.now();
        if (sawBoundary && charIndex > anchorIdx) {
          // re-measure speed from the last word to this one
          const units = (cum[charIndex - 1] ?? 0) - (anchorIdx > 0 ? cum[anchorIdx - 1] : 0);
          const ms = now - anchorAt;
          if (units > 0 && ms > 80) unit = Math.min(120, Math.max(35, unit * 0.6 + ((ms * rate) / units) * 0.4));
        }
        sawBoundary = true;
        anchorIdx = Math.min(charIndex, cum.length - 1);
        anchorAt = now;
        const len = charLength || (text.slice(charIndex).search(/[\s,.!?;:।]/) + 1 || text.length - charIndex);
        capIdx = Math.min(cum.length, charIndex + len);
      },
      stop(measured, who) {
        if (who !== owner) return; // a newer sentence owns the mouth now
        cancelAnimationFrame(raf);
        if (measured && !sawBoundary && cum.length) {
          const ms = performance.now() - startedAt;
          const units = cum[cum.length - 1];
          if (units > 0 && ms > 400) unit = Math.min(120, Math.max(35, unit * 0.5 + ((ms * rate) / units) * 0.5));
        }
        shown = "rest";
        orb.dataset.viseme = "rest";
      },
    };
  })();

  // ---------- speech out ----------
  const synth = "speechSynthesis" in window ? window.speechSynthesis : null;
  let voices = [];
  function loadVoices() { voices = synth ? synth.getVoices() : []; }
  if (synth) { loadVoices(); synth.addEventListener?.("voiceschanged", loadVoices); }

  function pickVoice() {
    if (!voices.length) loadVoices();
    if (lang === "bn") return voices.find((v) => /^bn/i.test(v.lang)) || null;
    const en = voices.filter((v) => /^en/i.test(v.lang));
    const prefs = [/Google UK English Male/i, /Daniel/i, /George/i, /Ryan|Guy|Christopher|Davis|Andrew|Brian/i, /David|Mark|James|Alex/i, /male/i];
    for (const p of prefs) {
      const v = en.find((x) => p.test(x.name) && !/female/i.test(x.name));
      if (v) return v;
    }
    return en[0] || null;
  }

  function speak(text) {
    const token = ++speakToken;
    return new Promise((resolve) => {
      const words = text.split(/\s+/).length;
      const guess = Math.max(2500, words * 420);
      let done = false;
      let spoke = false;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(guard);
        lips.stop(spoke && token === speakToken, token);
        resolve(token === speakToken);
      };
      const guard = setTimeout(finish, guess + 6000);
      const voice = synth && pickVoice();
      if (!voice) {
        // No voice for this language: show the words, move the lips at a natural pace.
        if (lang === "bn" && t.noVoiceOut) showNote(t.noVoiceOut);
        lips.start(text, 0.9, token);
        setTimeout(finish, guess);
        return;
      }
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.voice = voice;
      u.lang = voice.lang;
      u.pitch = lang === "en" ? 0.8 : 0.95;
      u.rate = lang === "en" ? 0.95 : 0.9;
      u.onstart = () => { if (token === speakToken) { spoke = true; lips.start(text, u.rate, token); } };
      u.onboundary = (e) => { if (token === speakToken && e.name !== "sentence") lips.word(e.charIndex, e.charLength, text); };
      u.onend = finish;
      u.onerror = finish;
      synth.speak(u);
    });
  }

  async function santaSays(text) {
    capSanta.textContent = text;
    capSanta.classList.toggle("bn", lang === "bn");
    setState("speaking");
    const stillCurrent = await speak(text);
    if (ended || !stillCurrent) return;
    setState("idle");
    if (lastInputWasVoice && recognition && secondsLeft() > 4) startListening();
  }

  // ---------- speech in ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition = null, listening = false, heard = "";
  if (SR) {
    recognition = new SR();
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (e) => {
      let interim = "", final = "";
      for (const r of e.results) (r.isFinal ? (final += r[0].transcript) : (interim += r[0].transcript));
      heard = (final || interim).trim();
      capYou.textContent = heard;
      capYou.classList.toggle("interim", !final);
    };
    recognition.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        showNote(t.micBlocked);
        lastInputWasVoice = false;
      }
    };
    recognition.onend = () => {
      const text = heard;
      heard = "";
      setListening(false);
      if (ended) return;
      if (text) send(text, true);
      else if (orb.dataset.state === "listening") setState("idle");
    };
  }

  function setListening(on) {
    listening = on;
    micBtn.setAttribute("aria-pressed", String(on));
    micLabel.textContent = on ? t.stop : t.tap;
  }
  function startListening() {
    if (!recognition || listening || ended) return;
    if (synth) synth.cancel();
    speakToken++;
    heard = "";
    capYou.textContent = "";
    recognition.lang = lang === "bn" ? "bn-BD" : "en-US";
    try {
      recognition.start();
      setListening(true);
      setState("listening");
    } catch { /* already started */ }
  }
  function stopListening() {
    if (recognition && listening) recognition.stop();
  }

  // ---------- conversation ----------
  async function send(text, viaVoice) {
    text = text.trim().slice(0, 200);
    if (!text || ended) return;
    lastInputWasVoice = viaVoice;
    capYou.textContent = text;
    capYou.classList.remove("interim");
    history.push({ role: "user", content: text });
    setState("thinking");
    if (synth) synth.cancel();
    speakToken++;
    pending?.abort();
    const ctl = (pending = new AbortController());
    const timeout = setTimeout(() => ctl.abort(), API_TIMEOUT_MS);
    let reply = "";
    try {
      const payload = { action: "santa", name, lang, messages: history };
      const res = ENDPOINT
        ? await fetch(ENDPOINT, {
            method: "POST",
            headers: { "content-type": "text/plain;charset=utf-8" }, // simple request: no CORS preflight
            body: JSON.stringify(payload),
            signal: ctl.signal,
          })
        : location.hostname.endsWith("github.io")
          ? null // GitHub Pages has no api/ routes: use the scripted replies
          : await fetch("api/santa", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify(payload),
              signal: ctl.signal,
            });
      if (res && res.ok) reply = (await res.json()).reply || "";
    } catch { /* fall back below */ }
    clearTimeout(timeout);
    if (ended || ctl !== pending) return;
    pending = null;
    if (!reply) reply = scriptedReply(text, lang);
    history.push({ role: "assistant", content: reply });
    santaSays(reply);
  }

  // ---------- timer ----------
  const secondsLeft = () => Math.max(0, (endAt - Date.now()) / 1000);
  function renderTimer() {
    const left = secondsLeft();
    const s = Math.ceil(left);
    timerEl.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    ring.style.strokeDashoffset = String(100 - (left / CALL_SECONDS) * 100);
    const low = left <= 10;
    timerEl.classList.toggle("low", low);
    ring.parentElement.classList.toggle("low", low);
    if (left <= 0) endCall();
  }

  // ---------- call lifecycle ----------
  function showNote(msg) {
    if (!msg) return;
    voiceNote.textContent = msg;
    voiceNote.hidden = false;
  }

  function startCall(n, l) {
    name = n; lang = l; t = TEXT[l];
    document.documentElement.lang = l === "bn" ? "bn" : "en";
    try { sessionStorage.setItem("santa_name", name); sessionStorage.setItem("santa_lang", lang); } catch {}
    // Unlock speech on this user gesture (mobile browsers need it).
    if (synth) { const u = new SpeechSynthesisUtterance(""); u.volume = 0; synth.speak(u); }
    intro.hidden = true;
    call.hidden = false;
    document.body.dataset.phase = "call";
    window.Jingle?.stop(); // the music is for the home page only
    micLabel.textContent = t.tap;
    typeInput.placeholder = l === "bn" ? "অথবা সান্তাকে লিখুন" : "Or type to Santa";
    if (l === "bn") $("end").textContent = "কল শেষ করুন";
    if (!recognition) { micBtn.disabled = true; showNote(t.noVoiceIn); }
    setState("connecting");
    endAt = Date.now() + CALL_SECONDS * 1000;
    tick = setInterval(renderTimer, 250);
    renderTimer();
    const greet = t.greet(name);
    history.push({ role: "assistant", content: greet });
    lastInputWasVoice = !!recognition; // invite a spoken answer after the greeting
    setTimeout(() => santaSays(greet), 700);
  }

  async function endCall() {
    if (ended) return;
    ended = true;
    clearInterval(tick);
    pending?.abort();
    stopListening();
    if (synth) synth.cancel();
    micBtn.disabled = true;
    typeInput.disabled = true;
    const bye = t.bye(name);
    capSanta.textContent = bye;
    capYou.textContent = "";
    setState("speaking");
    const speech = speak(bye);
    const maxWait = new Promise((r) => setTimeout(r, 11000));
    await Promise.race([speech, maxWait]);
    // Show the farewell card briefly, then move on.
    farewell.hidden = false;
    const bar = $("farewell-bar");
    const ms = 2600;
    bar.animate([{ width: "0%" }, { width: "100%" }], { duration: ms, fill: "forwards", easing: "linear" });
    setTimeout(() => location.assign(NEXT_URL), ms);
  }

  // ---------- events ----------
  $("call-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const raw = $("first-name").value.replace(/[^\p{L}\p{M} '-]/gu, "").trim().slice(0, 30);
    if (!raw) { $("first-name").focus(); return; }
    const first = raw.split(/\s+/)[0];
    startCall(first.charAt(0).toUpperCase() + first.slice(1), $("lang").value);
  });

  micBtn.addEventListener("click", () => (listening ? stopListening() : startListening()));

  typeForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const v = typeInput.value;
    typeInput.value = "";
    heard = "";
    stopListening();
    send(v, false);
  });

  $("end").addEventListener("click", endCall);
  $("go-now").setAttribute("href", NEXT_URL);
})();
