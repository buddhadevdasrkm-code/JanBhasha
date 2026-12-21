(() => {
  'use strict';

  const STORAGE_KEY = 'sanskrit_leela_complete_v2';
  const WORKER_PROXY_URL = 'https://workers-playground-blue-brook-e550.buddhadev-das-rkmvu.workers.dev';

  const FALLBACK_STAGES = [
    { id: 'st_1', stage: '১. বর্ণপরিচয়', title_bn: 'স্বর ও ব্যঞ্জনবর্ণের প্রাথমিক চেনা', title_sa: 'वर्णपरिचयः', desc: 'অ, আ, ই, ঈ, উ, ঊ ও ক-বর্গ থেকে প-বর্গ পর্যন্ত বর্ণ চিনে শব্দ ও বাক্যের শুরু গড়া।', character: 'peacock' },
    { id: 'st_2', stage: '২. উচ্চারণ', title_bn: 'স্বর-ব্যঞ্জন, বিসর্গ ও অনুস্বারের সঠিক উচ্চারণ', title_sa: 'उच्चारणसाधना', desc: 'হ্রস্ব-দীর্ঘ, মূর্ধন্য-দন্ত্য ও বিসর্গের স্পষ্ট উচ্চারণ শুনে চেনা।', character: 'owl' },
    { id: 'st_3', stage: '৩. নূতন শব্দের প্রয়োগ', title_bn: 'দৈনন্দিন নামপদ ও বিশেষ্যের ব্যবহার', title_sa: 'शब्दप्रयोगः', desc: 'বালকঃ, বালিকা, জলम्, পুস্তकम्, विद्यालयः — এসব শব্দ দিয়ে অর্থ বোঝা।', character: 'panini' },
    { id: 'st_4', stage: '৪. নূতন ক্রিয়ার প্রয়োগ', title_bn: 'লট্ লকার ও সাধারণ ক্রিয়াপদের ব্যবহার', title_sa: 'क्रियाप्रयोगः', desc: 'গচ্ছতি, পঠতি, লিখতি, পশ্যতি, তিষ্ঠতি — ক্রিয়ার সাথে কর্তার মিল।', character: 'peacock' },
    { id: 'st_5', stage: '৫. বাক্য গঠন', title_bn: 'সহজ ও যৌক্তিক সংস্কৃত বাক্য সাজানো', title_sa: 'वाक्यनिर्माणम्', desc: 'कर्ता + कर्म + क्रिया সাজিয়ে দৈনন্দিন কথোপকথনের বাক্য তৈরি করা।', character: 'owl' },
    { id: 'st_6', stage: '৬. লঘুসিদ্ধান্ত অনুসারে ভাষাশিক্ষা', title_bn: 'লঘুসিদ্ধান্তকৌমুদীর আলোকে ব্যবহারিক বাক্য', title_sa: 'लघुसिद्धान्त-भाषा', desc: 'সন্ধি, সংজ্ঞা ও পদ-রূপের সহজ প্রয়োগ দিয়ে শুদ্ধ বাক্য বলা।', character: 'panini' },
    { id: 'st_7', stage: '৭. সিদ্ধান্তকৌমুদী অনুসারে ভাষাশিক্ষা', title_bn: 'সিদ্ধান্তকৌমুদীর কারক ও প্রত্যয়ে ভাষা-দক্ষতা', title_sa: 'सिद्धान्तकौमुदी-भाषा', desc: 'বিভক্তি, কারক ও প্রক্রিয়ার সূক্ষ্ম প্রয়োগে প্রাঞ্জল বাক্য গঠন।', character: 'peacock' },
    { id: 'st_8', stage: '৮. গভীর গ্রন্থ অনুসারে ভাষাশিক্ষা', title_bn: 'মহাবাষ্য, বাক্যপদীয় ও কাব্য-নাট্যের ভাষারস', title_sa: 'गभीरग्रन्थ-भाषा', desc: 'উচ্চতর সাহিত্য ও শাস্ত্রীয় বাক্যভঙ্গি বোঝা ও প্রয়োগ করা।', character: 'owl' }
  ];

  const BUILTIN_ITEMS_BY_STAGE = {
    st_1: [
      { type: 'mcq', sutra: '१.१.९ तुल्यास्यप्रयत्नं सवर्णम्', prompt: 'কোনটি হ্রস্ব স্বরবর্ণ?', hint: 'এক মাত্রার স্বর খুঁজুন।', speak: 'अ', options: ['अ', 'आ', 'ई', 'औ'], answer: 'अ', explain: 'अ হলো হ্রস্ব স্বরবর্ণ; आ, ई, औ দীর্ঘ বা সন্ধাক্ষর।' },
      { type: 'tiles', sutra: '१.२.४५ अर्थवदधातुरप्रत्ययः प्रातिपदिकम्', prompt: 'বর্ণগুলো ক্রমে সাজান: क, ख, ग', hint: 'ক-বর্গের প্রথম তিনটি বর্ণ।', speak: 'क ख ग', options: [], tiles: ['ग', 'क', 'ख'], answer: ['क', 'ख', 'ग'], explain: 'ক-বর্গের ক্রম: क, ख, ग, घ, ङ।' }
    ],
    st_2: [
      { type: 'mcq', sutra: '१.१.१ वृद्धिरादैच्', prompt: 'বিসর্গযুক্ত সঠিক রূপ কোনটি?', hint: 'শেষে ः চিহ্ন দেখুন।', speak: 'बालकः', options: ['बालकः', 'बालक', 'बालकम्', 'बालके'], answer: 'बालकः', explain: 'বিসর্গের উচ্চারণ হ্-এর মতো স্পষ্ট হয়: बालकः।' },
      { type: 'tiles', sutra: '१.४.१४ सुप्तिङन्तं पदम्', prompt: 'উচ্চারণ অনুযায়ী সাজান: नमः गुरुवे', hint: 'আগে नमः, পরে गुरुवे।', speak: 'नमः गुरुवे', options: [], tiles: ['गुरुवे', 'नमः'], answer: ['नमः', 'गुरुवे'], explain: 'गुरवे नमः / नमः गुरुवे — ব্যবহারিক অভিবাদন।' }
    ],
    st_3: [
      { type: 'mcq', sutra: '१.२.४५ अर्थवदधातुरप्रत्ययः प्रातिपदिकम्', prompt: '"জল" অর্থে সংস্কৃত শব্দ কোনটি?', hint: 'নপুংসকলিঙ্গ রূপ।', speak: 'जलम्', options: ['जलम्', 'बालकः', 'लता', 'गृहम्'], answer: 'जलम्', explain: 'जलम् অর্থ জল; গৃহम् অর্থ ঘর।' },
      { type: 'tiles', sutra: '१.४.१४ सुप्तिङन्तं पदम्', prompt: 'শব্দগুচ্ছ সাজান: मम पुस्तकम्', hint: 'আমার বই।', speak: 'मम पुस्तकम्', options: [], tiles: ['पुस्तकम्', 'मम'], answer: ['मम', 'पुस्तकम्'], explain: 'मम पुस्तकम् = আমার বই।' }
    ],
    st_4: [
      { type: 'mcq', sutra: '१.३.१ भूवादयो धातवः', prompt: '"যায়" অর্থে লট্ লকারের সঠিক ক্রিয়াপদ কোনটি?', hint: 'गम् ধাতু থেকে।', speak: 'गच्छति', options: ['गच्छति', 'पठति', 'लिखति', 'पिबति'], answer: 'गच्छति', explain: 'गम् -> गच्छति (যায়)।' },
      { type: 'tiles', sutra: '१.४.१४ सुप्तिङन्तं पदम्', prompt: 'ক্রিয়া-বাক্য সাজান: सः पठति', hint: 'সে পড়ে।', speak: 'सः पठति', options: [], tiles: ['पठति', 'सः'], answer: ['सः', 'पठति'], explain: 'একবচন কর্তা सः-এর সাথে पठति বসে।' }
    ],
    st_5: [
      { type: 'tiles', sutra: '१.४.१४ सुप्तिङन्तं पदम्', prompt: 'বাক্য গঠন করুন: বালক বিদ্যালয়ে যায়', hint: 'कर्ता + कर्म + क्रिया।', speak: 'बालकः विद्यालयं गच्छति', options: [], tiles: ['विद्यालयं', 'गच्छति', 'बालकः'], answer: ['बालकः', 'विद्यालयं', 'गच्छति'], explain: 'बालकः (কর্তা) + विद्यालयं (কর্ম) + गच्छति (ক্রিয়া)।' },
      { type: 'mcq', sutra: '२.३.१ अनभिहिते', prompt: '"আমি বই পড়ি" — শুদ্ধ সংস্কৃত বাক্য কোনটি?', hint: 'अहम्-এর সাথে उत्तम पुरुष।', speak: 'अहं पुस्तकं पठामि', options: ['अहं पुस्तकं पठामि', 'अहं पुस्तकं पठति', 'सः पुस्तकं पठामि', 'त्वं पुस्तकं पठामि'], answer: 'अहं पुस्तकं पठामि', explain: 'अहम्-এর সাথে पठामि হয়।' }
    ],
    st_6: [
      { type: 'mcq', sutra: '६.१.८७ आद्गुणः', prompt: 'उप + इन्द्रः মিলিত হয়ে কী হয়?', hint: 'अ + इ -> ए।', speak: 'उपेन्द्रः', options: ['उपेन्द्रः', 'उपइन्द्रः', 'उपौन्द्रः', 'उपारः'], answer: 'उपेन्द्रः', explain: 'गुण एकादेश হয়ে उपेन्द्रः হয়।' },
      { type: 'tiles', sutra: '६.१.७७ इको यणचि', prompt: 'বাক্যে প্রয়োগ সাজান: सु स्वागतम्', hint: 'सु + आगतम् -> स्वागतम्।', speak: 'सुस्वागतम्', options: [], tiles: ['आगतम्', 'सु', 'स्वागतम्'], answer: ['सु', 'आगतम्'], explain: 'इ-কারের স্থানে य্ হয়ে स्वागतम्।' }
    ],
    st_7: [
      { type: 'mcq', sutra: '२.३.१ अनभिहिते', prompt: 'কর্মে কোন বিভক্তি হয়?', hint: 'অনভিহিত কর্মে।', speak: 'द्वितीया', options: ['द्वितीया', 'तृतीया', 'पञ्चमी', 'सप्तमी'], answer: 'द्वितीया', explain: 'অনভিহিত কর্মে द्वितीया विभक्ति হয়।' },
      { type: 'tiles', sutra: '१.४.१४ सुप्तिङन्तं पदम्', prompt: 'বাক্য সাজান: रामेण बाणेन हतः', hint: 'करणे तृतीया।', speak: 'रामेण हतः', options: [], tiles: ['हतः', 'रामेण'], answer: ['रामेण', 'हतः'], explain: 'करणे तृतीया অনুযায়ী रामेण।' }
    ],
    st_8: [
      { type: 'mcq', sutra: '१.१.२ अदेङ् गुणः', prompt: 'ভাষার মূল একক হিসেবে বাক্য-বোধের গুরুত্ব কোন গ্রন্থে বিশেষভাবে আলোচিত?', hint: 'शब्दब्रह्म ও स्फोट।', speak: 'वाक्यपदीयम्', options: ['वाक्यपदीयम्', 'अमरकोशः', 'छन्दःशास्त्रम्', 'निरुक्तम्'], answer: 'वाक्यपदीयम्', explain: 'वाक्यपदीयम्-এ বাক্য ও শব্দের অর্থবোধ আলোচিত।' },
      { type: 'tiles', sutra: '१.४.१४ सुप्तिङन्तं पदम्', prompt: 'সূক্তি সাজান: सत्यं वद', hint: 'সত্য বলো।', speak: 'सत्यं वद', options: [], tiles: ['वद', 'सत्यं'], answer: ['सत्यं', 'वद'], explain: 'सत्यं वद — প্রাঞ্জল ব্যবহারিক নির্দেশ।' }
    ]
  };

  const FALLBACK_SUTRAS = [
    { code: '१.१.१', name: 'वृद्धिरादैच्', meaning: 'आ, ऐ, औ — वृद्धि संज्ञा।' },
    { code: '१.१.२', name: 'अदेङ् गुणः', meaning: 'अ, ए, ओ — गुण संज्ञा।' },
    { code: '१.३.१', name: 'भूवादयो धातवः', meaning: 'क्रियावाची धातुसंज्ञा।' },
    { code: '१.४.१४', name: 'सुप्तिङन्तं पदम्', meaning: 'वाक्य-प्रयोगयोग्य पदसंज्ञा।' },
    { code: '२.३.१', name: 'अनभिहिते', meaning: 'विभक्ति-प्रयोगस्य सामान्य अधिकारः।' },
    { code: '६.१.७७', name: 'इको यणचि', meaning: 'अच् परे इ, उ, ऋ, लृ स्थाने य, व, र, ल।' },
    { code: '६.१.८७', name: 'आद्गुणः', meaning: 'अ/आ + अच् परे गुण एकादेश।' },
    { code: '६.१.१०१', name: 'अकः सवर्णे दीर्घः', meaning: 'अक् + सवर्ण अच् परे दीर्घ एकादेश।' }
  ];

  const VERIFIED_SUTRA_REGISTRY = {
    '१.१.१': 'वृद्धिरादैच्',
    '१.१.२': 'अदेङ् गुणः',
    '१.१.९': 'तुल्यास्यप्रयत्नं सवर्णम्',
    '१.२.४५': 'अर्थवदधातुरप्रत्ययः प्रातिपदिकम्',
    '१.३.१': 'भूवादयो धातवः',
    '१.४.१४': 'सुप्तिङन्तं पदम्',
    '२.३.१': 'अनभिहिते',
    '६.१.७७': 'इको यणचि',
    '६.१.८७': 'आद्गुणः',
    '६.१.१०१': 'अकः सवर्णे दीर्घः'
  };

  const SUTRA_CODE_REGEX = /[१-९०]+\.[१-९०]+\.[१-९०]+/;

  let state = {
    xp: 0,
    streak: 0,
    hearts: 5,
    soundEnabled: true,
    theme: 'light',
    activeTab: 'path',
    activeLessonId: 'st_1',
    completedLessons: [],
    lessons: [],
    sutras: [...FALLBACK_SUTRAS],
    memoryTopics: []
  };

  let session = { lessonId: 'st_1', index: 0, selectedMcq: null, selectedTiles: [], checked: false, isCorrect: false, coachLine: '' };
  let isAiBusy = false;
  let sharedAudioCtx = null;

  const $ = (id) => document.getElementById(id);

  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function showToast(msg) {
    const el = $('toastBox');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.add('hidden'), 3600);
  }

  function normalizeSutraReference(rawSutra, fallbackSutra) {
    const text = String(rawSutra || fallbackSutra || '').trim();
    const match = text.match(SUTRA_CODE_REGEX);
    if (match && VERIFIED_SUTRA_REGISTRY[match[0]]) return `${match[0]} ${VERIFIED_SUTRA_REGISTRY[match[0]]}`;
    return '१.४.१४ सुप्तिङन्तं पदम्';
  }

  function buildLessons(syllabusJson) {
    const rawStages = Array.isArray(syllabusJson?.stages) && syllabusJson.stages.length ? syllabusJson.stages : FALLBACK_STAGES;
    return rawStages.map((st, idx) => {
      const id = st.id || `st_${idx + 1}`;
      const baseItems = BUILTIN_ITEMS_BY_STAGE[id] || BUILTIN_ITEMS_BY_STAGE.st_5;
      return {
        id,
        level: idx,
        stage: st.stage || `ধাপ ${idx + 1}`,
        title_bn: st.title_bn || 'সংস্কৃত ভাষাশিক্ষা',
        title_sa: st.title_sa || 'संस्कृतशिक्षा',
        desc: st.desc || 'বাক্য নির্মাণ ও ভাষাশিক্ষা।',
        character: st.character || ['peacock', 'owl', 'panini'][idx % 3],
        items: baseItems.map((x) => ({ ...x, options: [...(x.options || [])], tiles: [...(x.tiles || [])], answer: Array.isArray(x.answer) ? [...x.answer] : x.answer }))
      };
    });
  }

  function loadState(syllabusJson) {
    const defaultLessons = buildLessons(syllabusJson);
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (raw && typeof raw === 'object') {
        state = { ...state, ...raw };
      }
    } catch {}
    if (!Array.isArray(state.lessons) || state.lessons.length === 0) {
      state.lessons = defaultLessons;
    } else {
      state.lessons = state.lessons.map((l, idx) => ({
        ...defaultLessons[idx],
        ...l,
        items: Array.isArray(l.items) && l.items.length ? l.items : (defaultLessons[idx]?.items || BUILTIN_ITEMS_BY_STAGE.st_5)
      }));
    }
    if (!Array.isArray(state.sutras) || state.sutras.length === 0) {
      state.sutras = [...FALLBACK_SUTRAS];
    }
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
    updateHud();
  }

  function updateHud() {
    if ($('xpCount')) $('xpCount').textContent = state.xp;
    if ($('streakCount')) $('streakCount').textContent = state.streak;
    if ($('heartsCount')) $('heartsCount').textContent = state.hearts;
    if ($('btnSoundToggle')) $('btnSoundToggle').textContent = state.soundEnabled ? '🔊' : '🔇';
    if ($('themeIcon')) $('themeIcon').textContent = state.theme === 'dark' ? '☀️' : '🌙';
  }

  async function callGemini(prompt, expectJson = true) {
    if (isAiBusy) throw new Error('আগের অনুরোধটি চলছে, একটু অপেক্ষা করুন।');
    isAiBusy = true;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10000);
      const res = await fetch(`${WORKER_PROXY_URL.replace(/\/+$/, '')}/api/gemini`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, expectJson, temperature: 0.8 }),
        signal: controller.signal
      });
      clearTimeout(timer);
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || `সার্ভিস ত্রুটি (${res.status})`);
      return data.data;
    } finally {
      isAiBusy = false;
    }
  }

  function normalizeItems(rawItems, fallbackSutra) {
    if (!Array.isArray(rawItems)) return [];
    return rawItems.map((it, idx) => {
      const type = it?.type === 'tiles' ? 'tiles' : 'mcq';
      const options = Array.isArray(it?.options) && it.options.length >= 2 ? it.options.slice(0, 4).map(String) : ['अहम्', 'त्वम्', 'सः', 'वयम'];
      let tiles = Array.isArray(it?.tiles) && it.tiles.length >= 2 ? it.tiles.map(String) : ['अहम्', 'गच्छामि', 'गृहम्'];
      let answer = it?.answer;
      if (type === 'tiles') {
        if (!Array.isArray(answer) || answer.length === 0) answer = tiles.slice(0, 2);
        answer = answer.map(String);
        answer.forEach((tok) => { if (!tiles.includes(tok)) tiles.push(tok); });
      } else {
        answer = String(answer || options[0]);
        if (!options.includes(answer)) options[0] = answer;
      }
      const sutra = normalizeSutraReference(it?.sutra, fallbackSutra);
      return {
        type,
        sutra,
        prompt: String(it?.prompt || `संस्कृत अभ्यासः #${idx + 1}`),
        hint: String(it?.hint || `সূত্র ${sutra} যাচাই করুন।`),
        speak: String(it?.speak || it?.prompt || ''),
        options,
        tiles,
        answer,
        explain: String(it?.explain || `প্রামাণ্য ব্যাখ্যা। (${sutra})`)
      };
    });
  }

  async function generateAiItemsForLesson(lesson, count = 4) {
    const prompt = `Generate ${count} fresh language-first Sanskrit learning items for Stage: ${lesson.stage} (${lesson.title_bn}). Mix "mcq" and "tiles". Return ONLY JSON array of objects with keys: type, sutra, prompt, hint, speak, options, tiles, answer, explain.`;
    const data = await callGemini(prompt, true);
    return normalizeItems(data, lesson.title_sa);
  }

  async function generateNewAiLevel() {
    const nextNum = state.lessons.length + 1;
    const charPool = ['peacock', 'owl', 'panini'];
    const trackCycle = [
      '১. বর্ণপরিচয়', '২. উচ্চারণ', '৩. নূতন শব্দের প্রয়োগ', '৪. নূতন ক্রিয়ার প্রয়োগ',
      '৫. বাক্য গঠন', '৬. লঘুসিদ্ধান্ত অনুসারে ভাষাশিক্ষা', '৭. সিদ্ধান্তকৌমুদী অনুসারে ভাষাশিক্ষা', '৮. গভীর গ্রন্থ অনুসারে ভাষাশিক্ষা'
    ];
    const stage = trackCycle[(nextNum - 1) % trackCycle.length];
    const newLesson = {
      id: `lvl_${Date.now()}`,
      level: nextNum,
      stage,
      title_bn: `ব্যবহারিক বাক্য ও ভাষা ধাপ ${nextNum}`,
      title_sa: `वाक्याभ्यासः ${nextNum}`,
      desc: 'নতুন শব্দ, ক্রিয়া ও বাক্য গঠনের অনুশীলন।',
      character: charPool[nextNum % charPool.length],
      items: BUILTIN_ITEMS_BY_STAGE.st_5.map((x) => ({ ...x, options: [...x.options], tiles: [...x.tiles], answer: Array.isArray(x.answer) ? [...x.answer] : x.answer }))
    };
    try {
      const aiItems = await generateAiItemsForLesson(newLesson, 4);
      if (aiItems.length) newLesson.items = aiItems;
      showToast('🎉 নতুন ধাপ যুক্ত হয়েছে!');
    } catch {
      showToast('অফলাইন নমুনা দিয়ে নতুন ধাপ যুক্ত হয়েছে।');
    }
    state.lessons.push(newLesson);
    saveState();
    renderSidebarAndPath();
    startLesson(newLesson.id, false);
  }

  async function generateMoreAiSutras() {
    try {
      const arr = await callGemini('Return a JSON array of 2 authentic Paninian sutras with keys: code, name, meaning (Bengali).', true);
      if (Array.isArray(arr)) {
        const seen = new Set(state.sutras.map((x) => x.code));
        arr.forEach((s) => {
          const codeMatch = String(s?.code || '').match(SUTRA_CODE_REGEX);
          const code = codeMatch ? codeMatch[0] : '';
          if (code && VERIFIED_SUTRA_REGISTRY[code] && !seen.has(code)) {
            seen.add(code);
            state.sutras.push({ code, name: VERIFIED_SUTRA_REGISTRY[code], meaning: String(s?.meaning || '').trim() });
          }
        });
        saveState();
        renderSutrasGrid();
        showToast('✅ নতুন সূত্র যুক্ত হয়েছে!');
      }
    } catch (err) {
      showToast(err.message || 'সূত্র আনা যায়নি।');
    }
  }

  function playSfx(type) {
    if (!state.soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx();
      if (sharedAudioCtx.state === 'suspended') sharedAudioCtx.resume().catch(() => {});
      const ctx = sharedAudioCtx;
      const now = ctx.currentTime;
      const notes = type === 'correct' ? [523.25, 659.25, 783.99] : type === 'complete' ? [523.25, 659.25, 783.99, 1046.5] : [260, 195];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type === 'wrong' ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.09);
        gain.gain.setValueAtTime(0.08, now + i * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.09);
        osc.stop(now + i * 0.09 + 0.24);
      });
    } catch {}
  }

  function speakSanskrit(text) {
    if (!state.soundEnabled || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'hi-IN';
      utter.rate = 0.92;
      window.speechSynthesis.speak(utter);
    } catch {}
  }

  function renderCharacterSvg(kind, mood = 'idle') {
    const animClass = mood === 'happy' ? 'char-happy' : mood === 'wrong' ? 'char-wrong' : 'char-float';
    if (kind === 'peacock') {
      return `<div class="${animClass}"><svg width="118" height="118" viewBox="0 0 140 140"><circle cx="70" cy="70" r="56" fill="#e0f2fe" stroke="#0284c7" stroke-width="3.5"/><ellipse cx="70" cy="84" rx="28" ry="32" fill="#0d9488"/><circle cx="70" cy="48" r="21" fill="#14b8a6"/><circle cx="62" cy="45" r="4.5" fill="#fff"/><circle cx="78" cy="45" r="4.5" fill="#fff"/><circle cx="63" cy="45" r="2.2" fill="#0f172a"/><circle cx="79" cy="45" r="2.2" fill="#0f172a"/><polygon points="70,50 62,60 78,60" fill="#f59e0b"/></svg></div>`;
    }
    if (kind === 'owl') {
      return `<div class="${animClass}"><svg width="118" height="118" viewBox="0 0 140 140"><circle cx="70" cy="70" r="56" fill="#fef3c7" stroke="#d97706" stroke-width="3.5"/><ellipse cx="70" cy="78" rx="34" ry="38" fill="#92400e"/><circle cx="56" cy="64" r="14" fill="#fff"/><circle cx="84" cy="64" r="14" fill="#fff"/><circle cx="56" cy="64" r="6" fill="#0f172a"/><circle cx="84" cy="64" r="6" fill="#0f172a"/><polygon points="70,70 62,82 78,82" fill="#f97316"/></svg></div>`;
    }
    return `<div class="${animClass}"><svg width="118" height="118" viewBox="0 0 140 140"><circle cx="70" cy="70" r="56" fill="#ffefd4" stroke="#e06d1b" stroke-width="3.5"/><path d="M32 54 Q70 10 108 54 Z" fill="#c7540f"/><circle cx="70" cy="68" r="30" fill="#fde68a" stroke="#b45309" stroke-width="2.5"/><circle cx="58" cy="63" r="5.5" fill="#fff"/><circle cx="82" cy="63" r="5.5" fill="#fff"/><circle cx="59" cy="63" r="2.8" fill="#0f172a"/><circle cx="83" cy="63" r="2.8" fill="#0f172a"/></svg></div>`;
  }

  function renderSidebarAndPath() {
    const side = $('lessonSidebarList');
    const path = $('pathNodesContainer');
    if (!side || !path) return;
    side.innerHTML = '';
    path.innerHTML = '';

    state.lessons.forEach((l, idx) => {
      const done = state.completedLessons.includes(l.id);
      const sideBtn = document.createElement('button');
      sideBtn.type = 'button';
      sideBtn.className = `w-full text-left p-2.5 rounded-xl border text-xs transition ${
        state.activeLessonId === l.id ? 'bg-saffron-500 text-white border-saffron-500 font-bold' : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-saffron-500'
      }`;
      sideBtn.innerHTML = `<div class="flex items-center justify-between"><span>${done ? '✅' : '✨'} ${escapeHtml(l.stage)}</span><span class="sanskrit-text text-[11px]">${escapeHtml(l.title_sa)}</span></div><div class="mt-0.5 opacity-90">${escapeHtml(l.title_bn)}</div>`;
      sideBtn.addEventListener('click', () => startLesson(l.id, false));
      side.appendChild(sideBtn);

      const align = idx % 2 === 0 ? 'sm:ml-4' : 'sm:ml-24';
      const node = document.createElement('div');
      node.className = `${align} p-4 rounded-2xl bg-white dark:bg-slate-900 border-2 ${done ? 'border-emerald-500' : 'border-slate-200 dark:border-slate-800'} shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4`;
      node.innerHTML = `
        <div class="flex items-center gap-4">
          <div class="shrink-0">${renderCharacterSvg(l.character, done ? 'happy' : 'idle')}</div>
          <div class="space-y-1 text-center sm:text-left">
            <div class="text-xs font-extrabold text-saffron-600 dark:text-amber-400">${escapeHtml(l.stage)} • ∞ • ${done ? 'সম্পন্ন ✅' : 'অপেক্ষমাণ'}</div>
            <h3 class="text-base font-bold text-slate-900 dark:text-white">${escapeHtml(l.title_bn)} <span class="sanskrit-text text-sm text-slate-500">(${escapeHtml(l.title_sa)})</span></h3>
            <p class="text-xs text-slate-600 dark:text-slate-300">${escapeHtml(l.desc)}</p>
          </div>
        </div>
        <button type="button" class="duo-btn px-5 py-2.5 rounded-xl text-xs font-extrabold text-white shrink-0 ${done ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-saffron-500 hover:bg-saffron-600'}">${done ? 'আবার করুন ▶' : 'শুরু করুন ▶'}</button>
      `;
      node.querySelector('button').addEventListener('click', () => startLesson(l.id, false));
      path.appendChild(node);
    });
  }

  async function startLesson(lessonId, tryRemote = false) {
    const lesson = state.lessons.find((x) => x.id === lessonId) || state.lessons[0];
    if (!lesson) return;
    state.activeLessonId = lesson.id;
    saveState();
    session = { lessonId: lesson.id, index: 0, selectedMcq: null, selectedTiles: [], checked: false, isCorrect: false, coachLine: '' };
    switchTab('practice');

    if (!lesson.items || lesson.items.length === 0) {
      lesson.items = BUILTIN_ITEMS_BY_STAGE[lesson.id] || BUILTIN_ITEMS_BY_STAGE.st_5;
    }
    if (tryRemote) {
      try {
        const fresh = await generateAiItemsForLesson(lesson, 3);
        if (fresh.length) lesson.items = [...fresh, ...lesson.items];
        saveState();
      } catch {}
    }
    renderPracticeQuestion();
    $('sidebar')?.classList.add('-translate-x-full');
    $('sidebarOverlay')?.classList.add('hidden');
  }

  function renderPracticeQuestion() {
    const lesson = state.lessons.find((x) => x.id === session.lessonId) || state.lessons[0];
    const q = lesson?.items?.[session.index];
    if (!q) return;

    const pct = Math.round(((session.index + 1) / lesson.items.length) * 100);
    if ($('lessonProgressBar')) $('lessonProgressBar').style.width = `${pct}%`;
    if ($('lessonStepLabel')) $('lessonStepLabel').textContent = `${session.index + 1}/${lesson.items.length}`;
    if ($('stageCharacter')) $('stageCharacter').innerHTML = renderCharacterSvg(lesson.character, session.checked ? (session.isCorrect ? 'happy' : 'wrong') : 'idle');
    if ($('qBadgeType')) $('qBadgeType').textContent = q.type === 'tiles' ? 'বাক্য-সাজানো' : 'বাক্য MCQ';
    if ($('qBadgeSutra')) $('qBadgeSutra').textContent = q.sutra;
    if ($('qPromptText')) $('qPromptText').textContent = q.prompt;
    if ($('qHintText')) $('qHintText').textContent = `বাক্য-ইঙ্গিত: ${q.hint}`;
    if ($('qCoachLine')) $('qCoachLine').textContent = session.coachLine ? `গুরু: ${session.coachLine}` : '';

    const area = $('qAnswerArea');
    if (!area) return;
    area.innerHTML = '';

    if (q.type === 'mcq') {
      const grid = document.createElement('div');
      grid.className = 'grid sm:grid-cols-2 gap-3';
      q.options.forEach((opt) => {
        const active = session.selectedMcq === opt;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.disabled = session.checked;
        btn.className = `duo-btn p-4 rounded-xl border-2 text-left sanskrit-text font-semibold text-base ${
          active ? 'border-saffron-500 bg-saffron-50 dark:bg-amber-950/40 text-saffron-700 dark:text-amber-300' : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
        }`;
        btn.textContent = opt;
        btn.addEventListener('click', () => { session.selectedMcq = opt; playSfx('correct'); speakSanskrit(opt); renderPracticeQuestion(); });
        grid.appendChild(btn);
      });
      area.appendChild(grid);
    } else {
      const tray = document.createElement('div');
      tray.className = 'min-h-[60px] p-3 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 flex flex-wrap gap-2';
      session.selectedTiles.forEach((t, i) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.disabled = session.checked;
        chip.className = 'px-3.5 py-2 rounded-xl bg-saffron-500 text-white font-bold sanskrit-text text-sm';
        chip.textContent = t;
        chip.addEventListener('click', () => { session.selectedTiles.splice(i, 1); renderPracticeQuestion(); });
        tray.appendChild(chip);
      });
      area.appendChild(tray);

      const bank = document.createElement('div');
      bank.className = 'flex flex-wrap gap-2 pt-2';
      q.tiles.forEach((t) => {
        const usedCount = session.selectedTiles.filter((x) => x === t).length;
        const totalCount = q.tiles.filter((x) => x === t).length;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.disabled = session.checked || usedCount >= totalCount;
        btn.className = 'duo-btn px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 sanskrit-text font-semibold text-sm disabled:opacity-35';
        btn.textContent = t;
        btn.addEventListener('click', () => { session.selectedTiles.push(t); speakSanskrit(t); renderPracticeQuestion(); });
        bank.appendChild(btn);
      });
      area.appendChild(bank);
    }

    $('feedbackBanner')?.classList.toggle('hidden', !session.checked);
    $('btnCheckAnswer')?.classList.toggle('hidden', session.checked);
  }

  function checkCurrentAnswer() {
    const lesson = state.lessons.find((x) => x.id === session.lessonId) || state.lessons[0];
    const q = lesson?.items?.[session.index];
    if (!q) return;

    const ok = q.type === 'mcq' ? session.selectedMcq === q.answer : JSON.stringify(session.selectedTiles) === JSON.stringify(q.answer);
    if (q.type === 'mcq' && !session.selectedMcq) return showToast('আগে একটি বিকল্প বেছে নিন।');
    if (q.type === 'tiles' && session.selectedTiles.length === 0) return showToast('আগে শব্দগুলো সাজান।');

    session.checked = true;
    session.isCorrect = ok;
    session.coachLine = ok ? `साधु! ${q.sutra} অনুযায়ী দারুণ এগোচ্ছেন।` : `আরেকবার ${q.sutra} সূত্রটি দেখে নিন।`;

    const banner = $('feedbackBanner');
    const nextBtn = $('btnNextQuestion');
    if (ok) {
      state.xp += 15;
      state.streak += 1;
      playSfx('correct');
      if (banner) banner.className = 'p-4 rounded-2xl border bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3';
      if ($('feedbackTitle')) $('feedbackTitle').textContent = '🎉 साधु! একদম সঠিক (+15 XP)';
      if (nextBtn) nextBtn.className = 'duo-btn px-6 py-2.5 rounded-xl text-sm font-extrabold text-white shrink-0 bg-emerald-600 hover:bg-emerald-700';
    } else {
      state.hearts = Math.max(0, state.hearts - 1);
      state.streak = 0;
      playSfx('wrong');
      if (banner) banner.className = 'p-4 rounded-2xl border bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3';
      if ($('feedbackTitle')) $('feedbackTitle').textContent = state.hearts === 0 ? '💔 হার্ট শেষ! ❤️ রিফিল করুন' : '⚠️ আরেকটু চেষ্টা করুন (-1 ❤️)';
      if (nextBtn) nextBtn.className = 'duo-btn px-6 py-2.5 rounded-xl text-sm font-extrabold text-white shrink-0 bg-rose-600 hover:bg-rose-700';
    }
    if ($('feedbackDetail')) $('feedbackDetail').textContent = q.explain;
    saveState();
    renderPracticeQuestion();
  }

  function nextQuestion() {
    const lesson = state.lessons.find((x) => x.id === session.lessonId) || state.lessons[0];
    if (session.index + 1 < lesson.items.length) {
      session.index += 1;
      session.selectedMcq = null;
      session.selectedTiles = [];
      session.checked = false;
      session.isCorrect = false;
      session.coachLine = '';
      renderPracticeQuestion();
    } else {
      if (!state.completedLessons.includes(lesson.id)) state.completedLessons.push(lesson.id);
      state.xp += 30;
      playSfx('complete');
      saveState();
      renderSidebarAndPath();
      showToast(`🏆 "${lesson.title_bn}" সম্পন্ন!`);
      switchTab('path');
    }
  }

  function renderSutrasGrid() {
    const grid = $('sutraCardsGrid');
    if (!grid) return;
    grid.innerHTML = state.sutras.map((s) => `
      <div class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 flex items-start justify-between gap-3">
        <div class="space-y-1">
          <div class="text-xs font-bold text-saffron-600 dark:text-amber-400">सूत्र ${escapeHtml(s.code)}</div>
          <div class="text-base font-bold sanskrit-text">${escapeHtml(s.name)}</div>
          <p class="text-xs text-slate-600 dark:text-slate-300">${escapeHtml(s.meaning)}</p>
        </div>
        <button type="button" data-speak="${escapeHtml(s.name)}" class="btn-sutra-speak px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold shrink-0">🔊</button>
      </div>
    `).join('');
    grid.querySelectorAll('.btn-sutra-speak').forEach((b) => b.addEventListener('click', () => speakSanskrit(b.getAttribute('data-speak') || '')));
  }

  function renderStats() {
    $('statsCards').innerHTML = `
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"><div class="text-2xl font-extrabold text-emerald-600">${state.xp}</div><div class="text-xs text-slate-500">মোট XP</div></div>
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"><div class="text-2xl font-extrabold text-amber-500">${state.streak}</div><div class="text-xs text-slate-500">বর্তমান Streak</div></div>
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"><div class="text-2xl font-extrabold text-rose-500">${state.hearts}</div><div class="text-xs text-slate-500">বাকি হার্ট</div></div>
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"><div class="text-2xl font-extrabold text-indigo-600">${state.completedLessons.length}/${state.lessons.length}</div><div class="text-xs text-slate-500">সম্পন্ন ধাপ</div></div>
    `;
  }

  function switchTab(tab) {
    state.activeTab = tab;
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.add('hidden'));
    $(`tab-${tab}`)?.classList.remove('hidden');
    document.querySelectorAll('.nav-tab').forEach((b) => {
      const active = b.getAttribute('data-tab') === tab;
      b.classList.toggle('bg-white', active);
      b.classList.toggle('dark:bg-slate-900', active);
      b.classList.toggle('text-saffron-600', active);
      b.classList.toggle('dark:text-amber-400', active);
      b.classList.toggle('shadow-sm', active);
    });
    if (tab === 'sutras') renderSutrasGrid();
    if (tab === 'stats') renderStats();
  }

  function printGuide() {
    const area = $('printArea');
    if (!area) return;
    area.classList.remove('hidden');
    area.innerHTML = `
      <h1 style="font-size:20px;color:#a33f0d;">संस्कृत-लीला — সম্পূর্ণ গাইড</h1>
      ${state.lessons.map((l) => `<div class="print-avoid-break" style="border:1px solid #cbd5e1;padding:8px;margin:8px 0;"><strong>${escapeHtml(l.stage)} — ${escapeHtml(l.title_bn)}</strong><div>${escapeHtml(l.desc)}</div></div>`).join('')}
    `;
    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      area.innerHTML = '';
      area.classList.add('hidden');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    requestAnimationFrame(() => requestAnimationFrame(() => { window.print(); setTimeout(cleanup, 1500); }));
  }

  async function loadSyllabusJson() {
    for (const url of ['./sanskrit_syllabus.json', '/sanskrit_syllabus.json']) {
      try {
        const controller = new AbortController();
        const t = setTimeout(() => controller.abort(), 3000);
        const res = await fetch(url, { cache: 'no-store', signal: controller.signal });
        clearTimeout(t);
        if (res.ok) return await res.json();
      } catch {}
    }
    return null;
  }

  async function init() {
    const syllabusJson = await loadSyllabusJson();
    loadState(syllabusJson);
    document.documentElement.classList.toggle('dark', state.theme === 'dark');
    updateHud();
    renderSidebarAndPath();
    switchTab(state.activeTab || 'path');

    document.querySelectorAll('.nav-tab').forEach((b) => b.addEventListener('click', () => switchTab(b.getAttribute('data-tab'))));
    $('btnToggleSidebar')?.addEventListener('click', () => { $('sidebar')?.classList.toggle('-translate-x-full'); $('sidebarOverlay')?.classList.toggle('hidden'); });
    $('sidebarOverlay')?.addEventListener('click', () => { $('sidebar')?.classList.add('-translate-x-full'); $('sidebarOverlay')?.classList.add('hidden'); });
    $('btnThemeToggle')?.addEventListener('click', () => { state.theme = state.theme === 'dark' ? 'light' : 'dark'; document.documentElement.classList.toggle('dark', state.theme === 'dark'); saveState(); });
    $('btnSoundToggle')?.addEventListener('click', () => { state.soundEnabled = !state.soundEnabled; saveState(); showToast(state.soundEnabled ? 'অডিও ইফেক্ট চালু' : 'অডিও ইফেক্ট বন্ধ'); });
    $('btnSpeakPrompt')?.addEventListener('click', () => {
      const lesson = state.lessons.find((x) => x.id === session.lessonId) || state.lessons[0];
      const q = lesson?.items?.[session.index];
      if (q) speakSanskrit(q.speak || q.prompt);
    });
    $('btnCheckAnswer')?.addEventListener('click', checkCurrentAnswer);
    $('btnNextQuestion')?.addEventListener('click', nextQuestion);
    $('btnExitLesson')?.addEventListener('click', () => switchTab('path'));
    $('btnRefillHearts')?.addEventListener('click', () => { state.hearts = 5; playSfx('complete'); saveState(); showToast('💖 ৫টি হার্ট পূর্ণ হয়েছে!'); });
    $('btnGenerateAiLevel')?.addEventListener('click', generateNewAiLevel);
    $('btnAiInfiniteBoost')?.addEventListener('click', generateNewAiLevel);
    $('btnAiMoreSutras')?.addEventListener('click', generateMoreAiSutras);
    $('btnAiMoreQuestions')?.addEventListener('click', async () => {
      const lesson = state.lessons.find((x) => x.id === session.lessonId) || state.lessons[0];
      try {
        const more = await generateAiItemsForLesson(lesson, 3);
        lesson.items = [...(lesson.items || []), ...more];
        saveState();
        showToast('✅ নতুন প্রশ্ন যুক্ত হয়েছে!');
      } catch {
        const extra = (BUILTIN_ITEMS_BY_STAGE[lesson.id] || BUILTIN_ITEMS_BY_STAGE.st_5).map((x) => ({ ...x, options: [...x.options], tiles: [...x.tiles], answer: Array.isArray(x.answer) ? [...x.answer] : x.answer }));
        lesson.items = [...(lesson.items || []), ...extra];
        saveState();
        showToast('✅ অনুশীলন প্রশ্ন যুক্ত হয়েছে!');
      }
    });
    $('btnPrintGuide')?.addEventListener('click', printGuide);
    $('btnPrintGuideAlt')?.addEventListener('click', printGuide);
    $('btnResetDuo')?.addEventListener('click', () => { localStorage.removeItem(STORAGE_KEY); location.reload(); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
