(function() {
  const ALL_LANGUAGES = {};
  Object.keys(window.CLASSIC_LANGUAGES || {}).forEach(k => {
    ALL_LANGUAGES[k] = Object.assign({ group: "classic" }, window.CLASSIC_LANGUAGES[k]);
  });
  Object.keys(window.NEW_LANGUAGES || {}).forEach(k => {
    ALL_LANGUAGES[k] = Object.assign({ group: "new" }, window.NEW_LANGUAGES[k]);
  });

  // Snapshot defaults for "Reset defaults"
  const DEFAULT_STATES = {};
  Object.keys(ALL_LANGUAGES).forEach(k => {
    DEFAULT_STATES[k] = {
      sample: ALL_LANGUAGES[k].sample,
      rules: ALL_LANGUAGES[k].rules.map(r => ({
        enabled: r.enabled,
        colors: r.colors ? r.colors.map(c => Object.assign({}, c)) : null
      }))
    };
  });

  let currentLangKey = "french";
  let availableVoices = [];

  // DOM Elements
  const pageTitle = document.getElementById("page-title");
  const masterLabel = document.getElementById("master-label");
  const masterToggle = document.getElementById("master-toggle");
  const russianItalicsWrap = document.getElementById("russian-italics-wrap");
  const russianItalicsToggle = document.getElementById("russian-italics-toggle");
  const rulesList = document.getElementById("rules-list");
  const renderedOutput = document.getElementById("rendered-output");
  const langNotes = document.getElementById("lang-notes");
  const sourceEditor = document.getElementById("source-editor");

  // TTS Elements
  const ttsPlayBtn = document.getElementById("tts-play-btn");
  const ttsPauseBtn = document.getElementById("tts-pause-btn");
  const ttsStopBtn = document.getElementById("tts-stop-btn");
  const ttsSpeedSlider = document.getElementById("tts-speed");
  const ttsSpeedVal = document.getElementById("tts-speed-val");
  const ttsVoiceSelect = document.getElementById("tts-voice");
  const ttsStatus = document.getElementById("tts-status");

  const speechSupported = "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";

  function escapeHtml(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function applyRuleSafely(html, rule, colorMap) {
    const parts = html.split(/(<[^>]+>)/g);
    for (let i = 0; i < parts.length; i++) {
      if (!parts[i].startsWith("<")) {
        parts[i] = rule.apply(parts[i], colorMap);
      }
    }
    return parts.join("");
  }

  // ── Theme Switcher ──────────────────────────────────────────
  document.querySelectorAll(".theme-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const theme = btn.dataset.themeVal;
      document.documentElement.setAttribute("data-theme", theme);
      document.querySelectorAll(".theme-btn").forEach(b => b.classList.toggle("active", b === btn));
    });
  });

  // ── Rules & Live Colour Pickers ─────────────────────────────
  function syncCssVars(lang) {
    lang.rules.forEach(r => {
      if (!r.colors) return;
      r.colors.forEach(c => {
        if (c.cssVar) {
          document.documentElement.style.setProperty(c.cssVar, c.val);
        }
      });
    });
  }

  function renderRules() {
    const lang = ALL_LANGUAGES[currentLangKey];
    syncCssVars(lang);
    rulesList.innerHTML = "";

    russianItalicsWrap.hidden = !lang.hasItalicToggle;

    lang.rules.forEach(rule => {
      const row = document.createElement("div");
      row.className = "rule-item";

      const left = document.createElement("label");
      left.className = "rule-left";

      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = rule.enabled;
      cb.addEventListener("change", () => {
        rule.enabled = cb.checked;
        renderText();
      });

      const span = document.createElement("span");
      span.textContent = rule.label;

      left.appendChild(cb);
      left.appendChild(span);

      const swatches = document.createElement("div");
      swatches.className = "rule-swatches";

      if (rule.colors && rule.colors.length > 0) {
        rule.colors.forEach(cObj => {
          const sg = document.createElement("div");
          sg.className = "swatch-group";

          const lbl = document.createElement("span");
          lbl.textContent = cObj.label;

          const picker = document.createElement("input");
          picker.type = "color";
          picker.value = cObj.val;
          picker.addEventListener("input", () => {
            cObj.val = picker.value;
            if (cObj.cssVar) {
              document.documentElement.style.setProperty(cObj.cssVar, cObj.val);
            }
            renderText();
          });

          sg.appendChild(lbl);
          sg.appendChild(picker);
          swatches.appendChild(sg);
        });
      }

      row.appendChild(left);
      row.appendChild(swatches);
      rulesList.appendChild(row);
    });
  }

  function renderText() {
    const lang = ALL_LANGUAGES[currentLangKey];
    const masterOn = masterToggle.checked;
    const rawText = sourceEditor.value;

    renderedOutput.dir = lang.dir || "ltr";
    renderedOutput.className = "reader-box" +
      (lang.isCJK ? " cjk" : "") +
      (lang.hasItalicToggle && russianItalicsToggle.checked ? " russian-italic" : "");

    if (!masterOn) {
      renderedOutput.innerHTML = escapeHtml(rawText);
      return;
    }

    if (typeof lang.customRender === "function") {
      const onMap = {};
      lang.rules.forEach(r => { onMap[r.id] = r.enabled; });
      renderedOutput.innerHTML = lang.customRender(rawText, onMap, {
        russianItalic: russianItalicsToggle.checked
      });
      return;
    }

    let html = escapeHtml(rawText);
    lang.rules.forEach(rule => {
      if (rule.enabled) {
        const colorMap = {};
        if (rule.colors) rule.colors.forEach(c => { colorMap[c.key] = c.val; });
        html = applyRuleSafely(html, rule, colorMap);
      }
    });
    renderedOutput.innerHTML = html;
  }

  // ── Web Speech TTS Engine ───────────────────────────────────
  function updateTtsButtons(state) {
    if (!speechSupported) {
      ttsPlayBtn.disabled = true;
      ttsPauseBtn.disabled = true;
      ttsStopBtn.disabled = true;
      return;
    }
    if (state === "playing") {
      ttsPlayBtn.disabled = true;
      ttsPauseBtn.disabled = false;
      ttsPauseBtn.textContent = "⏸ Pause";
      ttsStopBtn.disabled = false;
    } else if (state === "paused") {
      ttsPlayBtn.disabled = false;
      ttsPlayBtn.textContent = "▶ Resume";
      ttsPauseBtn.disabled = true;
      ttsStopBtn.disabled = false;
    } else {
      ttsPlayBtn.disabled = false;
      ttsPlayBtn.textContent = "▶ Play";
      ttsPauseBtn.disabled = true;
      ttsPauseBtn.textContent = "⏸ Pause";
      ttsStopBtn.disabled = true;
    }
  }

  function stopTts() {
    if (!speechSupported) return;
    window.speechSynthesis.cancel();
    updateTtsButtons("idle");
  }

  function populateVoices() {
    if (!speechSupported) {
      ttsStatus.textContent = "Text-to-speech is not supported in this browser.";
      updateTtsButtons("idle");
      return;
    }

    availableVoices = window.speechSynthesis.getVoices();
    const lang = ALL_LANGUAGES[currentLangKey];
    const prefix = (lang.langCode || "en").split("-")[0].toLowerCase();

    const matching = availableVoices.filter(v =>
      v.lang.toLowerCase().split("-")[0] === prefix
    );

    ttsVoiceSelect.innerHTML = "";
    const autoOpt = document.createElement("option");
    autoOpt.value = "";
    autoOpt.textContent = matching.length > 0
      ? `Automatic (${lang.langCode})`
      : `System default (no ${lang.name} voice found)`;
    ttsVoiceSelect.appendChild(autoOpt);

    matching.sort((a, b) => {
      const pref = lang.langCode.toLowerCase();
      if (a.lang.toLowerCase() === pref) return -1;
      if (b.lang.toLowerCase() === pref) return 1;
      return a.name.localeCompare(b.name);
    });

    matching.forEach(v => {
      const opt = document.createElement("option");
      opt.value = v.voiceURI;
      opt.textContent = `${v.name} (${v.lang})`;
      ttsVoiceSelect.appendChild(opt);
    });

    if (availableVoices.length > 0 && matching.length === 0) {
      ttsStatus.textContent = `Note: No dedicated ${lang.name} (${lang.langCode}) voice detected on this device; your browser will use its fallback voice.`;
    } else {
      ttsStatus.textContent = "";
    }
  }

  function getSpeakableText() {
    const lang = ALL_LANGUAGES[currentLangKey];
    let text = sourceEditor.value.trim();
    // For Mandarin dual-track mode, filter out Latin/Pinyin lines so TTS reads only Hanzi
    if (lang.stripPinyinForTTS) {
      const lines = text.split(/\r?\n/);
      const hanziLines = lines.filter(line => /[\u4e00-\u9fff]/.test(line));
      if (hanziLines.length > 0) text = hanziLines.join("\n");
    }
    return text;
  }

  function playTts() {
    if (!speechSupported) return;
    const synth = window.speechSynthesis;

    if (synth.paused) {
      synth.resume();
      updateTtsButtons("playing");
      return;
    }

    stopTts();
    const text = getSpeakableText();
    if (!text) return;

    const lang = ALL_LANGUAGES[currentLangKey];
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang.langCode || "en-GB";
    utterance.rate = parseFloat(ttsSpeedSlider.value) || 1.0;

    if (ttsVoiceSelect.value) {
      const chosen = availableVoices.find(v => v.voiceURI === ttsVoiceSelect.value);
      if (chosen) utterance.voice = chosen;
    }

    utterance.onstart = () => updateTtsButtons("playing");
    utterance.onend = () => updateTtsButtons("idle");
    utterance.onerror = () => updateTtsButtons("idle");

    synth.speak(utterance);
    updateTtsButtons("playing");
  }

  ttsPlayBtn.addEventListener("click", playTts);
  ttsPauseBtn.addEventListener("click", () => {
    if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
      window.speechSynthesis.pause();
      updateTtsButtons("paused");
    }
  });
  ttsStopBtn.addEventListener("click", stopTts);
  ttsSpeedSlider.addEventListener("input", () => {
    ttsSpeedVal.textContent = parseFloat(ttsSpeedSlider.value).toFixed(1) + "×";
  });

  if (speechSupported) {
    window.speechSynthesis.addEventListener("voiceschanged", populateVoices);
  }

  // ── Language Selection & Init ───────────────────────────────
  function selectLanguage(key) {
    stopTts();
    currentLangKey = key;
    const lang = ALL_LANGUAGES[key];

    document.querySelectorAll(".lang-btn[data-lang]").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.lang === key);
    });

    pageTitle.textContent = `ColourReader: ${lang.name}`;
    masterLabel.textContent = `Colour ${lang.name} (master switch)`;
    langNotes.textContent = lang.notes || "";
    sourceEditor.value = lang.sample;
    sourceEditor.dir = lang.dir || "ltr";

    populateVoices();
    renderRules();
    renderText();
  }

  function init() {
    const classicBar = document.getElementById("lang-bar-classic");
    const newBar = document.getElementById("lang-bar-new");

    Object.keys(ALL_LANGUAGES).forEach(key => {
      const lang = ALL_LANGUAGES[key];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "lang-btn";
      btn.dataset.lang = key;
      btn.textContent = lang.name;
      btn.addEventListener("click", () => selectLanguage(key));

      if (lang.group === "classic") classicBar.appendChild(btn);
      else newBar.appendChild(btn);
    });

    masterToggle.addEventListener("change", renderText);
    russianItalicsToggle.addEventListener("change", renderText);
    sourceEditor.addEventListener("input", renderText);

    document.getElementById("reset-btn").addEventListener("click", () => {
      stopTts();
      const lang = ALL_LANGUAGES[currentLangKey];
      const def = DEFAULT_STATES[currentLangKey];
      lang.sample = def.sample;
      lang.rules.forEach((r, i) => {
        r.enabled = def.rules[i].enabled;
        if (r.colors && def.rules[i].colors) {
          r.colors.forEach((c, ci) => { c.val = def.rules[i].colors[ci].val; });
        }
      });
      masterToggle.checked = true;
      russianItalicsToggle.checked = false;
      sourceEditor.value = lang.sample;
      renderRules();
      renderText();
    });

    selectLanguage("french");
  }

  window.addEventListener("pagehide", stopTts);
  init();
})();

