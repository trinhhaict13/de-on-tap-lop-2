(function () {
  'use strict';

  const BASE = window.__APP_BASE__ || '';
  const API_ENDPOINT = window.location.hostname.endsWith('github.io')
    ? 'https://assembly-matched-annie-application.trycloudflare.com/api/scores'
    : `${BASE}/api/scores`;
  const STORAGE_STUDENT_KEY = 'lop2_student_profile_v1';
  const STORAGE_SCORES_KEY = 'lop2_local_scores_v1';
  const STORAGE_DELETED_IDS_KEY = 'lop2_deleted_ids_v1';
  const STORAGE_RESET_APPLIED_KEY = 'lop2_reset_applied_v1';
  const STORAGE_SFX_KEY = 'lop2_sfx_enabled_v1';
  // Mốc xoá sạch dữ liệu bé mẫu test ban đầu ("Bé Hổ", "Bé Test") trên mọi trình duyệt (kể cả GitHub Pages)
  const DEFAULT_RESET_AT = 1797050290000;

  // BỘ TỔNG HỢP HIỆU ỨNG ÂM THANH VUI NHỘN (WEB AUDIO API – PHẢN HỒI TỨC THÌ 0ms)
  let audioCtx = null;
  let sfxEnabled = (function () {
    try {
      return localStorage.getItem(STORAGE_SFX_KEY) !== '0';
    } catch (_) {
      return true;
    }
  })();

  function getAudioCtx() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freqStart, freqEnd, durationSec, type = 'sine', peakGain = 0.15, delaySec = 0) {
    if (!sfxEnabled) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd && freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(freqEnd, now + durationSec);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.015);
  }

  // Nốt nhạc ngũ cung (C5, D5, E5, G5, A5, C6) nghe cực vui tai khi ghép từng từ thành câu
  const PENTATONIC_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

  function playSfx(kind, stepIndex = 0) {
    if (!sfxEnabled) return;
    try {
      if (kind === 'select') {
        // Tiếng "Bloop-Pop!" trong trẻo vui tai khi tích chọn đáp án
        playTone(540, 760, 0.075, 'sine', 0.16, 0);
        playTone(784, 1046.5, 0.095, 'triangle', 0.12, 0.045);
      } else if (kind === 'tile_add') {
        // Nốt nhạc cao dần theo từng từ được ghép vào câu!
        const note = PENTATONIC_NOTES[Math.min(stepIndex, PENTATONIC_NOTES.length - 1)];
        playTone(note * 0.92, note, 0.11, 'triangle', 0.16, 0);
        playTone(note * 2, note * 2, 0.08, 'sine', 0.05, 0.01);
      } else if (kind === 'tile_remove') {
        // Tiếng bỏ từ nhẹ nhàng
        playTone(620, 390, 0.085, 'sine', 0.13, 0);
      } else if (kind === 'key_type') {
        // Tiếng gõ chữ cái lách cách vui tai
        playTone(680, 860, 0.05, 'triangle', 0.1, 0);
      } else if (kind === 'tap') {
        // Tiếng chuyển tab / bấm nút phụ nhẹ nhàng
        playTone(480, 640, 0.055, 'sine', 0.09, 0);
      } else if (kind === 'warn') {
        // Nhắc nhẹ còn câu chưa làm
        playTone(440, 415, 0.11, 'triangle', 0.14, 0);
        playTone(370, 330, 0.15, 'triangle', 0.14, 0.12);
      } else if (kind === 'fanfare_high') {
        // Nhạc chiến thắng rộn ràng khi đạt điểm Giỏi/Xuất sắc (C5 - E5 - G5 - C6)
        const melody = [523.25, 659.25, 783.99, 1046.5];
        melody.forEach((n, idx) => {
          const dur = idx === melody.length - 1 ? 0.38 : 0.13;
          playTone(n, n, dur, 'triangle', 0.18, idx * 0.105);
          playTone(n * 1.5, n * 1.5, dur * 0.8, 'sine', 0.05, idx * 0.105);
        });
      } else if (kind === 'fanfare_ok') {
        // Nhạc hoàn thành bài khích lệ
        [523.25, 659.25, 783.99].forEach((n, idx) => {
          playTone(n, n, idx === 2 ? 0.28 : 0.12, 'triangle', 0.15, idx * 0.11);
        });
      }
    } catch (_) {}
  }

  function updateSfxButtonUI() {
    const btn = document.getElementById('sfx-toggle-btn');
    if (!btn) return;
    btn.textContent = sfxEnabled ? '🔔' : '🔕';
    btn.classList.toggle('muted', !sfxEnabled);
    btn.title = sfxEnabled
      ? 'Âm thanh hiệu ứng khi chọn: Đang BẬT (Bấm để tắt)'
      : 'Âm thanh hiệu ứng khi chọn: Đang TẮT (Bấm để bật)';
  }

  // State toàn ứng dụng
  const state = {
    route: 'home', // 'home' | 'de-1' | 'de-2' | 'de-hk1' | 'luyen-noi' | 'bang-xep-hang' | 'lich-su'
    student: loadStudentProfile(),
    deletedIds: loadLocalDeletedIds(),
    resetAt: DEFAULT_RESET_AT,
    scores: [],
    serverOnline: false,
    leaderboardFilter: 'all',
    historyStudentFilter: 'all', // lọc lịch sử theo từng bé
    reviewAttempt: null, // xem lại 1 lần làm trong lịch sử

    // Trạng thái làm bài hiện tại
    examSession: null,
    // Audio controller
    audioEl: new Audio(),
    activeAudioId: null,
    audioPlaying: false,
    audioSlow: false,
    audioCurrentTime: 0,
    audioDuration: 0,
    audioDockCollapsed: false,
    manualDockToggle: false
  };

  state.scores = filterValidScores(loadLocalScores(), state.resetAt, state.deletedIds, []);
  saveLocalScores(state.scores);

  state.audioEl.preload = 'metadata';

  function loadLocalDeletedIds() {
    try {
      const raw = localStorage.getItem(STORAGE_DELETED_IDS_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) return arr;
      }
    } catch (_) {}
    return [];
  }

  function saveLocalDeletedIds(arr) {
    state.deletedIds = Array.from(new Set(arr)).slice(-500);
    try {
      localStorage.setItem(STORAGE_DELETED_IDS_KEY, JSON.stringify(state.deletedIds));
    } catch (_) {}
  }

  function loadStudentProfile() {
    try {
      const appliedReset = Number(localStorage.getItem(STORAGE_RESET_APPLIED_KEY) || 0);
      const raw = localStorage.getItem(STORAGE_STUDENT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.name) {
          const nm = parsed.name.trim().toLowerCase();
          // Tự gỡ tên bé mẫu test ("Bé Hổ", "Bé Test") ở lần cập nhật xoá dữ liệu test
          if (appliedReset < DEFAULT_RESET_AT && (nm === 'bé hổ' || nm === 'be ho' || nm === 'bé test')) {
            localStorage.removeItem(STORAGE_STUDENT_KEY);
            localStorage.setItem(STORAGE_RESET_APPLIED_KEY, String(DEFAULT_RESET_AT));
            return null;
          }
          if (appliedReset < DEFAULT_RESET_AT) {
            localStorage.setItem(STORAGE_RESET_APPLIED_KEY, String(DEFAULT_RESET_AT));
          }
          return parsed;
        }
      }
      if (appliedReset < DEFAULT_RESET_AT) {
        localStorage.setItem(STORAGE_RESET_APPLIED_KEY, String(DEFAULT_RESET_AT));
      }
    } catch (_) {}
    return null;
  }

  function saveStudentProfile(profile) {
    state.student = profile;
    try {
      if (profile) {
        localStorage.setItem(STORAGE_STUDENT_KEY, JSON.stringify(profile));
      } else {
        localStorage.removeItem(STORAGE_STUDENT_KEY);
      }
    } catch (_) {}
    updateHeaderProfile();
  }

  function loadLocalScores() {
    try {
      const raw = localStorage.getItem(STORAGE_SCORES_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) return arr;
      }
    } catch (_) {}
    return [];
  }

  function saveLocalScores(list) {
    try {
      localStorage.setItem(STORAGE_SCORES_KEY, JSON.stringify(list));
    } catch (_) {}
  }

  function filterValidScores(list, resetAt, deletedIds, deletedStudents) {
    const delSet = new Set(deletedIds || []);
    const minTs = Math.max(DEFAULT_RESET_AT, Number(resetAt) || 0);
    return (list || []).filter((item) => {
      if (!item || !item.id) return false;
      if (delSet.has(item.id)) return false;
      const ts = Number(item.createdAt) || 0;
      if (ts <= minTs) return false;
      if (Array.isArray(deletedStudents) && deletedStudents.length > 0) {
        const nm = (item.studentName || '').trim().toLowerCase();
        const hit = deletedStudents.find((d) => d.name === nm && ts <= (Number(d.deletedAt) || 0));
        if (hit) return false;
      }
      return true;
    });
  }

  function mergeScores(listA, listB) {
    const map = new Map();
    [...listA, ...listB].forEach((item) => {
      if (item && item.id) map.set(item.id, item);
    });
    return Array.from(map.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }

  async function fetchServerScores() {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 3000);
      const res = await fetch(API_ENDPOINT, { cache: 'no-store', signal: ctrl.signal });
      clearTimeout(t);
      if (!res.ok) throw new Error('No API');
      const data = await res.json();
      if (Array.isArray(data.scores)) {
        state.serverOnline = true;
        state.resetAt = Math.max(DEFAULT_RESET_AT, Number(data.resetAt) || 0);
        const mergedDeletedIds = Array.from(new Set([...(state.deletedIds || []), ...(data.deletedIds || [])]));
        saveLocalDeletedIds(mergedDeletedIds);

        // Lọc bỏ mọi bản ghi đã bị xoá trên server khỏi localStorage trước khi đồng bộ
        const cleanLocal = filterValidScores(state.scores, state.resetAt, mergedDeletedIds, data.deletedStudents || []);
        const cleanServer = filterValidScores(data.scores, state.resetAt, mergedDeletedIds, data.deletedStudents || []);

        // Nếu profile hiện tại nằm trong danh sách học sinh vừa bị xoá và không còn bài nào -> gỡ luôn tên mẫu khỏi góc phải
        if (state.student && Array.isArray(data.deletedStudents)) {
          const curNm = state.student.name.trim().toLowerCase();
          const wasDeleted = data.deletedStudents.some((d) => d.name === curNm);
          const hasAnyScore = cleanServer.some((s) => (s.studentName || '').trim().toLowerCase() === curNm);
          if (wasDeleted && !hasAnyScore) {
            saveStudentProfile(null);
          }
        }

        const serverIds = new Set(cleanServer.map((s) => s.id));
        const unsynced = cleanLocal.filter((s) => s && s.id && !serverIds.has(s.id));
        for (const item of unsynced) {
          try {
            await fetch(API_ENDPOINT, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(item)
            });
          } catch (_) {}
        }
        state.scores = mergeScores(cleanServer, cleanLocal);
        saveLocalScores(state.scores);
        if (state.route === 'bang-xep-hang' || state.route === 'lich-su' || state.route === 'home') {
          renderMain();
        }
      }
    } catch (_) {
      state.serverOnline = false;
    }
  }

  async function submitScoreRecord(record) {
    state.scores = mergeScores([record], state.scores);
    saveLocalScores(state.scores);
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 3500);
      const res = await fetch(API_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record),
        signal: ctrl.signal
      });
      clearTimeout(t);
      if (res.ok) {
        const data = await res.json();
        state.serverOnline = true;
        if (Array.isArray(data.scores)) {
          const mergedDeletedIds = Array.from(new Set([...(state.deletedIds || []), ...(data.deletedIds || [])]));
          saveLocalDeletedIds(mergedDeletedIds);
          state.scores = filterValidScores(
            mergeScores(data.scores, state.scores),
            data.resetAt || state.resetAt,
            mergedDeletedIds,
            data.deletedStudents || []
          );
          saveLocalScores(state.scores);
        }
      }
    } catch (_) {}
  }

  async function deleteScoreData(payload) {
    // Xoá ngay ở localStorage trước để phản hồi tức thì trên cả GitHub Pages lẫn Local
    if (payload.id) {
      saveLocalDeletedIds([...(state.deletedIds || []), payload.id]);
      state.scores = state.scores.filter((s) => s.id !== payload.id);
    } else if (payload.studentName) {
      const target = payload.studentName.trim().toLowerCase();
      const removedIds = state.scores
        .filter((s) => (s.studentName || '').trim().toLowerCase() === target)
        .map((s) => s.id);
      saveLocalDeletedIds([...(state.deletedIds || []), ...removedIds]);
      state.scores = state.scores.filter((s) => (s.studentName || '').trim().toLowerCase() !== target);
      if (state.student && state.student.name.trim().toLowerCase() === target) {
        saveStudentProfile(null);
      }
      if (state.historyStudentFilter === target) {
        state.historyStudentFilter = 'all';
      }
    }
    saveLocalScores(state.scores);
    renderMain();

    // Đồng bộ lệnh xoá lên Server
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 3500);
      const res = await fetch(API_ENDPOINT, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: ctrl.signal
      });
      clearTimeout(t);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.scores)) {
          state.scores = filterValidScores(
            data.scores,
            data.resetAt || state.resetAt,
            [...(state.deletedIds || []), ...(data.deletedIds || [])],
            data.deletedStudents || []
          );
          saveLocalScores(state.scores);
          renderMain();
        }
      }
    } catch (_) {}
  }

  // FORMATTERS
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatDuration(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  function formatAudioTime(sec) {
    if (!isFinite(sec) || sec < 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function formatDateTime(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    return d.toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit'
    });
  }

  // PHÁT ÂM TIẾNG ANH CHUẨN (MP3 GHI ÂM SẴN + WEB SPEECH FALLBACK CHỐNG LỖI CHROME/MOBILE)
  const ttsAudioEl = new Audio();
  ttsAudioEl.preload = 'auto';
  let ttsTimer = null;

  function stopTtsAudio() {
    if (ttsTimer) {
      clearTimeout(ttsTimer);
      ttsTimer = null;
    }
    try {
      ttsAudioEl.pause();
      ttsAudioEl.currentTime = 0;
    } catch (_) {}
    try {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    } catch (_) {}
  }

  function speakViaBrowserTts(cleanText, fallbackMp3Rel) {
    if (!('speechSynthesis' in window)) {
      if (fallbackMp3Rel) {
        ttsAudioEl.src = `${BASE}/${fallbackMp3Rel}`;
        ttsAudioEl.play().catch(() => {});
      }
      return;
    }
    try {
      window.speechSynthesis.cancel();
      window.speechSynthesis.resume();
    } catch (_) {}

    ttsTimer = setTimeout(() => {
      const utter = new SpeechSynthesisUtterance(cleanText);
      window.__activeUtterance = utter; // Giữ tham chiếu chống Chrome GC thu hồi giữa chừng
      utter.lang = 'en-US';
      utter.rate = 0.88;
      utter.pitch = 1.04;
      const voices = window.speechSynthesis.getVoices();
      const enVoice = voices.find((v) => /en[-_](US|GB)/i.test(v.lang) && /Zira|Google|Samantha|Microsoft|Natural/i.test(v.name))
        || voices.find((v) => /^en/i.test(v.lang));
      if (enVoice) utter.voice = enVoice;

      let started = false;
      utter.onstart = () => { started = true; };
      utter.onerror = () => {
        if (!started && fallbackMp3Rel) {
          ttsAudioEl.src = `${BASE}/${fallbackMp3Rel}`;
          ttsAudioEl.play().catch(() => {});
        }
      };

      try {
        window.speechSynthesis.resume();
        window.speechSynthesis.speak(utter);
      } catch (_) {}

      // Nếu trình duyệt không có gói giọng đọc tiếng Anh (im lặng sau 450ms) -> phát file MP3 mẫu
      if (fallbackMp3Rel) {
        setTimeout(() => {
          if (!started && !window.speechSynthesis.speaking) {
            ttsAudioEl.src = `${BASE}/${fallbackMp3Rel}`;
            ttsAudioEl.play().catch(() => {});
          }
        }, 450);
      }
    }, 70);
  }

  function speakEnglish(text) {
    const clean = String(text || '').trim();
    if (!clean) return;

    // Tạm dừng băng bài nghe chính nếu đang chạy để không đè tiếng
    if (state.audioPlaying) {
      state.audioEl.pause();
    }
    stopTtsAudio();

    const map = window.TTS_AUDIO_MAP || {};
    const directMp3 = map[clean];
    if (directMp3) {
      ttsAudioEl.src = `${BASE}/${directMp3}`;
      ttsAudioEl.currentTime = 0;
      ttsAudioEl.play().catch(() => {
        speakViaBrowserTts(clean, null);
      });
      return;
    }

    // Trường hợp câu cá nhân hóa tên bé ("My name is Minh Khang")
    const alexFallback = map['My name is Alex'] || null;
    speakViaBrowserTts(clean, alexFallback);
  }
  window.appSpeak = speakEnglish;

  // CHỐNG LỖI GÕ DẤU TIẾNG VIỆT (TELEX / VNI) CHO BÉ LỚP 2
  // Ví dụ bé gõ "bo" + "x" thành "bõ" -> khôi phục lại "box", "pa" + "s" thành "pá" -> "pas", "squa" + "r" -> "squar"!
  const TELEX_REVERSE_MAP = {
    'á': 'as', 'à': 'af', 'ả': 'ar', 'ã': 'ax', 'ạ': 'aj',
    'ă': 'aw', 'ắ': 'aws', 'ằ': 'awf', 'ẳ': 'awr', 'ẵ': 'awx', 'ặ': 'awj',
    'â': 'aa', 'ấ': 'aas', 'ầ': 'aaf', 'ẩ': 'aar', 'ẫ': 'aax', 'ậ': 'aaj',
    'é': 'es', 'è': 'ef', 'ẻ': 'er', 'ẽ': 'ex', 'ẹ': 'ej',
    'ê': 'ee', 'ế': 'ees', 'ề': 'eef', 'ể': 'eer', 'ễ': 'eex', 'ệ': 'eej',
    'í': 'is', 'ì': 'if', 'ỉ': 'ir', 'ĩ': 'ix', 'ị': 'ij',
    'ó': 'os', 'ò': 'of', 'ỏ': 'or', 'õ': 'ox', 'ọ': 'oj',
    'ô': 'oo', 'ố': 'oos', 'ồ': 'oof', 'ổ': 'oor', 'ỗ': 'oox', 'ộ': 'ooj',
    'ơ': 'ow', 'ớ': 'ows', 'ờ': 'owf', 'ở': 'owr', 'ỡ': 'owx', 'ợ': 'owj',
    'ú': 'us', 'ù': 'uf', 'ủ': 'ur', 'ũ': 'ux', 'ụ': 'uj',
    'ư': 'uw', 'ứ': 'uws', 'ừ': 'uwf', 'ử': 'uwr', 'ữ': 'uwx', 'ự': 'uwj',
    'ý': 'ys', 'ỳ': 'yf', 'ỷ': 'yr', 'ỹ': 'yx', 'ỵ': 'yj',
    'đ': 'dd'
  };

  function sanitizeEnglishInput(raw) {
    let out = '';
    for (const ch of String(raw || '')) {
      const lower = ch.toLowerCase();
      if (TELEX_REVERSE_MAP[lower]) {
        out += TELEX_REVERSE_MAP[lower];
      } else if (/^[a-zA-Z]$/.test(ch)) {
        out += lower;
      }
    }
    return out;
  }

  // ROUTER (URL TRỰC TIẾP TRÊN TAB)
  const VALID_ROUTES = ['de-1', 'de-2', 'de-hk1', 'luyen-noi', 'bang-xep-hang', 'lich-su'];

  function parseRouteFromLocation() {
    let path = window.location.pathname;
    if (BASE && path.startsWith(BASE)) {
      path = path.slice(BASE.length);
    }
    const clean = path.replace(/^\/+|\/+$/g, '');
    if (VALID_ROUTES.includes(clean)) return clean;
    return 'home';
  }

  function navigate(route, push = true) {
    stopAudio(true);
    stopTtsAudio();
    clearExamTimer();
    state.reviewAttempt = null;
    state.route = VALID_ROUTES.includes(route) ? route : 'home';

    const targetUrl = state.route === 'home' ? `${BASE || ''}/` : `${BASE}/${state.route}`;
    if (push && window.location.pathname !== targetUrl) {
      window.history.pushState({ route: state.route }, '', targetUrl);
    }

    const exam = getExamBySlug(state.route);
    if (exam) {
      if (!state.student) {
        openProfileModal(state.route);
      }
      initExamSession(exam, null);
    } else {
      state.examSession = null;
    }

    renderNav();
    renderStickyAudioDock();
    renderMain();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  window.addEventListener('popstate', () => {
    navigate(parseRouteFromLocation(), false);
  });

  function getExamBySlug(slug) {
    return (window.EXAMS_DATA || []).find((e) => e.slug === slug) || null;
  }

  // QUẢN LÝ PHIÊN LÀM ĐỀ
  let timerInterval = null;
  function clearExamTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function initExamSession(exam, onlyItemIds) {
    clearExamTimer();
    const answers = {};
    // Khởi tạo mảng rỗng cho dạng reorder_words
    exam.sections.forEach((sec) => {
      if (sec.type === 'reorder_words') {
        sec.items.forEach((it) => {
          if (!it.isExample) answers[it.id] = [];
        });
      }
    });

    state.examSession = {
      examId: exam.id,
      answers,
      hintModes: {}, // dùng cho bài viết từ Đề 2 Q4
      startedAt: Date.now(),
      elapsedSec: 0,
      submitted: false,
      result: null,
      onlyItemIds: onlyItemIds ? new Set(onlyItemIds) : null // Chế độ "Làm lại riêng câu sai"
    };

    // Nạp sẵn Bài Nghe 1 vào thanh neo cố định
    if (exam.audios && exam.audios.length > 0) {
      loadAudioTrack(exam.audios[0], false);
    }
    state.audioDockCollapsed = false;
    state.manualDockToggle = false;

    timerInterval = setInterval(() => {
      if (state.examSession && !state.examSession.submitted) {
        state.examSession.elapsedSec = Math.floor((Date.now() - state.examSession.startedAt) / 1000);
        const timerEl = document.getElementById('live-exam-timer');
        if (timerEl) timerEl.textContent = formatDuration(state.examSession.elapsedSec);
      }
    }, 1000);
  }

  // AUDIO DOCK LOGIC (CHỐNG LỖI NGHẼN BUFFER / ABORT KHI CHUYỂN TAB & TỰ KHÔI PHỤC KHI PLAY)
  let activeTrackSrc = '';
  let isSeekingSlider = false;

  function getActiveTrackObj() {
    const exam = getExamBySlug(state.route);
    if (!exam || !exam.audios || exam.audios.length === 0) return null;
    return exam.audios.find((a) => a.id === state.activeAudioId) || exam.audios[0];
  }

  function safePlayExamAudio() {
    stopTtsAudio();
    const track = getActiveTrackObj();
    if (!track) return;
    const targetUrl = `${BASE}/${track.src}`;
    if (!activeTrackSrc || activeTrackSrc !== targetUrl || state.audioEl.error || state.audioEl.networkState === 3) {
      activeTrackSrc = targetUrl;
      state.audioEl.src = targetUrl;
      state.audioEl.load();
    }
    state.audioEl.playbackRate = state.audioSlow ? 0.85 : 1.0;
    const p = state.audioEl.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        // Tự nạp lại stream và phát lại nếu request trước đó bị trình duyệt hủy giữa chừng
        state.audioEl.src = targetUrl;
        state.audioEl.load();
        state.audioEl.playbackRate = state.audioSlow ? 0.85 : 1.0;
        state.audioEl.play().catch(() => {});
      });
    }
  }

  function loadAudioTrack(trackObj, autoPlay = false) {
    if (!trackObj) return;
    const targetUrl = `${BASE}/${trackObj.src}`;
    const isSame = state.activeAudioId === trackObj.id && activeTrackSrc === targetUrl && !state.audioEl.error;
    state.activeAudioId = trackObj.id;
    if (!isSame) {
      state.audioEl.pause();
      activeTrackSrc = targetUrl;
      state.audioEl.src = targetUrl;
      state.audioEl.load();
      state.audioEl.playbackRate = state.audioSlow ? 0.85 : 1.0;
      state.audioCurrentTime = 0;
      state.audioDuration = 0;
    }
    state.audioDockCollapsed = false;
    if (!document.querySelector('.audio-dock-card')) {
      renderStickyAudioDock();
    } else {
      syncAudioDockStateDOM();
      updateAudioProgressDOM();
    }
    syncSectionAudioButtons();
    if (autoPlay) {
      safePlayExamAudio();
    }
  }

  function togglePlayAudio() {
    const track = getActiveTrackObj();
    if (!track) return;
    if (state.audioEl.paused || state.audioEl.ended) {
      state.audioDockCollapsed = false;
      syncAudioDockStateDOM();
      safePlayExamAudio();
    } else {
      state.audioEl.pause();
    }
  }

  function stopAudio(resetTrack = false) {
    try {
      state.audioEl.pause();
    } catch (_) {}
    state.audioPlaying = false;
    if (resetTrack) {
      state.activeAudioId = null;
      activeTrackSrc = '';
      state.audioCurrentTime = 0;
      state.audioDuration = 0;
      try {
        state.audioEl.removeAttribute('src');
        state.audioEl.load();
      } catch (_) {}
    }
  }

  function seekAudioBy(deltaSec) {
    if (!activeTrackSrc) return;
    const dur = isFinite(state.audioEl.duration) ? state.audioEl.duration : 9999;
    state.audioEl.currentTime = Math.max(0, Math.min(dur, (state.audioEl.currentTime || 0) + deltaSec));
  }

  function toggleAudioSpeed() {
    state.audioSlow = !state.audioSlow;
    state.audioEl.playbackRate = state.audioSlow ? 0.85 : 1.0;
    syncAudioDockStateDOM();
  }

  function syncAudioDockStateDOM() {
    const card = document.querySelector('.audio-dock-card');
    if (!card) {
      renderStickyAudioDock();
      return;
    }
    card.classList.toggle('is-playing', state.audioPlaying);
    card.classList.toggle('compact', state.audioDockCollapsed);

    const playBtn = document.getElementById('dock-play-btn');
    if (playBtn) {
      playBtn.textContent = state.audioPlaying ? '⏸ DỪNG NGAY' : '▶ BẤM NGHE';
    }

    const speedBtn = document.getElementById('dock-speed-btn');
    if (speedBtn) {
      speedBtn.classList.toggle('speed-slow', state.audioSlow);
      speedBtn.textContent = state.audioSlow ? '🐢 0.85x' : '🐇 1x';
    }

    const toggleBtn = document.getElementById('dock-collapse-toggle');
    if (toggleBtn) {
      toggleBtn.innerHTML = `
        <span class="lbl-desktop">${state.audioDockCollapsed ? 'Mở thanh nghe ▾' : 'Thu gọn ▴'}</span>
        <span class="lbl-mobile">${state.audioDockCollapsed ? 'Nghe ▾' : 'Ẩn ▴'}</span>
      `;
    }

    document.querySelectorAll('[data-pick-audio]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-pick-audio') === state.activeAudioId);
    });
  }

  state.audioEl.addEventListener('play', () => {
    state.audioPlaying = true;
    state.audioDockCollapsed = false;
    syncAudioDockStateDOM();
    syncSectionAudioButtons();
  });

  state.audioEl.addEventListener('pause', () => {
    state.audioPlaying = false;
    syncAudioDockStateDOM();
    syncSectionAudioButtons();
  });

  state.audioEl.addEventListener('ended', () => {
    state.audioPlaying = false;
    syncAudioDockStateDOM();
    syncSectionAudioButtons();
  });

  state.audioEl.addEventListener('loadedmetadata', () => {
    state.audioDuration = state.audioEl.duration || 0;
    updateAudioProgressDOM();
  });

  state.audioEl.addEventListener('durationchange', () => {
    if (isFinite(state.audioEl.duration) && state.audioEl.duration > 0) {
      state.audioDuration = state.audioEl.duration;
      updateAudioProgressDOM();
    }
  });

  state.audioEl.addEventListener('timeupdate', () => {
    state.audioCurrentTime = state.audioEl.currentTime || 0;
    if (isFinite(state.audioEl.duration) && state.audioEl.duration > 0) {
      state.audioDuration = state.audioEl.duration;
    }
    updateAudioProgressDOM();
  });

  function updateAudioProgressDOM() {
    const slider = document.getElementById('dock-seek-slider');
    const timeTxt = document.getElementById('dock-time-txt');
    if (slider && state.audioDuration > 0 && !isSeekingSlider) {
      slider.max = String(Math.floor(state.audioDuration * 10));
      slider.value = String(Math.floor(state.audioCurrentTime * 10));
    }
    if (timeTxt) {
      timeTxt.textContent = `${formatAudioTime(state.audioCurrentTime)} / ${formatAudioTime(state.audioDuration)}`;
    }
  }

  function syncSectionAudioButtons() {
    document.querySelectorAll('[data-section-audio-btn]').forEach((btn) => {
      const aid = btn.getAttribute('data-section-audio-btn');
      const isPlayingThis = state.audioPlaying && state.activeAudioId === aid;
      btn.classList.toggle('playing', isPlayingThis);
      btn.innerHTML = isPlayingThis
        ? '⏸ Đang phát – Bấm dừng ngay'
        : '▶ Bấm nghe phần này';
    });
  }

  // Tự thu gọn thanh nghe nhẹ nhàng khi kéo xuống phần Đọc-Viết (Câu 3, 4) VÀ băng đang dừng
  window.addEventListener('scroll', () => {
    const exam = getExamBySlug(state.route);
    if (!exam || state.audioPlaying || state.manualDockToggle) return;
    const sec3 = document.querySelectorAll('.exam-section')[2];
    if (!sec3) return;
    const rect = sec3.getBoundingClientRect();
    const shouldCollapse = rect.top < 140;
    if (shouldCollapse !== state.audioDockCollapsed) {
      state.audioDockCollapsed = shouldCollapse;
      const card = document.querySelector('.audio-dock-card');
      const toggleBtn = document.getElementById('dock-collapse-toggle');
      if (card) card.classList.toggle('compact', state.audioDockCollapsed);
      if (toggleBtn) {
        toggleBtn.innerHTML = `
          <span class="lbl-desktop">${state.audioDockCollapsed ? 'Mở thanh nghe ▾' : 'Thu gọn ▴'}</span>
          <span class="lbl-mobile">${state.audioDockCollapsed ? 'Nghe ▾' : 'Ẩn ▴'}</span>
        `;
      }
    }
  }, { passive: true });

  function renderStickyAudioDock() {
    const mount = document.getElementById('sticky-audio-mount');
    const exam = getExamBySlug(state.route);
    if (!exam || !state.examSession) {
      mount.innerHTML = '';
      return;
    }

    const audios = exam.audios || [];
    const activeTrack = audios.find((a) => a.id === state.activeAudioId) || audios[0];

    mount.innerHTML = `
      <div class="sticky-audio-dock">
        <div class="audio-dock-card ${state.audioPlaying ? 'is-playing' : ''} ${state.audioDockCollapsed ? 'compact' : ''}">
          <div class="audio-dock-top">
            <div class="audio-part-tabs">
              ${audios.map((a, idx) => `
                <button type="button" class="audio-part-btn ${a.id === activeTrack.id ? 'active' : ''}" data-pick-audio="${a.id}">
                  <span class="lbl-desktop">${escapeHtml(a.partLabel)}</span>
                  <span class="lbl-mobile">🎧 Nghe ${idx + 1}</span>
                </button>
              `).join('')}
            </div>

            <div class="audio-dock-right">
              <div class="exam-timer-pill" title="Thời gian làm bài">
                ⏱ <span id="live-exam-timer">${formatDuration(state.examSession.elapsedSec)}</span>
              </div>
              <button type="button" class="dock-collapse-btn" id="dock-collapse-toggle">
                <span class="lbl-desktop">${state.audioDockCollapsed ? 'Mở thanh nghe ▾' : 'Thu gọn ▴'}</span>
                <span class="lbl-mobile">${state.audioDockCollapsed ? 'Nghe ▾' : 'Ẩn ▴'}</span>
              </button>
            </div>
          </div>

          <div class="audio-dock-controls">
            <div class="audio-btns-line">
              <button type="button" class="btn-play-giant" id="dock-play-btn">
                ${state.audioPlaying ? '⏸ DỪNG NGAY' : '▶ BẤM NGHE'}
              </button>

              <button type="button" class="btn-audio-step" id="dock-rewind-btn" title="Tua lại 5 giây">
                ⏪ -5s
              </button>

              <button type="button" class="btn-audio-step" id="dock-forward-btn" title="Tua tới 5 giây">
                ⏩ +5s
              </button>

              <button type="button" class="btn-audio-step" id="dock-restart-btn" title="Nghe lại từ đầu">
                🔄 <span class="lbl-desktop">Từ đầu</span>
              </button>

              <button type="button" class="btn-audio-step ${state.audioSlow ? 'speed-slow' : ''}" id="dock-speed-btn" title="Chỉnh tốc độ đọc chậm hơn để dễ nghe">
                ${state.audioSlow ? '🐢 0.85x' : '🐇 1x'}
              </button>
            </div>

            <div class="audio-progress-wrap">
              <input type="range" class="audio-seek-slider" id="dock-seek-slider" min="0" max="${Math.max(10, Math.floor(state.audioDuration * 10))}" value="${Math.floor(state.audioCurrentTime * 10)}" />
              <span class="audio-time-text" id="dock-time-txt">${formatAudioTime(state.audioCurrentTime)} / ${formatAudioTime(state.audioDuration)}</span>
            </div>
          </div>
        </div>
      </div>
    `;

    mount.querySelectorAll('[data-pick-audio]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const aid = btn.getAttribute('data-pick-audio');
        const found = audios.find((a) => a.id === aid);
        if (found) {
          const wasSame = state.activeAudioId === found.id;
          if (wasSame) {
            togglePlayAudio();
          } else {
            loadAudioTrack(found, true);
          }
        }
      });
    });

    document.getElementById('dock-play-btn')?.addEventListener('click', togglePlayAudio);
    document.getElementById('dock-rewind-btn')?.addEventListener('click', () => seekAudioBy(-5));
    document.getElementById('dock-forward-btn')?.addEventListener('click', () => seekAudioBy(5));
    document.getElementById('dock-restart-btn')?.addEventListener('click', () => {
      state.audioEl.currentTime = 0;
      safePlayExamAudio();
    });
    document.getElementById('dock-speed-btn')?.addEventListener('click', toggleAudioSpeed);
    document.getElementById('dock-collapse-toggle')?.addEventListener('click', () => {
      state.manualDockToggle = true;
      state.audioDockCollapsed = !state.audioDockCollapsed;
      syncAudioDockStateDOM();
    });
    const seekEl = document.getElementById('dock-seek-slider');
    if (seekEl) {
      seekEl.addEventListener('pointerdown', () => { isSeekingSlider = true; });
      seekEl.addEventListener('pointerup', () => { isSeekingSlider = false; });
      seekEl.addEventListener('change', () => { isSeekingSlider = false; });
      seekEl.addEventListener('input', (e) => {
        const val = Number(e.target.value) / 10;
        if (isFinite(val)) {
          state.audioCurrentTime = val;
          state.audioEl.currentTime = val;
          const timeTxt = document.getElementById('dock-time-txt');
          if (timeTxt) {
            timeTxt.textContent = `${formatAudioTime(val)} / ${formatAudioTime(state.audioDuration)}`;
          }
        }
      });
    }
  }

  // HEADER & NAV
  function updateHeaderProfile() {
    const avEl = document.getElementById('header-avatar');
    const nmEl = document.getElementById('header-name');
    if (state.student) {
      avEl.textContent = state.student.avatar || '🐶';
      nmEl.textContent = state.student.className
        ? `${state.student.name} (${state.student.className})`
        : state.student.name;
    } else {
      avEl.textContent = '🐶';
      nmEl.textContent = 'Nhập tên bé';
    }
  }

  function renderNav() {
    const nav = document.getElementById('main-nav');
    const items = [
      { route: 'home', label: '🏠 Trang chủ' },
      { route: 'de-1', label: '📘 Đề 1' },
      { route: 'de-2', label: '📗 Đề 2' },
      { route: 'de-hk1', label: '📙 Đề HK1' },
      { route: 'luyen-noi', label: '🗣️ Luyện nói' },
      { route: 'bang-xep-hang', label: '🏆 Xếp hạng' },
      { route: 'lich-su', label: '📜 Lịch sử' }
    ];
    nav.innerHTML = items.map((it) => {
      const href = it.route === 'home' ? `${BASE || ''}/` : `${BASE}/${it.route}`;
      return `<a href="${href}" class="nav-tab ${state.route === it.route ? 'active' : ''}" data-nav-route="${it.route}">${it.label}</a>`;
    }).join('');

    nav.querySelectorAll('[data-nav-route]').forEach((a) => {
      a.addEventListener('click', (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; // Cho phép Ctrl+Click mở tab mới bằng URL!
        e.preventDefault();
        navigate(a.getAttribute('data-nav-route'));
      });
    });

    // Trên điện thoại: tự trượt thanh tab ngang để tab đang chọn luôn nằm gọn trong tầm mắt
    const activeTab = nav.querySelector('.nav-tab.active');
    if (activeTab && typeof activeTab.scrollIntoView === 'function') {
      activeTab.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }

  // MODAL NHẬP HỌ TÊN + CHỌN AVATAR (KHÔNG CẦN LOGIN)
  function openProfileModal(afterRoute) {
    const mount = document.getElementById('modal-mount');
    let pickedAvatar = (state.student && state.student.avatar) || '🐶';
    const currentName = (state.student && state.student.name) || '';
    const currentClass = (state.student && state.student.className) || '2A';

    // Danh sách các bạn đã từng làm trên máy để chọn nhanh 1 chạm
    const knownPlayers = [];
    const seenNames = new Set();
    state.scores.forEach((s) => {
      const key = (s.studentName || '').trim().toLowerCase();
      if (key && !seenNames.has(key)) {
        seenNames.add(key);
        knownPlayers.push({ name: s.studentName, avatar: s.avatar || '🐶', className: s.className || '' });
      }
    });

    function renderModalContent() {
      mount.innerHTML = `
        <div class="modal-backdrop" id="profile-backdrop">
          <div class="modal-card">
            <h2 style="font-size:1.45rem;font-weight:900;color:#1e3a8a;margin-bottom:4px;">👋 Chào con đến với Phòng Ôn Thi Lớp 2!</h2>
            <p style="color:#475569;font-weight:700;font-size:0.93rem;margin-bottom:14px;">
              Con nhập họ tên và chọn 1 hình đại diện yêu thích để lưu điểm đua top cùng các bạn nhé!
            </p>

            ${knownPlayers.length > 0 ? `
              <div style="margin-bottom:12px;">
                <div style="font-size:0.82rem;font-weight:800;color:#64748b;margin-bottom:6px;">Chọn nhanh bạn đã làm trước đó:</div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  ${knownPlayers.slice(0, 6).map((p, idx) => `
                    <button type="button" class="btn-secondary" style="padding:5px 10px;font-size:0.85rem;" data-quick-player="${idx}">
                      ${escapeHtml(p.avatar)} ${escapeHtml(p.name)}
                    </button>
                  `).join('')}
                </div>
              </div>
            ` : ''}

            <label style="display:block;font-weight:800;font-size:0.92rem;color:#1e293b;">
              Họ và tên của con <span style="color:#dc2626">*</span>
              <input type="text" id="inp-student-name" class="text-field" placeholder="Ví dụ: Trịnh Hoàng Vũ" value="${escapeHtml(currentName)}" maxlength="40" />
            </label>
            <div style="margin-top:6px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <span style="font-size:0.8rem;font-weight:800;color:#64748b;">Gợi ý chọn nhanh:</span>
              <button type="button" class="btn-speak" id="btn-suggest-hoang-vu">🦁 Trịnh Hoàng Vũ</button>
            </div>

            <label style="display:block;font-weight:800;font-size:0.92rem;color:#1e293b;margin-top:12px;">
              Lớp (không bắt buộc)
              <input type="text" id="inp-student-class" class="text-field" placeholder="Ví dụ: 2A1" value="${escapeHtml(currentClass)}" maxlength="15" />
            </label>

            <div style="font-weight:800;font-size:0.92rem;color:#1e293b;margin-top:14px;">Chọn hình đại diện của con:</div>
            <div class="avatar-grid">
              ${(window.AVATAR_LIST || []).map((av) => `
                <button type="button" class="avatar-pick-btn ${pickedAvatar === av.emoji ? 'selected' : ''}" data-pick-av="${av.emoji}" title="${av.name}">
                  ${av.emoji}
                </button>
              `).join('')}
            </div>

            <div id="profile-err" style="color:#dc2626;font-weight:800;font-size:0.9rem;margin-bottom:10px;display:none;">
              Con hãy nhập họ tên của mình trước khi bắt đầu nhé!
            </div>

            <div style="display:flex;gap:10px;justify-content:flex-end;">
              ${state.student ? `<button type="button" class="btn-secondary" id="btn-cancel-profile">Đóng</button>` : ''}
              <button type="button" class="btn-primary" id="btn-save-profile" style="flex:1;">🚀 Bắt đầu ôn thi ngay!</button>
            </div>
          </div>
        </div>
      `;

      mount.querySelectorAll('[data-pick-av]').forEach((btn) => {
        btn.addEventListener('click', () => {
          pickedAvatar = btn.getAttribute('data-pick-av');
          mount.querySelectorAll('[data-pick-av]').forEach((b) => b.classList.remove('selected'));
          btn.classList.add('selected');
        });
      });

      mount.querySelectorAll('[data-quick-player]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const p = knownPlayers[Number(btn.getAttribute('data-quick-player'))];
          if (p) {
            saveStudentProfile(p);
            mount.innerHTML = '';
            if (afterRoute) renderMain();
          }
        });
      });

      document.getElementById('btn-suggest-hoang-vu')?.addEventListener('click', () => {
        const inp = document.getElementById('inp-student-name');
        if (inp) {
          inp.value = 'Trịnh Hoàng Vũ';
          const err = document.getElementById('profile-err');
          if (err) err.style.display = 'none';
          playSfx('select');
        }
      });

      document.getElementById('btn-cancel-profile')?.addEventListener('click', () => {
        mount.innerHTML = '';
      });

      const saveFn = () => {
        const nameVal = (document.getElementById('inp-student-name')?.value || '').trim();
        const classVal = (document.getElementById('inp-student-class')?.value || '').trim();
        if (!nameVal) {
          const err = document.getElementById('profile-err');
          if (err) err.style.display = 'block';
          document.getElementById('inp-student-name')?.focus();
          return;
        }
        saveStudentProfile({ name: nameVal, className: classVal, avatar: pickedAvatar });
        mount.innerHTML = '';
        renderMain();
      };

      document.getElementById('btn-save-profile')?.addEventListener('click', saveFn);
      document.getElementById('inp-student-name')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') saveFn();
      });
    }

    renderModalContent();
    setTimeout(() => document.getElementById('inp-student-name')?.focus(), 60);
  }

  // CHẤM ĐIỂM & ĐỐI CHIẾU ĐÁP ÁN
  function getAllScoredItems(exam, onlySet) {
    const items = [];
    exam.sections.forEach((sec) => {
      sec.items.forEach((it) => {
        if (it.isExample) return;
        if (onlySet && !onlySet.has(it.id)) return;
        items.push({ section: sec, item: it });
      });
    });
    return items;
  }

  function isItemAnswered(sec, item, answers) {
    const val = answers[item.id];
    if (sec.type === 'reorder_words') {
      return Array.isArray(val) && val.length === item.tokens.length;
    }
    return typeof val === 'string' && val.trim().length > 0;
  }

  function normalizeSentence(s) {
    return String(s || '')
      .replace(/[’‘]/g, "'")
      .replace(/\s+/g, ' ')
      .replace(/\s+([?.!,])/g, '$1')
      .trim()
      .toLowerCase();
  }

  function checkItemCorrect(sec, item, answers) {
    const val = answers[item.id];
    if (sec.type === 'reorder_words') {
      if (!Array.isArray(val)) return false;
      const userSentence = val.join(' ');
      return normalizeSentence(userSentence) === normalizeSentence(item.displayAnswer);
    }
    if (sec.type === 'write_word' || sec.type === 'missing_letter') {
      return String(val || '').trim().toLowerCase() === String(item.answer).trim().toLowerCase();
    }
    return String(val || '').trim().toLowerCase() === String(item.answer).trim().toLowerCase();
  }

  function getReadableCorrectAnswer(sec, item) {
    if (sec.type === 'reorder_words') return item.displayAnswer;
    if (sec.type === 'tick_cross') return item.answer === 'v' ? '✓ (Đúng)' : '✗ (Sai)';
    if (sec.type === 'missing_letter') return `${item.answer.toUpperCase()} (${item.fullWord})`;
    if (sec.type === 'read_tick_pic') return `Tranh ${item.answer.toUpperCase()}`;
    return String(item.answer);
  }

  // MAIN RENDER DISPATCHER
  function renderMain() {
    const root = document.getElementById('app-root');
    if (state.route === 'home') {
      renderHomePage(root);
    } else if (state.route === 'bang-xep-hang') {
      renderLeaderboardPage(root);
    } else if (state.route === 'lich-su') {
      renderHistoryPage(root);
    } else if (state.route === 'luyen-noi') {
      renderSpeakingPage(root);
    } else {
      const exam = getExamBySlug(state.route);
      if (exam) {
        renderExamPage(root, exam);
      } else {
        renderHomePage(root);
      }
    }
  }

  // THỐNG KÊ SỐ LẦN LÀM & LỊCH SỬ TỪNG BÉ
  function computeStudentHistorySummaries() {
    const byStudent = new Map();
    // Duyệt từ cũ -> mới để đánh số Lần #1, Lần #2... chính xác cho từng bé ở từng đề
    const chronological = [...state.scores].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    const attemptNumberById = {};

    chronological.forEach((att) => {
      const key = (att.studentName || '').trim().toLowerCase();
      if (!key) return;
      if (!byStudent.has(key)) {
        byStudent.set(key, {
          key,
          studentName: att.studentName,
          className: att.className || '',
          avatar: att.avatar || '🐶',
          totalCount: 0,
          fullCount: 0,
          perExamCount: {},
          perExamBest: {},
          bestScore10: 0,
          lastAt: 0
        });
      }
      const st = byStudent.get(key);
      st.studentName = att.studentName;
      st.avatar = att.avatar || st.avatar;
      if (att.className) st.className = att.className;
      st.totalCount++;
      if (!att.isRetryWrong) st.fullCount++;
      st.perExamCount[att.examId] = (st.perExamCount[att.examId] || 0) + 1;
      attemptNumberById[att.id] = st.perExamCount[att.examId];
      if (!att.isRetryWrong) {
        if (st.perExamBest[att.examId] === undefined || att.score10 > st.perExamBest[att.examId]) {
          st.perExamBest[att.examId] = att.score10;
        }
        if (att.score10 > st.bestScore10) st.bestScore10 = att.score10;
      }
      if ((att.createdAt || 0) > st.lastAt) st.lastAt = att.createdAt || 0;
    });

    const students = Array.from(byStudent.values()).sort((a, b) => b.lastAt - a.lastAt);
    return { students, attemptNumberById };
  }

  // 1. TRANG CHỦ
  function renderHomePage(root) {
    const exams = window.EXAMS_DATA || [];
    const fullAttempts = state.scores.filter((s) => !s.isRetryWrong);
    const { students } = computeStudentHistorySummaries();
    const uniquePlayers = students.length;

    const myNameKey = state.student ? state.student.name.trim().toLowerCase() : '';
    const myBestByExam = {};
    const myCountByExam = {};
    if (myNameKey) {
      state.scores.forEach((s) => {
        if ((s.studentName || '').trim().toLowerCase() === myNameKey) {
          myCountByExam[s.examId] = (myCountByExam[s.examId] || 0) + 1;
          if (!s.isRetryWrong) {
            if (!myBestByExam[s.examId] || s.score10 > myBestByExam[s.examId].score10) {
              myBestByExam[s.examId] = s;
            }
          }
        }
      });
    }

    root.innerHTML = `
      <section class="hero-banner">
        <div>
          <h1>🌟 Phòng Ôn Thi Tiếng Anh Lớp 2</h1>
          <p>
            Chào <strong>${state.student ? `${escapeHtml(state.student.avatar)} ${escapeHtml(state.student.name)}` : 'các con'}</strong>!
            Chọn 1 trong 3 bộ đề bên dưới để nghe âm thanh, làm bài chấm điểm ngay và lưu lịch sử từng lần nộp bài nhé!
          </p>
        </div>
        <div class="hero-stats">
          <div class="hero-stat-box">
            <div class="num">3</div>
            <div class="lbl">Bộ đề chuẩn</div>
          </div>
          <div class="hero-stat-box">
            <div class="num">${uniquePlayers}</div>
            <div class="lbl">Bé đã làm</div>
          </div>
          <div class="hero-stat-box">
            <div class="num">${state.scores.length}</div>
            <div class="lbl">Tổng lần nộp</div>
          </div>
        </div>
      </section>

      <div class="exam-grid">
        ${exams.map((ex) => {
          const best = myBestByExam[ex.id];
          const doneTimes = myCountByExam[ex.id] || 0;
          const href = `${BASE}/${ex.slug}`;
          return `
            <article class="exam-card">
              <div>
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                  <span class="exam-badge">${escapeHtml(ex.badge)} • 16 câu</span>
                  ${doneTimes > 0 ? `<span class="exam-badge" style="background:#fef3c7;color:#b45309;">📝 Đã nộp ${doneTimes} lần</span>` : ''}
                </div>
                <h2>${escapeHtml(ex.shortTitle)}</h2>
                <p style="font-size:0.88rem;color:#64748b;font-weight:700;margin-top:2px;">${escapeHtml(ex.title)}</p>
                <ul class="exam-parts-list">
                  ${ex.sections.map((s) => `<li>✅ ${escapeHtml(s.partBadge)}</li>`).join('')}
                </ul>
              </div>

              <div style="display:flex;flex-direction:column;gap:10px;">
                ${best ? `
                  <div class="exam-best-pill">
                    ⭐ Cao nhất: <strong>${best.score10}/10 điểm</strong> (${best.correctCount}/${best.totalCount} câu) • Đã làm <strong>${doneTimes} lần</strong>
                  </div>
                ` : `
                  <div style="font-size:0.85rem;color:#64748b;font-weight:700;">📌 Con chưa nộp bài đề này – Thử sức ngay nhé!</div>
                `}
                <a href="${href}" class="btn-primary" data-go-exam="${ex.slug}">
                  ✍️ ${doneTimes > 0 ? `Làm lại ${escapeHtml(ex.shortTitle)} (Lần ${doneTimes + 1})` : `Vào làm ${escapeHtml(ex.shortTitle)}`}
                </a>
              </div>
            </article>
          `;
        }).join('')}
      </div>

      <!-- KHUNG THỐNG KÊ SỐ LẦN LÀM & LỊCH SỬ TỪNG BÉ NGAY TRÊN TRANG CHỦ -->
      <section class="exam-section" style="border-color:#bfdbfe;background:linear-gradient(180deg,#ffffff 0%,#f8fbff 100%);">
        <div class="section-head">
          <div>
            <span class="section-badge">📜 Theo dõi học tập</span>
            <h2 class="section-title">Số Lần Nộp Bài & Lịch Sử Của Mỗi Bé</h2>
            <p class="section-hint">Bấm vào tên từng bé để xem chi tiết điểm số và bài làm đúng/sai của từng lần nộp!</p>
          </div>
          <button type="button" class="btn-secondary" data-quick-nav="lich-su">📜 Mở toàn bộ Lịch sử (${state.scores.length})</button>
        </div>

        ${students.length === 0 ? `
          <div style="text-align:center;padding:18px 10px;color:#64748b;font-weight:700;">
            Chưa có lượt nộp bài nào. Khi các bé bấm <strong>"Nộp bài & Chấm điểm"</strong>, số lần làm và lịch sử chi tiết từng lần của mỗi bé sẽ hiện ngay tại đây!
          </div>
        ` : `
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,265px),1fr));gap:12px;">
            ${students.map((st) => `
              <div class="q-card" style="margin-bottom:0;background:#fff;display:flex;flex-direction:column;justify-content:space-between;gap:10px;">
                <div>
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                    <div style="font-size:1.1rem;font-weight:900;color:#0f172a;">
                      <span style="font-size:1.45rem;margin-right:4px;">${escapeHtml(st.avatar)}</span>
                      ${escapeHtml(st.studentName)}
                      ${st.className ? `<span style="font-size:0.82rem;color:#64748b;">(${escapeHtml(st.className)})</span>` : ''}
                    </div>
                    <span style="background:#dbeafe;color:#1d4ed8;font-weight:900;font-size:0.8rem;padding:3px 10px;border-radius:999px;white-space:nowrap;">
                      📝 ${st.totalCount} lần nộp
                    </span>
                  </div>
                  <div style="margin-top:8px;font-size:0.85rem;color:#334155;font-weight:700;display:flex;flex-direction:column;gap:3px;">
                    ${exams.map((ex) => {
                      const cnt = st.perExamCount[ex.id] || 0;
                      const bst = st.perExamBest[ex.id];
                      return `<div>• ${escapeHtml(ex.shortTitle)}: <strong>${cnt} lần</strong> ${bst !== undefined ? `<span style="color:#15803d;">(Cao nhất: ${bst}/10đ)</span>` : ''}</div>`;
                    }).join('')}
                  </div>
                </div>
                <button type="button" class="btn-secondary" style="padding:8px 12px;font-size:0.86rem;width:100%;" data-open-student-hist="${escapeHtml(st.key)}">
                  🔍 Xem ${st.totalCount} lần làm bài của ${escapeHtml(st.studentName)}
                </button>
              </div>
            `).join('')}
          </div>
        `}
      </section>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:16px;">
        <div class="exam-card" style="background:linear-gradient(135deg,#fffbeb,#ffffff);border-color:#fde68a;">
          <div>
            <span class="exam-badge" style="background:#fef3c7;color:#b45309;">🏆 Thi đua cùng các bạn</span>
            <h2>Bảng Vàng Xếp Hạng</h2>
            <p style="font-size:0.92rem;color:#475569;font-weight:700;margin-top:6px;">
              Xem ai đạt điểm 10 nhanh nhất ở từng đề và tổng hợp cả 3 bộ đề!
            </p>
          </div>
          <button type="button" class="btn-secondary" data-quick-nav="bang-xep-hang">🏆 Xem Bảng Xếp Hạng</button>
        </div>

        <div class="exam-card" style="background:linear-gradient(135deg,#f5f3ff,#ffffff);border-color:#ddd6fe;">
          <div>
            <span class="exam-badge" style="background:#ede9fe;color:#6d28d9;">🗣️ Phản xạ vấn đáp</span>
            <h2>Ôn Thi Nói (Speaking)</h2>
            <p style="font-size:0.92rem;color:#475569;font-weight:700;margin-top:6px;">
              5 câu hỏi giao tiếp cơ bản + 4 thẻ tranh luyện nói có giọng đọc mẫu tiếng Anh chuẩn.
            </p>
          </div>
          <button type="button" class="btn-secondary" data-quick-nav="luyen-noi">🗣️ Vào Luyện Nói</button>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-go-exam]').forEach((a) => {
      a.addEventListener('click', (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        navigate(a.getAttribute('data-go-exam'));
      });
    });

    root.querySelectorAll('[data-quick-nav]').forEach((btn) => {
      btn.addEventListener('click', () => navigate(btn.getAttribute('data-quick-nav')));
    });

    root.querySelectorAll('[data-open-student-hist]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.historyStudentFilter = btn.getAttribute('data-open-student-hist') || 'all';
        navigate('lich-su');
      });
    });
  }

  // 2. TRANG LÀM ĐỀ THI
  function renderExamPage(root, exam) {
    const sess = state.examSession;
    if (!sess) return;
    const scoredItems = getAllScoredItems(exam, sess.onlyItemIds);
    const answeredCount = scoredItems.filter(({ section, item }) => isItemAnswered(section, item, sess.answers)).length;

    root.innerHTML = `
      <div class="exam-page-header">
        <div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
            <span class="exam-badge">${escapeHtml(exam.badge)}</span>
            ${sess.onlyItemIds ? `<span class="exam-badge" style="background:#fee2e2;color:#b91c1c;">🔁 Chế độ làm lại ${scoredItems.length} câu vừa sai</span>` : ''}
          </div>
          <h1>${escapeHtml(exam.title)}</h1>
          <p style="color:#475569;font-weight:700;font-size:0.92rem;">${escapeHtml(exam.subtitle)}</p>
        </div>
        <div class="progress-pill" id="exam-progress-pill">
          Đã làm: ${answeredCount} / ${scoredItems.length} câu
        </div>
      </div>

      ${sess.submitted && sess.result ? renderResultBannerHTML(exam, sess) : ''}

      ${exam.sections.map((sec) => renderSectionHTML(exam, sec, sess)).join('')}

      ${!sess.submitted ? `
        <div class="submit-bar">
          <p style="font-weight:800;color:#334155;margin-bottom:12px;font-size:1rem;">
            Con nhớ kiểm tra kỹ tất cả các câu trước khi bấm Nộp bài nhé!
          </p>
          <button type="button" class="btn-primary" id="btn-submit-exam" style="font-size:1.18rem;padding:15px 36px;">
            🎯 NỘP BÀI & CHẤM ĐIỂM NGAY
          </button>
        </div>
      ` : ''}
    `;

    bindExamInteractions(root, exam, sess);
    syncSectionAudioButtons();
  }

  function renderResultBannerHTML(exam, sess) {
    const r = sess.result;
    let titleMsg = '💪 Cố gắng thêm chút nữa nhé!';
    if (r.score10 === 10) titleMsg = '🏆 TUYỆT ĐỐI 10 ĐIỂM! CON GIỎI QUÁ!';
    else if (r.score10 >= 8) titleMsg = '🌟 XUẤT SẮC LẮM! CON LÀM RẤT TỐT!';
    else if (r.score10 >= 6.5) titleMsg = '👍 KHÁ LẮM! ÔN LẠI CÂU SAI ĐỂ ĐẠT 10 NHÉ!';

    const myKey = state.student ? state.student.name.trim().toLowerCase() : '';
    const myExamCount = myKey
      ? state.scores.filter((s) => (s.studentName || '').trim().toLowerCase() === myKey && s.examId === exam.id).length
      : 1;
    const myTotalCount = myKey
      ? state.scores.filter((s) => (s.studentName || '').trim().toLowerCase() === myKey).length
      : 1;

    return `
      <div class="result-banner" id="exam-result-banner">
        <div style="margin-bottom:10px;">
          <span class="exam-badge" style="background:#fef3c7;color:#b45309;">
            📝 Đã lưu Lần nộp thứ ${myExamCount} của con ở ${escapeHtml(exam.shortTitle)} (Tổng cộng: ${myTotalCount} lần nộp)
          </span>
        </div>
        <div class="result-score-circle">
          <div class="big-score">${r.score10}</div>
          <div class="out-of">/ 10 điểm</div>
        </div>
        <h2 style="font-size:1.45rem;font-weight:900;color:#065f46;margin-bottom:6px;">${titleMsg}</h2>
        <p style="font-size:1.05rem;font-weight:800;color:#1e293b;">
          ${state.student ? `${escapeHtml(state.student.avatar)} <strong>${escapeHtml(state.student.name)}</strong>` : 'Con'}
          làm đúng <strong>${r.correctCount}/${r.totalCount} câu</strong> • Thời gian: <strong>${formatDuration(r.durationSec)}</strong>
        </p>
        <p style="font-size:0.9rem;color:#047857;font-weight:700;margin-top:4px;">
          💡 Con kéo xuống bên dưới để xem chi tiết từng câu và bấm <strong>🔊 Nghe đọc</strong> để luyện phát âm nhé!
        </p>
        <div class="result-actions">
          ${r.wrongItemIds.length > 0 ? `
            <button type="button" class="btn-primary" id="btn-retry-wrong" style="background:linear-gradient(135deg,#dc2626,#ea580c);">
              🔁 Làm lại riêng ${r.wrongItemIds.length} câu vừa sai
            </button>
          ` : ''}
          <button type="button" class="btn-primary" id="btn-redo-full">
            🔄 Làm lại cả đề từ đầu
          </button>
          <button type="button" class="btn-secondary" id="btn-go-my-history">
            📜 Lịch Sử Của Con (${myTotalCount} lần)
          </button>
          <button type="button" class="btn-secondary" id="btn-go-leaderboard">
            🏆 Bảng Xếp Hạng
          </button>
        </div>
      </div>
    `;
  }

  function renderSectionHTML(exam, sec, sess) {
    // Trong chế độ làm lại câu sai, ẩn các section không có câu sai nào
    const visibleItems = sec.items.filter((it) => {
      if (!sess.onlyItemIds) return true;
      return sess.onlyItemIds.has(it.id);
    });
    if (visibleItems.length === 0) return '';

    const hasAudio = Boolean(sec.audioId);
    const isGridSection = ['listen_number', 'tick_cross', 'letter_circle', 'read_circle_word', 'missing_letter'].includes(sec.type);

    return `
      <section class="exam-section" id="sec-${sec.id}">
        <div class="section-head">
          <div>
            <span class="section-badge">${escapeHtml(sec.partBadge)}</span>
            <h2 class="section-title">${escapeHtml(sec.title)}</h2>
            <p class="section-hint">💡 ${escapeHtml(sec.viHint)}</p>
          </div>
          ${hasAudio ? `
            <button type="button" class="btn-section-audio" data-section-audio-btn="${sec.audioId}">
              ▶ Bấm nghe phần này
            </button>
          ` : ''}
        </div>

        ${sec.type === 'missing_letter' && sec.letterBank ? `
          <div class="letter-bank-banner">
            <span style="font-weight:900;color:#92400e;">Kho chữ cái gợi ý:</span>
            ${sec.letterBank.map((b) => `
              <span class="bank-letter-chip ${b.usedInExample ? 'used-ex' : ''}" title="${b.usedInExample ? 'Đã dùng ở câu mẫu 0' : ''}">
                ${escapeHtml(b.letter)}
              </span>
            `).join('')}
          </div>
        ` : ''}

        <div class="${isGridSection ? 'five-cards-grid' : ''}">
          ${visibleItems.map((item) => renderQuestionItemHTML(sec, item, sess)).join('')}
        </div>
      </section>
    `;
  }

  function renderQuestionItemHTML(sec, item, sess) {
    const isEx = Boolean(item.isExample);
    const answers = sess.answers;
    const answered = isEx ? true : isItemAnswered(sec, item, answers);
    const isSubmitted = sess.submitted;
    const isCorrect = isEx ? true : (isSubmitted ? checkItemCorrect(sec, item, answers) : false);

    let cardClasses = 'q-card';
    if (isEx) cardClasses += ' is-example';
    else if (isSubmitted) cardClasses += isCorrect ? ' is-correct' : ' is-wrong';
    else if (answered) cardClasses += ' is-answered';

    const ribbonHTML = isEx ? `<div class="example-ribbon">📌 Câu làm mẫu (Không tính điểm)</div>` : '';
    const feedbackHTML = (!isEx && isSubmitted) ? `
      <div class="feedback-chip ${isCorrect ? 'ok' : 'err'}">
        <span>${isCorrect ? '✅ Chính xác!' : `❌ Đáp án đúng: <strong>${escapeHtml(getReadableCorrectAnswer(sec, item))}</strong>`}</span>
        ${item.speakText ? `<button type="button" class="btn-speak" onclick="window.appSpeak(${JSON.stringify(item.speakText).replace(/"/g, '&quot;')})">🔊 Nghe đọc</button>` : ''}
      </div>
    ` : (isEx && item.speakText && isSubmitted ? `
      <div style="margin-top:8px;">
        <button type="button" class="btn-speak" onclick="window.appSpeak(${JSON.stringify(item.speakText).replace(/"/g, '&quot;')})">🔊 Nghe đọc mẫu</button>
      </div>
    ` : '');

    // Render nội dung theo từng dạng bài
    let bodyHTML = '';

    if (sec.type === 'candy_choice') {
      const picked = isEx ? item.answer : (answers[item.id] || '');
      bodyHTML = `
        <div class="candy-row">
          <span class="q-num-circle">${escapeHtml(item.numLabel)}</span>
          <div class="candy-options">
            ${item.options.map((opt) => {
              const sel = picked === opt.value;
              return `
                <button type="button" class="candy-btn ${sel ? 'selected' : ''}"
                  ${isEx || isSubmitted ? 'disabled' : `data-pick-simple="${item.id}" data-pick-val="${opt.value}"`}>
                  <div class="candy-svg-wrap">
                    <div class="candy-wing"></div>
                    <div class="candy-body" style="background:${opt.color};">${escapeHtml(opt.label)}</div>
                    <div class="candy-wing right"></div>
                  </div>
                  <div class="tick-box">${sel ? '✓' : ''}</div>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      `;
    } else if (sec.type === 'tick_cross') {
      const picked = isEx ? item.answer : (answers[item.id] || '');
      bodyHTML = `
        <span class="q-num-circle">${escapeHtml(item.numLabel)}</span>
        <img src="./${item.image}" alt="picture" class="q-illustration" />
        <div class="tick-cross-btns">
          <button type="button" class="tc-btn tick ${picked === 'v' ? 'selected' : ''}"
            ${isEx || isSubmitted ? 'disabled' : `data-pick-simple="${item.id}" data-pick-val="v"`}>
            ✓ Đúng
          </button>
          <button type="button" class="tc-btn cross ${picked === 'x' ? 'selected' : ''}"
            ${isEx || isSubmitted ? 'disabled' : `data-pick-simple="${item.id}" data-pick-val="x"`}>
            ✗ Sai
          </button>
        </div>
      `;
    } else if (sec.type === 'listen_number') {
      const picked = isEx ? item.answer : (answers[item.id] || '');
      bodyHTML = `
        <span class="q-num-circle">${escapeHtml(item.label)}</span>
        <img src="./${item.image}" alt="${escapeHtml(item.label)}" class="q-illustration" />
        <div class="num-display-box">${picked ? escapeHtml(picked) : '?'}</div>
        ${!isEx && !isSubmitted ? `
          <div class="num-picker-row">
            ${sec.numberChoices.map((n) => `
              <button type="button" class="num-pill-btn ${picked === n ? 'selected' : ''}"
                data-pick-number="${item.id}" data-sec-id="${sec.id}" data-num-val="${n}">
                ${n}
              </button>
            `).join('')}
          </div>
        ` : ''}
      `;
    } else if (sec.type === 'letter_circle') {
      const picked = isEx ? item.answer : (answers[item.id] || '');
      bodyHTML = `
        <span class="q-num-circle">${escapeHtml(item.numLabel)}</span>
        <img src="./${item.image}" alt="picture" class="q-illustration" />
        <div class="circle-options-row">
          ${item.options.map((ltr) => `
            <button type="button" class="circle-letter-btn ${picked === ltr ? 'selected' : ''}"
              ${isEx || isSubmitted ? 'disabled' : `data-pick-simple="${item.id}" data-pick-val="${ltr}"`}>
              ${escapeHtml(ltr)}
            </button>
          `).join('')}
        </div>
      `;
    } else if (sec.type === 'read_circle_word') {
      const picked = isEx ? item.answer : (answers[item.id] || '');
      bodyHTML = `
        <span class="q-num-circle">${escapeHtml(item.numLabel)}</span>
        <img src="./${item.image}" alt="picture" class="q-illustration" />
        <div class="circle-word-col">
          ${item.options.map((w) => `
            <button type="button" class="circle-word-btn ${picked === w ? 'selected' : ''}"
              ${isEx || isSubmitted ? 'disabled' : `data-pick-simple="${item.id}" data-pick-val="${w}"`}>
              ${escapeHtml(w)}
            </button>
          `).join('')}
        </div>
      `;
    } else if (sec.type === 'read_tick_pic') {
      const picked = isEx ? item.answer : (answers[item.id] || '');
      bodyHTML = `
        <div class="read-prompt-line">
          <span class="q-num-circle">${escapeHtml(item.numLabel)}</span>
          <span class="read-prompt-text">${escapeHtml(item.prompt)}</span>
        </div>
        <div class="three-pics-grid">
          ${item.options.map((opt) => {
            const sel = picked === opt.value;
            return `
              <button type="button" class="pic-choice-btn ${sel ? 'selected' : ''}"
                ${isEx || isSubmitted ? 'disabled' : `data-pick-simple="${item.id}" data-pick-val="${opt.value}"`}>
                <div class="pic-choice-top">
                  <span>${escapeHtml(opt.value)}.</span>
                  <span class="tick-box">${sel ? '✓' : ''}</span>
                </div>
                <img src="./${opt.image}" alt="${escapeHtml(opt.alt)}" class="q-illustration" style="margin:4px 0 0;" />
              </button>
            `;
          }).join('')}
        </div>
      `;
    } else if (sec.type === 'reorder_words') {
      if (isEx) {
        bodyHTML = `
          <div class="reorder-layout">
            <img src="./${item.image}" alt="example" class="q-illustration" />
            <div class="reorder-body">
              <div class="word-bank-row">
                ${item.tokens.map((t) => `<span class="word-tile" style="cursor:default;">${escapeHtml(t)}</span>`).join('')}
              </div>
              <div class="sentence-drop-box" style="border-color:#16a34a;background:#dcfce7;font-weight:900;font-size:1.15rem;color:#166534;">
                ➔ ${escapeHtml(item.displayAnswer)}
              </div>
            </div>
          </div>
        `;
      } else {
        const pickedIndices = Array.isArray(answers[item.id]) ? answers[item.id].map((_, i) => i) : [];
        // Lưu theo mảng index của token để không bị trùng từ
        const rawArr = Array.isArray(sess.tokenOrderMap?.[item.id]) ? sess.tokenOrderMap[item.id] : [];
        bodyHTML = `
          <div class="reorder-layout">
            <div style="display:flex;flex-direction:column;align-items:center;gap:6px;">
              <span class="q-num-circle">${escapeHtml(item.numLabel)}</span>
              <img src="./${item.image}" alt="picture" class="q-illustration" style="margin:0;" />
            </div>
            <div class="reorder-body">
              ${item.extraNote ? `<div style="font-size:0.84rem;font-weight:800;color:#b45309;margin-bottom:8px;">💡 ${escapeHtml(item.extraNote)}</div>` : ''}
              <div class="word-bank-row">
                ${item.tokens.map((tok, idx) => {
                  const isUsed = rawArr.includes(idx);
                  return `
                    <button type="button" class="word-tile ${isUsed ? 'used' : ''}"
                      ${isSubmitted ? 'disabled' : `data-add-word="${item.id}" data-tok-idx="${idx}"`}>
                      ${escapeHtml(tok)}
                    </button>
                  `;
                }).join('')}
              </div>

              <div class="sentence-drop-box">
                ${rawArr.length === 0
                  ? `<span style="color:#94a3b8;font-weight:700;font-size:0.95rem;">👆 Con chạm lần lượt vào các từ ở trên để xếp câu vào đây...</span>`
                  : rawArr.map((tokIdx, pos) => `
                      <button type="button" class="word-tile placed"
                        ${isSubmitted ? 'disabled' : `data-remove-word="${item.id}" data-pos="${pos}"`}
                        title="Bấm để bỏ từ này ra">
                        ${escapeHtml(item.tokens[tokIdx])}
                      </button>
                    `).join('')}
              </div>

              ${!isSubmitted && rawArr.length > 0 ? `
                <div style="margin-top:8px;">
                  <button type="button" class="btn-speak" data-clear-reorder="${item.id}">↺ Xếp lại câu này</button>
                </div>
              ` : ''}
            </div>
          </div>
        `;
      }
    } else if (sec.type === 'missing_letter') {
      const picked = isEx ? item.answer : (answers[item.id] || '');
      bodyHTML = `
        <span class="q-num-circle">${escapeHtml(item.numLabel)}</span>
        <img src="./${item.image}" alt="picture" class="q-illustration" />
        <div class="missing-word-preview">
          ${escapeHtml(item.prefix)}<span class="missing-slot">${picked ? escapeHtml(picked) : '_'}</span>${escapeHtml(item.suffix)}
        </div>
        ${!isEx && !isSubmitted ? `
          <div class="num-picker-row">
            ${sec.choices.map((ch) => {
              const displayLetter = item.prefix === '' ? ch.toUpperCase() : ch.toLowerCase();
              const isSel = picked.toLowerCase() === ch.toLowerCase();
              return `
                <button type="button" class="num-pill-btn ${isSel ? 'selected' : ''}"
                  data-pick-simple="${item.id}" data-pick-val="${displayLetter}">
                  ${escapeHtml(ch)}
                </button>
              `;
            }).join('')}
          </div>
        ` : ''}
      `;
    } else if (sec.type === 'write_word') {
      if (isEx) {
        bodyHTML = `
          <div class="write-card-layout">
            <img src="./${item.image}" alt="example" class="q-illustration" style="margin:0;" />
            <div class="write-lines">
              <div>${escapeHtml(item.lineA)}<strong style="color:#dc2626;text-decoration:underline;">${escapeHtml(item.answer)}</strong>${escapeHtml(item.blankAfterLineA || '')}</div>
              ${item.lineB ? `<div style="margin-top:4px;">${escapeHtml(item.lineB)}</div>` : ''}
            </div>
          </div>
        `;
      } else {
        const val = answers[item.id] || '';
        const showScrambleHint = Boolean(sess.hintModes[item.id]);
        const scrambledLetters = getScrambledLetters(item.answer, item.id);
        const inputControl = `
          <input type="text" class="en-word-input" data-write-input="${item.id}"
            value="${escapeHtml(val)}" placeholder=".........."
            autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"
            ${isSubmitted ? 'disabled' : ''} />
        `;

        bodyHTML = `
          <div class="write-card-layout">
            <div style="display:flex;flex-direction:column;align-items:center;gap:6px;">
              <span class="q-num-circle">${escapeHtml(item.numLabel)}</span>
              <img src="./${item.image}" alt="picture" class="q-illustration" style="margin:0;" />
            </div>
            <div class="write-lines">
              ${item.targetOnLine === 'A' ? `
                <div>${escapeHtml(item.lineA)}${inputControl}${escapeHtml(item.blankAfterLineA || '')}</div>
                ${item.lineB ? `<div style="margin-top:6px;">${escapeHtml(item.lineB)}</div>` : ''}
              ` : `
                <div>${escapeHtml(item.lineA)}</div>
                <div style="margin-top:6px;">${escapeHtml(item.lineB)}${inputControl}${escapeHtml(item.blankAfterLineB || '')}</div>
              `}

              ${!isSubmitted ? `
                <div style="margin-top:10px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="btn-speak" data-toggle-hint="${item.id}">
                    ${showScrambleHint ? '🙈 Ẩn gợi ý chữ cái' : `💡 Gợi ý chữ cái (${item.answer.length} chữ)`}
                  </button>
                  ${val ? `<button type="button" class="btn-speak" data-clear-write="${item.id}">⌫ Xóa viết lại</button>` : ''}
                </div>
                ${showScrambleHint ? `
                  <div class="mini-kb-wrap">
                    ${scrambledLetters.map((ch) => `
                      <button type="button" class="kb-key hint-key" data-append-char="${item.id}" data-char="${ch}">${ch}</button>
                    `).join('')}
                    <button type="button" class="kb-key" data-backspace-char="${item.id}">⌫</button>
                  </div>
                ` : ''}
              ` : ''}
            </div>
          </div>
        `;
      }
    }

    return `
      <div class="${cardClasses}" id="qcard-${item.id}">
        ${ribbonHTML}
        ${bodyHTML}
        ${feedbackHTML}
      </div>
    `;
  }

  function getScrambledLetters(word, seedStr) {
    const arr = word.toLowerCase().split('');
    let seed = 0;
    for (let i = 0; i < seedStr.length; i++) seed += seedStr.charCodeAt(i);
    for (let i = arr.length - 1; i > 0; i--) {
      seed = (seed * 9301 + 49297) % 233280;
      const j = seed % (i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    if (arr.join('') === word.toLowerCase() && arr.length > 1) {
      [arr[0], arr[arr.length - 1]] = [arr[arr.length - 1], arr[0]];
    }
    return arr;
  }

  function bindExamInteractions(root, exam, sess) {
    // 1. Nút nghe tại từng phần
    root.querySelectorAll('[data-section-audio-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const aid = btn.getAttribute('data-section-audio-btn');
        const track = (exam.audios || []).find((a) => a.id === aid);
        if (!track) return;
        if (state.activeAudioId === aid && state.audioPlaying) {
          state.audioEl.pause();
        } else {
          loadAudioTrack(track, true);
        }
      });
    });

    // 2. Chọn đáp án đơn giản (candy, tick/cross, circle letter/word, read_tick_pic, missing_letter)
    root.querySelectorAll('[data-pick-simple]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const itemId = btn.getAttribute('data-pick-simple');
        const val = btn.getAttribute('data-pick-val');
        sess.answers[itemId] = val;
        playSfx('select');
        rerenderPreservingScroll(root, exam);
      });
    });

    // 3. Chọn số thứ tự tranh (Listen and number) — tự gỡ số trùng ở tranh khác trong cùng bài
    root.querySelectorAll('[data-pick-number]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const itemId = btn.getAttribute('data-pick-number');
        const secId = btn.getAttribute('data-sec-id');
        const numVal = btn.getAttribute('data-num-val');
        const sec = exam.sections.find((s) => s.id === secId);
        if (sec) {
          sec.items.forEach((it) => {
            if (!it.isExample && it.id !== itemId && sess.answers[it.id] === numVal) {
              delete sess.answers[it.id];
            }
          });
        }
        const clearing = sess.answers[itemId] === numVal;
        sess.answers[itemId] = clearing ? '' : numVal;
        playSfx(clearing ? 'tile_remove' : 'select');
        rerenderPreservingScroll(root, exam);
      });
    });

    // 4. Sắp xếp từ thành câu (Reorder words)
    if (!sess.tokenOrderMap) sess.tokenOrderMap = {};
    root.querySelectorAll('[data-add-word]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const itemId = btn.getAttribute('data-add-word');
        const tokIdx = Number(btn.getAttribute('data-tok-idx'));
        const item = findItemInExam(exam, itemId);
        if (!item) return;
        const arr = Array.isArray(sess.tokenOrderMap[itemId]) ? [...sess.tokenOrderMap[itemId]] : [];
        if (!arr.includes(tokIdx)) {
          arr.push(tokIdx);
          sess.tokenOrderMap[itemId] = arr;
          sess.answers[itemId] = arr.map((i) => item.tokens[i]);
          playSfx('tile_add', arr.length - 1);
          rerenderPreservingScroll(root, exam);
        }
      });
    });

    root.querySelectorAll('[data-remove-word]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const itemId = btn.getAttribute('data-remove-word');
        const pos = Number(btn.getAttribute('data-pos'));
        const item = findItemInExam(exam, itemId);
        if (!item) return;
        const arr = Array.isArray(sess.tokenOrderMap[itemId]) ? [...sess.tokenOrderMap[itemId]] : [];
        arr.splice(pos, 1);
        sess.tokenOrderMap[itemId] = arr;
        sess.answers[itemId] = arr.map((i) => item.tokens[i]);
        playSfx('tile_remove');
        rerenderPreservingScroll(root, exam);
      });
    });

    root.querySelectorAll('[data-clear-reorder]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const itemId = btn.getAttribute('data-clear-reorder');
        sess.tokenOrderMap[itemId] = [];
        sess.answers[itemId] = [];
        playSfx('tile_remove');
        rerenderPreservingScroll(root, exam);
      });
    });

    // 5. Viết từ tiếng Anh (chống lỗi gõ dấu Telex/Unikey tự động)
    root.querySelectorAll('[data-write-input]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const itemId = inp.getAttribute('data-write-input');
        const clean = sanitizeEnglishInput(inp.value);
        if (inp.value !== clean) {
          inp.value = clean;
        }
        sess.answers[itemId] = clean;
        playSfx('key_type');
        updateProgressPillOnly(exam, sess);
        const card = document.getElementById(`qcard-${itemId}`);
        if (card) card.classList.toggle('is-answered', clean.length > 0);
      });
    });

    root.querySelectorAll('[data-toggle-hint]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const itemId = btn.getAttribute('data-toggle-hint');
        sess.hintModes[itemId] = !sess.hintModes[itemId];
        playSfx('tap');
        rerenderPreservingScroll(root, exam);
      });
    });

    root.querySelectorAll('[data-clear-write]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const itemId = btn.getAttribute('data-clear-write');
        sess.answers[itemId] = '';
        playSfx('tile_remove');
        rerenderPreservingScroll(root, exam);
      });
    });

    root.querySelectorAll('[data-append-char]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const itemId = btn.getAttribute('data-append-char');
        const ch = btn.getAttribute('data-char');
        const nextVal = (sess.answers[itemId] || '') + ch;
        sess.answers[itemId] = nextVal;
        playSfx('tile_add', (nextVal.length - 1) % 6);
        rerenderPreservingScroll(root, exam);
      });
    });

    root.querySelectorAll('[data-backspace-char]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const itemId = btn.getAttribute('data-backspace-char');
        const cur = sess.answers[itemId] || '';
        sess.answers[itemId] = cur.slice(0, -1);
        playSfx('tile_remove');
        rerenderPreservingScroll(root, exam);
      });
    });

    // 6. Nút Nộp bài & các nút sau nộp bài
    document.getElementById('btn-submit-exam')?.addEventListener('click', () => {
      handleExamSubmitAttempt(root, exam, sess);
    });

    document.getElementById('btn-retry-wrong')?.addEventListener('click', () => {
      if (sess.result && sess.result.wrongItemIds.length > 0) {
        initExamSession(exam, sess.result.wrongItemIds);
        renderStickyAudioDock();
        renderExamPage(root, exam);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });

    document.getElementById('btn-redo-full')?.addEventListener('click', () => {
      initExamSession(exam, null);
      renderStickyAudioDock();
      renderExamPage(root, exam);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    document.getElementById('btn-go-leaderboard')?.addEventListener('click', () => {
      state.leaderboardFilter = exam.id;
      navigate('bang-xep-hang');
    });

    document.getElementById('btn-go-my-history')?.addEventListener('click', () => {
      state.historyStudentFilter = state.student ? state.student.name.trim().toLowerCase() : 'all';
      navigate('lich-su');
    });
  }

  function findItemInExam(exam, itemId) {
    for (const sec of exam.sections) {
      for (const it of sec.items) {
        if (it.id === itemId) return it;
      }
    }
    return null;
  }

  function updateProgressPillOnly(exam, sess) {
    const pill = document.getElementById('exam-progress-pill');
    if (!pill) return;
    const scored = getAllScoredItems(exam, sess.onlyItemIds);
    const done = scored.filter(({ section, item }) => isItemAnswered(section, item, sess.answers)).length;
    pill.textContent = `Đã làm: ${done} / ${scored.length} câu`;
  }

  function rerenderPreservingScroll(root, exam) {
    const y = window.scrollY;
    renderExamPage(root, exam);
    window.scrollTo({ top: y, behavior: 'instant' });
  }

  function handleExamSubmitAttempt(root, exam, sess) {
    if (!state.student) {
      openProfileModal(exam.slug);
      return;
    }

    const scored = getAllScoredItems(exam, sess.onlyItemIds);
    const unanswered = scored.filter(({ section, item }) => !isItemAnswered(section, item, sess.answers));

    if (unanswered.length > 0) {
      playSfx('warn');
      openUnansweredConfirmModal(unanswered, () => finalizeExamSubmission(root, exam, sess));
      return;
    }

    finalizeExamSubmission(root, exam, sess);
  }

  function openUnansweredConfirmModal(unansweredList, onConfirmSubmit) {
    const mount = document.getElementById('modal-mount');
    const firstId = unansweredList[0].item.id;
    mount.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card" style="text-align:center;">
          <div style="font-size:2.8rem;margin-bottom:6px;">🤔</div>
          <h3 style="font-size:1.35rem;font-weight:900;color:#1e3a8a;margin-bottom:8px;">
            Con còn ${unansweredList.length} câu chưa làm xong!
          </h3>
          <p style="color:#475569;font-weight:700;margin-bottom:18px;">
            Con có muốn quay lại làm nốt để đạt điểm cao nhất không?
          </p>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
            <button type="button" class="btn-primary" id="btn-jump-unanswered">
              🔍 Quay lại câu chưa làm
            </button>
            <button type="button" class="btn-secondary" id="btn-force-submit">
              Vẫn nộp bài luôn
            </button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('btn-jump-unanswered')?.addEventListener('click', () => {
      mount.innerHTML = '';
      const el = document.getElementById(`qcard-${firstId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.style.boxShadow = '0 0 0 4px #f59e0b';
        setTimeout(() => { el.style.boxShadow = ''; }, 2000);
      }
    });

    document.getElementById('btn-force-submit')?.addEventListener('click', () => {
      mount.innerHTML = '';
      onConfirmSubmit();
    });
  }

  function finalizeExamSubmission(root, exam, sess) {
    stopAudio();
    clearExamTimer();

    const scored = getAllScoredItems(exam, sess.onlyItemIds);
    let correctCount = 0;
    const wrongItemIds = [];

    scored.forEach(({ section, item }) => {
      if (checkItemCorrect(section, item, sess.answers)) {
        correctCount++;
      } else {
        wrongItemIds.push(item.id);
      }
    });

    const totalCount = scored.length;
    const score10 = Math.round(((correctCount / totalCount) * 10) * 10) / 10;
    const durationSec = Math.max(1, Math.floor((Date.now() - sess.startedAt) / 1000));

    sess.submitted = true;
    sess.elapsedSec = durationSec;
    sess.result = {
      score10,
      correctCount,
      totalCount,
      durationSec,
      wrongItemIds
    };

    const record = {
      id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      studentName: state.student ? state.student.name : 'Bé Chăm Ngoan',
      className: state.student ? (state.student.className || '') : '',
      avatar: state.student ? (state.student.avatar || '🐶') : '🐶',
      examId: exam.id,
      examTitle: exam.shortTitle,
      score10,
      correctCount,
      totalCount,
      durationSec,
      isRetryWrong: Boolean(sess.onlyItemIds),
      answers: JSON.parse(JSON.stringify(sess.answers)),
      tokenOrderMap: JSON.parse(JSON.stringify(sess.tokenOrderMap || {})),
      createdAt: Date.now()
    };

    submitScoreRecord(record);
    renderStickyAudioDock();
    renderExamPage(root, exam);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (score10 >= 8) {
      playSfx('fanfare_high');
      launchConfetti();
    } else {
      playSfx('fanfare_ok');
    }
  }

  // 3. TRANG BẢNG VÀNG XẾP HẠNG
  function renderLeaderboardPage(root) {
    const exams = window.EXAMS_DATA || [];
    const fullAttempts = state.scores.filter((s) => !s.isRetryWrong);

    // Xếp hạng theo từng học sinh (lấy điểm cao nhất, nếu bằng điểm lấy thời gian nhanh nhất)
    const rankings = computeLeaderboard(fullAttempts, state.leaderboardFilter);
    const top3 = rankings.slice(0, 3);

    root.innerHTML = `
      <div class="exam-page-header">
        <div>
          <h1>🏆 Bảng Vàng Xếp Hạng Thi Đua</h1>
          <p style="color:#475569;font-weight:700;font-size:0.93rem;">
            Xếp hạng theo Điểm cao nhất → Thời gian hoàn thành nhanh nhất!
          </p>
        </div>
        <button type="button" class="btn-secondary" id="btn-refresh-lb">
          🔄 Cập nhật điểm mới nhất
        </button>
      </div>

      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:18px;">
        <button type="button" class="nav-tab ${state.leaderboardFilter === 'all' ? 'active' : ''}" data-lb-filter="all">
          🌟 Tổng hợp cả 3 đề
        </button>
        ${exams.map((ex) => `
          <button type="button" class="nav-tab ${state.leaderboardFilter === ex.id ? 'active' : ''}" data-lb-filter="${ex.id}">
            ${escapeHtml(ex.badge)}
          </button>
        `).join('')}
      </div>

      ${rankings.length === 0 ? `
        <div class="table-card" style="text-align:center;padding:42px 20px;">
          <div style="font-size:3rem;margin-bottom:8px;">🏅</div>
          <h3 style="font-size:1.25rem;font-weight:900;color:#1e3a8a;">Chưa có bạn nào nộp bài ở mục này!</h3>
          <p style="color:#64748b;font-weight:700;margin:8px 0 18px;">Con hãy là người đầu tiên chinh phục ngôi đầu bảng nhé!</p>
          <button type="button" class="btn-primary" id="btn-lb-start-now">✍️ Vào làm đề ngay</button>
        </div>
      ` : `
        <div class="podium-grid">
          ${top3.map((row, idx) => {
            const medals = ['🥇 HẠNG NHẤT', '🥈 HẠNG NHÌ', '🥉 HẠNG BA'];
            return `
              <div class="podium-card rank-${idx + 1}">
                <div style="font-weight:900;font-size:0.88rem;color:#b45309;margin-bottom:6px;">${medals[idx]}</div>
                <div style="font-size:2.6rem;line-height:1.1;">${escapeHtml(row.avatar)}</div>
                <div style="font-size:1.22rem;font-weight:900;margin-top:6px;color:#0f172a;">
                  ${escapeHtml(row.studentName)}
                  ${row.className ? `<span style="font-size:0.85rem;color:#64748b;">(${escapeHtml(row.className)})</span>` : ''}
                </div>
                <div style="font-size:1.75rem;font-weight:900;color:#16a34a;margin-top:6px;">
                  ${row.displayScore} <span style="font-size:0.9rem;color:#475569;">điểm</span>
                </div>
                <div style="font-size:0.86rem;color:#475569;font-weight:800;margin-top:4px;">
                  ⏱ ${formatDuration(row.totalDuration)} • ${row.examsDoneLabel}
                </div>
                <div style="margin-top:8px;display:flex;justify-content:center;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="btn-speak" data-lb-open-hist="${escapeHtml(row.studentName.trim().toLowerCase())}">
                    📜 Xem ${row.attemptCount} lần nộp bài
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <div class="table-card">
          <table class="clean-table">
            <thead>
              <tr>
                <th>Hạng</th>
                <th>Học sinh</th>
                <th>Điểm cao nhất</th>
                <th>Thời gian</th>
                <th>Số lần nộp & Lịch sử</th>
              </tr>
            </thead>
            <tbody>
              ${rankings.map((row, idx) => `
                <tr>
                  <td data-label="Hạng" style="font-weight:900;font-size:1.05rem;">
                    ${idx === 0 ? '🥇 1' : idx === 1 ? '🥈 2' : idx === 2 ? '🥉 3' : `#${idx + 1}`}
                  </td>
                  <td data-label="Học sinh">
                    <span style="font-size:1.3rem;margin-right:6px;">${escapeHtml(row.avatar)}</span>
                    <strong>${escapeHtml(row.studentName)}</strong>
                    ${row.className ? `<span style="color:#64748b;font-size:0.85rem;">(${escapeHtml(row.className)})</span>` : ''}
                  </td>
                  <td data-label="Điểm cao nhất" style="color:#15803d;font-weight:900;font-size:1.1rem;">${row.displayScore} đ</td>
                  <td data-label="Thời gian">⏱ ${formatDuration(row.totalDuration)}</td>
                  <td data-label="Số lần nộp">
                    <div style="display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap;">
                      <span style="font-size:0.86rem;color:#475569;">${escapeHtml(row.examsDoneLabel)}</span>
                      <button type="button" class="btn-speak" data-lb-open-hist="${escapeHtml(row.studentName.trim().toLowerCase())}">
                        📜 ${row.attemptCount} lần nộp
                      </button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `}
    `;

    root.querySelectorAll('[data-lb-open-hist]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.historyStudentFilter = btn.getAttribute('data-lb-open-hist') || 'all';
        navigate('lich-su');
      });
    });

    root.querySelectorAll('[data-lb-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.leaderboardFilter = btn.getAttribute('data-lb-filter');
        renderLeaderboardPage(root);
      });
    });

    document.getElementById('btn-refresh-lb')?.addEventListener('click', () => {
      fetchServerScores();
    });

    document.getElementById('btn-lb-start-now')?.addEventListener('click', () => {
      navigate(state.leaderboardFilter === 'all' ? 'de-1' : state.leaderboardFilter);
    });
  }

  function computeLeaderboard(attempts, filterExamId) {
    const byStudent = new Map();

    attempts.forEach((att) => {
      if (filterExamId !== 'all' && att.examId !== filterExamId) return;
      const key = (att.studentName || '').trim().toLowerCase();
      if (!key) return;
      if (!byStudent.has(key)) {
        byStudent.set(key, {
          studentName: att.studentName,
          className: att.className || '',
          avatar: att.avatar || '🐶',
          bestPerExam: {},
          attemptCount: 0
        });
      }
      const entry = byStudent.get(key);
      entry.attemptCount++;
      entry.avatar = att.avatar || entry.avatar;
      if (att.className) entry.className = att.className;

      const curBest = entry.bestPerExam[att.examId];
      if (
        !curBest ||
        att.score10 > curBest.score10 ||
        (att.score10 === curBest.score10 && att.durationSec < curBest.durationSec)
      ) {
        entry.bestPerExam[att.examId] = att;
      }
    });

    const rows = [];
    byStudent.forEach((entry) => {
      const bestList = Object.values(entry.bestPerExam);
      if (bestList.length === 0) return;
      const sumScore = bestList.reduce((acc, x) => acc + (x.score10 || 0), 0);
      const totalDuration = bestList.reduce((acc, x) => acc + (x.durationSec || 0), 0);

      if (filterExamId === 'all') {
        rows.push({
          studentName: entry.studentName,
          className: entry.className,
          avatar: entry.avatar,
          sortScore: Math.round(sumScore * 10) / 10,
          displayScore: `${Math.round(sumScore * 10) / 10}/30`,
          totalDuration,
          attemptCount: entry.attemptCount,
          examsDoneLabel: `Đã chinh phục ${bestList.length}/3 đề`
        });
      } else {
        const b = bestList[0];
        rows.push({
          studentName: entry.studentName,
          className: entry.className,
          avatar: entry.avatar,
          sortScore: b.score10,
          displayScore: `${b.score10}/10`,
          totalDuration: b.durationSec,
          attemptCount: entry.attemptCount,
          examsDoneLabel: `Đúng ${b.correctCount}/${b.totalCount} câu`
        });
      }
    });

    rows.sort((a, b) => {
      if (b.sortScore !== a.sortScore) return b.sortScore - a.sortScore;
      return a.totalDuration - b.totalDuration;
    });

    return rows;
  }

  // 4. TRANG LỊCH SỬ LÀM BÀI & XEM LẠI CHI TIẾT ĐÁP ÁN
  function renderHistoryPage(root) {
    if (state.reviewAttempt) {
      const att = state.reviewAttempt;
      const exam = (window.EXAMS_DATA || []).find((e) => e.id === att.examId);
      if (exam) {
        const fakeSess = {
          examId: exam.id,
          answers: att.answers || {},
          tokenOrderMap: att.tokenOrderMap || {},
          hintModes: {},
          submitted: true,
          onlyItemIds: null,
          result: null
        };
        root.innerHTML = `
          <div class="exam-page-header">
            <div>
              <span class="exam-badge">📜 Xem lại bài đã nộp • ${formatDateTime(att.createdAt)}</span>
              <h1>${escapeHtml(att.avatar)} ${escapeHtml(att.studentName)} – ${escapeHtml(exam.shortTitle)} (${att.score10}/10 điểm)</h1>
              <p style="color:#475569;font-weight:700;">Đúng ${att.correctCount}/${att.totalCount} câu • Thời gian: ${formatDuration(att.durationSec)}</p>
            </div>
            <button type="button" class="btn-secondary" id="btn-back-history">⬅ Quay lại Lịch sử</button>
          </div>
          ${exam.sections.map((sec) => renderSectionHTML(exam, sec, fakeSess)).join('')}
        `;
        document.getElementById('btn-back-history')?.addEventListener('click', () => {
          state.reviewAttempt = null;
          renderHistoryPage(root);
          window.scrollTo({ top: 0, behavior: 'instant' });
        });
        return;
      }
    }

    const { students, attemptNumberById } = computeStudentHistorySummaries();
    if (state.historyStudentFilter !== 'all' && !students.some((s) => s.key === state.historyStudentFilter)) {
      state.historyStudentFilter = 'all';
    }
    const activeStudentObj = students.find((s) => s.key === state.historyStudentFilter) || null;
    const filteredList = state.historyStudentFilter === 'all'
      ? state.scores
      : state.scores.filter((s) => (s.studentName || '').trim().toLowerCase() === state.historyStudentFilter);

    const exams = window.EXAMS_DATA || [];

    root.innerHTML = `
      <div class="exam-page-header">
        <div>
          <h1>📜 Lịch Sử & Số Lần Nộp Bài Của Mỗi Bé</h1>
          <p style="color:#475569;font-weight:700;font-size:0.93rem;">
            Chọn tên từng bé để xem tổng số lần làm, tiến độ qua từng lần nộp (Lần #1, #2, #3...) và xem lại chi tiết câu đúng/sai!
          </p>
        </div>
        <button type="button" class="btn-secondary" id="btn-refresh-hist">🔄 Cập nhật</button>
      </div>

      ${students.length > 0 ? `
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px;">
          <button type="button" class="nav-tab ${state.historyStudentFilter === 'all' ? 'active' : ''}" data-hist-student="all">
            👥 Tất cả các bé (${state.scores.length} lần nộp)
          </button>
          ${students.map((st) => `
            <button type="button" class="nav-tab ${state.historyStudentFilter === st.key ? 'active' : ''}" data-hist-student="${escapeHtml(st.key)}">
              ${escapeHtml(st.avatar)} ${escapeHtml(st.studentName)} (${st.totalCount} lần)
            </button>
          `).join('')}
        </div>
      ` : ''}

      ${activeStudentObj ? `
        <div class="exam-section" style="padding:16px 18px;margin-bottom:16px;border-color:#93c5fd;background:#eff6ff;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
            <div>
              <div style="font-size:1.2rem;font-weight:900;color:#1e3a8a;">
                ${escapeHtml(activeStudentObj.avatar)} Hồ sơ học tập: ${escapeHtml(activeStudentObj.studentName)}
                ${activeStudentObj.className ? `(${escapeHtml(activeStudentObj.className)})` : ''}
                — Tổng cộng <strong>${activeStudentObj.totalCount} lần nộp bài</strong>
              </div>
              <div style="margin-top:6px;display:flex;gap:10px;flex-wrap:wrap;font-size:0.88rem;font-weight:800;color:#334155;">
                ${exams.map((ex) => {
                  const cnt = activeStudentObj.perExamCount[ex.id] || 0;
                  const bst = activeStudentObj.perExamBest[ex.id];
                  return `<span style="background:#fff;padding:4px 10px;border-radius:999px;border:1.5px solid #bfdbfe;">${escapeHtml(ex.badge)}: ${cnt} lần ${bst !== undefined ? `(Cao nhất ${bst}/10đ)` : ''}</span>`;
                }).join('')}
              </div>
            </div>
            <button type="button" class="btn-secondary" style="border-color:#fca5a5;color:#b91c1c;background:#fff1f2;font-size:0.84rem;padding:7px 12px;" data-del-student="${escapeHtml(activeStudentObj.studentName)}">
              🗑️ Xoá tên mẫu/test này
            </button>
          </div>
        </div>
      ` : ''}

      ${filteredList.length === 0 ? `
        <div class="table-card" style="text-align:center;padding:40px 20px;">
          <div style="font-size:2.8rem;margin-bottom:8px;">📝</div>
          <h3 style="font-size:1.22rem;font-weight:900;color:#1e3a8a;">Chưa có lịch sử nộp bài nào</h3>
          <p style="color:#64748b;font-weight:700;margin:8px 0 18px;">Sau khi con bấm "Nộp bài & Chấm điểm", từng lần làm của con sẽ được đánh số Lần #1, #2... và lưu đầy đủ tại đây!</p>
          <button type="button" class="btn-primary" id="btn-hist-start">✍️ Vào làm Đề Số 1 ngay</button>
        </div>
      ` : `
        <div class="table-card">
          <table class="clean-table">
            <thead>
              <tr>
                <th>Thời gian nộp</th>
                <th>Học sinh</th>
                <th>Bộ đề & Lần làm</th>
                <th>Kết quả</th>
                <th>Thời lượng</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              ${filteredList.map((att, idx) => {
                const attemptNo = attemptNumberById[att.id] || 1;
                return `
                  <tr>
                    <td data-label="Thời gian nộp" style="font-size:0.88rem;color:#64748b;">${formatDateTime(att.createdAt)}</td>
                    <td data-label="Học sinh">
                      <span style="font-size:1.25rem;margin-right:4px;">${escapeHtml(att.avatar || '🐶')}</span>
                      <strong>${escapeHtml(att.studentName)}</strong>
                    </td>
                    <td data-label="Bộ đề & Lần làm">
                      <strong>${escapeHtml(att.examTitle)}</strong>
                      <span style="font-size:0.78rem;background:#dbeafe;color:#1d4ed8;padding:2px 8px;border-radius:999px;margin-left:5px;font-weight:900;">
                        Lần #${attemptNo}
                      </span>
                      ${att.isRetryWrong ? `<span style="font-size:0.75rem;background:#fee2e2;color:#b91c1c;padding:2px 7px;border-radius:999px;margin-left:4px;">Ôn câu sai</span>` : ''}
                    </td>
                    <td data-label="Kết quả">
                      <strong style="color:${att.score10 >= 8 ? '#15803d' : '#b45309'};font-size:1.06rem;">${att.score10}/10 đ</strong>
                      <span style="font-size:0.85rem;color:#64748b;">(${att.correctCount}/${att.totalCount} câu)</span>
                    </td>
                    <td data-label="Thời lượng">⏱ ${formatDuration(att.durationSec)}</td>
                    <td data-label="Thao tác">
                      <div style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;">
                        ${att.answers ? `
                          <button type="button" class="btn-speak" data-view-attempt="${idx}">🔍 Xem bài làm</button>
                        ` : ''}
                        <button type="button" class="btn-speak" style="border-color:#fecaca;background:#fef2f2;color:#b91c1c;" data-del-attempt="${escapeHtml(att.id)}" title="Xoá lượt làm này">
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `}
    `;

    document.getElementById('btn-refresh-hist')?.addEventListener('click', fetchServerScores);
    document.getElementById('btn-hist-start')?.addEventListener('click', () => navigate('de-1'));

    root.querySelectorAll('[data-hist-student]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.historyStudentFilter = btn.getAttribute('data-hist-student') || 'all';
        renderHistoryPage(root);
      });
    });

    root.querySelectorAll('[data-view-attempt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const att = filteredList[Number(btn.getAttribute('data-view-attempt'))];
        if (att) {
          state.reviewAttempt = att;
          renderHistoryPage(root);
          window.scrollTo({ top: 0, behavior: 'instant' });
        }
      });
    });

    root.querySelectorAll('[data-del-attempt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-del-attempt');
        if (id && window.confirm('Anh/chị có chắc muốn xoá lượt nộp bài này không?')) {
          deleteScoreData({ id });
        }
      });
    });

    root.querySelectorAll('[data-del-student]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nm = btn.getAttribute('data-del-student');
        if (nm && window.confirm(`Xoá toàn bộ lịch sử và điểm của "${nm}" trên bảng xếp hạng?`)) {
          deleteScoreData({ studentName: nm });
        }
      });
    });
  }

  // 5. TRANG LUYỆN NÓI (SPEAKING BONUS TỪ ĐỀ SỐ 1)
  function renderSpeakingPage(root) {
    const sp = window.SPEAKING_DATA;
    root.innerHTML = `
      <div class="exam-page-header">
        <div>
          <span class="exam-badge" style="background:#ede9fe;color:#6d28d9;">🗣️ Phần thi Vấn đáp (Speaking)</span>
          <h1>Luyện Nói Tiếng Anh Lớp 2 Cùng Cô Giáo</h1>
          <p style="color:#475569;font-weight:700;font-size:0.93rem;">
            Trích từ phần Speaking trong bộ đề gốc. Con bấm <strong>🔊 Nghe câu hỏi / câu trả lời mẫu</strong> rồi đọc to theo nhé!
          </p>
        </div>
      </div>

      <section class="exam-section">
        <div class="section-head">
          <div>
            <span class="section-badge">Part 1 • Giao tiếp làm quen</span>
            <h2 class="section-title">Get to know each other (5 câu hỏi thường gặp)</h2>
          </div>
        </div>
        ${sp.introQuestions.map((item) => `
          <div class="q-card" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
            <div>
              <div style="font-size:1.15rem;font-weight:900;color:#1e3a8a;">${escapeHtml(item.q)}</div>
              <div style="font-size:0.88rem;color:#64748b;font-weight:700;">(${escapeHtml(item.vi)})</div>
              <div style="font-size:1.02rem;font-weight:800;color:#15803d;margin-top:4px;">➔ Gợi ý trả lời: ${escapeHtml(item.sample)}</div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn-speak" onclick="window.appSpeak(${JSON.stringify(item.q.replace(/^\d+\.\s*/, '')).replace(/"/g, '&quot;')})">🔊 Nghe câu hỏi</button>
              <button type="button" class="btn-speak" onclick="window.appSpeak(${JSON.stringify(item.sample.replace('...', state.student ? state.student.name : 'Alex')).replace(/"/g, '&quot;')})">🔊 Nghe trả lời mẫu</button>
            </div>
          </div>
        `).join('')}
      </section>

      <section class="exam-section">
        <div class="section-head">
          <div>
            <span class="section-badge">Part 2 • Nhìn tranh trả lời câu hỏi</span>
            <h2 class="section-title">Look at the pictures and answer</h2>
          </div>
        </div>
        <div class="five-cards-grid">
          ${sp.pictureCards.map((c) => `
            <div class="q-card">
              <img src="./${c.image}" alt="speaking card" class="q-illustration" />
              <div style="font-weight:900;color:#1e3a8a;font-size:1.05rem;">❓ ${escapeHtml(c.q)}</div>
              <div style="font-weight:800;color:#15803d;margin:6px 0 10px;">💬 ${escapeHtml(c.a)}</div>
              <button type="button" class="btn-speak" onclick="window.appSpeak(${JSON.stringify(c.q + ' ' + c.a).replace(/"/g, '&quot;')})">
                🔊 Nghe đọc mẫu
              </button>
            </div>
          `).join('')}
        </div>
      </section>
    `;
  }

  // HIỆU ỨNG PHÁO HOA KHÍCH LỆ KHI ĐẠT ĐIỂM GIỎI (>= 8 ĐIỂM)
  function launchConfetti() {
    const canvas = document.getElementById('confetti-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ['#facc15', '#2563eb', '#16a34a', '#fb7185', '#a855f7', '#38bdf8'];
    const pieces = Array.from({ length: 110 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * canvas.height * 0.4,
      w: 8 + Math.random() * 7,
      h: 10 + Math.random() * 8,
      color: colors[Math.floor(Math.random() * colors.length)],
      vx: (Math.random() - 0.5) * 4,
      vy: 3 + Math.random() * 4.5,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.2
    }));

    let frame = 0;
    function tick() {
      frame++;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      pieces.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        if (p.y < canvas.height + 30) alive = true;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      if (alive && frame < 240) {
        requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    requestAnimationFrame(tick);
  }

  // BOOTSTRAP
  document.getElementById('brand-home-btn')?.addEventListener('click', () => {
    playSfx('tap');
    navigate('home');
  });
  document.getElementById('student-profile-btn')?.addEventListener('click', () => {
    playSfx('tap');
    openProfileModal(null);
  });
  document.getElementById('sfx-toggle-btn')?.addEventListener('click', () => {
    sfxEnabled = !sfxEnabled;
    try {
      localStorage.setItem(STORAGE_SFX_KEY, sfxEnabled ? '1' : '0');
    } catch (_) {}
    updateSfxButtonUI();
    if (sfxEnabled) playSfx('select');
  });

  // Âm thanh phản hồi nhẹ nhàng khi click các tab chuyển trang, chọn avatar hoặc các nút điều hướng
  document.addEventListener('click', (e) => {
    const target = e.target.closest('button, a.nav-tab, a.btn-primary');
    if (!target) return;
    // Bỏ qua các nút đã có âm thanh riêng hoặc nút phát băng nghe / phát âm tiếng Anh
    if (
      target.id === 'sfx-toggle-btn' ||
      target.id === 'dock-play-btn' ||
      target.id === 'btn-submit-exam' ||
      target.hasAttribute('data-section-audio-btn') ||
      target.hasAttribute('data-pick-audio') ||
      target.hasAttribute('data-pick-simple') ||
      target.hasAttribute('data-pick-number') ||
      target.hasAttribute('data-add-word') ||
      target.hasAttribute('data-remove-word') ||
      target.hasAttribute('data-clear-reorder') ||
      target.hasAttribute('data-toggle-hint') ||
      target.hasAttribute('data-clear-write') ||
      target.hasAttribute('data-append-char') ||
      target.hasAttribute('data-backspace-char') ||
      target.classList.contains('btn-speak')
    ) {
      return;
    }
    if (target.hasAttribute('data-pick-av')) {
      playSfx('select');
    } else {
      playSfx('tap');
    }
  });

  updateSfxButtonUI();
  updateHeaderProfile();
  fetchServerScores();
  navigate(parseRouteFromLocation(), false);

  if (!state.student) {
    openProfileModal(null);
  }
})();
