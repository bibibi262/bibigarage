(() => {
  'use strict';

  const STORAGE_KEY = 'bibi_pomodoro_v1';

  const SCENE_NAMES = {
    sky: '天空木屋',
    ocean: '海洋木屋',
    snow: '雪天木屋',
  };

  const MODE_WEATHER = {
    sky: { focus: '晴朗云海', shortBreak: '午后暖云', longBreak: '星夜微风' },
    ocean: { focus: '碧海阳光', shortBreak: '金色海浪', longBreak: '晚潮月色' },
    snow: { focus: '窗外飘雪', shortBreak: '暖光雪景', longBreak: '静夜飞雪' },
  };

  const MODES = {
    focus: {
      label: '专注中',
      minutes: 25,
      isBreak: false,
      startText: '呼唤猫猫开始',
    },
    shortBreak: {
      label: '短休息',
      minutes: 5,
      isBreak: true,
      startText: '开始短休',
    },
    longBreak: {
      label: '大休息',
      minutes: 20,
      isBreak: true,
      startText: '开始大休',
    },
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

  const defaultState = {
    mode: 'focus',
    remainingMs: 25 * 60 * 1000,
    isRunning: false,
    targetEndTime: null,
    cycleCount: 0,
    todayKey: getTodayKey(),
    todayCount: 0,
    todayMinutes: 0,
    todos: [],
    activeTodoId: null,
    settings: {
      sound: true,
      notify: false,
      fastMode: false,
      sceneTheme: 'sky',
    },
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(defaultState);
      const parsed = JSON.parse(raw);
      const merged = {
        ...structuredClone(defaultState),
        ...parsed,
        settings: { ...defaultState.settings, ...(parsed.settings || {}) },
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
  let purrStopTimer = null;
  let purrFadeTimer = null;

  const el = {
    headerDate: document.getElementById('headerDate'),
    segButtons: Array.from(document.querySelectorAll('.seg-btn')),
    sceneButtons: Array.from(document.querySelectorAll('.scene-btn')),
    cabinCanvas: document.getElementById('cabinCanvas'),
    catBubble: document.getElementById('catBubble'),
    cabinHint: document.getElementById('cabinHint'),
    stageBadgeText: document.getElementById('stageBadgeText'),
    activeTaskText: document.getElementById('activeTaskText'),
    modeBadge: document.getElementById('modeBadge'),
    timeDisplay: document.getElementById('timeDisplay'),
    endTimeText: document.getElementById('endTimeText'),
    progressBarFill: document.getElementById('progressBarFill'),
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
    purrAudio: document.getElementById('purrAudio'),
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
    toast: document.getElementById('toast'),
  };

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

  function unlockOne(audioEl) {
    if (!audioEl) return;
    try {
      audioEl.muted = true;
      const p = audioEl.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          audioEl.pause();
          audioEl.currentTime = 0;
          audioEl.muted = false;
        }).catch(() => {
          audioEl.muted = false;
        });
      }
    } catch {
      audioEl.muted = false;
    }
  }

  function unlockAudio() {
    if (audioUnlocked) return;
    unlockOne(el.meowAudio);
    unlockOne(el.purrAudio);
    audioUnlocked = true;
  }

  function stopPurr() {
    clearTimeout(purrStopTimer);
    clearInterval(purrFadeTimer);
    purrStopTimer = null;
    purrFadeTimer = null;
    if (el.purrAudio) {
      el.purrAudio.pause();
      el.purrAudio.volume = 0.85;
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

  function playPurr() {
    if (!state.settings.sound || !el.purrAudio) return;
    stopMeowLoop();
    stopPurr();
    try {
      el.purrAudio.muted = false;
      el.purrAudio.volume = 0.85;
      if (el.purrAudio.duration && el.purrAudio.duration > 4) {
        el.purrAudio.currentTime = Math.random() * 2.0;
      } else {
        el.purrAudio.currentTime = 0;
      }
      el.purrAudio.play().catch(() => {
        // Ignore if autoplay blocked before user gesture
      });
      // Smoothly fade out after ~2.1s so the purr feels cozy & natural
      purrStopTimer = setTimeout(() => {
        let vol = el.purrAudio.volume;
        purrFadeTimer = setInterval(() => {
          vol = Math.max(0, vol - 0.12);
          el.purrAudio.volume = vol;
          if (vol <= 0.02) {
            stopPurr();
          }
        }, 55);
      }, 1900);
    } catch {
      // ignore playback errors
    }
    if (navigator.vibrate) {
      navigator.vibrate([45, 70, 45, 70, 55]);
    }
  }

  function playMeow(times = 1) {
    if (!state.settings.sound || !el.meowAudio) return;
    stopPurr();
    stopMeowLoop();

    let count = 0;
    const playOnce = () => {
      el.meowAudio.muted = false;
      el.meowAudio.currentTime = 0;
      el.meowAudio.play().catch(() => {
        // Ignore if autoplay blocked before user gesture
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
    const progressPct = totalMs > 0 ? Math.min(100, Math.max(0, (1 - clampedRemaining / totalMs) * 100)) : 0;

    document.body.classList.toggle('is-break', modeCfg.isBreak);
    el.progressBarFill.style.width = `${progressPct}%`;
    const activeTheme = SCENE_NAMES[state.settings.sceneTheme] ? state.settings.sceneTheme : 'sky';
    const weather = (MODE_WEATHER[activeTheme] && MODE_WEATHER[activeTheme][state.mode]) || '晴朗';
    el.stageBadgeText.textContent = `${SCENE_NAMES[activeTheme]} · ${weather}`;

    el.sceneButtons.forEach((btn) => {
      const active = btn.dataset.scene === activeTheme;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    const timeStr = formatTime(clampedRemaining);
    el.timeDisplay.textContent = timeStr;
    document.title = state.isRunning ? `${timeStr} · ${modeCfg.label}` : 'BiBi 森林番茄钟';

    if (state.isRunning) {
      el.modeBadge.textContent = modeCfg.label;
      el.startPauseLabel.textContent = '暂停';
      el.endTimeText.textContent = state.targetEndTime
        ? `预计 ${formatClock(state.targetEndTime)} 结束`
        : '计时中…';
    } else {
      const isMid = clampedRemaining < totalMs && clampedRemaining > 0;
      el.modeBadge.textContent = isMid ? '已暂停' : '准备开始';
      el.startPauseLabel.textContent = isMid ? '继续' : modeCfg.startText;
      el.endTimeText.textContent = isMid
        ? '点击继续'
        : state.mode === 'focus'
          ? '轻点木屋中央或下方按钮'
          : '猫猫散步中 · 好好休息';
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

    const activeTodo = state.todos.find((t) => t.id === state.activeTodoId && !t.done);
    el.activeTaskText.textContent = activeTodo
      ? `当前：${activeTodo.text}`
      : '点击右侧或下方待办可设为专注任务';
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

  function switchMode(mode, { autoReset = true, syncCat = true } = {}) {
    stopTicker();
    state.isRunning = false;
    state.targetEndTime = null;
    state.mode = mode;
    if (autoReset) {
      state.remainingMs = getModeDurationMs(mode);
    }
    if (window.CabinScene) {
      window.CabinScene.setEnvironment(mode);
      if (syncCat) {
        if (mode === 'focus') {
          // Stay absent until user taps cabin center or start button
          window.CabinScene.setPaused(false);
        } else {
          // Cat leaves the cabin during breaks!
          window.CabinScene.sendCatOut();
        }
      }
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
        if (window.CabinScene) {
          window.CabinScene.triggerMeowAlert('喵～连满 3 个番茄啦！快休息 20 分钟吧～');
        }
        showAlertModal(
          '喵～太棒啦，连满 3 个番茄！',
          '你已完成 3 个 25 分钟专注，点击开始休息，蓝猫就会出门散步，陪你放松 20 分钟～',
          '开始 20 分钟大休息'
        );
        playMeow(3);
        sendNotification('喵～满 3 个番茄啦！', '休息 20 分钟吧～');
      } else {
        nextPendingMode = 'shortBreak';
        if (window.CabinScene) {
          window.CabinScene.triggerMeowAlert('喵～25 分钟到啦，去休息 5 分钟吧！');
        }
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
      if (window.CabinScene) {
        window.CabinScene.triggerMeowAlert('喵～大休息结束啦，叫我回来开始新一轮吧！');
      }
      showAlertModal(
        '喵～大休息结束啦！',
        '精力满格，点击下方按钮或木屋中央，蓝猫就会跑回来陪你新一轮专注～',
        '呼唤猫猫开始专注'
      );
      playMeow(2);
      sendNotification('喵～大休息结束啦！', '准备开始新一轮专注。');
    } else {
      nextPendingMode = 'focus';
      if (window.CabinScene) {
        window.CabinScene.triggerMeowAlert('喵～5 分钟休息结束，准备好了叫我回来～');
      }
      showAlertModal(
        '喵～5 分钟休息结束！',
        '回到节奏里，点击下方按钮或木屋中央开始下一个 25 分钟专注吧～',
        '呼唤猫猫继续专注'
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

  function startFocusFromInteraction() {
    unlockAudio();
    if (state.mode !== 'focus') {
      switchMode('focus', { autoReset: true, syncCat: false });
    }
    if (!state.isRunning) {
      if (state.remainingMs <= 0) {
        state.remainingMs = getModeDurationMs('focus');
      }
      state.targetEndTime = Date.now() + state.remainingMs;
      state.isRunning = true;
      startTicker();
    }
    if (window.CabinScene) {
      window.CabinScene.setEnvironment('focus');
      window.CabinScene.callCatIn();
    }
    saveState();
    renderTimer();
  }

  function toggleStartPause() {
    unlockAudio();
    if (state.isRunning) {
      state.remainingMs = Math.max(0, state.targetEndTime - Date.now());
      state.isRunning = false;
      state.targetEndTime = null;
      stopTicker();
      if (window.CabinScene && state.mode === 'focus') {
        window.CabinScene.setPaused(true);
      }
    } else {
      if (state.remainingMs <= 0) {
        state.remainingMs = getModeDurationMs(state.mode);
      }
      state.targetEndTime = Date.now() + state.remainingMs;
      state.isRunning = true;
      startTicker();
      if (window.CabinScene) {
        window.CabinScene.setEnvironment(state.mode);
        if (state.mode === 'focus') {
          window.CabinScene.callCatIn();
        } else {
          window.CabinScene.sendCatOut();
        }
      }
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
    if (window.CabinScene) {
      if (state.mode === 'focus') {
        window.CabinScene.setPaused(false);
        window.CabinScene.showBubble('已重置计时，随时可以重新开始喵～', 2000);
      } else {
        window.CabinScene.sendCatOut();
      }
    }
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
      showToast('已切回专注模式，点木屋中央叫猫猫回来');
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
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="square">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
      `;
      checkBtn.addEventListener('click', () => {
        todo.done = !todo.done;
        if (todo.done && state.activeTodoId === todo.id) {
          state.activeTodoId = null;
        }
        if (todo.done && window.CabinScene && window.CabinScene.getState() === 'focus_idle') {
          window.CabinScene.showBubble('又搞定一件待办！太厉害啦喵～', 2400);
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
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square">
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

  // Scene switcher buttons (Sky / Ocean / Snow)
  el.sceneButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextTheme = btn.dataset.scene;
      if (!SCENE_NAMES[nextTheme] || nextTheme === state.settings.sceneTheme) return;
      state.settings.sceneTheme = nextTheme;
      if (window.CabinScene) {
        window.CabinScene.setSceneTheme(nextTheme);
      }
      saveState();
      renderTimer();
      showToast(`已切换至「${SCENE_NAMES[nextTheme]}」场景`);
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
    if (window.CabinScene) {
      window.CabinScene.triggerMeowAlert('喵～声音已就绪，陪你一起专注！');
    }
    showToast('喵～声音已就绪');
  });

  el.modalMeowBtn.addEventListener('click', () => {
    playMeow(1);
    showToast('喵～试听中');
  });

  el.alertActionBtn.addEventListener('click', () => {
    const nextMode = nextPendingMode || 'focus';
    hideAlertModal();
    if (nextMode === 'focus') {
      startFocusFromInteraction();
    } else {
      switchMode(nextMode);
      toggleStartPause();
    }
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
      done: false,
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

  // Initialize pixel cabin stage
  if (window.CabinScene && el.cabinCanvas) {
    const initialTheme = SCENE_NAMES[state.settings.sceneTheme] ? state.settings.sceneTheme : 'sky';
    state.settings.sceneTheme = initialTheme;
    window.CabinScene.init(el.cabinCanvas, el.catBubble, el.cabinHint, {
      onRequestStartFocus: startFocusFromInteraction,
      onCatInteract: (kind) => {
        unlockAudio();
        if (kind === 'purr') {
          playPurr();
        } else {
          playMeow(1);
        }
      },
    });
    window.CabinScene.setSceneTheme(initialTheme);
    window.CabinScene.setEnvironment(state.mode);
  }

  // Resume running timer on page reload
  if (state.isRunning && state.targetEndTime) {
    const left = state.targetEndTime - Date.now();
    if (left <= 0) {
      completeCurrentPhase();
    } else {
      state.remainingMs = left;
      startTicker();
      if (window.CabinScene) {
        if (state.mode === 'focus') {
          window.CabinScene.callCatIn({ instant: true });
        } else {
          window.CabinScene.sendCatOut({ instant: true });
        }
      }
    }
  } else {
    state.isRunning = false;
    state.targetEndTime = null;
    if (window.CabinScene && state.mode !== 'focus') {
      window.CabinScene.sendCatOut({ instant: true });
    }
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
