(() => {
  'use strict';

  const STORAGE_KEYS = {
    API_KEY: 'tlumacz_gemini_api_key_v1',
    MODEL_PREF: 'tlumacz_model_pref_v5',
    FAST_ROUTE: 'tlumacz_fast_route_v5',
    CUSTOM_PROMPT: 'tlumacz_custom_prompt_v1',
    THEME: 'tlumacz_theme_v5',
    TONE: 'tlumacz_tone_v1',
    HISTORY: 'tlumacz_history_v1',
    SEEDED: 'tlumacz_seeded_v1'
  };

  const LANG_META = {
    pl: { name: 'Polski', eyebrow: 'POLSKI', short: 'PL', tts: 'pl-PL' },
    no: { name: 'Norweski', eyebrow: 'NORSK BOKMÅL', short: 'NO', tts: 'nb-NO' },
    en: { name: 'Angielski', eyebrow: 'ENGLISH', short: 'EN', tts: 'en-US' }
  };

  const TONE_LABELS = {
    natural: 'Naturalny',
    formal: 'Oficjalny',
    casual: 'SMS'
  };

  const TARGET_PAIRS = {
    pl: ['no', 'en'],
    no: ['pl', 'en'],
    en: ['pl', 'no']
  };

  const STARTER_EXAMPLES = [
    {
      id: 'seed-1',
      source: 'Natalie , dziękuję za pamięć i życzenia. Jesteś niesamowita 😍. Dla was życzenia wesołych Świąt',
      detected_language: 'pl',
      tone: 'natural',
      favorite: true,
      isStarter: true,
      elapsedMs: 310,
      createdAt: Date.now() - 120000,
      translations: [
        {
          lang: 'no',
          text: 'Natalie, tusen takk for at du husket på oss og for julehilsenen. Du er fantastisk 😍. Ønsker dere alle en riktig god jul!',
          note: '',
          alternative: ''
        },
        {
          lang: 'en',
          text: 'Natalie, thank you so much for thinking of us and for the wishes. You are amazing 😍. Wishing you all a very Merry Christmas!',
          note: '',
          alternative: ''
        }
      ]
    },
    {
      id: 'seed-2',
      source: 'Dziękuję. Tobie i rodzinie życzę Wesołych Świąt 🎄🎄🎄. Tak 24 mam urodziny - tak jakoś się dziwnie wepchałem na ten świat. Pozdrawiam',
      detected_language: 'pl',
      tone: 'natural',
      favorite: false,
      isStarter: true,
      elapsedMs: 390,
      createdAt: Date.now() - 240000,
      translations: [
        {
          lang: 'no',
          text: 'Tusen takk. Ønsker deg og familien din en riktig god jul 🎄🎄🎄. Ja, jeg har bursdag den 24. – jeg klarte på en eller annen merkelig måte å snike meg inn i denne verdenen da. Hilsen!',
          note: '',
          alternative: ''
        },
        {
          lang: 'en',
          text: 'Thank you. Wishing you and your family a very Merry Christmas 🎄🎄🎄. Yes, my birthday is on the 24th – I somehow managed to sneak into this world then. Best regards!',
          note: '',
          alternative: ''
        }
      ]
    },
    {
      id: 'seed-3',
      source: 'Koperek i pietruszka',
      detected_language: 'pl',
      tone: 'natural',
      favorite: false,
      isStarter: true,
      elapsedMs: 240,
      createdAt: Date.now() - 360000,
      translations: [
        {
          lang: 'no',
          text: 'Dill og persille',
          note: 'Jeśli chodzi o korzeń pietruszki, użyj: persillerot.',
          alternative: 'Dill og persillerot'
        },
        {
          lang: 'en',
          text: 'Dill and parsley',
          note: 'Korzeń pietruszki to parsley root.',
          alternative: 'Dill and parsley root'
        }
      ]
    }
  ];

  const state = {
    apiKey: cleanApiKey(localStorage.getItem(STORAGE_KEYS.API_KEY) || ''),
    modelPref: localStorage.getItem(STORAGE_KEYS.MODEL_PREF) || 'fast',
    customPrompt: localStorage.getItem(STORAGE_KEYS.CUSTOM_PROMPT) || '',
    theme: localStorage.getItem(STORAGE_KEYS.THEME) || 'light',
    tone: localStorage.getItem(STORAGE_KEYS.TONE) || 'natural',
    history: [],
    currentEntry: null,
    historyFilter: 'all',
    historyQuery: '',
    isTranslating: false,
    activeAbort: null
  };

  const el = {
    html: document.documentElement,
    metaThemeColor: document.getElementById('metaThemeColor'),
    liveDot: document.getElementById('liveDot'),
    speedBadge: document.getElementById('speedBadge'),
    openHistoryBtn: document.getElementById('openHistoryBtn'),
    historyCount: document.getElementById('historyCount'),
    themeBtn: document.getElementById('themeBtn'),
    iconMoon: document.getElementById('iconMoon'),
    iconSun: document.getElementById('iconSun'),
    settingsBtn: document.getElementById('settingsBtn'),
    apiStatusDot: document.getElementById('apiStatusDot'),
    setupCallout: document.getElementById('setupCallout'),
    openSetupBtn: document.getElementById('openSetupBtn'),
    sourceWhisperRow: document.getElementById('sourceWhisperRow'),
    sourceWhisperText: document.getElementById('sourceWhisperText'),
    favCurrentBtn: document.getElementById('favCurrentBtn'),
    favStarGlyph: document.getElementById('favStarGlyph'),
    refineToggleBtn: document.getElementById('refineToggleBtn'),
    refineStrip: document.getElementById('refineStrip'),
    refineInput: document.getElementById('refineInput'),
    refineSendBtn: document.getElementById('refineSendBtn'),
    errorNotice: document.getElementById('errorNotice'),
    sheetsStack: document.getElementById('sheetsStack'),
    toneBtns: document.querySelectorAll('.ed-tone'),
    detectedHint: document.getElementById('detectedHint'),
    pasteBtn: document.getElementById('pasteBtn'),
    sourceInput: document.getElementById('sourceInput'),
    clearBtn: document.getElementById('clearBtn'),
    translateBtn: document.getElementById('translateBtn'),
    sendArrowIcon: document.getElementById('sendArrowIcon'),
    sendSpinner: document.getElementById('sendSpinner'),
    historyDrawer: document.getElementById('historyDrawer'),
    closeHistoryBtn: document.getElementById('closeHistoryBtn'),
    historySearch: document.getElementById('historySearch'),
    filterBtns: document.querySelectorAll('.ed-filter'),
    countAll: document.getElementById('countAll'),
    countFav: document.getElementById('countFav'),
    clearHistoryBtn: document.getElementById('clearHistoryBtn'),
    historyList: document.getElementById('historyList'),
    settingsModal: document.getElementById('settingsModal'),
    closeSettingsBtn: document.getElementById('closeSettingsBtn'),
    apiKeyInput: document.getElementById('apiKeyInput'),
    toggleKeyVisBtn: document.getElementById('toggleKeyVisBtn'),
    modelSelect: document.getElementById('modelSelect'),
    customPromptInput: document.getElementById('customPromptInput'),
    testApiBtn: document.getElementById('testApiBtn'),
    saveSettingsBtn: document.getElementById('saveSettingsBtn'),
    apiTestStatus: document.getElementById('apiTestStatus'),
    exportHistoryBtn: document.getElementById('exportHistoryBtn'),
    importHistoryInput: document.getElementById('importHistoryInput'),
    toast: document.getElementById('toast')
  };

  let toastTimer = null;

  function cleanApiKey(raw) {
    return (raw || '').trim().replace(/\s+/g, '').replace(/^["']+|["']+$/g, '');
  }

  function keyFingerprint(key) {
    if (!key) return '';
    return `${key.slice(0, 6)}_${key.length}_${key.slice(-4)}`;
  }

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.remove('hidden');
    if (navigator.vibrate) navigator.vibrate(10);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.add('hidden'), 1500);
  }

  async function copyToClipboard(text, pillEl = null, sheetEl = null) {
    if (!text) return;
    let ok = false;
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        ok = true;
      } catch (_) {
        ok = false;
      }
    }
    if (!ok) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      try {
        ok = document.execCommand('copy');
      } catch (_) {
        ok = false;
      }
      document.body.removeChild(ta);
    }

    if (!ok) {
      showToast('Nie udało się skopiować');
      return;
    }

    if (navigator.vibrate) navigator.vibrate(12);

    if (pillEl) {
      const prev = pillEl.dataset.defaultLabel || pillEl.textContent;
      pillEl.dataset.defaultLabel = prev;
      pillEl.classList.add('copied');
      pillEl.textContent = '✓ Skopiowano';
      if (sheetEl) sheetEl.classList.add('copied-flash');
      setTimeout(() => {
        pillEl.classList.remove('copied');
        pillEl.textContent = prev;
        if (sheetEl) sheetEl.classList.remove('copied-flash');
      }, 1350);
    } else {
      showToast('✓ Skopiowano do schowka');
    }
  }

  function speakText(text, langCode) {
    if (!('speechSynthesis' in window)) {
      showToast('Wymowa niedostępna');
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = LANG_META[langCode]?.tts || 'en-US';
    utter.rate = 0.96;
    window.speechSynthesis.speak(utter);
  }

  async function shareText(text) {
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch (_) {
        return;
      }
    }
    await copyToClipboard(text);
  }

  function guessSourceLang(text) {
    const t = (text || '').trim().toLowerCase();
    if (!t) return null;
    if (/[ąćęłńóśźż]/.test(t) || /\b(dziękuję|dziekuje|cześć|czesc|proszę|prosze|życzę|zycze|jestem|czy|nie|tak|pozdrawiam|jutro|dzisiaj|będzie|bedzie)\b/.test(t)) {
      return 'pl';
    }
    if (/[æøå]/.test(t) || /\b(takk|hei|jeg|det|ikke|og|for|med|ønsker|hilsen|skal|kan|har)\b/.test(t)) {
      return 'no';
    }
    if (/\b(thank|thanks|hello|hi|please|would|you|the|and|with|wishing|regards|have|will)\b/.test(t)) {
      return 'en';
    }
    return null;
  }

  function sizeClassForText(txt) {
    const len = (txt || '').length;
    if (len <= 52) return 'size-xl';
    if (len <= 165) return 'size-lg';
    return 'size-md';
  }

  // Compact, zero-bloat system instruction engineered for minimal TTFB & authentic naturalness
  function buildFastSystemPrompt(tone, customNotes) {
    const toneLine =
      tone === 'formal'
        ? 'Ton: uprzejmy, profesjonalny (praca/klient/mail), lecz naturalny.'
        : tone === 'casual'
          ? 'Ton: krótki, swobodny SMS do znajomego.'
          : 'Ton: ciepły, bardzo naturalny język codzienny (jak rodowity Norweg, Anglik i Polak).';

    let sys = [
      'Jesteś błyskawicznym tłumaczem PL / NO (Bokmål) / EN.',
      'tłumacz SENS, emocje i naturalne idiomy (zero kalek słowo w słowo). Po cichu naprawiaj literówki i interpunkcję. Zachowuj emoji i imiona.',
      toneLine,
      'Wykryj język wejścia (pl/no/en) i wypisz DWA pozostałe języki w tej kolejności:',
      'pl -> NO potem EN | no -> PL potem EN | en -> PL potem NO.',
      'FORMAT ODPOWIEDZI (bez markdownu, bez komentarzy wokół):',
      'SRC:<pl|no|en>',
      '===<KOD1>===',
      '<czysty tekst gotowy do skopiowania i wysłania>',
      '===<KOD2>===',
      '<czysty tekst gotowy do skopiowania i wysłania>',
      'Tylko przy istotnej wieloznaczności słowa dopisz pod tekstem danego języka osobne linie NOTE: <krótka wskazówka po polsku> oraz ALT: <drugi czysty wariant>.'
    ].join('\n');

    if (customNotes && customNotes.trim()) {
      sys += `\nKontekst: ${customNotes.trim()}`;
    }
    return sys;
  }

  // Incremental parser that works both mid-stream (partial chunks) and at completion
  function parseTaggedStream(rawText, fallbackSrc = 'pl') {
    const cleaned = (rawText || '').replace(/^```[a-z]*\n?/i, '').replace(/\n?```$/, '');
    const srcMatch = cleaned.match(/SRC:\s*(pl|no|en)/i);
    const detected = srcMatch ? srcMatch[1].toLowerCase() : fallbackSrc;

    const blockRegex = /===\s*(NO|EN|PL)\s*===\s*\n?([\s\S]*?)(?=(?:===\s*(?:NO|EN|PL)\s*===)|$)/gi;
    const translations = [];
    let match;

    while ((match = blockRegex.exec(cleaned)) !== null) {
      const lang = match[1].toLowerCase();
      const body = match[2] || '';
      const lines = body.split('\n');
      const mainLines = [];
      let note = '';
      let alternative = '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (/^NOTE:\s*/i.test(trimmed)) {
          note = trimmed.replace(/^NOTE:\s*/i, '').trim();
        } else if (/^ALT:\s*/i.test(trimmed)) {
          alternative = trimmed.replace(/^ALT:\s*/i, '').trim();
        } else if (!/^SRC:\s*(pl|no|en)$/i.test(trimmed)) {
          mainLines.push(line);
        }
      }

      const pureText = mainLines.join('\n').trim();
      translations.push({ lang, text: pureText, note, alternative });
    }

    // Fallback safety if model ever emitted JSON instead of ===TAG=== blocks
    if (translations.length === 0 && cleaned.trim().startsWith('{')) {
      try {
        const j = JSON.parse(cleaned);
        if (Array.isArray(j?.translations)) {
          return {
            detected_language: j.detected_language || fallbackSrc,
            translations: j.translations.map((t) => ({
              lang: String(t.lang || 'no').toLowerCase(),
              text: String(t.text || '').trim(),
              note: String(t.note || '').trim(),
              alternative: String(t.alternative || '').trim()
            }))
          };
        }
      } catch (_) {}
    }

    return { detected_language: detected, translations };
  }

  function buildThinkingConfig(modelName) {
    if (/gemini-2\.5/i.test(modelName)) {
      return { thinkingBudget: 0 };
    }
    if (/neon|carbon|hydrogen/i.test(modelName)) {
      return { thinkingLevel: 'LOW' };
    }
    return { thinkingLevel: 'MINIMAL' };
  }

  function loadFastRoute(apiKey) {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.FAST_ROUTE);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        parsed.fp === keyFingerprint(apiKey) &&
        parsed.pref === state.modelPref &&
        parsed.model
      ) {
        return parsed;
      }
    } catch (_) {}
    return null;
  }

  function saveFastRoute(apiKey, route) {
    try {
      localStorage.setItem(
        STORAGE_KEYS.FAST_ROUTE,
        JSON.stringify({
          fp: keyFingerprint(apiKey),
          pref: state.modelPref,
          ...route
        })
      );
    } catch (_) {}
  }

  async function resolveFastRoute(apiKey, signal) {
    const cached = loadFastRoute(apiKey);
    if (cached) return cached;

    // Discover enabled models once and cache!
    const authModes = [
      {
        authMode: 'header',
        url: 'https://generativelanguage.googleapis.com/v1beta/models',
        headers: { 'x-goog-api-key': apiKey }
      },
      {
        authMode: 'query',
        url: `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
        headers: {}
      }
    ];

    for (const attempt of authModes) {
      try {
        const res = await fetch(attempt.url, {
          method: 'GET',
          headers: attempt.headers,
          signal
        });
        if (!res.ok) continue;
        const data = await res.json();
        const available = (data?.models || [])
          .filter((m) => {
            const methods = m?.supportedGenerationMethods || [];
            return methods.length === 0 || methods.includes('generateContent');
          })
          .map((m) => String(m.name || '').replace(/^models\//, ''))
          .filter(Boolean);

        let priority;
        if (state.modelPref === 'gemini-4-neon') {
          priority = ['gemini-4-neon', 'gemini-helium', 'gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-2.5-flash'];
        } else if (state.modelPref === 'gemini-helium') {
          priority = ['gemini-helium', 'gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-2.5-flash'];
        } else {
          // 'fast' default -> absolute lowest latency first!
          priority = [
            'gemini-3.5-flash-lite',
            'gemini-3.1-flash-lite',
            'gemini-helium',
            'gemini-3.8-flash',
            'gemini-3.6-flash',
            'gemini-3-flash-preview',
            'gemini-2.5-flash-lite',
            'gemini-2.5-flash'
          ];
        }

        let chosen = priority.find((p) => available.includes(p));
        if (!chosen) {
          chosen = available.find(
            (n) => n.startsWith('gemini-') && !/tts|image|banana|embed|live|transcribe|veo|omni|robotics/i.test(n)
          );
        }

        if (chosen) {
          const route = {
            model: chosen,
            authMode: attempt.authMode,
            useThinkingConfig: true
          };
          saveFastRoute(apiKey, route);
          return route;
        }
      } catch (err) {
        if (err?.name === 'AbortError') throw err;
      }
    }

    // Default optimistic direct route if /models wasn't reachable
    return {
      model: state.modelPref === 'fast' ? 'gemini-3.5-flash-lite' : state.modelPref,
      authMode: 'header',
      useThinkingConfig: true
    };
  }

  async function streamTranslation(userPrompt, onPartial, signal) {
    const apiKey = cleanApiKey(state.apiKey);
    if (!apiKey) {
      openSettings();
      throw new Error('Dodaj najpierw klucz Gemini API w ustawieniach (⚙).');
    }

    const t0 = performance.now();
    let ttfbMs = null;
    let route = await resolveFastRoute(apiKey, signal);
    const sysPrompt = buildFastSystemPrompt(state.tone, state.customPrompt);

    async function executeStream(activeRoute) {
      const base = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(activeRoute.model)}:streamGenerateContent?alt=sse`;
      const url =
        activeRoute.authMode === 'query'
          ? `${base}&key=${encodeURIComponent(apiKey)}`
          : base;

      const headers =
        activeRoute.authMode === 'query'
          ? { 'Content-Type': 'application/json' }
          : { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey };

      const generationConfig = {};
      if (activeRoute.useThinkingConfig) {
        generationConfig.thinkingConfig = buildThinkingConfig(activeRoute.model);
      }

      const body = JSON.stringify({
        systemInstruction: { parts: [{ text: sysPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig
      });

      const res = await fetch(url, { method: 'POST', headers, body, signal });

      if (!res.ok) {
        let errMsg = `HTTP ${res.status}`;
        try {
          const errJson = await res.json();
          errMsg = errJson?.error?.message || errMsg;
        } catch (_) {}
        const err = new Error(errMsg);
        err.status = res.status;
        throw err;
      }

      if (!res.body) {
        const fullJson = await res.json();
        const text = (fullJson?.candidates?.[0]?.content?.parts || [])
          .map((p) => p?.text || '')
          .join('');
        ttfbMs = Math.round(performance.now() - t0);
        return { raw: text, ttfbMs, totalMs: ttfbMs, model: activeRoute.model };
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let sseCarry = '';
      let accumulated = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        sseCarry += decoder.decode(value, { stream: true });

        const lines = sseCarry.split('\n');
        sseCarry = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data:')) continue;
          const jsonStr = trimmed.slice(5).trim();
          if (!jsonStr || jsonStr === '[DONE]') continue;
          try {
            const chunkObj = JSON.parse(jsonStr);
            const parts = chunkObj?.candidates?.[0]?.content?.parts || [];
            for (const p of parts) {
              if (p?.thought) continue;
              if (typeof p?.text === 'string' && p.text) {
                if (ttfbMs === null) {
                  ttfbMs = Math.round(performance.now() - t0);
                }
                accumulated += p.text;
              }
            }
            if (accumulated && onPartial) {
              onPartial(accumulated, ttfbMs);
            }
          } catch (_) {}
        }
      }

      const totalMs = Math.round(performance.now() - t0);
      return {
        raw: accumulated,
        ttfbMs: ttfbMs || totalMs,
        totalMs,
        model: activeRoute.model
      };
    }

    try {
      const out = await executeStream(route);
      saveFastRoute(apiKey, route);
      return out;
    } catch (err) {
      if (err?.name === 'AbortError') throw err;

      // Automatic instant recovery if thinkingConfig wasn't accepted by a specific model variant
      if (err.status === 400 && route.useThinkingConfig) {
        route = { ...route, useThinkingConfig: false };
        const out = await executeStream(route);
        saveFastRoute(apiKey, route);
        return out;
      }

      // Clear stale cached route and re-discover once
      localStorage.removeItem(STORAGE_KEYS.FAST_ROUTE);
      const freshRoute = await resolveFastRoute(apiKey, signal);
      const out = await executeStream({ ...freshRoute, useThinkingConfig: false });
      saveFastRoute(apiKey, { ...freshRoute, useThinkingConfig: false });
      return out;
    }
  }

  // Build / update Editorial Sheets cleanly without flicker during 60fps SSE streaming
  function renderSheets(entry, streamingState = null) {
    if (!entry) return;

    el.sourceWhisperText.textContent = `„${entry.source}”`;
    el.favCurrentBtn.classList.toggle('fav-on', Boolean(entry.favorite));
    el.favStarGlyph.textContent = entry.favorite ? '★' : '☆';

    const items = entry.translations || [];
    const existingCards = el.sheetsStack.querySelectorAll('.ed-sheet');

    // Re-use existing DOM cards during streaming if language slots match!
    const sameSlots =
      existingCards.length === items.length &&
      items.every((it, idx) => existingCards[idx]?.dataset.lang === it.lang);

    if (!sameSlots) {
      el.sheetsStack.innerHTML = '';
      items.forEach((item, index) => {
        const meta = LANG_META[item.lang] || { name: item.lang.toUpperCase(), eyebrow: item.lang.toUpperCase(), short: item.lang.toUpperCase() };
        const sheet = document.createElement('article');
        sheet.className = `ed-sheet ${index === 0 ? 'primary-sheet' : 'secondary-sheet'}`;
        sheet.dataset.lang = item.lang;

        const top = document.createElement('div');
        top.className = 'sheet-meta-top';

        const langTag = document.createElement('span');
        langTag.className = 'sheet-lang-tag';
        langTag.textContent = meta.eyebrow;

        const copyPill = document.createElement('span');
        copyPill.className = 'copy-status-pill';
        copyPill.textContent = 'Dotknij, by skopiować';

        top.append(langTag, copyPill);

        const body = document.createElement('div');
        body.className = `sheet-translation-body ${sizeClassForText(item.text)}`;

        const nuanceBox = document.createElement('div');
        nuanceBox.className = 'sheet-nuance-box hidden';

        const footer = document.createElement('div');
        footer.className = 'sheet-footer';

        const timingSpan = document.createElement('span');
        timingSpan.className = 'sheet-timing-meta';

        const tools = document.createElement('div');
        tools.className = 'sheet-micro-tools';

        const speakBtn = document.createElement('button');
        speakBtn.type = 'button';
        speakBtn.className = 'micro-tool-btn';
        speakBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg><span>Wymowa</span>`;
        speakBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const currentTxt = sheet.dataset.cleanText || '';
          if (currentTxt) speakText(currentTxt, item.lang);
        });

        const shareBtn = document.createElement('button');
        shareBtn.type = 'button';
        shareBtn.className = 'micro-tool-btn';
        shareBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"></path><polyline points="16 6 12 2 8 6"></polyline><line x1="12" y1="2" x2="12" y2="15"></line></svg><span>Wyślij</span>`;
        shareBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const currentTxt = sheet.dataset.cleanText || '';
          if (currentTxt) shareText(currentTxt);
        });

        tools.append(speakBtn, shareBtn);
        footer.append(timingSpan, tools);

        sheet.append(top, body, nuanceBox, footer);

        // Whole card 1-tap copy (unless user actively highlighted a substring manually)
        sheet.addEventListener('click', () => {
          const sel = window.getSelection ? window.getSelection().toString().trim() : '';
          if (sel.length > 0) return;
          const currentTxt = sheet.dataset.cleanText || '';
          if (!currentTxt) return;
          copyToClipboard(currentTxt, copyPill, sheet);
        });

        el.sheetsStack.appendChild(sheet);
      });
    }

    const cards = el.sheetsStack.querySelectorAll('.ed-sheet');
    items.forEach((item, index) => {
      const sheet = cards[index];
      if (!sheet) return;
      sheet.dataset.cleanText = item.text || '';

      const body = sheet.querySelector('.sheet-translation-body');
      body.className = `sheet-translation-body ${sizeClassForText(item.text)}`;
      body.textContent = item.text || '';

      if (streamingState && streamingState.activeSlot === index) {
        const cursor = document.createElement('span');
        cursor.className = 'stream-cursor';
        body.appendChild(cursor);
      }

      const nuanceBox = sheet.querySelector('.sheet-nuance-box');
      const hasNote = Boolean(item.note && item.note.trim());
      const hasAlt = Boolean(item.alternative && item.alternative.trim());

      if (!streamingState && (hasNote || hasAlt)) {
        nuanceBox.classList.remove('hidden');
        nuanceBox.innerHTML = '';
        if (hasNote) {
          const n = document.createElement('div');
          n.className = 'sheet-note-line';
          n.textContent = item.note.trim();
          nuanceBox.appendChild(n);
        }
        if (hasAlt) {
          const altRow = document.createElement('div');
          altRow.className = 'sheet-alt-row';
          const altCopy = document.createElement('span');
          altCopy.className = 'sheet-alt-copy';
          altCopy.textContent = item.alternative.trim();

          const altBtn = document.createElement('button');
          altBtn.type = 'button';
          altBtn.className = 'sheet-alt-btn';
          altBtn.textContent = 'Kopiuj wariant';
          altBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            copyToClipboard(item.alternative.trim(), altBtn);
          });

          altRow.append(altCopy, altBtn);
          nuanceBox.appendChild(altRow);
        }
      } else {
        nuanceBox.classList.add('hidden');
      }

      const timingSpan = sheet.querySelector('.sheet-timing-meta');
      const toneName = TONE_LABELS[entry.tone] || 'Naturalny';
      if (streamingState) {
        timingSpan.textContent = streamingState.ttfbMs
          ? `${(streamingState.ttfbMs / 1000).toFixed(2)}s • strumieniowanie...`
          : 'łączenie...';
      } else if (entry.elapsedMs != null) {
        timingSpan.textContent = `${(entry.elapsedMs / 1000).toFixed(2)}s • ${toneName}`;
      } else {
        timingSpan.textContent = toneName;
      }
    });
  }

  function setBusyUI(busy) {
    state.isTranslating = busy;
    el.liveDot.classList.toggle('streaming', busy);
    el.sendArrowIcon.classList.toggle('hidden', busy);
    el.sendSpinner.classList.toggle('hidden', !busy);
    if (busy) {
      el.errorNotice.classList.add('hidden');
    }
  }

  async function runTranslation(customRefineInstruction = '') {
    const rawInput = el.sourceInput.value.trim();
    const baseSource = customRefineInstruction && state.currentEntry ? state.currentEntry.source : rawInput;

    if (!baseSource) {
      el.sourceInput.focus();
      showToast('Wpisz lub wklej wiadomość');
      return;
    }

    // Dismiss mobile keyboard immediately so both Editorial Sheets are visible for 1-tap copy!
    el.sourceInput.blur();
    el.refineInput.blur();

    // Instant 0ms cache hit if exact same phrase + tone already exists in history (and not refining)
    if (!customRefineInstruction) {
      const cachedHit = state.history.find(
        (h) =>
          !h.isStarter &&
          h.tone === state.tone &&
          h.source.trim().toLowerCase() === baseSource.toLowerCase() &&
          Array.isArray(h.translations) &&
          h.translations.length >= 2
      );
      if (cachedHit) {
        const instantEntry = { ...cachedHit, elapsedMs: 10 };
        state.currentEntry = instantEntry;
        el.speedBadge.textContent = '0.01s ⚡';
        el.speedBadge.classList.add('fast');
        renderSheets(instantEntry, null);
        return;
      }
    }

    if (state.activeAbort) {
      state.activeAbort.abort();
    }
    const abortCtrl = new AbortController();
    state.activeAbort = abortCtrl;

    const guessedSrc = guessSourceLang(baseSource) || 'pl';
    const predictedTargets = TARGET_PAIRS[guessedSrc] || ['no', 'en'];

    // Prepare immediate skeleton sheets with live blinking cursor (0ms perceived start!)
    const liveEntry = {
      id: `tr-${Date.now()}`,
      source: baseSource,
      detected_language: guessedSrc,
      tone: state.tone,
      favorite: false,
      createdAt: Date.now(),
      translations: predictedTargets.map((lang) => ({
        lang,
        text: '',
        note: '',
        alternative: ''
      }))
    };

    state.currentEntry = liveEntry;
    setBusyUI(true);
    renderSheets(liveEntry, { activeSlot: 0, ttfbMs: null });

    const userPrompt = customRefineInstruction
      ? `Tekst: ${baseSource}\nDotychczasowe tłumaczenie: ${JSON.stringify(state.currentEntry.translations)}\nZmień zgodnie z prośbą: ${customRefineInstruction}`
      : baseSource;

    let rafPending = false;
    let latestRaw = '';
    let latestTtfb = null;

    const flushPartial = () => {
      rafPending = false;
      if (!state.isTranslating) return;
      const parsed = parseTaggedStream(latestRaw, guessedSrc);
      const targets = TARGET_PAIRS[parsed.detected_language] || predictedTargets;

      liveEntry.detected_language = parsed.detected_language;
      liveEntry.translations = targets.map((tLang) => {
        const found = parsed.translations.find((x) => x.lang === tLang);
        return found || { lang: tLang, text: '', note: '', alternative: '' };
      });

      const activeSlot = parsed.translations.length >= 2 ? 1 : 0;
      if (latestTtfb) {
        el.speedBadge.textContent = `${(latestTtfb / 1000).toFixed(2)}s`;
        el.speedBadge.classList.add('fast');
      }
      renderSheets(liveEntry, { activeSlot, ttfbMs: latestTtfb });
    };

    try {
      const result = await streamTranslation(
        userPrompt,
        (partialText, ttfb) => {
          latestRaw = partialText;
          latestTtfb = ttfb;
          if (!rafPending) {
            rafPending = true;
            requestAnimationFrame(flushPartial);
          }
        },
        abortCtrl.signal
      );

      const finalParsed = parseTaggedStream(result.raw, guessedSrc);
      if (!finalParsed.translations.length) {
        throw new Error('Nie udało się odczytać odpowiedzi modelu. Spróbuj ponownie.');
      }

      const finalEntry = {
        id: `tr-${Date.now()}`,
        source: baseSource,
        detected_language: finalParsed.detected_language,
        tone: state.tone,
        favorite: false,
        elapsedMs: result.ttfbMs || result.totalMs,
        totalMs: result.totalMs,
        createdAt: Date.now(),
        translations: finalParsed.translations
      };

      state.currentEntry = finalEntry;
      upsertHistory(finalEntry);

      el.speedBadge.textContent = `${(finalEntry.elapsedMs / 1000).toFixed(2)}s ⚡`;
      el.speedBadge.classList.add('fast');
      renderSheets(finalEntry, null);

      if (customRefineInstruction) {
        el.refineInput.value = '';
        el.refineStrip.classList.add('hidden');
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
      el.errorNotice.textContent = err.message || 'Błąd połączenia z Gemini API.';
      el.errorNotice.classList.remove('hidden');
    } finally {
      if (state.activeAbort === abortCtrl) {
        state.activeAbort = null;
        setBusyUI(false);
      }
    }
  }

  function saveHistory() {
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(state.history));
    updateHistoryCounts();
  }

  function loadHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.HISTORY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) state.history = parsed;
      }
    } catch (_) {
      state.history = [];
    }

    if (!localStorage.getItem(STORAGE_KEYS.SEEDED) && state.history.length === 0) {
      state.history = [...STARTER_EXAMPLES];
      localStorage.setItem(STORAGE_KEYS.SEEDED, '1');
      saveHistory();
    }

    state.currentEntry = state.history[0] || STARTER_EXAMPLES[0];
    updateHistoryCounts();
  }

  function upsertHistory(entry) {
    const dupIdx = state.history.findIndex(
      (h) => !h.isStarter && h.source.trim().toLowerCase() === entry.source.trim().toLowerCase() && h.tone === entry.tone
    );
    if (dupIdx !== -1) {
      entry.favorite = state.history[dupIdx].favorite;
      state.history.splice(dupIdx, 1);
    }
    state.history.unshift(entry);
    if (state.history.length > 300) state.history = state.history.slice(0, 300);
    saveHistory();
  }

  function updateHistoryCounts() {
    const total = state.history.length;
    const favs = state.history.filter((h) => h.favorite).length;
    el.historyCount.textContent = String(total);
    el.countAll.textContent = `(${total})`;
    el.countFav.textContent = `(${favs})`;
  }

  function formatDate(ts) {
    try {
      return new Date(ts).toLocaleString('pl-PL', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (_) {
      return '';
    }
  }

  function renderHistoryList() {
    updateHistoryCounts();
    const q = state.historyQuery.trim().toLowerCase();
    const items = state.history.filter((item) => {
      if (state.historyFilter === 'fav' && !item.favorite) return false;
      if (!q) return true;
      if (item.source.toLowerCase().includes(q)) return true;
      return (item.translations || []).some((t) => (t.text || '').toLowerCase().includes(q));
    });

    el.historyList.innerHTML = '';

    if (!items.length) {
      const empty = document.createElement('div');
      empty.className = 'hist-empty';
      empty.textContent = q
        ? 'Brak pasujących wpisów w archiwum.'
        : state.historyFilter === 'fav'
          ? 'Brak ulubionych tłumaczeń (oznacz gwiazdką ☆ przy wyniku).'
          : 'Archiwum tłumaczeń jest puste.';
      el.historyList.appendChild(empty);
      return;
    }

    items.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'hist-card';

      const top = document.createElement('div');
      top.className = 'hist-top';

      const srcShort = LANG_META[item.detected_language]?.short || 'PL';
      const metaSpan = document.createElement('span');
      metaSpan.textContent = `${srcShort} • ${formatDate(item.createdAt)}`;

      const actions = document.createElement('div');
      actions.className = 'hist-actions';

      const favBtn = document.createElement('button');
      favBtn.type = 'button';
      favBtn.className = `hist-mini-btn ${item.favorite ? 'fav-on' : ''}`;
      favBtn.textContent = item.favorite ? '★' : '☆';
      favBtn.addEventListener('click', () => {
        item.favorite = !item.favorite;
        saveHistory();
        renderHistoryList();
        if (state.currentEntry?.id === item.id) renderSheets(state.currentEntry, null);
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'hist-mini-btn';
      delBtn.textContent = 'Usuń';
      delBtn.addEventListener('click', () => {
        state.history = state.history.filter((h) => h.id !== item.id);
        saveHistory();
        renderHistoryList();
      });

      actions.append(favBtn, delBtn);
      top.append(metaSpan, actions);

      const srcDiv = document.createElement('div');
      srcDiv.className = 'hist-source';
      srcDiv.textContent = `„${item.source}”`;
      srcDiv.addEventListener('click', () => {
        state.currentEntry = item;
        el.sourceInput.value = item.source;
        syncComposerHeight();
        renderSheets(item, null);
        closeHistory();
      });

      const rows = document.createElement('div');
      rows.className = 'hist-rows';

      (item.translations || []).forEach((t) => {
        const row = document.createElement('div');
        row.className = 'hist-row';
        const shortCode = LANG_META[t.lang]?.short || t.lang.toUpperCase();

        const txt = document.createElement('div');
        txt.className = 'hist-row-text';
        txt.textContent = t.text;

        const cp = document.createElement('button');
        cp.type = 'button';
        cp.className = 'hist-copy-pill';
        cp.textContent = `Kopiuj ${shortCode}`;

        txt.addEventListener('click', () => copyToClipboard(t.text, cp));
        cp.addEventListener('click', () => copyToClipboard(t.text, cp));

        row.append(txt, cp);
        rows.appendChild(row);
      });

      card.append(top, srcDiv, rows);
      el.historyList.appendChild(card);
    });
  }

  function applyTheme(theme) {
    state.theme = theme;
    el.html.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
    el.iconMoon.classList.toggle('hidden', theme === 'dark');
    el.iconSun.classList.toggle('hidden', theme === 'light');
    if (el.metaThemeColor) {
      el.metaThemeColor.setAttribute('content', theme === 'dark' ? '#11100F' : '#F5F2EB');
    }
  }

  function updateApiIndicators() {
    const ready = Boolean(state.apiKey && state.apiKey.length > 10);
    el.apiStatusDot.classList.toggle('ready', ready);
    el.setupCallout.classList.toggle('hidden', ready);
  }

  function syncComposerHeight() {
    const ta = el.sourceInput;
    const val = ta.value;
    // Toggle clear button BEFORE measuring scrollHeight so textarea width is accurate!
    el.clearBtn.classList.toggle('hidden', val.length === 0);
    ta.style.height = 'auto';
    const nextH = Math.min(ta.scrollHeight, 132);
    ta.style.height = `${nextH}px`;
    ta.style.overflowY = ta.scrollHeight > 132 ? 'auto' : 'hidden';

    const g = guessSourceLang(val);
    if (g === 'pl') el.detectedHint.textContent = 'PL → NO·EN';
    else if (g === 'no') el.detectedHint.textContent = 'NO → PL·EN';
    else if (g === 'en') el.detectedHint.textContent = 'EN → PL·NO';
    else el.detectedHint.textContent = 'PL·NO·EN';
  }

  function openHistory() {
    renderHistoryList();
    el.historyDrawer.classList.remove('hidden');
  }

  function closeHistory() {
    el.historyDrawer.classList.add('hidden');
  }

  function openSettings() {
    el.apiKeyInput.value = state.apiKey;
    el.modelSelect.value = state.modelPref;
    el.customPromptInput.value = state.customPrompt;
    el.apiTestStatus.classList.add('hidden');
    el.settingsModal.classList.remove('hidden');
  }

  function closeSettings() {
    el.settingsModal.classList.add('hidden');
  }

  function bindEvents() {
    // Force 100% plain-text clipboard on any manual iOS selection copy (strips HTML/fonts/colors)
    document.addEventListener('copy', (e) => {
      const sel = window.getSelection ? window.getSelection().toString() : '';
      if (sel && e.clipboardData) {
        e.clipboardData.setData('text/plain', sel);
        e.preventDefault();
      }
    });

    el.themeBtn.addEventListener('click', () => {
      applyTheme(state.theme === 'light' ? 'dark' : 'light');
    });

    el.openHistoryBtn.addEventListener('click', openHistory);
    el.closeHistoryBtn.addEventListener('click', closeHistory);
    el.historyDrawer.addEventListener('click', (e) => {
      if (e.target === el.historyDrawer) closeHistory();
    });

    el.settingsBtn.addEventListener('click', openSettings);
    el.openSetupBtn.addEventListener('click', openSettings);
    el.closeSettingsBtn.addEventListener('click', closeSettings);
    el.settingsModal.addEventListener('click', (e) => {
      if (e.target === el.settingsModal) closeSettings();
    });

    el.toggleKeyVisBtn.addEventListener('click', () => {
      const hidden = el.apiKeyInput.type === 'password';
      el.apiKeyInput.type = hidden ? 'text' : 'password';
      el.toggleKeyVisBtn.textContent = hidden ? 'Ukryj' : 'Pokaż';
    });

    el.saveSettingsBtn.addEventListener('click', () => {
      const newKey = cleanApiKey(el.apiKeyInput.value);
      const newPref = el.modelSelect.value;
      if (newKey !== state.apiKey || newPref !== state.modelPref) {
        localStorage.removeItem(STORAGE_KEYS.FAST_ROUTE);
      }
      state.apiKey = newKey;
      state.modelPref = newPref;
      state.customPrompt = el.customPromptInput.value.trim();

      localStorage.setItem(STORAGE_KEYS.API_KEY, state.apiKey);
      localStorage.setItem(STORAGE_KEYS.MODEL_PREF, state.modelPref);
      localStorage.setItem(STORAGE_KEYS.CUSTOM_PROMPT, state.customPrompt);

      updateApiIndicators();
      closeSettings();
      showToast('Zapisano ustawienia');

      // Warm up Fast-Path model cache silently in the background!
      if (state.apiKey) {
        resolveFastRoute(state.apiKey).catch(() => {});
      }
    });

    el.testApiBtn.addEventListener('click', async () => {
      state.apiKey = cleanApiKey(el.apiKeyInput.value);
      state.modelPref = el.modelSelect.value;
      el.apiKeyInput.value = state.apiKey;
      localStorage.removeItem(STORAGE_KEYS.FAST_ROUTE);

      el.apiTestStatus.classList.remove('hidden');
      el.apiTestStatus.textContent = '⏱ Mierzę czas pierwszego słowa i pełnego strumienia...';
      try {
        // Warm route once, then measure warm streaming speed!
        await resolveFastRoute(state.apiKey);
        const res = await streamTranslation('Dziękuję za wiadomość, odezwę się jutro!', null);
        const parsed = parseTaggedStream(res.raw, 'pl');
        const sample = parsed.translations[0]?.text || 'OK';
        localStorage.setItem(STORAGE_KEYS.API_KEY, state.apiKey);
        localStorage.setItem(STORAGE_KEYS.MODEL_PREF, state.modelPref);
        updateApiIndicators();
        el.apiTestStatus.textContent = `⚡ Pierwsze słowa: ${(res.ttfbMs / 1000).toFixed(2)}s • Całość: ${(res.totalMs / 1000).toFixed(2)}s (${res.model}) — „${sample}”`;
      } catch (err) {
        el.apiTestStatus.textContent = `❌ Błąd: ${err.message}`;
      }
    });

    el.toneBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tone === state.tone);
      btn.addEventListener('click', () => {
        const nextTone = btn.dataset.tone;
        if (state.tone === nextTone) return;
        state.tone = nextTone;
        localStorage.setItem(STORAGE_KEYS.TONE, state.tone);
        el.toneBtns.forEach((b) => b.classList.toggle('active', b.dataset.tone === state.tone));
        // If there is active text in input, re-translate immediately in the new tone!
        if (el.sourceInput.value.trim() && state.apiKey) {
          runTranslation();
        }
      });
    });

    el.sourceInput.addEventListener('input', syncComposerHeight);

    // Pressing "Send/Return" on iPhone keyboard translates right away (Shift+Enter inserts newline)
    el.sourceInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        runTranslation();
      }
    });

    el.clearBtn.addEventListener('click', () => {
      el.sourceInput.value = '';
      syncComposerHeight();
      el.sourceInput.focus();
    });

    el.pasteBtn.addEventListener('click', async () => {
      try {
        const txt = await navigator.clipboard.readText();
        if (txt && txt.trim()) {
          el.sourceInput.value = txt.trim();
          syncComposerHeight();
          if (state.apiKey) {
            runTranslation();
          } else {
            showToast('Wklejono ze schowka');
          }
        } else {
          el.sourceInput.focus();
          showToast('Schowek jest pusty');
        }
      } catch (_) {
        el.sourceInput.focus();
        showToast('Stuknij w pole i wybierz „Wklej”');
      }
    });

    el.translateBtn.addEventListener('click', () => runTranslation());

    el.favCurrentBtn.addEventListener('click', () => {
      if (!state.currentEntry) return;
      state.currentEntry.favorite = !state.currentEntry.favorite;
      const idx = state.history.findIndex((h) => h.id === state.currentEntry.id);
      if (idx !== -1) state.history[idx].favorite = state.currentEntry.favorite;
      else state.history.unshift(state.currentEntry);
      saveHistory();
      renderSheets(state.currentEntry, null);
      showToast(state.currentEntry.favorite ? '★ Dodano do ulubionych' : 'Usunięto z ulubionych');
    });

    el.refineToggleBtn.addEventListener('click', () => {
      el.refineStrip.classList.toggle('hidden');
      if (!el.refineStrip.classList.contains('hidden')) {
        el.refineInput.focus();
      }
    });

    el.refineSendBtn.addEventListener('click', () => {
      const val = el.refineInput.value.trim();
      if (val) runTranslation(val);
    });

    el.refineInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const val = el.refineInput.value.trim();
        if (val) runTranslation(val);
      }
    });

    el.historySearch.addEventListener('input', () => {
      state.historyQuery = el.historySearch.value;
      renderHistoryList();
    });

    el.filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.historyFilter = btn.dataset.filter;
        el.filterBtns.forEach((b) => b.classList.toggle('active', b.dataset.filter === state.historyFilter));
        renderHistoryList();
      });
    });

    el.clearHistoryBtn.addEventListener('click', () => {
      const hasFav = state.history.some((h) => h.favorite);
      const msg = hasFav
        ? 'Wyczyścić historię? (Wpisy ★ Ulubione zostaną zachowane)'
        : 'Wyczyścić całą historię tłumaczeń?';
      if (!window.confirm(msg)) return;
      state.history = state.history.filter((h) => h.favorite);
      saveHistory();
      renderHistoryList();
      showToast('Archiwum wyczyszczone');
    });

    el.exportHistoryBtn.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state.history, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tlumacz-archiwum-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Pobrano kopię JSON');
    });

    el.importHistoryInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text());
        if (!Array.isArray(parsed)) throw new Error('Nieprawidłowy plik JSON');
        const ids = new Set(state.history.map((h) => h.id));
        let count = 0;
        parsed.forEach((it) => {
          if (it?.source && Array.isArray(it?.translations) && !ids.has(it.id)) {
            state.history.push(it);
            count++;
          }
        });
        state.history.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        saveHistory();
        showToast(`Zaimportowano ${count} wpisów`);
      } catch (err) {
        showToast(`Błąd: ${err.message}`);
      } finally {
        e.target.value = '';
      }
    });
  }

  function init() {
    applyTheme(state.theme);
    loadHistory();
    updateApiIndicators();
    renderSheets(state.currentEntry, null);
    bindEvents();

    // Pre-warm Fast-Path route in the background on app open so the 1st translation is already instant!
    if (state.apiKey) {
      resolveFastRoute(state.apiKey).catch(() => {});
    }

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('./sw.js?v=5.1')
          .then((reg) => reg.update())
          .catch(() => {});
      });
    }
  }

  init();
})();
