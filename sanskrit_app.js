(() => {
  'use strict';

  const STORAGE_KEY = 'sanskrit_leela_complete_v1';
  const WORKER_PROXY_URL = 'https://workers-playground-blue-brook-e550.buddhadev-das-rkmvu.workers.dev';

  const FALLBACK_SUTRAS = [
    { code: '१.१.१', name: 'वृद्धिरादैच्', meaning: 'आ, ऐ, औ — वृद्धि संज्ञा।' },
    { code: '१.१.२', name: 'अदेङ् गुणः', meaning: 'अ, ए, ओ — गुण संज्ञा।' },
    { code: '१.३.१', name: 'भूवादयो धातवः', meaning: 'क्रियावाची धातुसंज्ञा।' },
    { code: '१.४.१४', name: 'सुप्तिङन्तं पदम्', meaning: 'वाक्य-प्रयोगयोग्य पदसंज्ञा।' },
    { code: '६.१.७७', name: 'इको यणचि', meaning: 'अच् परे इ, उ, ऋ, लृ स्थाने य, व, र, ल।' },
    { code: '६.१.८७', name: 'आद्गुणः', meaning: 'अ/आ + अच् परे गुण एकादेश।' },
    { code: '६.१.१०१', name: 'अकः सवर्णे दीर्घः', meaning: 'अक् + सवर्ण अच् परे दीर्घ एकादेश।' },
    { code: '८.४.४०', name: 'स्तोः श्चुना श्चुः', meaning: 'सकार-तवर्गस्य शकार-चवर्गाभ्यां योगे श्चुत्वम्।' }
  ];

  const VERIFIED_SUTRA_REGISTRY = {
    '१.१.१': 'वृद्धिरादैच्',
    '१.१.२': 'अदेङ् गुणः',
    '१.१.३': 'इको गुणवृद्धी',
    '१.१.९': 'तुल्यास्यप्रयत्नं सवर्णम्',
    '१.१.४५': 'इगन्तस्य च',
    '१.२.४५': 'अर्थवदधातुरप्रत्ययः प्रातिपदिकम्',
    '१.३.१': 'भूवादयो धातवः',
    '१.४.१४': 'सुप्तिङन्तं पदम्',
    '२.३.१': 'अनभिहिते',
    '३.१.९१': 'धातोः',
    '६.१.७७': 'इको यणचि',
    '६.१.८७': 'आद्गुणः',
    '६.१.१०१': 'अकः सवर्णे दीर्घः',
    '६.१.१०९': 'एङः पदान्तादति',
    '८.२.१': 'पूर्वत्रासिद्धम्',
    '८.४.४०': 'स्तोः श्चुना श्चुः'
  };

  const SUTRA_CODE_REGEX = /[१-९०]+\.[१-९०]+\.[१-९०]+/;
  const STRICT_GROUNDING_HEADER = `
STRICT GROUNDING RULES:
- Every grammar rule, sandhi, samjna, dhatu, or prakriya MUST map to an authentic Paninian sutra.
- NEVER invent sutra numbers or non-Paninian rules.
- LANGUAGE-FIRST: Prioritize living Sanskrit usage, pronunciation, vocabulary, verbs, and sentence construction over dry grammar memorization.
`;

  let state = {
    xp: 0,
    streak: 0,
    hearts: 5,
    soundEnabled: true,
    theme: 'light',
    activeTab: 'path',
    activeLessonId: null,
    completedLessons: [],
    lessons: [],
    sutras: [...FALLBACK_SUTRAS],
    memoryTopics: []
  };

  let session = { lessonId: null, index: 0, selectedMcq: null, selectedTiles: [], checked: false, isCorrect: false, coachLine: '' };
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
    const entry = Object.entries(VERIFIED_SUTRA_REGISTRY).find(([, name]) => text.includes(name));
    if (entry) return `${entry[0]} ${entry[1]}`;
    return '१.४.१४ सुप्तिङन्तं पदम्';
  }

  function buildFallbackLessonsFromSyllabus(syllabusJson) {
    const stages = Array.isArray(syllabusJson?.stages) ? syllabusJson.stages : [];
    return stages.map((st, idx) => ({
      id: st.id || `stage_${idx}`,
      level: idx,
      stage: st.stage,
      title_bn: st.title_bn,
      title_sa: st.title_sa,
      desc: st.desc,
      character: st.character || ['peacock', 'owl', 'panini'][idx % 3],
      aiGenerated: false,
      items: []
    }));
  }

  function loadState(syllabusJson) {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (raw) state = { ...state, ...raw };
    } catch {}
    if (!Array.isArray(state.lessons) || state.lessons.length === 0) {
      state.lessons = buildFallbackLessonsFromSyllabus(syllabusJson);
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
    if (isAiBusy) throw new Error('ইতিমধ্যে একটি কন্টেন্ট তৈরি হচ্ছে, একটু অপেক্ষা করুন।');
    isAiBusy = true;
    try {
      const res = await fetch(`${WORKER_PROXY_URL.replace(/\/+$/, '')}/api/gemini`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, expectJson, temperature: 0.85 })
      });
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
      const options = Array.isArray(it?.options) && it.options.length >= 2 ? it.options.slice(0, 4).map(String) : ['अ', 'आ', 'इ', 'ई'];
      let tiles = Array.isArray(it?.tiles) && it.tiles.length >= 2 ? it.tiles.map(String) : ['अहम्', 'गच्छामि', 'विद्यालयम्'];
      let answer = it?.answer;
      if (type === 'tiles') {
        if (!Array.isArray(answer) || answer.length === 0) answer = tiles.slice(0, 2);
        answer = answer.map(String);
        answer.forEach((tok) => { if (!tiles.includes(tok)) tiles.push(tok); });
      } else {
        answer = String(answer || options[0]);
        if (!options.includes(answer)) options[0] = answer;
      }
      const groundedSutra = normalizeSutraReference(it?.sutra, fallbackSutra);
      const rawExplain = String(it?.explain || '').trim();
      const explain = rawExplain || `প্রামাণ্য ব্যাখ্যা। (সূত্র: ${groundedSutra})`;
      return {
        type,
        sutra: groundedSutra,
        prompt: String(it?.prompt || `संस्कृत अभ्यासः #${idx + 1}`),
        hint: String(it?.hint || `সূত্র ${groundedSutra} যাচাই করুন।`),
        speak: String(it?.speak || it?.prompt || ''),
        options,
        tiles,
        answer,
        explain
      };
    });
  }

  async function generateAiItemsForLesson(lesson, count = 4) {
    const avoid = state.memoryTopics.slice(-16).join(', ') || 'None';
    const prompt = `
${STRICT_GROUNDING_HEADER}
Generate ${count} fresh, accurate, language-first Sanskrit learning items for:
Stage: ${lesson.stage} | Topic: ${lesson.title_bn} (${lesson.title_sa}) | Focus: ${lesson.desc}
Avoid repeating: [${avoid}]
Mix "mcq" and "tiles". Return ONLY JSON array of objects with keys: type, sutra, prompt, hint, speak, options, tiles, answer, explain.
`;
    const data = await callGemini(prompt, true);
    const items = normalizeItems(data, lesson.title_sa);
    items.forEach((x) => {
      const tag = `${lesson.id}:${x.prompt.slice(0, 24)}`;
      if (!state.memoryTopics.includes(tag)) {
        state.memoryTopics.push(tag);
        if (state.memoryTopics.length > 60) state.memoryTopics.shift();
      }
    });
    return items;
  }

  async function generateNewAiLevel() {
    const nextNum = state.lessons.length + 1;
    const charPool = ['peacock', 'owl', 'panini'];
    const character = charPool[nextNum % charPool.length];
    const trackCycle = [
      '১. বর্ণপরিচয়', '২. উচ্চারণ', '৩. নূতন শব্দের প্রয়োগ', '৪. নূতন ক্রিয়ার প্রয়োগ',
      '৫. বাক্য গঠন', '৬. লঘুসিদ্ধান্ত অনুসারে ভাষাশিক্ষা', '৭. সিদ্ধান্তকৌমুদী অনুসারে ভাষাশিক্ষা', '৮. গভীর গ্রন্থ অনুসারে ভাষাশিক্ষা'
    ];
    const suggestedStage = trackCycle[(nextNum - 1) % trackCycle.length];
    showToast('✨ নতুন ভাষাশিক্ষা ধাপ তৈরি হচ্ছে...');
    try {
      const meta = await callGemini(`
${STRICT_GROUNDING_HEADER}
Create a new Duolingo-style Sanskrit LANGUAGE-FIRST learning level (#${nextNum}) under track "${suggestedStage}".
Return ONLY JSON: { "stage": "${suggestedStage}", "title_bn": "...", "title_sa": "...", "desc": "..." }
`, true);
      const newLesson = {
        id: `lvl_${Date.now()}`,
        level: nextNum,
        stage: String(meta?.stage || suggestedStage),
        title_bn: String(meta?.title_bn || `ভাষা ও বাক্য ধাপ ${nextNum}`),
        title_sa: String(meta?.title_sa || `वाक्याभ्यासः ${nextNum}`),
        desc: String(meta?.desc || 'বাক্য নির্মাণ ও ভাষাশিক্ষা।'),
        character,
        aiGenerated: true,
        items: []
      };
      newLesson.items = await generateAiItemsForLesson(newLesson, 4);
      state.lessons.push(newLesson);
      saveState();
      renderSidebarAndPath();
      startLesson(newLesson.id);
      showToast('🎉 নতুন ধাপ প্রস্তুত!');
    } catch (err) {
      showToast(err.message);
    }
  }

  async function generateAiCoachLine(q, isCorrect) {
    try {
      const res = await callGemini(
        `${STRICT_GROUNDING_HEADER}Give a 1-sentence friendly Duolingo-style Bengali+Sanskrit coach feedback strictly citing ${q.sutra} for ${isCorrect ? 'CORRECT' : 'INCORRECT'} answer on "${q.prompt}".`,
        false
      );
      return String(res || '').trim().slice(0, 180);
    } catch {
      return isCorrect ? `साधु! ${q.sutra} অনুযায়ী দারুণ এগোচ্ছেন।` : `আরেকবার ${q.sutra} সূত্রটি দেখে নিন।`;
    }
  }

  async function generateMoreAiSutras() {
    const existing = state.sutras.map((s) => s.code).join(', ');
    showToast('✨ যাচাইকৃত নতুন সূত্র আনা হচ্ছে...');
    try {
      const arr = await callGemini(
        `${STRICT_GROUNDING_HEADER}Return a JSON array of 4 authentic sutras NOT in [${existing}] with keys: code, name, meaning (Bengali).`,
        true
      );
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
        showToast('✅ যাচাইকৃত নতুন সূত্র যুক্ত হয়েছে!');
      }
    } catch (err) {
      showToast(err.message);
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
      return `<div class="${animClass}"><svg width="118" height="118" viewBox="0 0 140 140"><circle cx="70" cy="70" r="56" fill="#e0f2fe" stroke="#0284c7" stroke-width="3.5"/><ellipse cx="70" cy="84" rx="28" ry="32" fill="#0d9488"/><circle cx="70" cy="48" r="21" fill="#14b8a6"/><circle cx="62" cy="45" r="4.5" fill="#fff"/><circle cx="78" cy="45" r="4.5" fill="#fff"/><circle cx="63" cy="45" r="2.2" fill="#0f172a"/><circle cx="79" cy="45" r="2.2" fill="#0f172a"/><polygon points="70,50 62,60 78,60" fill="#f59e0b"/><line x1="70" y1="27" x2="70" y2="14" stroke="#0284c7" stroke-width="3"/><circle cx="70" cy="12" r="5" fill="#eab308"/></svg></div>`;
    }
    if (kind === 'owl') {
      return `<div class="${animClass}"><svg width="118" height="118" viewBox="0 0 140 140"><circle cx="70" cy="70" r="56" fill="#fef3c7" stroke="#d97706" stroke-width="3.5"/><ellipse cx="70" cy="78" rx="34" ry="38" fill="#92400e"/><circle cx="56" cy="64" r="14" fill="#fff"/><circle cx="84" cy="64" r="14" fill="#fff"/><circle cx="56" cy="64" r="6" fill="#0f172a"/><circle cx="84" cy="64" r="6" fill="#0f172a"/><polygon points="70,70 62,82 78,82" fill="#f97316"/></svg></div>`;
    }
    return `<div class="${animClass}"><svg width="118" height="118" viewBox="0 0 140 140"><circle cx="70" cy="70" r="56" fill="#ffefd4" stroke="#e06d1b" stroke-width="3.5"/><path d="M32 54 Q70 10 108 54 Z" fill="#c7540f"/><circle cx="70" cy="68" r="30" fill="#fde68a" stroke="#b45309" stroke-width="2.5"/><circle cx="58" cy="63" r="5.5" fill="#fff"/><circle cx="82" cy="63" r="5.5" fill="#fff"/><circle cx="59" cy="63" r="2.8" fill="#0f172a"/><circle cx="83" cy="63" r="2.8" fill="#0f172a"/><path d="M58 80 Q70 91 82 80" fill="none" stroke="#78350f" stroke-width="3" stroke-linecap="round"/><path d="M44 86 Q70 124 96 86 Q70 104 44 86 Z" fill="#fff"/></svg></div>`;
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
        state.activeLessonId === l.id
          ? 'bg-saffron-500 text-white border-saffron-500 font-bold'
          : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-saffron-500'
      }`;
      sideBtn.innerHTML = `<div class="flex items-center justify-between"><span>${done ? '✅' : '✨'} ${escapeHtml(l.stage)}</span><span class="sanskrit-text text-[11px]">${escapeHtml(l.title_sa)}</span></div><div class="mt-0.5 opacity-90">${escapeHtml(l.title_bn)}</div>`;
      sideBtn.addEventListener('click', () => startLesson(l.id));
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
        <button type="button" class="duo-btn px-5 py-2.5 rounded-xl text-xs font-extrabold text-white shrink-0 ${done ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-saffron-500 hover:bg-saffron-600'}">${done ? 'নতুন সেট ▶' : 'শুরু করুন ▶'}</button>
      `;
      node.querySelector('button').addEventListener('click', () => startLesson(l.id, true));
      path.appendChild(node);
    });
  }

  async function startLesson(lessonId, forceFreshAi = false) {
    const lesson = state.lessons.find((x) => x.id === lessonId) || state.lessons[0];
    if (!lesson) return;
    state.activeLessonId = lesson.id;
    saveState();
    session = { lessonId: lesson.id, index: 0, selectedMcq: null, selectedTiles: [], checked: false, isCorrect: false, coachLine: '' };
    switchTab('practice');

    if (!lesson.items || lesson.items.length === 0 || forceFreshAi) {
      if ($('qPromptText')) $('qPromptText').textContent = '✨ প্রশ্ন ও অনুশীলন তৈরি হচ্ছে...';
      if ($('qAnswerArea')) $('qAnswerArea').innerHTML = '<div class="p-6 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse text-xs text-center">নতুন প্রশ্ন আসছে...</div>';
      try {
        const fresh = await generateAiItemsForLesson(lesson, 4);
        if (fresh.length > 0) {
          lesson.items = forceFreshAi && lesson.items?.length ? [...fresh, ...lesson.items.slice(0, 4)] : fresh;
          saveState();
        }
      } catch (err) {
        showToast(err.message);
      }
    }
    renderPracticeQuestion();
    $('sidebar')?.classList.add('-translate-x-full');
    $('sidebarOverlay')?.classList.add('hidden');
  }

  function renderPracticeQuestion() {
    const lesson = state.lessons.find((x) => x.id === session.lessonId) || state.lessons[0];
    const q = lesson?.items?.[session.index];
    if (!q) return;

    const pct = Math.round((session.index / lesson.items.length) * 100);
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

  async function checkCurrentAnswer() {
    const lesson = state.lessons.find((x) => x.id === session.lessonId) || state.lessons[0];
    const q = lesson?.items?.[session.index];
    if (!q) return;

    const ok = q.type === 'mcq' ? session.selectedMcq === q.answer : JSON.stringify(session.selectedTiles) === JSON.stringify(q.answer);
    if (q.type === 'mcq' && !session.selectedMcq) return showToast('আগে একটি বিকল্প বেছে নিন।');
    if (q.type === 'tiles' && session.selectedTiles.length === 0) return showToast('আগে শব্দগুলো সাজান।');

    session.checked = true;
    session.isCorrect = ok;
    session.coachLine = await generateAiCoachLine(q, ok);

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

  async function nextQuestion() {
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
      showToast(`🏆 "${lesson.title_bn}" সম্পন্ন! পরবর্তী সেট তৈরি হচ্ছে...`);
      await startLesson(lesson.id, true);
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
      <h2 style="font-size:16px;margin-top:14px;">সূত্রকোষ</h2>
      ${state.sutras.map((s) => `<div class="print-avoid-break" style="border:1px solid #cbd5e1;padding:8px;margin:8px 0;"><strong>${escapeHtml(s.code)} — ${escapeHtml(s.name)}</strong><div>${escapeHtml(s.meaning)}</div></div>`).join('')}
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
    const candidates = ['./sanskrit_syllabus.json', '/sanskrit_syllabus.json'];
    for (const url of candidates) {
      try {
        const res = await fetch(url, { cache: 'no-store' });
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
      showToast('⚡ আরও ৫টি প্রশ্ন যোগ হচ্ছে...');
      try {
        const more = await generateAiItemsForLesson(lesson, 5);
        lesson.items = [...(lesson.items || []), ...more];
        saveState();
        renderPracticeQuestion();
        showToast('✅ ৫টি নতুন প্রশ্ন যুক্ত হয়েছে!');
      } catch (err) {
        showToast(err.message);
      }
    });
    $('btnPrintGuide')?.addEventListener('click', printGuide);
    $('btnPrintGuideAlt')?.addEventListener('click', printGuide);
    $('btnResetDuo')?.addEventListener('click', () => { localStorage.removeItem(STORAGE_KEY); location.reload(); });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
