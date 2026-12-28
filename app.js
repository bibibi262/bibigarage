(() => {
  'use strict';

  const STORAGE_KEY = 'bibi_pomodoro_v1';
  const RING_RADIUS = 112;
  const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

  const MODES = {
    focus: { label: '专注中', minutes: 25, isBreak: false, startText: '开始专注' },
    shortBreak: { label: '短休息', minutes: 5, isBreak: true, startText: '开始短休' },
    longBreak: { label: '大休息', minutes: 20, isBreak: true, startText: '开始大休' }
  };

  function getTodayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function formatHeaderDate() {
    const d = new Date();
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    return `${d.getMonth() + 1}月${d.getDate()}日 · ${weekdays[d.getDay()]}`;
  }

  // Default state
  const defaultState = {
    mode: 'focus',
    remainingMs: 25 * 60 * 1000,
    isRunning: false,
    targetEndTime: null,
    cycleCount: 0, // 0..3 within a round of 3 focus sessions
    todayKey: getTodayKey(),
    todayCount: 0,
    todayMinutes: 0,
    todos: [],
    activeTodoId: null,
    settings: {
      sound: true,
      notify: false,
      fastMode: false
    }
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(defaultState);
      const parsed = JSON.parse(raw);
      const merged = {
        ...structuredClone(defaultState),
        ...parsed,
        settings: { ...defaultState.settings, ...(parsed.settings || {}) }
      };
      if (merged.todayKey !== getTodayKey()) {
        merged.todayKey = getTodayKey();
        merged.todayCount = 0;
        merged.todayMinutes = 0;
        merged.cycleCount = 0;
      }
      if (!MODES[merged.mode]) merged.mode = 'focus';
      return merged;
    } catch {
      return structuredClone(defaultState);
    }
  }

  let state = loadState();
  let tickTimer = null;
  let audioUnlocked = false;
  let nextPendingMode = null;
  let meowRepeatTimer = null;

  // Elements
  const el = {
    headerDate: document.getElementById('headerDate'),
    segButtons: Array.from(document.querySelectorAll('.seg-btn')),
    activeTaskText: document.getElementById('activeTaskText'),
    ringProgress: document.getElementById('ringProgress'),
    modeBadge: document.getElementById('modeBadge'),
    timeDisplay: document.getElementById('timeDisplay'),
    endTimeText: document.getElementById('endTimeText'),
    cycleDots: Array.from(document.querySelectorAll('.cycle-dot')),
    cycleLabel: document.getElementById('cycleLabel'),
    startPauseBtn: document.getElementById('startPauseBtn'),
    startPauseLabel: document.getElementById('startPauseLabel'),
    resetBtn: document.getElementById('resetBtn'),
    skipBtn: document.getElementById('skipBtn'),
    todayCount: document.getElementById('todayCount'),
    todayMinutes: document.getElementById('todayMinutes'),
    roundStatus: document.getElementById('roundStatus'),
    todoForm: document.getElementById('todoForm'),
    todoInput: document.getElementById('todoInput'),
    todoList: document.getElementById('todoList'),
    todoEmpty: document.getElementById('todoEmpty'),
    todoSummary: document.getElementById('todoSummary'),
    clearDoneBtn: document.getElementById('clearDoneBtn'),
    meowAudio: document.getElementById('meowAudio'),
    meowTestBtn: document.getElementById('meowTestBtn'),
    settingsBtn: document.getElementById('settingsBtn'),
    settingsModal: document.getElementById('settingsModal'),
    closeSettingsBtn: document.getElementById('closeSettingsBtn'),
    soundToggle: document.getElementById('soundToggle'),
    notifyToggle: document.getElementById('notifyToggle'),
    fastModeToggle: document.getElementById('fastModeToggle'),
    resetStatsBtn: document.getElementById('resetStatsBtn'),
    modalMeowBtn: document.getElementById('modalMeowBtn'),
    alertModal: document.getElementById('alertModal'),
    alertTitle: document.getElementById('alertTitle'),
    alertDesc: document.getElementById('alertDesc'),
    alertActionBtn: document.getElementById('alertActionBtn'),
    alertDismissBtn: document.getElementById('alertDismissBtn'),
    toast: document.getElementById('toast')
  };

  el.ringProgress.style.strokeDasharray = String(RING_CIRCUMFERENCE);
  el.headerDate.textContent = formatHeaderDate();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }

  function getModeDurationMs(mode) {
    if (state.settings.fastMode) return 5 * 1000;
    return MODES[mode].minutes * 60 * 1000;
  }

  let toastTimer = null;
  function showToast(message) {
    el.toast.textContent = message;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.classList.remove('show');
    }, 2200);
  }

  // Unlock iOS Safari audio on first user gesture
  function unlockAudio() {
    if (audioUnlocked || !el.meowAudio) return;
    try {
      el.meowAudio.muted = true;
      const p = el.meowAudio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          el.meowAudio.pause();
          el.meowAudio.currentTime = 0;
          el.meowAudio.muted = false;
          audioUnlocked = true;
        }).catch(() => {
          el.meowAudio.muted = false;
        });
      }
    } catch {
      el.meowAudio.muted = false;
    }
  }

  function stopMeowLoop() {
    if (meowRepeatTimer) {
      clearTimeout(meowRepeatTimer);
      meowRepeatTimer = null;
    }
    if (el.meowAudio) {
      el.meowAudio.pause();
      el.meowAudio.currentTime = 0;
    }
  }

  function playMeow(times = 1) {
    if (!state.settings.sound || !el.meowAudio) return;
    stopMeowLoop();

    let count = 0;
    const playOnce = () => {
      el.meowAudio.muted = false;
      el.meowAudio.currentTime = 0;
      el.meowAudio.play().catch(() => {
        // Fallback softly if autoplay blocked
      });
      count += 1;
      if (count < times) {
        meowRepeatTimer = setTimeout(playOnce, 950);
      }
    };

    playOnce();

    if (navigator.vibrate) {
      navigator.vibrate(times >= 3 ? [180, 90, 180, 90, 220] : [160, 90, 160]);
    }
  }

  function sendNotification(title, body) {
    if (!state.settings.notify || !('Notification' in window)) return;
    if (Notification.permission === 'granted') {
      try {
        new Notification(title, { body, icon: './assets/icon-192.png' });
      } catch {
        // ignore notification errors on iOS Safari outside standalone
      }
    }
  }

  function formatTime(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }

  function formatClock(timestamp) {
    const d = new Date(timestamp);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function renderTimer() {
    const modeCfg = MODES[state.mode];
    const totalMs = getModeDurationMs(state.mode);
    const clampedRemaining = Math.max(0, Math.min(state.remainingMs, totalMs));
    const progress = totalMs > 0 ? 1 - clampedRemaining / totalMs : 0;
    const offset = RING_CIRCUMFERENCE * (1 - progress);

    document.body.classList.toggle('is-break', modeCfg.isBreak);
    el.ringProgress.style.strokeDashoffset = String(offset);

    const timeStr = formatTime(clampedRemaining);
    el.timeDisplay.textContent = timeStr;
    document.title = state.isRunning ? `${timeStr} · ${modeCfg.label}` : 'BiBi 番茄钟';

    if (state.isRunning) {
      el.modeBadge.textContent = modeCfg.label;
      el.startPauseLabel.textContent = '暂停';
      el.endTimeText.textContent = state.targetEndTime
        ? `预计 ${formatClock(state.targetEndTime)} 结束`
        : '计时中…';
    } else {
      el.modeBadge.textContent = clampedRemaining < totalMs && clampedRemaining > 0 ? '已暂停' : modeCfg.label;
      el.startPauseLabel.textContent = clampedRemaining < totalMs && clampedRemaining > 0 ? '继续' : modeCfg.startText;
      el.endTimeText.textContent = clampedRemaining < totalMs && clampedRemaining > 0 ? '点击继续' : '准备开始';
    }

    el.segButtons.forEach((btn) => {
      const isActive = btn.dataset.mode === state.mode;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
      if (state.settings.fastMode) {
        if (btn.dataset.mode === 'focus') btn.textContent = '专注 5s';
        if (btn.dataset.mode === 'shortBreak') btn.textContent = '短休 5s';
        if (btn.dataset.mode === 'longBreak') btn.textContent = '大休 5s';
      } else {
        if (btn.dataset.mode === 'focus') btn.textContent = '专注 25m';
        if (btn.dataset.mode === 'shortBreak') btn.textContent = '短休 5m';
        if (btn.dataset.mode === 'longBreak') btn.textContent = '大休 20m';
      }
    });

    // Cycle dots
    el.cycleDots.forEach((dot, idx) => {
      dot.classList.toggle('filled', idx < state.cycleCount);
    });
    if (state.cycleCount >= 3) {
      el.cycleLabel.textContent = '已完成 3 个番茄！该享受 20 分钟大休息啦';
    } else {
      const left = 3 - state.cycleCount;
      el.cycleLabel.textContent = `本轮 ${state.cycleCount}/3 · 再专注 ${left} 次享 20 分钟大休息`;
    }

    el.todayCount.textContent = String(state.todayCount);
    el.todayMinutes.textContent = String(state.todayMinutes);
    el.roundStatus.textContent = `${state.cycleCount} / 3`;

    // Active task pill
    const activeTodo = state.todos.find((t) => t.id === state.activeTodoId && !t.done);
    if (activeTodo) {
      el.activeTaskText.textContent = `当前：${activeTodo.text}`;
    } else {
      el.activeTaskText.textContent = '点击下方待办可设为当前专注任务';
    }
  }

  function stopTicker() {
    if (tickTimer) {
      clearInterval(tickTimer);
      tickTimer = null;
    }
  }

  function startTicker() {
    stopTicker();
    tickTimer = setInterval(() => {
      if (!state.isRunning || !state.targetEndTime) return;
      const left = state.targetEndTime - Date.now();
      if (left <= 0) {
        state.remainingMs = 0;
        completeCurrentPhase();
      } else {
        state.remainingMs = left;
        renderTimer();
      }
    }, 250);
  }

  function switchMode(mode, { autoReset = true } = {}) {
    stopTicker();
    state.isRunning = false;
    state.targetEndTime = null;
    state.mode = mode;
    if (autoReset) {
      state.remainingMs = getModeDurationMs(mode);
    }
    saveState();
    renderTimer();
  }

  function completeCurrentPhase() {
    stopTicker();
    state.isRunning = false;
    state.targetEndTime = null;
    state.remainingMs = 0;

    if (state.mode === 'focus') {
      state.todayCount += 1;
      state.todayMinutes += MODES.focus.minutes;
      state.cycleCount += 1;

      if (state.cycleCount >= 3) {
        nextPendingMode = 'longBreak';
        showAlertModal(
          '喵～太棒啦，连满 3 个番茄！',
          '你已完成 3 个 25 分钟专注，快起身放松、享受 20 分钟大休息吧～',
          '开始 20 分钟大休息'
        );
        playMeow(3);
        sendNotification('喵～满 3 个番茄啦！', '休息 20 分钟吧～');
      } else {
        nextPendingMode = 'shortBreak';
        showAlertModal(
          '喵～25 分钟专注完成！',
          `已完成本轮第 ${state.cycleCount} 个番茄，暂停一下、休息 5 分钟喝口水吧。`,
          '开始 5 分钟休息'
        );
        playMeow(2);
        sendNotification('喵～时间到啦！', '专注 25 分钟完成，休息 5 分钟吧。');
      }
    } else if (state.mode === 'longBreak') {
      state.cycleCount = 0;
      nextPendingMode = 'focus';
      showAlertModal(
        '喵～大休息结束啦！',
        '精力满格，开启新一轮 25 分钟专注吧～',
        '开始新一轮专注'
      );
      playMeow(2);
      sendNotification('喵～大休息结束啦！', '准备开始新一轮专注。');
    } else {
      nextPendingMode = 'focus';
      showAlertModal(
        '喵～5 分钟休息结束！',
        '回到节奏里，开始下一个 25 分钟专注吧～',
        '开始专注'
      );
      playMeow(2);
      sendNotification('喵～休息结束！', '继续下一个 25 分钟专注吧。');
    }

    saveState();
    renderTimer();
  }

  function showAlertModal(title, desc, actionLabel) {
    el.alertTitle.textContent = title;
    el.alertDesc.textContent = desc;
    el.alertActionBtn.textContent = actionLabel;
    el.alertModal.classList.remove('hidden');
  }

  function hideAlertModal() {
    el.alertModal.classList.add('hidden');
    stopMeowLoop();
  }

  function toggleStartPause() {
    unlockAudio();
    if (state.isRunning) {
      state.remainingMs = Math.max(0, state.targetEndTime - Date.now());
      state.isRunning = false;
      state.targetEndTime = null;
      stopTicker();
    } else {
      if (state.remainingMs <= 0) {
        state.remainingMs = getModeDurationMs(state.mode);
      }
      state.targetEndTime = Date.now() + state.remainingMs;
      state.isRunning = true;
      startTicker();
    }
    saveState();
    renderTimer();
  }

  function resetCurrentTimer() {
    stopTicker();
    stopMeowLoop();
    state.isRunning = false;
    state.targetEndTime = null;
    state.remainingMs = getModeDurationMs(state.mode);
    saveState();
    renderTimer();
    showToast('已重置计时');
  }

  function skipPhase() {
    unlockAudio();
    if (state.mode === 'focus') {
      completeCurrentPhase();
    } else {
      if (state.mode === 'longBreak') {
        state.cycleCount = 0;
      }
      switchMode('focus');
      showToast('已切回专注模式');
    }
  }

  // Todo Logic
  function renderTodos() {
    el.todoList.innerHTML = '';
    const undoneCount = state.todos.filter((t) => !t.done).length;
    el.todoSummary.textContent = undoneCount > 0 ? `${undoneCount} 项未完成` : '全部完成啦';
    el.todoEmpty.classList.toggle('hidden', state.todos.length > 0);

    state.todos.forEach((todo) => {
      const li = document.createElement('li');
      li.className = 'todo-item';
      if (todo.done) li.classList.add('done');
      if (todo.id === state.activeTodoId && !todo.done) li.classList.add('is-focus');

      const checkBtn = document.createElement('button');
      checkBtn.type = 'button';
      checkBtn.className = 'todo-check';
      checkBtn.setAttribute('aria-label', todo.done ? '标记为未完成' : '标记为已完成');
      checkBtn.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
      `;
      checkBtn.addEventListener('click', () => {
        todo.done = !todo.done;
        if (todo.done && state.activeTodoId === todo.id) {
          state.activeTodoId = null;
        }
        saveState();
        renderTodos();
        renderTimer();
      });

      const titleSpan = document.createElement('span');
      titleSpan.className = 'todo-title';
      titleSpan.textContent = todo.text;
      titleSpan.title = '点击设为当前专注任务';
      titleSpan.addEventListener('click', () => {
        if (todo.done) return;
        state.activeTodoId = state.activeTodoId === todo.id ? null : todo.id;
        saveState();
        renderTodos();
        renderTimer();
      });

      li.appendChild(checkBtn);
      li.appendChild(titleSpan);

      if (todo.id === state.activeTodoId && !todo.done) {
        const tag = document.createElement('span');
        tag.className = 'todo-focus-tag';
        tag.textContent = '专注中';
        li.appendChild(tag);
      }

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'todo-delete';
      delBtn.setAttribute('aria-label', '删除任务');
      delBtn.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      `;
      delBtn.addEventListener('click', () => {
        state.todos = state.todos.filter((t) => t.id !== todo.id);
        if (state.activeTodoId === todo.id) state.activeTodoId = null;
        saveState();
        renderTodos();
        renderTimer();
      });

      li.appendChild(delBtn);
      el.todoList.appendChild(li);
    });
  }

  // Event Listeners
  el.segButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      unlockAudio();
      const targetMode = btn.dataset.mode;
      if (targetMode === state.mode) return;
      switchMode(targetMode);
    });
  });

  el.startPauseBtn.addEventListener('click', toggleStartPause);
  el.resetBtn.addEventListener('click', resetCurrentTimer);
  el.skipBtn.addEventListener('click', skipPhase);

  el.meowTestBtn.addEventListener('click', () => {
    if (!state.settings.sound) {
      state.settings.sound = true;
      el.soundToggle.checked = true;
      saveState();
    }
    playMeow(1);
    showToast('喵～声音已就绪');
  });

  el.modalMeowBtn.addEventListener('click', () => {
    playMeow(1);
    showToast('喵～试听中');
  });

  el.alertActionBtn.addEventListener('click', () => {
    const nextMode = nextPendingMode || 'focus';
    hideAlertModal();
    switchMode(nextMode);
    // Start next phase immediately upon user tap
    toggleStartPause();
  });

  el.alertDismissBtn.addEventListener('click', () => {
    const nextMode = nextPendingMode || 'focus';
    hideAlertModal();
    switchMode(nextMode);
  });

  el.todoForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = el.todoInput.value.trim();
    if (!text) return;
    const newTodo = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text,
      done: false
    };
    state.todos.unshift(newTodo);
    if (!state.activeTodoId) {
      state.activeTodoId = newTodo.id;
    }
    el.todoInput.value = '';
    saveState();
    renderTodos();
    renderTimer();
  });

  el.clearDoneBtn.addEventListener('click', () => {
    const before = state.todos.length;
    state.todos = state.todos.filter((t) => !t.done);
    if (state.todos.length === before) {
      showToast('没有已完成的任务');
      return;
    }
    saveState();
    renderTodos();
    renderTimer();
    showToast('已清除完成的任务');
  });

  // Settings Modal
  el.settingsBtn.addEventListener('click', () => {
    el.soundToggle.checked = state.settings.sound;
    el.notifyToggle.checked = state.settings.notify;
    el.fastModeToggle.checked = state.settings.fastMode;
    el.settingsModal.classList.remove('hidden');
  });

  el.closeSettingsBtn.addEventListener('click', () => {
    el.settingsModal.classList.add('hidden');
  });

  el.settingsModal.addEventListener('click', (e) => {
    if (e.target === el.settingsModal) {
      el.settingsModal.classList.add('hidden');
    }
  });

  el.soundToggle.addEventListener('change', () => {
    state.settings.sound = el.soundToggle.checked;
    saveState();
    if (state.settings.sound) playMeow(1);
  });

  el.notifyToggle.addEventListener('change', async () => {
    if (!('Notification' in window)) {
      el.notifyToggle.checked = false;
      showToast('当前浏览器不支持系统通知');
      return;
    }
    if (el.notifyToggle.checked && Notification.permission !== 'granted') {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        el.notifyToggle.checked = false;
        showToast('未开启通知权限');
        return;
      }
    }
    state.settings.notify = el.notifyToggle.checked;
    saveState();
    showToast(state.settings.notify ? '已开启系统通知' : '已关闭系统通知');
  });

  el.fastModeToggle.addEventListener('change', () => {
    state.settings.fastMode = el.fastModeToggle.checked;
    stopTicker();
    state.isRunning = false;
    state.targetEndTime = null;
    state.remainingMs = getModeDurationMs(state.mode);
    saveState();
    renderTimer();
    showToast(state.settings.fastMode ? '已开启 5 秒测试模式' : '已恢复标准 25/5/20');
  });

  el.resetStatsBtn.addEventListener('click', () => {
    state.todayCount = 0;
    state.todayMinutes = 0;
    state.cycleCount = 0;
    saveState();
    renderTimer();
    showToast('今日统计已清零');
  });

  // Sync precisely when returning from background / screen lock
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && state.isRunning && state.targetEndTime) {
      const left = state.targetEndTime - Date.now();
      if (left <= 0) {
        completeCurrentPhase();
      } else {
        state.remainingMs = left;
        renderTimer();
      }
    }
  });

  // Resume running timer on page reload
  if (state.isRunning && state.targetEndTime) {
    const left = state.targetEndTime - Date.now();
    if (left <= 0) {
      completeCurrentPhase();
    } else {
      state.remainingMs = left;
      startTicker();
    }
  } else {
    state.isRunning = false;
    state.targetEndTime = null;
  }

  renderTodos();
  renderTimer();

  // Register Service Worker for offline PWA support
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        // ignore SW registration failure in unsupported contexts
      });
    });
  }
})();
