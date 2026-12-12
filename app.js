(function() {
  const APP_BUILD = "2026-12-11d";
  const STORAGE_KEY = "colourreader-prefs-v1";

  const LANG_ACCENTS = {
    french: "#3b82f6",
    spanish: "#f59e0b",
    italian: "#22c55e",
    portuguese: "#eab308",
    russian: "#ff4757",
    japanese: "#06b6d4",
    german: "#a855f7",
    korean: "#ec4899",
    welsh: "#14b8a6",
    arabic: "#10b981",
    mandarin: "#f43f5e",
    greek: "#38bdf8",
    swedish: "#facc15",
    thai: "#8b5cf6",
    turkish: "#f97316"
  };

  const HERO_SVGS = {
    play: `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>`,
    pause: `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>`,
    star: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
    check: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`
  };

  const ALL_LANGUAGES = {};
  Object.keys(window.CLASSIC_LANGUAGES || {}).forEach(k => {
    ALL_LANGUAGES[k] = Object.assign({ group: "classic" }, window.CLASSIC_LANGUAGES[k]);
  });
  Object.keys(window.NEW_LANGUAGES || {}).forEach(k => {
    ALL_LANGUAGES[k] = Object.assign({ group: "new" }, window.NEW_LANGUAGES[k]);
  });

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

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  let prefs = loadPrefs();
  if (!prefs.piles) prefs.piles = {};
  if (!prefs.languages) prefs.languages = {};

  function savePrefs() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch (e) {
      console.warn("Could not save preferences:", e);
    }
  }

  Object.keys(ALL_LANGUAGES).forEach(k => {
    const savedLang = prefs.languages && prefs.languages[k];
    if (!savedLang) return;
    if (typeof savedLang.sample === "string") {
      ALL_LANGUAGES[k].sample = savedLang.sample;
    }
    if (savedLang.rules) {
      ALL_LANGUAGES[k].rules.forEach(r => {
        const sr = savedLang.rules[r.id];
        if (!sr) return;
        if (typeof sr.enabled === "boolean") r.enabled = sr.enabled;
        if (r.colors && sr.colors) {
          r.colors.forEach((c, idx) => {
            if (sr.colors[idx]) c.val = sr.colors[idx];
          });
        }
      });
    }
  });

  let currentLangKey = (prefs.currentLang && ALL_LANGUAGES[prefs.currentLang]) ? prefs.currentLang : "french";
  let currentView = "reader";
  let availableVoices = [];

  // TTS, Blind Listening, Session History & Wikipedia Source State
  let sentenceQueue = [];
  let currentSentIdx = 0;
  let ttsState = "idle";
  let ttsSessionId = 0;
  let revealedSet = new Set();
  let fullCurtainRevealed = false;
  let sentenceTranslations = {};
  let lastWikiMode = "sentence"; // "sentence" | "article"
  let textHistory = [];          // [{ text, wiki }]
  let currentWikiSource = null;  // { title, url, subdomain } | null

  // DOM Elements
  const pageTitle = document.getElementById("page-title");
  const topHomeBtn = document.getElementById("top-home-btn");
  const topSettingsBtn = document.getElementById("top-settings-btn");
  const viewReader = document.getElementById("view-reader");
  const readerTouchZone = document.getElementById("reader-touch-zone");
  const edgePrevBtn = document.getElementById("edge-prev-btn");
  const edgeNextBtn = document.getElementById("edge-next-btn");
  const masterLabel = document.getElementById("master-label");
  const masterToggle = document.getElementById("master-toggle");
  const russianItalicsWrap = document.getElementById("russian-italics-wrap");
  const russianItalicsToggle = document.getElementById("russian-italics-toggle");
  const rulesList = document.getElementById("rules-list");
  const renderedOutput = document.getElementById("rendered-output");
  const sourceEditor = document.getElementById("source-editor");
  const editorBlindMask = document.getElementById("editor-blind-mask");
  const navPileBadge = document.getElementById("nav-pile-badge");
  const pileTabBtn = document.querySelector('.nav-tab[data-view="pile"]');

  // Option 3 Hero Bar Elements
  const heroPlayBtn = document.getElementById("hero-play-btn");
  const heroRevealBtn = document.getElementById("hero-reveal-btn");
  const heroTransBtn = document.getElementById("hero-trans-btn");
  const heroSaveBtn = document.getElementById("hero-save-btn");
  const heroNextBtn = document.getElementById("hero-next-btn");

  // Session Modal Sheet Elements (Triggered by 1 / 1)
  const sessionTriggerBtn = document.getElementById("session-trigger-btn");
  const sessionModal = document.getElementById("session-modal");
  const closeSessionBtn = document.getElementById("close-session-btn");
  const modalPrevBtn = document.getElementById("modal-prev-btn");
  const modalNextBtn = document.getElementById("modal-next-btn");
  const modalWikiSection = document.getElementById("modal-wiki-section");
  const modalWikiLink = document.getElementById("modal-wiki-link");
  const modalWikiTitle = document.getElementById("modal-wiki-title");

  // Per-Language Typography Elements
  const settingsLangLabel = document.getElementById("settings-lang-label");
  const fontSizeSlider = document.getElementById("font-size-slider");
  const fontSizeVal = document.getElementById("font-size-val");
  const lineSpacingSlider = document.getElementById("line-spacing-slider");
  const lineSpacingVal = document.getElementById("line-spacing-val");

  // Blind Listening Elements
  const blindModeToggle = document.getElementById("blind-mode-toggle");
  const blindStyleSelect = document.getElementById("blind-style-select");
  const autoTransRevealToggle = document.getElementById("auto-trans-reveal");
  const blindCurtain = document.getElementById("blind-curtain");
  const blindSentNum = document.getElementById("blind-sent-num");
  const revealAllBtn = document.getElementById("reveal-all-btn");

  // Bump Elements
  const bumpSentenceChk = document.getElementById("bump-sentence");
  const bumpCommaChk = document.getElementById("bump-comma");
  const bumpSemiChk = document.getElementById("bump-semi");
  const bumpIndentSlider = document.getElementById("bump-indent");
  const bumpIndentVal = document.getElementById("bump-indent-val");

  // TTS Settings Elements
  const ttsCounter = document.getElementById("tts-counter");
  const ttsFlowSelect = document.getElementById("tts-flow-mode");
  const ttsSpeedSlider = document.getElementById("tts-speed");
  const ttsSpeedVal = document.getElementById("tts-speed-val");
  const ttsVoiceSelect = document.getElementById("tts-voice");
  const ttsStatus = document.getElementById("tts-status");

  const speechSupported = "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";

  // ── Per-Language Typography Defaults & Persistence ──────────
  function defaultTypographyFor(langKey) {
    const lang = ALL_LANGUAGES[langKey] || {};
    if (lang.dir === "rtl") return { fontSize: 25, lineHeight: 2.1 };
    if (lang.isCJK || langKey === "korean" || langKey === "thai") return { fontSize: 22, lineHeight: 2.0 };
    return { fontSize: 20, lineHeight: 1.85 };
  }

  function applyTypographyFor(langKey) {
    const lang = ALL_LANGUAGES[langKey];
    const saved = prefs.languages[langKey] || {};
    const def = defaultTypographyFor(langKey);
    const fs = typeof saved.fontSize === "number" ? saved.fontSize : def.fontSize;
    const lh = typeof saved.lineHeight === "number" ? saved.lineHeight : def.lineHeight;

    if (settingsLangLabel) settingsLangLabel.textContent = lang ? lang.name : langKey;
    if (fontSizeSlider) fontSizeSlider.value = fs;
    if (fontSizeVal) fontSizeVal.textContent = fs + "px";
    if (lineSpacingSlider) lineSpacingSlider.value = lh;
    if (lineSpacingVal) lineSpacingVal.textContent = lh.toFixed(2);

    if (renderedOutput) {
      renderedOutput.style.setProperty("--cr-font-size", fs + "px");
      renderedOutput.style.setProperty("--cr-line-height", lh.toFixed(2));
    }
  }

  function snapshotCurrentLangState(langKey) {
    if (!prefs.languages[langKey]) prefs.languages[langKey] = {};
    const lang = ALL_LANGUAGES[langKey];
    const rulesMap = {};
    lang.rules.forEach(r => {
      rulesMap[r.id] = {
        enabled: r.enabled,
        colors: r.colors ? r.colors.map(c => c.val) : null
      };
    });
    Object.assign(prefs.languages[langKey], {
      sample: sourceEditor.value,
      rules: rulesMap,
      voiceURI: ttsVoiceSelect.value || "",
      fontSize: parseInt(fontSizeSlider.value, 10),
      lineHeight: parseFloat(lineSpacingSlider.value)
    });
    savePrefs();
  }

  fontSizeSlider.addEventListener("input", () => {
    const fs = parseInt(fontSizeSlider.value, 10);
    fontSizeVal.textContent = fs + "px";
    renderedOutput.style.setProperty("--cr-font-size", fs + "px");
    snapshotCurrentLangState(currentLangKey);
  });

  lineSpacingSlider.addEventListener("input", () => {
    const lh = parseFloat(lineSpacingSlider.value);
    lineSpacingVal.textContent = lh.toFixed(2);
    renderedOutput.style.setProperty("--cr-line-height", lh.toFixed(2));
    snapshotCurrentLangState(currentLangKey);
  });

  // ── View Switching & Top Bar Navigation ─────────────────────
  const VIEW_IDS = ["langs", "reader", "pile", "settings"];

  function switchView(viewName, pushHistory = true) {
    if (!VIEW_IDS.includes(viewName)) viewName = "reader";
    currentView = viewName;

    VIEW_IDS.forEach(v => {
      const pane = document.getElementById("view-" + v);
      if (pane) pane.hidden = (v !== viewName);
    });

    document.querySelectorAll(".nav-tab[data-view]").forEach(btn => {
      const active = btn.dataset.view === viewName;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    if (topHomeBtn) topHomeBtn.classList.toggle("active", viewName === "langs");
    if (topSettingsBtn) topSettingsBtn.classList.toggle("active", viewName === "settings");

    if (pushHistory && location.hash !== "#" + viewName) {
      history.pushState({ view: viewName }, "", "#" + viewName);
    }
  }

  if (topHomeBtn) {
    topHomeBtn.addEventListener("click", () => {
      switchView(currentView === "langs" ? "reader" : "langs", true);
    });
  }

  if (topSettingsBtn) {
    topSettingsBtn.addEventListener("click", () => {
      switchView(currentView === "settings" ? "reader" : "settings", true);
    });
  }

  document.querySelectorAll(".nav-tab[data-view]").forEach(btn => {
    btn.addEventListener("click", () => switchView(btn.dataset.view, true));
  });

  window.addEventListener("popstate", event => {
    const target = (event.state && event.state.view) || location.hash.replace("#", "") || "reader";
    if (VIEW_IDS.includes(target)) {
      switchView(target, false);
    } else {
      history.replaceState({ view: "reader" }, "", "#reader");
      switchView("reader", false);
    }
  });

  // ── Passage & Session Modal Sheet (Triggered by 1 / 1) ──────
  function openSessionModal() {
    if (!sessionModal) return;
    if (modalPrevBtn) modalPrevBtn.disabled = textHistory.length === 0;
    if (modalWikiSection && modalWikiLink && modalWikiTitle) {
      if (currentWikiSource && currentWikiSource.url) {
        modalWikiTitle.textContent = `${currentWikiSource.title} (${currentWikiSource.subdomain})`;
        modalWikiLink.href = currentWikiSource.url;
        modalWikiSection.hidden = false;
      } else {
        modalWikiSection.hidden = true;
      }
    }
    updateGoogleTranslateHref();
    sessionModal.hidden = false;
  }

  function closeSessionModal() {
    if (sessionModal) sessionModal.hidden = true;
  }

  if (sessionTriggerBtn) sessionTriggerBtn.addEventListener("click", openSessionModal);
  if (closeSessionBtn) closeSessionBtn.addEventListener("click", closeSessionModal);
  if (sessionModal) {
    sessionModal.addEventListener("click", e => {
      if (e.target === sessionModal) closeSessionModal();
    });
  }

  // ── HTML & Text Formatting Helpers ──────────────────────────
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

  function colourSingleSegment(rawSegment, lang, masterOn) {
    if (!masterOn) return escapeHtml(rawSegment);

    if (typeof lang.customRender === "function") {
      syncCssVars(lang);
      const onMap = {};
      lang.rules.forEach(r => { onMap[r.id] = r.enabled; });
      return lang.customRender(rawSegment, onMap, {
        russianItalic: russianItalicsToggle.checked
      });
    }

    let html = escapeHtml(rawSegment);
    lang.rules.forEach(rule => {
      if (rule.enabled) {
        const colorMap = {};
        if (rule.colors) rule.colors.forEach(c => { colorMap[c.key] = c.val; });
        html = applyRuleSafely(html, rule, colorMap);
      }
    });
    return html;
  }

  function formatSentenceInnerHtml(rawSentence, lang, masterOn, doComma, doSemi) {
    const triggers = [];
    if (doComma) triggers.push(",(?!\\d)", "、", "，", "،");
    if (doSemi) triggers.push(";", ":", "；", "：", "·");

    if (triggers.length === 0) {
      return colourSingleSegment(rawSentence, lang, masterOn);
    }

    const splitRe = new RegExp(`(${triggers.join("|")})\\s*`, "g");
    const parts = rawSentence.split(splitRe);
    const clauses = [];

    for (let i = 0; i < parts.length; i += 2) {
      const body = parts[i];
      const punct = parts[i + 1] || "";
      if (body || punct) {
        clauses.push((body + punct).trim());
      }
    }

    if (clauses.length <= 1) {
      return colourSingleSegment(rawSentence, lang, masterOn);
    }

    const first = colourSingleSegment(clauses[0], lang, masterOn);
    const rest = clauses.slice(1).map(c => {
      return `<span class="cr-clause">${colourSingleSegment(c, lang, masterOn)}</span>`;
    }).join("");

    return first + rest;
  }

  function isSpeakableSegment(seg, lang) {
    if (!/[\p{L}\p{N}]/u.test(seg)) return false;
    if (lang.stripPinyinForTTS) {
      return /[\u4e00-\u9fff]/.test(seg);
    }
    return true;
  }

  function tokenizePlain(text, lang) {
    const tokens = [];
    const regex = /([^\r\n.!?。！？؟]+(?:[.!?。！？؟]+["'」』）)】\]\u201d\u2019]*|$))|(\s+)/g;
    let match;
    while ((match = regex.exec(text)) !== null) {
      if (match[1]) {
        const seg = match[1];
        tokens.push({ type: "sentence", text: seg, speakable: isSpeakableSegment(seg, lang) });
      } else if (match[2]) {
        tokens.push({ type: "space", text: match[2] });
      }
    }
    return tokens;
  }

  // ── Progressive & Full-Curtain Blind Listening Logic ────────
  function isSentenceMasked(idx) {
    if (!blindModeToggle.checked) return false;
    if (blindStyleSelect.value === "curtain") return !fullCurtainRevealed;
    return !revealedSet.has(idx);
  }

  function syncBlindState() {
    const blindOn = blindModeToggle.checked;
    const style = blindStyleSelect.value;
    const hasSentences = sentenceQueue.length > 0;

    blindStyleSelect.disabled = !blindOn;

    if (!blindOn || !hasSentences) {
      blindCurtain.hidden = true;
      renderedOutput.hidden = false;
      sourceEditor.hidden = false;
      editorBlindMask.hidden = true;
      return;
    }

    if (style === "curtain") {
      const showCurtain = !fullCurtainRevealed;
      blindSentNum.textContent = currentSentIdx + 1;
      blindCurtain.hidden = !showCurtain;
      renderedOutput.hidden = showCurtain;
      sourceEditor.hidden = showCurtain;
      editorBlindMask.hidden = !showCurtain;
    } else {
      blindCurtain.hidden = true;
      renderedOutput.hidden = false;
      const allRevealed = revealedSet.size >= sentenceQueue.length;
      sourceEditor.hidden = !allRevealed;
      editorBlindMask.hidden = allRevealed;
    }
  }

  function revealSentenceAt(idx) {
    if (blindStyleSelect.value === "curtain") {
      fullCurtainRevealed = true;
    } else {
      revealedSet.add(idx);
    }
    updateSentenceHighlight(false);
    if (autoTransRevealToggle.checked) {
      translateSentenceAt(idx);
    }
  }

  revealAllBtn.addEventListener("click", () => revealSentenceAt(currentSentIdx));

  blindModeToggle.addEventListener("change", () => {
    prefs.blindMode = blindModeToggle.checked;
    revealedSet.clear();
    fullCurtainRevealed = false;
    savePrefs();
    updateSentenceHighlight(false);
  });

  blindStyleSelect.addEventListener("change", () => {
    prefs.blindStyle = blindStyleSelect.value;
    revealedSet.clear();
    fullCurtainRevealed = false;
    savePrefs();
    updateSentenceHighlight(false);
  });

  autoTransRevealToggle.addEventListener("change", () => {
    prefs.autoTransReveal = autoTransRevealToggle.checked;
    savePrefs();
  });

  // ── Theme Switcher ──────────────────────────────────────────
  function applyTheme(theme) {
    const valid = ["dark", "light", "sepia"].includes(theme) ? theme : "dark";
    document.documentElement.setAttribute("data-theme", valid);
    document.querySelectorAll(".theme-btn").forEach(b => {
      b.classList.toggle("active", b.dataset.themeVal === valid);
    });
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.content = valid === "light" ? "#f1f5f9" : valid === "sepia" ? "#efe6d5" : "#090d16";
    }
    prefs.theme = valid;
    savePrefs();
  }

  document.querySelectorAll(".theme-btn").forEach(btn => {
    btn.addEventListener("click", () => applyTheme(btn.dataset.themeVal));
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
    if (!lang) return;
    syncCssVars(lang);
    rulesList.innerHTML = "";
    russianItalicsWrap.hidden = !lang.hasItalicToggle;

    if (Array.isArray(lang.rules)) {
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
          snapshotCurrentLangState(currentLangKey);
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
              snapshotCurrentLangState(currentLangKey);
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
  }

  // ── Per-Sentence Wrapper & Option 3 Hero Bar Sync ───────────
  function buildSentenceWrapperHtml(sIdx, innerHtml, doSentence) {
    const isActive = (sIdx === currentSentIdx);
    const isMasked = isSentenceMasked(sIdx);
    const bumpClass = doSentence ? " bumped" : "";
    const savedTrans = sentenceTranslations[sIdx];

    return `<span class="cr-sentence-wrap${bumpClass}" data-wrap-idx="${sIdx}">` +
      `<span class="cr-sentence${bumpClass}${isActive ? " active" : ""}${isMasked ? " masked" : ""}" data-sidx="${sIdx}">${innerHtml}</span>` +
      `<span class="cr-inline-trans" data-trans-idx="${sIdx}"${savedTrans ? "" : " hidden"}>${savedTrans ? escapeHtml(savedTrans) : ""}</span>` +
      `</span>`;
  }

  function syncHeroActionBar() {
    const hasSentences = sentenceQueue.length > 0;

    if (heroPlayBtn) {
      heroPlayBtn.disabled = !speechSupported || !hasSentences;
      heroPlayBtn.innerHTML = (ttsState === "playing") ? HERO_SVGS.pause : HERO_SVGS.play;
      heroPlayBtn.title = (ttsState === "playing") ? "Pause" : "Listen";
    }

    if (heroRevealBtn) {
      heroRevealBtn.hidden = !hasSentences || !isSentenceMasked(currentSentIdx);
    }

    if (heroTransBtn) {
      heroTransBtn.disabled = !hasSentences;
    }

    if (heroSaveBtn) {
      heroSaveBtn.disabled = !hasSentences;
      const isSaved = hasSentences && getCurrentPile().some(p => p.text === sentenceQueue[currentSentIdx].text.trim());
      heroSaveBtn.innerHTML = isSaved ? HERO_SVGS.check : HERO_SVGS.star;
      heroSaveBtn.classList.toggle("saved", isSaved);
    }

    if (heroNextBtn) {
      heroNextBtn.disabled = !hasSentences || currentSentIdx >= sentenceQueue.length - 1;
    }
  }

  if (heroPlayBtn) {
    heroPlayBtn.addEventListener("click", () => {
      if (ttsState === "playing") pauseTts();
      else startQueueFrom(currentSentIdx);
    });
  }
  if (heroRevealBtn) {
    heroRevealBtn.addEventListener("click", () => revealSentenceAt(currentSentIdx));
  }
  if (heroTransBtn) {
    heroTransBtn.addEventListener("click", () => translateSentenceAt(currentSentIdx));
  }
  if (heroSaveBtn) {
    heroSaveBtn.addEventListener("click", () => saveSentenceAt(currentSentIdx));
  }
  if (heroNextBtn) {
    heroNextBtn.addEventListener("click", () => stepSentence(1));
  }

  function renderText() {
    const lang = ALL_LANGUAGES[currentLangKey];
    const masterOn = masterToggle.checked;
    const rawText = sourceEditor.value;
    const doSentence = bumpSentenceChk.checked;
    const doComma = bumpCommaChk.checked;
    const doSemi = bumpSemiChk.checked;
    const anyBump = doSentence || doComma || doSemi;

    renderedOutput.style.setProperty("--cr-indent", bumpIndentSlider.value + "em");
    renderedOutput.dir = lang.dir || "ltr";
    renderedOutput.className = "reader-box trainer-box" +
      (anyBump ? " bump-active" : "") +
      (lang.hasItalicToggle && russianItalicsToggle.checked ? " russian-italic" : "");

    sentenceQueue = [];
    let htmlOut = "";

    if (!anyBump) {
      const tokens = tokenizePlain(rawText, lang);
      tokens.forEach(tok => {
        if (tok.type === "space") {
          htmlOut += escapeHtml(tok.text);
        } else {
          const sIdx = sentenceQueue.length;
          sentenceQueue.push({ text: tok.text, speakable: tok.speakable });
          const innerHtml = colourSingleSegment(tok.text, lang, masterOn);
          htmlOut += buildSentenceWrapperHtml(sIdx, innerHtml, false);
        }
      });
    } else {
      const paragraphs = rawText.split(/\n+/).filter(p => p.trim().length > 0);
      htmlOut = paragraphs.map(pText => {
        const sentences = pText.match(/[^.!?。！？؟]+(?:[.!?。！？؟]+["'」』）)】\]\u201d\u2019]*|$)/g) || [pText];
        const sentHtml = sentences.map(s => {
          const trimmed = s.trim();
          if (!trimmed) return "";
          const sIdx = sentenceQueue.length;
          sentenceQueue.push({ text: trimmed, speakable: isSpeakableSegment(trimmed, lang) });
          const innerHtml = formatSentenceInnerHtml(trimmed, lang, masterOn, doComma, doSemi);
          return buildSentenceWrapperHtml(sIdx, innerHtml, doSentence) + (doSentence ? "" : " ");
        }).join("");
        return `<div class="cr-para">${sentHtml}</div>`;
      }).join("");
    }

    if (currentSentIdx >= sentenceQueue.length) {
      currentSentIdx = Math.max(0, sentenceQueue.length - 1);
    }

    renderedOutput.innerHTML = htmlOut;
    updateSentenceHighlight(false);
  }

  function updateSentenceHighlight(scrollIntoView = true) {
    const spans = renderedOutput.querySelectorAll(".cr-sentence");
    spans.forEach(sp => {
      const idx = parseInt(sp.dataset.sidx, 10);
      sp.classList.toggle("active", idx === currentSentIdx);
      sp.classList.toggle("masked", isSentenceMasked(idx));
    });

    const total = sentenceQueue.length;
    const currentDisplay = total > 0 ? currentSentIdx + 1 : 0;
    if (ttsCounter) ttsCounter.textContent = `${currentDisplay} / ${total}`;

    syncBlindState();
    syncHeroActionBar();
    updateGoogleTranslateHref();

    if (scrollIntoView && total > 0) {
      const activeEl = renderedOutput.querySelector(`.cr-sentence[data-sidx="${currentSentIdx}"]`);
      if (activeEl) {
        activeEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }
  }

  renderedOutput.addEventListener("click", event => {
    const span = event.target.closest(".cr-sentence");
    if (!span) return;
    const idx = parseInt(span.dataset.sidx, 10);
    if (isNaN(idx) || idx < 0 || idx >= sentenceQueue.length) return;

    const alreadySelected = (idx === currentSentIdx);
    currentSentIdx = idx;

    if (alreadySelected && isSentenceMasked(idx)) {
      revealSentenceAt(idx);
      return;
    }

    updateSentenceHighlight(false);

    if (ttsState === "playing") {
      startQueueFrom(currentSentIdx);
    }
  });

  const googleLink = document.getElementById("google-translate-link");
  function updateGoogleTranslateHref() {
    if (!googleLink) return;
    const lang = ALL_LANGUAGES[currentLangKey];
    const sl = (lang.langCode || "auto").split("-")[0].toLowerCase();
    const item = sentenceQueue[currentSentIdx];
    const textToSend = (item && item.speakable ? item.text : sourceEditor.value).slice(0, 3500);
    const gHost = ["translate", "google", "com"].join(".");
    const gUrl = new URL("https://" + gHost + "/");
    gUrl.searchParams.set("sl", sl);
    gUrl.searchParams.set("tl", "en");
    gUrl.searchParams.set("text", textToSend);
    gUrl.searchParams.set("op", "translate");
    googleLink.href = gUrl.toString();
  }
  // ── Crash-Proof Sentence-by-Sentence & Continuous TTS Engine ──
  function updateTtsButtons(state) {
    ttsState = state;
    updateSentenceHighlight(false);
  }

  function cancelEngineOnly() {
    ttsSessionId++;
    if (!speechSupported) return;
    const synth = window.speechSynthesis;
    if (synth.speaking || synth.pending) {
      synth.cancel();
    }
  }

  function pauseTts() {
    cancelEngineOnly();
    updateTtsButtons("paused");
  }

  function stopTts(resetToStart = true) {
    cancelEngineOnly();
    if (resetToStart) {
      currentSentIdx = 0;
      revealedSet.clear();
      fullCurtainRevealed = false;
    }
    updateTtsButtons("idle");
  }

  function findNextSpeakableIndex(startIdx, step = 1) {
    let idx = startIdx;
    while (idx >= 0 && idx < sentenceQueue.length) {
      if (sentenceQueue[idx].speakable) return idx;
      idx += step;
    }
    return -1;
  }

  function startQueueFrom(index) {
    if (!speechSupported || sentenceQueue.length === 0) return;

    const targetIdx = findNextSpeakableIndex(index, 1);
    if (targetIdx === -1) {
      stopTts(true);
      return;
    }

    cancelEngineOnly();
    const mySession = ttsSessionId;
    currentSentIdx = targetIdx;
    updateTtsButtons("playing");

    function speakCurrent(attempt = 0) {
      if (mySession !== ttsSessionId || ttsState !== "playing") return;

      const speakableIdx = findNextSpeakableIndex(currentSentIdx, 1);
      if (speakableIdx === -1) {
        stopTts(true);
        return;
      }

      currentSentIdx = speakableIdx;
      updateSentenceHighlight(true);

      const item = sentenceQueue[currentSentIdx];
      const lang = ALL_LANGUAGES[currentLangKey];
      const utterance = new SpeechSynthesisUtterance(item.text);
      utterance.lang = lang.langCode || "en-GB";
      utterance.rate = parseFloat(ttsSpeedSlider.value) || 1.0;

      if (ttsVoiceSelect.value) {
        const chosen = availableVoices.find(v => v.voiceURI === ttsVoiceSelect.value);
        if (chosen) utterance.voice = chosen;
      }

      let started = false;

      utterance.onstart = () => {
        if (mySession !== ttsSessionId) return;
        started = true;
      };

      utterance.onend = () => {
        if (mySession !== ttsSessionId || ttsState !== "playing") return;
        if (ttsFlowSelect.value === "step") {
          updateTtsButtons("idle");
          return;
        }
        currentSentIdx++;
        speakCurrent(0);
      };

      utterance.onerror = event => {
        if (mySession !== ttsSessionId || ttsState !== "playing") return;
        if ((event.error === "interrupted" || event.error === "canceled") && attempt < 2) {
          setTimeout(() => speakCurrent(attempt + 1), 150);
        } else {
          updateTtsButtons("idle");
        }
      };

      window.speechSynthesis.speak(utterance);

      setTimeout(() => {
        if (mySession !== ttsSessionId || ttsState !== "playing" || started) return;
        const synth = window.speechSynthesis;
        if (synth.speaking && !synth.pending) return;
        if (attempt < 2) {
          synth.cancel();
          setTimeout(() => speakCurrent(attempt + 1), 150);
        }
      }, 650);
    }

    setTimeout(() => speakCurrent(0), 60);
  }

  function stepSentence(delta) {
    if (sentenceQueue.length === 0) return;
    const nextIdx = findNextSpeakableIndex(currentSentIdx + delta, delta);
    if (nextIdx === -1) return;

    currentSentIdx = nextIdx;
    updateSentenceHighlight(true);

    if (ttsState === "playing") {
      startQueueFrom(currentSentIdx);
    }
  }

  function populateVoices() {
    if (!speechSupported) {
      if (ttsStatus) ttsStatus.textContent = "Text-to-speech is not supported in this browser.";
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

    const savedVoice = prefs.languages[currentLangKey] && prefs.languages[currentLangKey].voiceURI;
    if (savedVoice && matching.some(v => v.voiceURI === savedVoice)) {
      ttsVoiceSelect.value = savedVoice;
    }

    if (ttsStatus) {
      if (availableVoices.length > 0 && matching.length === 0) {
        ttsStatus.textContent = `Note: No dedicated ${lang.name} (${lang.langCode}) voice detected on this device; your browser will use its fallback voice.`;
      } else {
        ttsStatus.textContent = "";
      }
    }
  }

  ttsFlowSelect.addEventListener("change", () => {
    prefs.ttsFlow = ttsFlowSelect.value;
    savePrefs();
  });

  ttsSpeedSlider.addEventListener("input", () => {
    const val = parseFloat(ttsSpeedSlider.value);
    ttsSpeedVal.textContent = val.toFixed(1) + "×";
    prefs.ttsSpeed = val;
    savePrefs();
    if (ttsState === "playing") {
      startQueueFrom(currentSentIdx);
    }
  });

  ttsVoiceSelect.addEventListener("change", () => {
    snapshotCurrentLangState(currentLangKey);
    if (ttsState === "playing") {
      startQueueFrom(currentSentIdx);
    }
  });

  if (speechSupported) {
    window.speechSynthesis.addEventListener("voiceschanged", populateVoices);
  }

  // ── Per-Sentence Inline Translation & Save Helpers ──────────
  async function fetchInlineTranslation(queryText, sl) {
    const apiHost = ["api", "mymemory", "translated", "net"].join(".");
    const apiUrl = new URL("https://" + apiHost + "/get");
    apiUrl.searchParams.set("q", queryText.slice(0, 500));
    apiUrl.searchParams.set("langpair", sl + "|en");

    const res = await fetch(apiUrl.toString());
    const data = await res.json();
    return (data && data.responseData && data.responseData.translatedText) || "";
  }

  async function translateSentenceAt(idx) {
    const item = sentenceQueue[idx];
    if (!item || !item.text.trim()) return;

    const slot = renderedOutput.querySelector(`.cr-inline-trans[data-trans-idx="${idx}"]`);
    if (!slot) return;

    const lang = ALL_LANGUAGES[currentLangKey];
    const sl = (lang.langCode || "en").split("-")[0].toLowerCase();

    slot.hidden = false;
    slot.innerHTML = `<span class="tr-label">Translating…</span>`;

    try {
      const translated = await fetchInlineTranslation(item.text.trim(), sl);
      if (!translated) throw new Error("No translation");
      sentenceTranslations[idx] = translated;
      slot.textContent = translated;
    } catch (e) {
      slot.innerHTML = `Could not fetch inline translation. Open <strong>1 / 1</strong> below for Google Translate.`;
    }
  }

  async function saveCustomTextToPile(rawPhrase, knownTranslation) {
    const cleanText = rawPhrase.replace(/\s+/g, " ").trim();
    if (!cleanText) return;

    const pile = getCurrentPile();
    if (pile.some(p => p.text === cleanText)) {
      syncHeroActionBar();
      return;
    }

    if (heroSaveBtn) heroSaveBtn.disabled = true;

    let transText = knownTranslation || "";
    if (!transText) {
      try {
        const lang = ALL_LANGUAGES[currentLangKey];
        const sl = (lang.langCode || "en").split("-")[0].toLowerCase();
        transText = await fetchInlineTranslation(cleanText, sl);
      } catch (e) {
        transText = "";
      }
    }

    pile.unshift({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      text: cleanText,
      trans: transText,
      createdAt: Date.now()
    });

    savePrefs();
    renderPile();
    syncHeroActionBar();
  }

  async function saveSentenceAt(idx) {
    const item = sentenceQueue[idx];
    if (!item || !item.text.trim()) return;
    await saveCustomTextToPile(item.text.trim(), sentenceTranslations[idx] || "");
  }

  // ── Session History Stack & Edge Chevrons ───────────────────
  function syncHistoryControls() {
    const hasPrev = textHistory.length > 0;
    if (edgePrevBtn) edgePrevBtn.disabled = !hasPrev;
    if (modalPrevBtn) modalPrevBtn.disabled = !hasPrev;
  }

  function pushTextHistory() {
    const currentText = sourceEditor.value;
    if (!currentText.trim()) return;
    const top = textHistory[textHistory.length - 1];
    if (top && top.text === currentText) return;

    textHistory.push({
      text: currentText,
      wiki: currentWikiSource ? Object.assign({}, currentWikiSource) : null
    });
    if (textHistory.length > 25) textHistory.shift();
    syncHistoryControls();
  }

  function restorePreviousText() {
    if (textHistory.length === 0) return;
    const prev = textHistory.pop();
    syncHistoryControls();

    stopTts(true);
    sentenceTranslations = {};
    currentWikiSource = prev.wiki;
    sourceEditor.value = prev.text;
    ALL_LANGUAGES[currentLangKey].sample = prev.text;
    snapshotCurrentLangState(currentLangKey);
    renderText();

    if (viewReader) {
      viewReader.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  if (edgePrevBtn) edgePrevBtn.addEventListener("click", restorePreviousText);
  if (edgeNextBtn) edgeNextBtn.addEventListener("click", () => triggerWikiFetch(lastWikiMode === "sentence"));
  if (modalPrevBtn) {
    modalPrevBtn.addEventListener("click", () => {
      restorePreviousText();
      closeSessionModal();
    });
  }
  if (modalNextBtn) {
    modalNextBtn.addEventListener("click", () => {
      closeSessionModal();
      triggerWikiFetch(lastWikiMode === "sentence");
    });
  }

  // ── Review Pile Management ──────────────────────────────────
  const pileListEl = document.getElementById("pile-list");
  const pileViewTitle = document.getElementById("pile-view-title");
  const pileLangName = document.getElementById("pile-lang-name");
  const pileLoadBtn = document.getElementById("pile-load-btn");
  const pileExportBtn = document.getElementById("pile-export-btn");
  const pileClearBtn = document.getElementById("pile-clear-btn");

  function getCurrentPile() {
    if (!prefs.piles[currentLangKey]) prefs.piles[currentLangKey] = [];
    return prefs.piles[currentLangKey];
  }

  function renderPile() {
    const pile = getCurrentPile();
    const lang = ALL_LANGUAGES[currentLangKey];
    pileViewTitle.textContent = `⭐ Review Pile (${pile.length})`;
    pileLangName.textContent = lang.name;

    if (navPileBadge) {
      navPileBadge.textContent = pile.length;
      navPileBadge.hidden = pile.length === 0;
    }

    pileLoadBtn.disabled = pile.length === 0;
    pileExportBtn.disabled = pile.length === 0;
    pileClearBtn.disabled = pile.length === 0;

    if (pile.length === 0) {
      pileListEl.innerHTML = `<div class="pile-empty">No saved sentences for ${lang.name} yet.<br>Tap the ⭐ button in the Reader to save sentences.</div>`;
      return;
    }

    pileListEl.innerHTML = "";
    pile.forEach((entry, idx) => {
      const card = document.createElement("div");
      card.className = "pile-item";

      const textDiv = document.createElement("div");
      textDiv.className = "pile-item-text";
      textDiv.dir = lang.dir || "ltr";
      textDiv.innerHTML = colourSingleSegment(entry.text, lang, masterToggle.checked);
      card.appendChild(textDiv);

      let transDiv = null;
      if (entry.trans) {
        transDiv = document.createElement("div");
        transDiv.className = "pile-item-trans";
        transDiv.textContent = entry.trans;
        transDiv.hidden = true;
        card.appendChild(transDiv);
      }

      const actions = document.createElement("div");
      actions.className = "pile-item-actions";

      const speakBtn = document.createElement("button");
      speakBtn.type = "button";
      speakBtn.className = "secondary-btn";
      speakBtn.textContent = "🔊 Listen";
      speakBtn.addEventListener("click", () => {
        if (!speechSupported) return;
        cancelEngineOnly();
        const u = new SpeechSynthesisUtterance(entry.text);
        u.lang = lang.langCode || "en-GB";
        u.rate = parseFloat(ttsSpeedSlider.value) || 1.0;
        window.speechSynthesis.speak(u);
      });
      actions.appendChild(speakBtn);

      if (transDiv) {
        const toggleTransBtn = document.createElement("button");
        toggleTransBtn.type = "button";
        toggleTransBtn.className = "secondary-btn";
        toggleTransBtn.textContent = "👁 Translation";
        toggleTransBtn.addEventListener("click", () => {
          transDiv.hidden = !transDiv.hidden;
          toggleTransBtn.textContent = transDiv.hidden ? "👁 Translation" : "🙈 Hide";
        });
        actions.appendChild(toggleTransBtn);
      }

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "secondary-btn";
      delBtn.textContent = "✕ Remove";
      delBtn.addEventListener("click", () => {
        pile.splice(idx, 1);
        savePrefs();
        renderPile();
        syncHeroActionBar();
      });
      actions.appendChild(delBtn);

      card.appendChild(actions);
      pileListEl.appendChild(card);
    });
  }

  pileLoadBtn.addEventListener("click", () => {
    const pile = getCurrentPile();
    if (pile.length === 0) return;
    pushTextHistory();
    stopTts(true);
    sentenceTranslations = {};
    currentWikiSource = null;
    const combined = pile.map(item => item.text).join("\n\n");
    sourceEditor.value = combined;
    ALL_LANGUAGES[currentLangKey].sample = combined;
    snapshotCurrentLangState(currentLangKey);
    renderText();
    switchView("reader", true);
    if (viewReader) viewReader.scrollTo({ top: 0, behavior: "smooth" });
  });

  pileExportBtn.addEventListener("click", () => {
    const pile = getCurrentPile();
    if (pile.length === 0) return;
    const rows = [["Target Language", "English Translation"]];
    pile.forEach(item => {
      const col1 = '"' + (item.text || "").replace(/"/g, '""') + '"';
      const col2 = '"' + (item.trans || "").replace(/"/g, '""') + '"';
      rows.push([col1, col2]);
    });
    const csvContent = "\uFEFF" + rows.map(r => r.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `colourreader-pile-${currentLangKey}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  });

  pileClearBtn.addEventListener("click", () => {
    const pile = getCurrentPile();
    if (pile.length === 0) return;
    if (!confirm(`Clear all ${pile.length} saved sentences for ${ALL_LANGUAGES[currentLangKey].name}?`)) return;
    prefs.piles[currentLangKey] = [];
    savePrefs();
    renderPile();
    syncHeroActionBar();
  });

  // ── Wikipedia Fetcher (Declared before Init so Chevrons/Modal can call it) ──
  const wikiArticleBtn = document.getElementById("wiki-random-btn");
  const wikiSentBtn = document.getElementById("wiki-sent-btn");

  const STOP_HEADINGS = /^(==+)\s*(liens externes|notes et références|notes|références|voir aussi|bibliographie|annexes|references|external links|see also|further reading|notes and references|bibliography|einzelnachweise|weblinks|literatur|siehe auch|enlaces externos|véase también|referencias|bibliografía|collegamenti esterni|note|bibliografia|voci correlate|ligações externas|referências|ver também|примечания|ссылки|литература|см\. также|外部リンク|脚注|参考文献|関連項目|외부 링크|각주|참고 문헌|같이 보기|وصلات خارجية|مراجع|انظر أيضًا|المصادر|ملاحظات|εξωτερικοί σύνδεσμοι|παραπομπές|δείτε επίσης|externa länkar|referenser|källor|se även|แหล่งข้อมูลอื่น|อ้างอิง|ดูเพิ่ม|dış bağlantılar|kaynakça|ayrıca bakınız|notlar|cyfeiriadau|dolenni allanol|gweler hefyd)\s*\1/i;

  function isDisambiguationOrList(title, text) {
    if (/\((homonymie|disambiguation|begriffsklärung|desambiguación|disambigua|desambiguação|значения)\)/i.test(title)) {
      return true;
    }
    const semiCount = (text.match(/;/g) || []).length;
    if (semiCount >= 2) return true;
    return false;
  }

  function cleanWikipediaText(raw) {
    const lines = raw.split(/\r?\n/);
    const kept = [];

    for (let i = 0; i < lines.length; i++) {
      const trimmed = lines[i].trim();
      if (STOP_HEADINGS.test(trimmed)) break;
      if (/^(Portail d|Portal:|Categoría:|Catégorie:|Kategorie:)/i.test(trimmed)) continue;

      const headingMatch = trimmed.match(/^=+\s*(.*?)\s*=+$/);
      if (headingMatch) {
        const titleText = headingMatch[1].trim();
        let nextNonEmpty = "";
        for (let j = i + 1; j < lines.length; j++) {
          if (lines[j].trim()) { nextNonEmpty = lines[j].trim(); break; }
        }

        if (titleText && nextNonEmpty && !/^=+.*=+$/.test(nextNonEmpty) && !STOP_HEADINGS.test(nextNonEmpty)) {
          kept.push(titleText + ".");
        }
      } else {
        kept.push(lines[i]);
      }
    }

    return kept.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  }

  async function fetchWikipediaData(subdomain, singleSentenceOnly) {
    const wikiHost = [subdomain, "wikipedia", "org"].join(".");
    const isCompactScript = ["ja", "zh", "ko", "th"].includes(subdomain);
    const minLen = singleSentenceOnly ? (isCompactScript ? 18 : 50) : (isCompactScript ? 80 : 200);

    for (let attempt = 0; attempt < 6; attempt++) {
      try {
        const apiUrl = new URL("https://" + wikiHost + "/w/api.php");
        apiUrl.searchParams.set("action", "query");
        apiUrl.searchParams.set("generator", "random");
        apiUrl.searchParams.set("grnnamespace", "0");
        apiUrl.searchParams.set("prop", "extracts|info");
        apiUrl.searchParams.set("inprop", "url");
        apiUrl.searchParams.set("explaintext", "1");
        if (singleSentenceOnly) {
          apiUrl.searchParams.set("exintro", "1");
          apiUrl.searchParams.set("exsentences", "1");
        } else {
          apiUrl.searchParams.set("exchars", "2400");
        }
        apiUrl.searchParams.set("format", "json");
        apiUrl.searchParams.set("origin", "*");

        const res = await fetch(apiUrl.toString());
        if (!res.ok) continue;
        const data = await res.json();
        const pages = data && data.query && data.query.pages;
        if (!pages) continue;

        const pageId = Object.keys(pages)[0];
        const page = pages[pageId];
        const cleaned = cleanWikipediaText(page.extract || "");

        if (isDisambiguationOrList(page.title || "", cleaned) && attempt < 5) {
          continue;
        }

        if (cleaned.length >= minLen || attempt === 5) {
          return {
            title: page.title || "Random Article",
            text: cleaned,
            url: page.fullurl || `https://${wikiHost}/wiki/${encodeURIComponent(page.title || "")}`
          };
        }
      } catch (e) {
        if (attempt === 5) throw e;
      }
    }
    throw new Error("No extract found");
  }

  let wikiFetching = false;

  async function triggerWikiFetch(singleSentenceOnly) {
    if (wikiFetching) return;
    wikiFetching = true;
    lastWikiMode = singleSentenceOnly ? "sentence" : "article";

    const lang = ALL_LANGUAGES[currentLangKey];
    const wikiSubdomain = (lang.langCode || "en").split("-")[0].toLowerCase();
    const activeBtn = singleSentenceOnly ? wikiSentBtn : wikiArticleBtn;
    const origLabel = activeBtn ? activeBtn.textContent : "";

    if (wikiArticleBtn) wikiArticleBtn.disabled = true;
    if (wikiSentBtn) wikiSentBtn.disabled = true;
    if (edgeNextBtn) edgeNextBtn.disabled = true;
    if (activeBtn) activeBtn.textContent = "⏳ Fetching…";

    try {
      const article = await fetchWikipediaData(wikiSubdomain, singleSentenceOnly);
      if (!article.text) throw new Error("Empty article");

      pushTextHistory();
      stopTts(true);
      sentenceTranslations = {};
      currentWikiSource = {
        title: article.title,
        url: article.url,
        subdomain: wikiSubdomain
      };

      sourceEditor.value = article.text;
      ALL_LANGUAGES[currentLangKey].sample = article.text;
      snapshotCurrentLangState(currentLangKey);
      renderText();

      if (viewReader) {
        viewReader.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (err) {
      alert(`Could not fetch from Wikipedia for ${lang.name}. Please check your internet connection and try again.`);
    } finally {
      wikiFetching = false;
      if (wikiArticleBtn) wikiArticleBtn.disabled = false;
      if (wikiSentBtn) wikiSentBtn.disabled = false;
      if (edgeNextBtn) edgeNextBtn.disabled = false;
      if (activeBtn) activeBtn.textContent = origLabel;
    }
  }

  // ── Language Selection & Init ───────────────────────────────
  function selectLanguage(key, switchToReader = false) {
    stopTts(true);
    sentenceTranslations = {};
    textHistory = [];
    currentWikiSource = null;
    syncHistoryControls();

    currentLangKey = key;
    prefs.currentLang = key;
    savePrefs();

    const lang = ALL_LANGUAGES[key];
    if (!lang) return;

    document.querySelectorAll(".sr-lang-card[data-lang]").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.lang === key);
    });

    if (pageTitle) pageTitle.textContent = lang.name;
    if (masterLabel) masterLabel.textContent = `Colour ${lang.name} (master switch)`;
    if (sourceEditor) {
      sourceEditor.value = lang.sample;
      sourceEditor.dir = lang.dir || "ltr";
    }

    currentSentIdx = 0;
    revealedSet.clear();
    fullCurtainRevealed = false;
    applyTypographyFor(key);
    populateVoices();
    renderRules();
    renderText();
    renderPile();

    if (switchToReader) {
      switchView("reader", true);
      if (viewReader) viewReader.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function init() {
    const stampEl = document.getElementById("build-stamp");
    if (stampEl) stampEl.textContent = "ColourReader PWA · Build " + APP_BUILD;

    const langListAll = document.getElementById("lang-list-all");
    if (langListAll) {
      Object.keys(ALL_LANGUAGES).forEach(key => {
        const lang = ALL_LANGUAGES[key];
        const codeShort = (lang.langCode || key).split("-")[0].toUpperCase();
        const accent = LANG_ACCENTS[key] || "#38bdf8";

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "sr-lang-card";
        btn.dataset.lang = key;
        btn.style.setProperty("--c", accent);
        btn.innerHTML =
          `<div class="sr-lang-info">` +
            `<div class="sr-lang-name">${escapeHtml(lang.name)}</div>` +
            `<div class="sr-lang-meta">${escapeHtml(lang.notes || "")}</div>` +
          `</div>` +
          `<span class="lang-badge" style="color:${accent}">${escapeHtml(codeShort)}</span>`;

        btn.addEventListener("click", () => selectLanguage(key, true));
        langListAll.appendChild(btn);
      });
    }

    if (prefs.theme) applyTheme(prefs.theme);
    if (prefs.ttsFlow) ttsFlowSelect.value = prefs.ttsFlow;
    if (prefs.blindStyle) blindStyleSelect.value = prefs.blindStyle;
    if (typeof prefs.ttsSpeed === "number") {
      ttsSpeedSlider.value = prefs.ttsSpeed;
      ttsSpeedVal.textContent = prefs.ttsSpeed.toFixed(1) + "×";
    }
    if (typeof prefs.masterOn === "boolean") masterToggle.checked = prefs.masterOn;
    if (typeof prefs.russianItalic === "boolean") russianItalicsToggle.checked = prefs.russianItalic;
    if (typeof prefs.blindMode === "boolean") blindModeToggle.checked = prefs.blindMode;
    if (typeof prefs.autoTransReveal === "boolean") autoTransRevealToggle.checked = prefs.autoTransReveal;

    if (typeof prefs.bumpSentence === "boolean") bumpSentenceChk.checked = prefs.bumpSentence;
    if (typeof prefs.bumpComma === "boolean") bumpCommaChk.checked = prefs.bumpComma;
    if (typeof prefs.bumpSemi === "boolean") bumpSemiChk.checked = prefs.bumpSemi;
    if (typeof prefs.bumpIndent === "number") {
      bumpIndentSlider.value = prefs.bumpIndent;
      bumpIndentVal.textContent = prefs.bumpIndent.toFixed(1) + "em";
    }

    function onBumpChanged() {
      prefs.bumpSentence = bumpSentenceChk.checked;
      prefs.bumpComma = bumpCommaChk.checked;
      prefs.bumpSemi = bumpSemiChk.checked;
      const ind = parseFloat(bumpIndentSlider.value);
      prefs.bumpIndent = ind;
      bumpIndentVal.textContent = ind.toFixed(1) + "em";
      savePrefs();
      renderText();
    }

    bumpSentenceChk.addEventListener("change", onBumpChanged);
    bumpCommaChk.addEventListener("change", onBumpChanged);
    bumpSemiChk.addEventListener("change", onBumpChanged);
    bumpIndentSlider.addEventListener("input", onBumpChanged);

    document.getElementById("clear-text-btn").addEventListener("click", () => {
      pushTextHistory();
      stopTts(true);
      sentenceTranslations = {};
      currentWikiSource = null;
      sourceEditor.value = "";
      ALL_LANGUAGES[currentLangKey].sample = "";
      snapshotCurrentLangState(currentLangKey);
      renderText();
      sourceEditor.focus();
    });

    document.getElementById("restore-sample-btn").addEventListener("click", () => {
      pushTextHistory();
      stopTts(true);
      sentenceTranslations = {};
      currentWikiSource = null;
      const defSample = DEFAULT_STATES[currentLangKey].sample;
      sourceEditor.value = defSample;
      ALL_LANGUAGES[currentLangKey].sample = defSample;
      snapshotCurrentLangState(currentLangKey);
      renderText();
    });

    masterToggle.addEventListener("change", () => {
      prefs.masterOn = masterToggle.checked;
      savePrefs();
      renderText();
      renderPile();
    });

    russianItalicsToggle.addEventListener("change", () => {
      prefs.russianItalic = russianItalicsToggle.checked;
      savePrefs();
      renderText();
    });

    sourceEditor.addEventListener("input", () => {
      stopTts(false);
      sentenceTranslations = {};
      currentWikiSource = null;
      ALL_LANGUAGES[currentLangKey].sample = sourceEditor.value;
      snapshotCurrentLangState(currentLangKey);
      renderText();
    });

    document.getElementById("reset-btn").addEventListener("click", () => {
      stopTts(true);
      sentenceTranslations = {};
      currentWikiSource = null;
      const lang = ALL_LANGUAGES[currentLangKey];
      const def = DEFAULT_STATES[currentLangKey];
      const typo = defaultTypographyFor(currentLangKey);
      lang.sample = def.sample;
      lang.rules.forEach((r, i) => {
        r.enabled = def.rules[i].enabled;
        if (r.colors && def.rules[i].colors) {
          r.colors.forEach((c, ci) => { c.val = def.rules[i].colors[ci].val; });
        }
      });
      masterToggle.checked = true;
      russianItalicsToggle.checked = false;
      prefs.masterOn = true;
      prefs.russianItalic = false;
      fontSizeSlider.value = typo.fontSize;
      lineSpacingSlider.value = typo.lineHeight;
      applyTypographyFor(currentLangKey);
      sourceEditor.value = lang.sample;
      snapshotCurrentLangState(currentLangKey);
      renderRules();
      renderText();
      renderPile();
    });

    if (wikiSentBtn) wikiSentBtn.addEventListener("click", () => triggerWikiFetch(true));
    if (wikiArticleBtn) wikiArticleBtn.addEventListener("click", () => triggerWikiFetch(false));

    // ── Swipe Left (New Random) & Swipe Right (Previous) ────────
    if (readerTouchZone) {
      let touchStartX = null;
      let touchStartY = null;

      readerTouchZone.addEventListener("touchstart", e => {
        if (e.touches.length !== 1 || e.target.closest("button, a")) {
          touchStartX = null;
          return;
        }
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }, { passive: true });

      readerTouchZone.addEventListener("touchend", e => {
        if (touchStartX === null) return;
        const touch = e.changedTouches[0];
        const dx = touch.clientX - touchStartX;
        const dy = touch.clientY - touchStartY;
        touchStartX = null;

        if (Math.abs(dx) < 65 || Math.abs(dx) < Math.abs(dy) * 1.8) return;

        if (dx < 0) {
          triggerWikiFetch(lastWikiMode === "sentence");
        } else {
          restorePreviousText();
        }
      }, { passive: true });
    }

    document.addEventListener("keydown", e => {
      if (e.target.matches("input, textarea, select") || e.target.isContentEditable) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.code === "Space") {
        e.preventDefault();
        if (ttsState === "playing") pauseTts();
        else startQueueFrom(currentSentIdx);
      } else if (e.key.toLowerCase() === "r") {
        if (isSentenceMasked(currentSentIdx)) {
          e.preventDefault();
          revealSentenceAt(currentSentIdx);
        }
      } else if (e.key.toLowerCase() === "t") {
        e.preventDefault();
        translateSentenceAt(currentSentIdx);
      } else if (e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveSentenceAt(currentSentIdx);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        stepSentence(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepSentence(-1);
      }
    });
    // ── Copy / Share Full Parallel Text (Inside Session Sheet) ──
    const copyParallelBtn = document.getElementById("copy-parallel-btn");

    copyParallelBtn.addEventListener("click", async () => {
      const speakableItems = sentenceQueue
        .map((item, idx) => ({ item, idx }))
        .filter(entry => entry.item.speakable && entry.item.text.trim());

      if (speakableItems.length === 0) return;

      const origLabel = copyParallelBtn.textContent;
      copyParallelBtn.disabled = true;

      const lang = ALL_LANGUAGES[currentLangKey];
      const sl = (lang.langCode || "en").split("-")[0].toLowerCase();

      try {
        for (let i = 0; i < speakableItems.length; i++) {
          const { item, idx } = speakableItems[i];
          if (!sentenceTranslations[idx]) {
            copyParallelBtn.textContent = `⏳ ${i + 1}/${speakableItems.length}…`;
            try {
              const translated = await fetchInlineTranslation(item.text.trim(), sl);
              if (translated) {
                sentenceTranslations[idx] = translated;
                const slot = renderedOutput.querySelector(`.cr-inline-trans[data-trans-idx="${idx}"]`);
                if (slot) {
                  slot.hidden = false;
                  slot.textContent = translated;
                }
              }
            } catch (err) {
              // Continue even if one sentence fails
            }
          }
        }

        const parallelLines = speakableItems.map(({ item, idx }) => {
          const targetLine = item.text.trim();
          const engLine = sentenceTranslations[idx] || "[Translation unavailable]";
          return `${targetLine}\n${engLine}`;
        }).join("\n\n");

        await navigator.clipboard.writeText(parallelLines);
        copyParallelBtn.textContent = "✓ Copied!";
      } catch (err) {
        alert("Could not copy parallel text to clipboard.");
        copyParallelBtn.textContent = origLabel;
      } finally {
        copyParallelBtn.disabled = false;
        setTimeout(() => { copyParallelBtn.textContent = origLabel; }, 2000);
      }
    });

    // ── Highlight-to-Save Floating Pill & Drag-and-Drop to Pile Tab ──
    const selectionPill = document.getElementById("selection-pill");
    const selSaveBtn = document.getElementById("sel-save-btn");
    const selTransBtn = document.getElementById("sel-trans-btn");
    let currentSelectedPhrase = "";

    function hideSelectionPill() {
      selectionPill.hidden = true;
      currentSelectedPhrase = "";
    }

    function checkTextSelection() {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        hideSelectionPill();
        return;
      }

      const range = sel.getRangeAt(0);
      const containerEl = range.commonAncestorContainer.nodeType === 1
        ? range.commonAncestorContainer
        : range.commonAncestorContainer.parentElement;

      if (!containerEl || !renderedOutput.contains(containerEl) ||
          containerEl.closest(".cr-inline-trans") ||
          containerEl.closest(".cr-sentence.masked")) {
        hideSelectionPill();
        return;
      }

      const selectedText = sel.toString().replace(/\s+/g, " ").trim();
      if (!selectedText || selectedText.length > 300) {
        hideSelectionPill();
        return;
      }

      currentSelectedPhrase = selectedText;
      const rect = range.getBoundingClientRect();
      selectionPill.style.left = Math.max(80, Math.min(window.innerWidth - 80, rect.left + rect.width / 2)) + "px";
      selectionPill.style.top = Math.max(56, rect.top) + "px";
      selectionPill.hidden = false;
    }

    document.addEventListener("mouseup", () => setTimeout(checkTextSelection, 10));
    document.addEventListener("keyup", () => setTimeout(checkTextSelection, 10));
    document.addEventListener("selectionchange", () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) hideSelectionPill();
    });

    selSaveBtn.addEventListener("click", async e => {
      e.stopPropagation();
      if (!currentSelectedPhrase) return;
      const phrase = currentSelectedPhrase;
      hideSelectionPill();
      window.getSelection().removeAllRanges();
      await saveCustomTextToPile(phrase, "");
    });

    selTransBtn.addEventListener("click", async e => {
      e.stopPropagation();
      if (!currentSelectedPhrase) return;
      const phrase = currentSelectedPhrase;
      const lang = ALL_LANGUAGES[currentLangKey];
      const sl = (lang.langCode || "en").split("-")[0].toLowerCase();

      selTransBtn.disabled = true;
      selTransBtn.textContent = "⏳…";
      try {
        const translated = await fetchInlineTranslation(phrase, sl);
        if (translated) {
          selTransBtn.textContent = translated;
        }
      } catch (err) {
        selTransBtn.textContent = "Error";
      } finally {
        selTransBtn.disabled = false;
        setTimeout(() => { selTransBtn.textContent = "🌐 Translate"; }, 3000);
      }
    });

    if (pileTabBtn) {
      pileTabBtn.addEventListener("dragover", e => {
        e.preventDefault();
        pileTabBtn.classList.add("drop-target");
      });
      pileTabBtn.addEventListener("dragleave", () => {
        pileTabBtn.classList.remove("drop-target");
      });
      pileTabBtn.addEventListener("drop", async e => {
        e.preventDefault();
        pileTabBtn.classList.remove("drop-target");
        const droppedText = (e.dataTransfer.getData("text/plain") || currentSelectedPhrase || "").trim();
        if (!droppedText) return;
        hideSelectionPill();
        if (window.getSelection()) window.getSelection().removeAllRanges();
        await saveCustomTextToPile(droppedText, "");
        switchView("pile", true);
      });
    }

    selectLanguage(currentLangKey, false);
    updateGoogleTranslateHref();

    const initialHash = location.hash.replace("#", "");
    const startView = VIEW_IDS.includes(initialHash) ? initialHash : "reader";
    history.replaceState({ view: startView }, "", "#" + startView);
    switchView(startView, false);
  }

  // ── Service Worker & Offline Status ─────────────────────────
  const offlineStatusEl = document.getElementById("offline-status");

  async function offlineStatusText() {
    if (!("serviceWorker" in navigator) || !window.caches) {
      return "Offline mode is not available in this browser";
    }
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return "Offline: setting up…";
    if (reg.waiting && navigator.serviceWorker.controller) {
      return "Update downloaded — reopen the app to apply";
    }
    if (reg.installing) return "Offline: caching app files…";
    if (!navigator.serviceWorker.controller) return "Offline: reopen the app once to activate";
    const appCopy = await caches.match("app.js", { ignoreSearch: true });
    return appCopy ? "Offline ready (" + APP_BUILD + ")" : "Offline: not cached yet";
  }

  function refreshOfflineStatus() {
    if (!offlineStatusEl) return;
    offlineStatusText()
      .then(txt => { offlineStatusEl.textContent = txt; })
      .catch(() => { offlineStatusEl.textContent = "Offline: status unknown"; });
  }

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.addEventListener("controllerchange", refreshOfflineStatus);
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" })
      .then(reg => {
        reg.update().catch(() => {});
        reg.addEventListener("updatefound", () => {
          const worker = reg.installing;
          if (worker) worker.addEventListener("statechange", refreshOfflineStatus);
        });
        refreshOfflineStatus();
      })
      .catch(() => {
        if (offlineStatusEl) offlineStatusEl.textContent = "Offline: registration failed";
      });
  }

  window.addEventListener("pagehide", () => cancelEngineOnly());
  init();
})();
