(() => {
  'use strict';

  const STORAGE_KEYS = {
    API_KEY: 'tlumacz_gemini_api_key_v1',
    MODEL: 'tlumacz_gemini_model_v1',
    CUSTOM_PROMPT: 'tlumacz_custom_prompt_v1',
    THEME: 'tlumacz_theme_v1',
    TONE: 'tlumacz_tone_v1',
    HISTORY: 'tlumacz_history_v1',
    SEEDED: 'tlumacz_seeded_v1'
  };

  const LANG_META = {
    pl: { name: 'Polski', flag: '🇵🇱', tts: 'pl-PL', short: 'PL' },
    no: { name: 'Norweski', flag: '🇳🇴', tts: 'nb-NO', short: 'NO' },
    en: { name: 'Angielski', flag: '🇬🇧', tts: 'en-US', short: 'EN' }
  };

  const MODEL_LABELS = {
    'gemini-helium': 'Helium',
    'gemini-3.5-flash-lite': 'Flash-Lite',
    'gemini-4-neon': 'Neon 4'
  };

  // Starter examples modeled directly after the user's Gemini "Tłumacz" chat
  const STARTER_EXAMPLES = [
    {
      id: 'seed-1',
      source: 'Natalie , dziękuję za pamięć i życzenia. Jesteś niesamowita 😍. Dla was życzenia wesołych Świąt',
      detected_language: 'pl',
      tone: 'natural',
      favorite: true,
      isStarter: true,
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
      createdAt: Date.now() - 360000,
      translations: [
        {
          lang: 'no',
          text: 'Dill og persille',
          note: 'Jeśli chodzi o korzeń pietruszki, to jest to persillerot.',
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

  // App State
  const state = {
    apiKey: localStorage.getItem(STORAGE_KEYS.API_KEY) || '',
    model: localStorage.getItem(STORAGE_KEYS.MODEL) || 'gemini-helium',
    customPrompt: localStorage.getItem(STORAGE_KEYS.CUSTOM_PROMPT) || '',
    theme: localStorage.getItem(STORAGE_KEYS.THEME) || 'dark',
    tone: localStorage.getItem(STORAGE_KEYS.TONE) || 'natural',
    history: [],
    currentEntry: null,
    lastInteractionId: null,
    historyFilter: 'all',
    historyQuery: '',
    isTranslating: false
  };

  // DOM References
  const el = {
    html: document.documentElement,
    activeModelBadge: document.getElementById('activeModelBadge'),
    apiStatusDot: document.getElementById('apiStatusDot'),
    apiSetupBanner: document.getElementById('apiSetupBanner'),
    openSetupBtn: document.getElementById('openSetupBtn'),
    themeBtn: document.getElementById('themeBtn'),
    themeIconSun: document.getElementById('themeIconSun'),
    themeIconMoon: document.getElementById('themeIconMoon'),
    settingsBtn: document.getElementById('settingsBtn'),
    toneChips: document.querySelectorAll('.tone-chip'),
    detectedLangBadge: document.getElementById('detectedLangBadge'),
    pasteBtn: document.getElementById('pasteBtn'),
    clearInputBtn: document.getElementById('clearInputBtn'),
    sourceInput: document.getElementById('sourceInput'),
    charCounter: document.getElementById('charCounter'),
    translateBtn: document.getElementById('translateBtn'),
    translateBtnLabel: document.getElementById('translateBtnLabel'),
    translateBtnIcon: document.getElementById('translateBtnIcon'),
    translateSpinner: document.getElementById('translateSpinner'),
    errorBox: document.getElementById('errorBox'),
    loadingSkeleton: document.getElementById('loadingSkeleton'),
    resultsSection: document.getElementById('resultsSection'),
    resultsSourceTag: document.getElementById('resultsSourceTag'),
    favCurrentBtn: document.getElementById('favCurrentBtn'),
    copyBothBtn: document.getElementById('copyBothBtn'),
    cardsContainer: document.getElementById('cardsContainer'),
    refineBar: document.getElementById('refineBar'),
    refineInput: document.getElementById('refineInput'),
    refineBtn: document.getElementById('refineBtn'),
    navTabs: document.querySelectorAll('.nav-tab'),
    tabTranslate: document.getElementById('tab-translate'),
    tabHistory: document.getElementById('tab-history'),
    historyBadge: document.getElementById('historyBadge'),
    historySearch: document.getElementById('historySearch'),
    filterPills: document.querySelectorAll('.filter-pill'),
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

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.remove('hidden');
    if (navigator.vibrate) navigator.vibrate(12);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.classList.add('hidden');
    }, 1800);
  }

  async function copyToClipboard(text, btnToFlash = null, labelAfter = 'Skopiowano ✓') {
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

    if (ok) {
      showToast('Skopiowano do schowka ✓');
      if (btnToFlash) {
        const prev = btnToFlash.innerHTML;
        btnToFlash.classList.add('copied');
        btnToFlash.textContent = labelAfter;
        setTimeout(() => {
          btnToFlash.classList.remove('copied');
          btnToFlash.innerHTML = prev;
        }, 1500);
      }
    } else {
      showToast('Nie udało się skopiować');
    }
  }

  function speakText(text, langCode) {
    if (!('speechSynthesis' in window)) {
      showToast('Syntezator mowy niedostępny');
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
        // user cancelled share sheet
        return;
      }
    }
    await copyToClipboard(text);
  }

  function buildSystemInstruction(tone, customNotes) {
    const toneRules = {
      natural: 'Styl: NATURALNY, ciepły, autentyczny, żywy język codzienny (dokładnie tak, jak rozmawiają i piszą wiadomości rodowici Norwegowie, Brytyjczycy/Amerykanie i Polacy).',
      formal: 'Styl: UPRZEJMY I PROFESJONALNY (do pracy, klienta, urzędu lub oficjalnego maila w Norwegii / po angielsku / po polsku), ale nadal brzmiący naturalnie, bez sztucznej sztywności.',
      casual: 'Styl: LUŹNY, zwięzły, konwersacyjny (jak szybki SMS / wiadomość na komunikatorze do znajomego).'
    };

    let prompt = [
      'Jesteś osobistym tłumaczem polsko-norwesko-angielskim użytkownika (jak jego dedykowany czat "Tłumacz").',
      'ZASADY TŁUMACZENIA:',
      '1. Tłumacz SENS, emocje, humor i intencję, a NIE słowo w słowo. Unikaj kalek językowych. Tekst musi brzmieć w 100% jak napisany przez native speakera.',
      '2. Dla języka norweskiego używaj naturalnego, współczesnego Bokmål używanego na co dzień w Norwegii (np. "tusen takk for at du husket på oss", "ønsker dere alle en riktig god jul", naturalny szyk zdań).',
      '3. Automatycznie i po cichu poprawiaj literówki, brakujące polskie znaki, podwójne spacje lub spacje przed przecinkami z tekstu wejściowego — nie wspominaj o błędach.',
      '4. Zachowuj emotikony/emoji (np. 😍, 🎄) oraz imiona w naturalnych miejscach zdania.',
      '5. Wykryj język wejściowy ("pl", "no" lub "en") i zwróć tłumaczenia na DWA POZOSTAŁE języki w dokładnie tej kolejności:',
      '   - jeśli wejście to Polski ("pl") -> najpierw Norweski ("no"), potem Angielski ("en").',
      '   - jeśli wejście to Norweski ("no") -> najpierw Polski ("pl"), potem Angielski ("en").',
      '   - jeśli wejście to Angielski ("en") -> najpierw Polski ("pl"), potem Norweski ("no").',
      '6. KRYTYCZNE DLA KOPIOWANIA: Pole "text" musi zawierać WYŁĄCZNIE czysty, gotowy do skopiowania i wysłania tekst tłumaczenia — BEZ nagłówków typu "Norweski:", BEZ cudzysłowów dookoła i BEZ żadnych nawiasów z wyjaśnieniami.',
      '7. Jeśli słowo/zwrot jest wieloznaczny (np. "pietruszka" = nać persille vs korzeń persillerot), wyjaśnienie po polsku wpisz WYŁĄCZNIE w polu "note", a drugą wersję do skopiowania w polu "alternative". Gdy tekst jest jednoznaczny, zostaw "note": "" oraz "alternative": "".',
      toneRules[tone] || toneRules.natural
    ].join('\n');

    if (customNotes && customNotes.trim()) {
      prompt += `\nDODATKOWE WSKAZÓWKI UŻYTKOWNIKA:\n${customNotes.trim()}`;
    }
    return prompt;
  }

  const RESPONSE_SCHEMA = {
    type: 'object',
    properties: {
      detected_language: {
        type: 'string',
        enum: ['pl', 'no', 'en'],
        description: 'Wykryty język tekstu wejściowego.'
      },
      translations: {
        type: 'array',
        description: 'Lista dwóch tłumaczeń na pozostałe języki.',
        items: {
          type: 'object',
          properties: {
            lang: {
              type: 'string',
              enum: ['no', 'en', 'pl']
            },
            text: {
              type: 'string',
              description: 'Czysty, gotowy do skopiowania i wklejenia tekst tłumaczenia bez żadnych komentarzy.'
            },
            note: {
              type: 'string',
              description: 'Krótka wskazówka po polsku tylko przy wieloznaczności; w przeciwnym razie pusty string.'
            },
            alternative: {
              type: 'string',
              description: 'Opcjonalny krótki wariant alternatywny gotowy do skopiowania; w przeciwnym razie pusty string.'
            }
          },
          required: ['lang', 'text', 'note', 'alternative']
        }
      }
    },
    required: ['detected_language', 'translations']
  };

  function extractInteractionText(data) {
    if (typeof data?.output_text === 'string' && data.output_text.trim()) {
      return data.output_text.trim();
    }
    const steps = Array.isArray(data?.steps) ? data.steps : [];
    const chunks = [];
    for (let i = steps.length - 1; i >= 0; i--) {
      const step = steps[i];
      if (step?.type === 'model_output' && Array.isArray(step.content)) {
        const stepTexts = step.content
          .filter((item) => item?.type === 'text' && typeof item.text === 'string')
          .map((item) => item.text);
        chunks.unshift(...stepTexts);
      } else if (chunks.length > 0) {
        break;
      }
    }
    if (chunks.length > 0) return chunks.join('').trim();
    if (Array.isArray(data?.outputs)) {
      return data.outputs.map((o) => o?.text || '').join('').trim();
    }
    return '';
  }

  function cleanApiKey(raw) {
    return (raw || '').trim().replace(/\s+/g, '').replace(/^["']+|["']+$/g, '');
  }

  async function discoverBestAvailableModel(apiKey) {
    const attempts = [
      {
        url: 'https://generativelanguage.googleapis.com/v1beta/models',
        headers: { 'x-goog-api-key': apiKey }
      },
      {
        url: `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
        headers: {}
      }
    ];

    for (const req of attempts) {
      try {
        const res = await fetch(req.url, { method: 'GET', headers: req.headers });
        if (!res.ok) continue;
        const data = await res.json();
        const names = (data?.models || [])
          .filter((m) => {
            const methods = m?.supportedGenerationMethods || [];
            return methods.length === 0 || methods.includes('generateContent');
          })
          .map((m) => String(m.name || '').replace(/^models\//, ''))
          .filter(Boolean);

        const preferred = [
          'gemini-helium',
          'gemini-3.5-flash-lite',
          'gemini-4-neon',
          'gemini-4-hydrogen',
          'gemini-3.8-flash',
          'gemini-3.6-flash',
          'gemini-3-flash-preview',
          'gemini-2.5-flash'
        ];
        for (const p of preferred) {
          if (names.includes(p)) return p;
        }
        const anyGeminiText = names.find(
          (n) => n.startsWith('gemini-') && !/tts|image|banana|embed|live|transcribe|veo|omni/i.test(n)
        );
        if (anyGeminiText) return anyGeminiText;
      } catch (_) {}
    }
    return null;
  }

  async function callGeminiInteractions(inputPrompt, usePreviousTurn = false) {
    const apiKey = cleanApiKey(state.apiKey);
    if (!apiKey) {
      openSettings();
      throw new Error('Wklej najpierw swój klucz Gemini API w ustawieniach.');
    }

    let model = state.model || 'gemini-helium';
    const sysPrompt = buildSystemInstruction(state.tone, state.customPrompt);
    const errors = [];

    async function tryWithModel(targetModel) {
      const thinkingLevel = /neon|carbon|hydrogen/i.test(targetModel) ? 'low' : 'minimal';

      // A) Modern Interactions API (first with x-goog-api-key header for AQ.* keys, then ?key= fallback)
      const interactionPayload = {
        model: targetModel,
        system_instruction: sysPrompt,
        input: inputPrompt,
        generation_config: {
          thinking_level: thinkingLevel
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: RESPONSE_SCHEMA
        }
      };
      if (usePreviousTurn && state.lastInteractionId) {
        interactionPayload.previous_interaction_id = state.lastInteractionId;
      }

      const interactionAttempts = [
        {
          label: 'Interactions(header)',
          url: 'https://generativelanguage.googleapis.com/v1beta/interactions',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey }
        },
        {
          label: 'Interactions(query)',
          url: `https://generativelanguage.googleapis.com/v1beta/interactions?key=${encodeURIComponent(apiKey)}`,
          headers: { 'Content-Type': 'application/json' }
        }
      ];

      for (const att of interactionAttempts) {
        try {
          const res = await fetch(att.url, {
            method: 'POST',
            headers: att.headers,
            body: JSON.stringify(interactionPayload)
          });
          if (res.ok) {
            const data = await res.json();
            if (data?.id) state.lastInteractionId = data.id;
            const rawText = extractInteractionText(data);
            if (rawText) {
              const parsed = JSON.parse(rawText);
              if (Array.isArray(parsed?.translations) && parsed.translations.length > 0) {
                return parsed;
              }
            }
          } else {
            let msg = `HTTP ${res.status}`;
            try {
              const j = await res.json();
              msg = j?.error?.message || msg;
            } catch (_) {}
            errors.push(`${att.label}: ${msg}`);
          }
        } catch (e) {
          errors.push(`${att.label}: ${e.message}`);
        }
      }

      // B) Standard v1beta generateContent endpoint (header first for AQ.* keys, then ?key=)
      const gcPayload = {
        systemInstruction: { parts: [{ text: sysPrompt }] },
        contents: [{ role: 'user', parts: [{ text: inputPrompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: RESPONSE_SCHEMA
        }
      };

      const gcAttempts = [
        {
          label: 'Generate(header)',
          url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent`,
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey }
        },
        {
          label: 'Generate(query)',
          url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(apiKey)}`,
          headers: { 'Content-Type': 'application/json' }
        }
      ];

      for (const att of gcAttempts) {
        try {
          const res = await fetch(att.url, {
            method: 'POST',
            headers: att.headers,
            body: JSON.stringify(gcPayload)
          });
          if (res.ok) {
            const data = await res.json();
            const txt = (data?.candidates?.[0]?.content?.parts || [])
              .map((p) => p?.text || '')
              .join('')
              .trim();
            if (txt) {
              const parsed = JSON.parse(txt);
              if (Array.isArray(parsed?.translations) && parsed.translations.length > 0) {
                return parsed;
              }
            }
          } else {
            let msg = `HTTP ${res.status}`;
            try {
              const j = await res.json();
              msg = j?.error?.message || msg;
            } catch (_) {}
            errors.push(`${att.label}: ${msg}`);
          }
        } catch (e) {
          errors.push(`${att.label}: ${e.message}`);
        }
      }

      // C) Vertex AI Express Mode endpoint (for Google Cloud AQ.* keys)
      try {
        const vRes = await fetch(
          `https://aiplatform.googleapis.com/v1/publishers/google/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(gcPayload)
          }
        );
        if (vRes.ok) {
          const vData = await vRes.json();
          const vTxt = (vData?.candidates?.[0]?.content?.parts || [])
            .map((p) => p?.text || '')
            .join('')
            .trim();
          if (vTxt) return JSON.parse(vTxt);
        } else {
          let msg = `HTTP ${vRes.status}`;
          try {
            const j = await vRes.json();
            msg = j?.error?.message || msg;
          } catch (_) {}
          errors.push(`Vertex: ${msg}`);
        }
      } catch (e) {
        errors.push(`Vertex: ${e.message}`);
      }

      return null;
    }

    const firstTry = await tryWithModel(model);
    if (firstTry) return firstTry;

    // Auto-discover available model on this API key if the default model wasn't available
    const discovered = await discoverBestAvailableModel(apiKey);
    if (discovered && discovered !== model) {
      const secondTry = await tryWithModel(discovered);
      if (secondTry) {
        state.model = discovered;
        localStorage.setItem(STORAGE_KEYS.MODEL, discovered);
        updateApiStatusUI();
        return secondTry;
      }
    }

    const conciseErr = errors.find((e) => !/Load failed|Failed to fetch/i.test(e)) || errors[0] || 'Brak odpowiedzi z API';
    throw new Error(`[v4] ${conciseErr}`);
  }

  // Heuristic quick badge preview while typing
  function guessLanguage(text) {
    const t = text.trim().toLowerCase();
    if (!t) return 'Auto: PL / NO / EN';
    if (/[ąćęłńóśźż]/.test(t) || /\b(dziękuję|cześć|proszę|życzę|jestem|czy|nie|tak|pozdrawiam)\b/.test(t)) {
      return 'Wykryto: 🇵🇱 Polski → NO • EN';
    }
    if (/[æøå]/.test(t) || /\b(takk|hei|jeg|det|ikke|og|for|med|ønsker|hilsen)\b/.test(t)) {
      return 'Wykryto: 🇳🇴 Norweski → PL • EN';
    }
    if (/\b(thank|thanks|hello|please|would|you|the|and|with|wishing|regards)\b/.test(t)) {
      return 'Wykryto: 🇬🇧 Angielski → PL • NO';
    }
    return 'Auto: PL / NO / EN';
  }

  function autoResizeTextarea() {
    const ta = el.sourceInput;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight, 200)}px`;
    const len = ta.value.length;
    el.charCounter.textContent = `${len} zn.`;
    el.clearInputBtn.classList.toggle('hidden', len === 0);
    el.detectedLangBadge.textContent = guessLanguage(ta.value);
  }

  function setLoading(loading) {
    state.isTranslating = loading;
    el.translateBtn.disabled = loading;
    el.refineBtn.disabled = loading;
    el.translateBtnLabel.textContent = loading ? 'Tłumaczę...' : 'Tłumacz';
    el.translateBtnIcon.classList.toggle('hidden', loading);
    el.translateSpinner.classList.toggle('hidden', !loading);
    el.loadingSkeleton.classList.toggle('hidden', !loading);
    if (loading) {
      el.errorBox.classList.add('hidden');
    }
  }

  function showError(msg) {
    el.errorBox.textContent = `⚠️ ${msg}`;
    el.errorBox.classList.remove('hidden');
  }

  function renderCurrentEntry() {
    const entry = state.currentEntry;
    if (!entry) {
      el.resultsSection.classList.add('hidden');
      return;
    }
    el.resultsSection.classList.remove('hidden');

    const srcMeta = LANG_META[entry.detected_language] || LANG_META.pl;
    el.resultsSourceTag.textContent = entry.isStarter
      ? `Przykład z Twojego czatu (${srcMeta.flag} ${srcMeta.name})`
      : `Z języka: ${srcMeta.flag} ${srcMeta.name}`;

    el.favCurrentBtn.classList.toggle('fav-active', Boolean(entry.favorite));

    el.cardsContainer.innerHTML = '';
    entry.translations.forEach((item) => {
      const meta = LANG_META[item.lang] || { name: item.lang.toUpperCase(), flag: '🌐', short: item.lang.toUpperCase() };

      const card = document.createElement('article');
      card.className = 'trans-card';
      card.dataset.lang = item.lang;

      const top = document.createElement('div');
      top.className = 'card-top';

      const label = document.createElement('div');
      label.className = 'lang-label';
      label.innerHTML = `<span class="lang-flag">${meta.flag}</span><span>${meta.name}</span>`;

      const actions = document.createElement('div');
      actions.className = 'card-actions';

      // Speak button
      const speakBtn = document.createElement('button');
      speakBtn.type = 'button';
      speakBtn.className = 'round-action-btn';
      speakBtn.title = 'Odsłuchaj wymowę';
      speakBtn.setAttribute('aria-label', `Odsłuchaj (${meta.name})`);
      speakBtn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>`;
      speakBtn.addEventListener('click', () => speakText(item.text, item.lang));

      // Native iOS Share button
      const shareBtn = document.createElement('button');
      shareBtn.type = 'button';
      shareBtn.className = 'round-action-btn';
      shareBtn.title = 'Wyślij / Udostępnij';
      shareBtn.setAttribute('aria-label', `Udostępnij (${meta.name})`);
      shareBtn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"></path><polyline points="16 6 12 2 8 6"></polyline><line x1="12" y1="2" x2="12" y2="15"></line></svg>`;
      shareBtn.addEventListener('click', () => shareText(item.text));

      // Primary 1-Tap Copy button
      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'copy-main-btn';
      copyBtn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg><span>Kopiuj ${meta.short}</span>`;
      copyBtn.addEventListener('click', () => copyToClipboard(item.text, copyBtn));

      actions.append(speakBtn, shareBtn, copyBtn);
      top.append(label, actions);

      // Pure translation text (tapping text also copies!)
      const textDiv = document.createElement('div');
      textDiv.className = 'trans-text';
      textDiv.title = 'Stuknij, aby skopiować tekst';
      textDiv.textContent = item.text;
      textDiv.addEventListener('click', () => copyToClipboard(item.text, copyBtn));

      card.append(top, textDiv);

      // Optional nuance note (kept separate so Copy never includes Polish commentary!)
      if (item.note && item.note.trim()) {
        const noteDiv = document.createElement('div');
        noteDiv.className = 'trans-note';
        noteDiv.textContent = `💡 ${item.note.trim()}`;
        card.appendChild(noteDiv);
      }

      // Optional alternative variant with its own 1-tap Copy button
      if (item.alternative && item.alternative.trim()) {
        const altBox = document.createElement('div');
        altBox.className = 'trans-alt-box';

        const altText = document.createElement('div');
        altText.className = 'trans-alt-text';
        const strong = document.createElement('strong');
        strong.textContent = item.alternative.trim();
        altText.append('Wariant: ', strong);

        const altBtn = document.createElement('button');
        altBtn.type = 'button';
        altBtn.className = 'copy-alt-btn';
        altBtn.textContent = 'Kopiuj wariant';
        altBtn.addEventListener('click', () => copyToClipboard(item.alternative.trim(), altBtn, 'Skopiowano ✓'));

        altBox.append(altText, altBtn);
        card.appendChild(altBox);
      }

      el.cardsContainer.appendChild(card);
    });
  }

  function saveHistory() {
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(state.history));
    updateHistoryCounters();
  }

  function loadHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.HISTORY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          state.history = parsed;
        }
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
    updateHistoryCounters();
  }

  function upsertHistoryEntry(entry) {
    // Avoid consecutive duplicates of exact same source + tone
    const existingIdx = state.history.findIndex(
      (h) => h.source.trim().toLowerCase() === entry.source.trim().toLowerCase() && !h.isStarter
    );
    if (existingIdx !== -1) {
      entry.favorite = state.history[existingIdx].favorite;
      state.history.splice(existingIdx, 1);
    }
    state.history.unshift(entry);
    if (state.history.length > 300) {
      state.history = state.history.slice(0, 300);
    }
    saveHistory();
    renderHistory();
  }

  function updateHistoryCounters() {
    const total = state.history.length;
    const favs = state.history.filter((h) => h.favorite).length;
    el.historyBadge.textContent = String(total);
    el.countAll.textContent = `(${total})`;
    el.countFav.textContent = `(${favs})`;
  }

  function formatTimestamp(ts) {
    try {
      const d = new Date(ts);
      return d.toLocaleString('pl-PL', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (_) {
      return '';
    }
  }

  function renderHistory() {
    updateHistoryCounters();
    const q = state.historyQuery.trim().toLowerCase();
    const filtered = state.history.filter((item) => {
      if (state.historyFilter === 'fav' && !item.favorite) return false;
      if (!q) return true;
      if (item.source.toLowerCase().includes(q)) return true;
      return (item.translations || []).some(
        (t) =>
          (t.text && t.text.toLowerCase().includes(q)) ||
          (t.note && t.note.toLowerCase().includes(q))
      );
    });

    el.historyList.innerHTML = '';

    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = q
        ? 'Brak wyników pasujących do wyszukiwania.'
        : state.historyFilter === 'fav'
          ? 'Nie masz jeszcze zapisanych ulubionych tłumaczeń (kliknij ★ przy wyniku).'
          : 'Historia tłumaczeń jest pusta.';
      el.historyList.appendChild(empty);
      return;
    }

    filtered.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'history-item';

      const top = document.createElement('div');
      top.className = 'history-item-top';

      const srcMeta = LANG_META[item.detected_language] || LANG_META.pl;
      const timeSpan = document.createElement('span');
      timeSpan.className = 'history-time';
      timeSpan.textContent = `${srcMeta.flag} ${formatTimestamp(item.createdAt)}${item.isStarter ? ' • przykład' : ''}`;

      const btns = document.createElement('div');
      btns.className = 'history-item-btns';

      // Open in main view button
      const loadBtn = document.createElement('button');
      loadBtn.type = 'button';
      loadBtn.className = 'hist-icon-btn';
      loadBtn.title = 'Wczytaj na główny ekran';
      loadBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"></polyline><path d="M21 3l-7 7"></path><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path></svg>`;
      loadBtn.addEventListener('click', () => {
        state.currentEntry = item;
        el.sourceInput.value = item.source;
        autoResizeTextarea();
        renderCurrentEntry();
        switchTab('translate');
      });

      // Favorite toggle
      const favBtn = document.createElement('button');
      favBtn.type = 'button';
      favBtn.className = `hist-icon-btn ${item.favorite ? 'fav' : ''}`;
      favBtn.title = 'Ulubione';
      favBtn.textContent = item.favorite ? '★' : '☆';
      favBtn.addEventListener('click', () => {
        item.favorite = !item.favorite;
        saveHistory();
        renderHistory();
        if (state.currentEntry && state.currentEntry.id === item.id) {
          renderCurrentEntry();
        }
      });

      // Delete item
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'hist-icon-btn';
      delBtn.title = 'Usuń z historii';
      delBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path></svg>`;
      delBtn.addEventListener('click', () => {
        state.history = state.history.filter((h) => h.id !== item.id);
        saveHistory();
        renderHistory();
      });

      btns.append(loadBtn, favBtn, delBtn);
      top.append(timeSpan, btns);

      const srcDiv = document.createElement('div');
      srcDiv.className = 'history-source';
      srcDiv.textContent = item.source;
      srcDiv.addEventListener('click', () => {
        state.currentEntry = item;
        el.sourceInput.value = item.source;
        autoResizeTextarea();
        renderCurrentEntry();
        switchTab('translate');
      });

      const transWrap = document.createElement('div');
      transWrap.className = 'history-translations';

      (item.translations || []).forEach((t) => {
        const meta = LANG_META[t.lang] || { flag: '🌐', short: t.lang.toUpperCase() };
        const row = document.createElement('div');
        row.className = 'history-trans-row';

        const txt = document.createElement('div');
        txt.className = 'history-trans-text';
        txt.textContent = `${meta.flag} ${t.text}`;

        const cp = document.createElement('button');
        cp.type = 'button';
        cp.className = 'hist-copy-chip';
        cp.textContent = `Kopiuj ${meta.short}`;
        cp.addEventListener('click', () => copyToClipboard(t.text, cp, '✓'));

        row.append(txt, cp);
        transWrap.appendChild(row);
      });

      card.append(top, srcDiv, transWrap);
      el.historyList.appendChild(card);
    });
  }

  async function handleTranslate() {
    const text = el.sourceInput.value.trim();
    if (!text || state.isTranslating) {
      if (!text) {
        el.sourceInput.focus();
        showToast('Wpisz lub wklej tekst do tłumaczenia');
      }
      return;
    }

    setLoading(true);
    try {
      const result = await callGeminiInteractions(
        `Przetłumacz poniższą wiadomość naturalnie zgodnie z zasadami:\n\n${text}`,
        false
      );

      const entry = {
        id: `tr-${Date.now()}`,
        source: text,
        detected_language: result.detected_language || 'pl',
        tone: state.tone,
        favorite: false,
        createdAt: Date.now(),
        translations: result.translations
      };

      state.currentEntry = entry;
      upsertHistoryEntry(entry);
      renderCurrentEntry();
      el.refineInput.value = '';
    } catch (err) {
      showError(err.message || 'Nie udało się przetłumaczyć tekstu.');
    } finally {
      setLoading(false);
    }
  }

  async function handleRefine() {
    const instruction = el.refineInput.value.trim();
    if (!instruction || !state.currentEntry || state.isTranslating) return;

    setLoading(true);
    try {
      const prompt = [
        `Oryginalna wiadomość: "${state.currentEntry.source}"`,
        `Obecne tłumaczenia: ${JSON.stringify(state.currentEntry.translations)}`,
        `Prośba o korektę / doprecyzowanie: "${instruction}"`,
        'Zwróć zaktualizowane, naturalne tłumaczenia gotowe do skopiowania.'
      ].join('\n');

      const result = await callGeminiInteractions(prompt, true);

      const updated = {
        ...state.currentEntry,
        id: `tr-${Date.now()}`,
        isStarter: false,
        createdAt: Date.now(),
        detected_language: result.detected_language || state.currentEntry.detected_language,
        translations: result.translations
      };

      state.currentEntry = updated;
      upsertHistoryEntry(updated);
      renderCurrentEntry();
      el.refineInput.value = '';
      showToast('Zaktualizowano tłumaczenie ✨');
    } catch (err) {
      showError(err.message || 'Nie udało się poprawić tłumaczenia.');
    } finally {
      setLoading(false);
    }
  }

  function applyTheme(theme) {
    state.theme = theme;
    el.html.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
    el.themeIconSun.classList.toggle('hidden', theme === 'light');
    el.themeIconMoon.classList.toggle('hidden', theme === 'dark');
  }

  function updateApiStatusUI() {
    const hasKey = Boolean(state.apiKey && state.apiKey.trim().length > 10);
    el.apiStatusDot.classList.toggle('ready', hasKey);
    el.apiSetupBanner.classList.toggle('hidden', hasKey);
    el.activeModelBadge.textContent = MODEL_LABELS[state.model] || 'Helium';
  }

  function openSettings() {
    el.apiKeyInput.value = state.apiKey;
    el.modelSelect.value = state.model;
    el.customPromptInput.value = state.customPrompt;
    el.apiTestStatus.classList.add('hidden');
    el.settingsModal.classList.remove('hidden');
  }

  function closeSettings() {
    el.settingsModal.classList.add('hidden');
  }

  function switchTab(tabName) {
    el.navTabs.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    el.tabTranslate.classList.toggle('active', tabName === 'translate');
    el.tabHistory.classList.toggle('active', tabName === 'history');
    if (tabName === 'history') {
      renderHistory();
    }
  }

  function bindEvents() {
    el.themeBtn.addEventListener('click', () => {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    });

    el.settingsBtn.addEventListener('click', openSettings);
    el.openSetupBtn.addEventListener('click', openSettings);
    el.closeSettingsBtn.addEventListener('click', closeSettings);
    el.settingsModal.addEventListener('click', (e) => {
      if (e.target === el.settingsModal) closeSettings();
    });

    el.toggleKeyVisBtn.addEventListener('click', () => {
      const isPw = el.apiKeyInput.type === 'password';
      el.apiKeyInput.type = isPw ? 'text' : 'password';
      el.toggleKeyVisBtn.textContent = isPw ? 'Ukryj' : 'Pokaż';
    });

    el.saveSettingsBtn.addEventListener('click', () => {
      state.apiKey = cleanApiKey(el.apiKeyInput.value);
      el.apiKeyInput.value = state.apiKey;
      state.model = el.modelSelect.value;
      state.customPrompt = el.customPromptInput.value.trim();
      localStorage.setItem(STORAGE_KEYS.API_KEY, state.apiKey);
      localStorage.setItem(STORAGE_KEYS.MODEL, state.model);
      localStorage.setItem(STORAGE_KEYS.CUSTOM_PROMPT, state.customPrompt);
      updateApiStatusUI();
      closeSettings();
      showToast('Zapisano ustawienia ✓');
    });

    el.testApiBtn.addEventListener('click', async () => {
      state.apiKey = cleanApiKey(el.apiKeyInput.value);
      el.apiKeyInput.value = state.apiKey;
      state.model = el.modelSelect.value;
      el.apiTestStatus.classList.remove('hidden');
      el.apiTestStatus.textContent = '⏳ Sprawdzam połączenie z Gemini...';
      try {
        const res = await callGeminiInteractions('Dziękuję i pozdrawiam!', false);
        const sample = res.translations?.[0]?.text || 'OK';
        el.apiTestStatus.textContent = `✅ Połączono! Przykład: "${sample}"`;
        localStorage.setItem(STORAGE_KEYS.API_KEY, state.apiKey);
        localStorage.setItem(STORAGE_KEYS.MODEL, state.model);
        updateApiStatusUI();
      } catch (err) {
        el.apiTestStatus.textContent = `❌ Błąd: ${err.message}`;
      }
    });

    el.toneChips.forEach((chip) => {
      chip.classList.toggle('active', chip.dataset.tone === state.tone);
      chip.addEventListener('click', () => {
        state.tone = chip.dataset.tone;
        localStorage.setItem(STORAGE_KEYS.TONE, state.tone);
        el.toneChips.forEach((c) => c.classList.toggle('active', c.dataset.tone === state.tone));
      });
    });

    el.sourceInput.addEventListener('input', autoResizeTextarea);
    el.sourceInput.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        handleTranslate();
      }
    });

    el.pasteBtn.addEventListener('click', async () => {
      try {
        const clip = await navigator.clipboard.readText();
        if (clip) {
          el.sourceInput.value = clip;
          autoResizeTextarea();
          showToast('Wklejono ze schowka');
        } else {
          el.sourceInput.focus();
          showToast('Schowek jest pusty');
        }
      } catch (_) {
        el.sourceInput.focus();
        showToast('Przytrzymaj pole tekstowe i wybierz „Wklej”');
      }
    });

    el.clearInputBtn.addEventListener('click', () => {
      el.sourceInput.value = '';
      autoResizeTextarea();
      el.sourceInput.focus();
    });

    el.translateBtn.addEventListener('click', handleTranslate);

    el.refineBtn.addEventListener('click', handleRefine);
    el.refineInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleRefine();
      }
    });

    el.favCurrentBtn.addEventListener('click', () => {
      if (!state.currentEntry) return;
      state.currentEntry.favorite = !state.currentEntry.favorite;
      const idx = state.history.findIndex((h) => h.id === state.currentEntry.id);
      if (idx !== -1) {
        state.history[idx].favorite = state.currentEntry.favorite;
      } else {
        state.history.unshift(state.currentEntry);
      }
      saveHistory();
      renderCurrentEntry();
      showToast(state.currentEntry.favorite ? 'Dodano do ulubionych ★' : 'Usunięto z ulubionych');
    });

    el.copyBothBtn.addEventListener('click', () => {
      if (!state.currentEntry) return;
      const combined = state.currentEntry.translations
        .map((t) => {
          const meta = LANG_META[t.lang] || { name: t.lang.toUpperCase() };
          return `${meta.name}:\n${t.text}`;
        })
        .join('\n\n');
      copyToClipboard(combined, el.copyBothBtn, 'Skopiowano oba ✓');
    });

    el.navTabs.forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    el.historySearch.addEventListener('input', () => {
      state.historyQuery = el.historySearch.value;
      renderHistory();
    });

    el.filterPills.forEach((pill) => {
      pill.addEventListener('click', () => {
        state.historyFilter = pill.dataset.filter;
        el.filterPills.forEach((p) => p.classList.toggle('active', p.dataset.filter === state.historyFilter));
        renderHistory();
      });
    });

    el.clearHistoryBtn.addEventListener('click', () => {
      const favCount = state.history.filter((h) => h.favorite).length;
      const msg = favCount > 0
        ? 'Wyczyścić historię? (Twoje ★ Ulubione zostaną zachowane)'
        : 'Czy na pewno wyczyścić całą historię tłumaczeń?';
      if (!window.confirm(msg)) return;
      state.history = state.history.filter((h) => h.favorite);
      saveHistory();
      renderHistory();
      showToast('Historia wyczyszczona');
    });

    el.exportHistoryBtn.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state.history, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tlumacz-historia-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Wyeksportowano historię');
    });

    el.importHistoryInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const txt = await file.text();
        const imported = JSON.parse(txt);
        if (!Array.isArray(imported)) throw new Error('Nieprawidłowy plik JSON');
        const existingIds = new Set(state.history.map((h) => h.id));
        let added = 0;
        imported.forEach((item) => {
          if (item && item.source && Array.isArray(item.translations) && !existingIds.has(item.id)) {
            state.history.push(item);
            added++;
          }
        });
        state.history.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        saveHistory();
        renderHistory();
        showToast(`Zaimportowano ${added} wpisów ✓`);
      } catch (err) {
        showToast(`Błąd importu: ${err.message}`);
      } finally {
        e.target.value = '';
      }
    });
  }

  function init() {
    applyTheme(state.theme);
    loadHistory();
    updateApiStatusUI();
    renderCurrentEntry();
    bindEvents();

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('./sw.js?v=4')
          .then((reg) => reg.update())
          .catch(() => {});
      });
    }
  }

  init();
})();
