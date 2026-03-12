/* ============================================
   渲染进程 - 交互逻辑 + 番茄钟 + Agent 集成
   ============================================ */

const { ipcRenderer } = require('electron');

// ============================================
//  初始化核心对象
// ============================================
const pet = new Pet();
const svgElement = document.getElementById('pet-svg');
const animator = new PetAnimator(svgElement);
const pomo = new PomodoroTimer();
const agent = new Agent();

// DOM 元素
const petSprite = document.getElementById('pet-sprite');
const speechBubble = document.getElementById('speech-bubble');
const bubbleText = document.getElementById('bubble-text');
const statusBars = document.getElementById('status-bars');
const stateLabel = document.getElementById('state-label');
const contextMenu = document.getElementById('context-menu');
const effectsLayer = document.getElementById('effects-layer');
const hoverToolbar = document.getElementById('hover-toolbar');

// 番茄钟 DOM
const pomoTimer = document.getElementById('pomo-timer');
const pomoStartBtn = document.getElementById('pomo-start-btn');
const pomoPauseBtn = document.getElementById('pomo-pause-btn');
const pomoStopBtn = document.getElementById('pomo-stop-btn');
const pomoPhaseLabel = document.getElementById('pomo-phase-label');
const pomoPhaseEmoji = document.getElementById('pomo-phase-emoji');
const pomoCount = document.getElementById('pomo-count');
const reminderToast = document.getElementById('reminder-toast');
const reminderToastText = document.getElementById('reminder-toast-text');

// 聊天 DOM
const chatPanel = document.getElementById('chat-panel');
const chatMessages = document.getElementById('chat-messages');
const chatInput = document.getElementById('chat-input');
const chatSendBtn = document.getElementById('chat-send-btn');
const chatCloseBtn = document.getElementById('chat-close-btn');
const chatClearBtn = document.getElementById('chat-clear-btn');

// 设置 DOM
const settingsPanel = document.getElementById('settings-panel');
const settingsCloseBtn = document.getElementById('settings-close-btn');
const settingsSaveBtn = document.getElementById('settings-save-btn');
const settingsProvider = document.getElementById('settings-provider');

let bubbleTimeout = null;
let statusVisible = false;
let statusTimeout = null;
let toastTimeout = null;
let pomoActive = false;

// ============================================
//  Agent 初始化 — 注册工具
// ============================================

agent.loadConfig();

// 注册所有工具
const toolModules = {
  open_app: require('./tools/app-launcher'),
  search_files: require('./tools/file-search'),
  clipboard: require('./tools/clipboard'),
  notes: require('./tools/notes'),
  system_info: require('./tools/system-info'),
  set_reminder: require('./tools/reminder'),
};

for (const [name, mod] of Object.entries(toolModules)) {
  agent.registerTool(name, mod.definition, mod.handler);
}

// 设置提醒回调
toolModules.set_reminder.setReminderCallback((message) => {
  showToast(`⏰ ${message}`);
  showBubble(`⏰ ${message}`);
  pet.setState('resting');
  setTimeout(() => {
    if (!pomoActive || pomo.phase !== 'work') {
      pet.setState('idle');
    } else {
      pet.setState('studying');
    }
  }, 5000);
});

// Agent 回调
agent.onThinking = () => {
  addTypingIndicator();
  pet.triggerMessage('让我想想...');
};

agent.onToolCall = (name, args) => {
  const toolEmoji = {
    open_app: '🚀', search_files: '🔍', clipboard: '📋',
    notes: '📝', system_info: '🖥️', set_reminder: '⏰',
  };
  showBubble(`${toolEmoji[name] || '🔧'} 正在执行...`);
};

agent.onResponse = (text) => {
  removeTypingIndicator();
  addChatMessage(text, 'bot');
  showBubble(text.substring(0, 30) + (text.length > 30 ? '...' : ''));
};

agent.onError = (error) => {
  removeTypingIndicator();
  addChatMessage(error, 'bot');
};

// ============================================
//  宠物回调
// ============================================

pet.onStateChange = (newState, oldState) => {
  petSprite.className = `state-${newState}`;
  animator.setState(newState);
  stateLabel.textContent = pet.getStateLabel();
};

pet.onStatsChange = (stats) => {
  document.getElementById('hunger-bar').style.width = stats.hunger + '%';
  document.getElementById('energy-bar').style.width = stats.energy + '%';
  document.getElementById('knowledge-bar').style.width = stats.knowledge + '%';
  document.getElementById('happiness-bar').style.width = stats.happiness + '%';
};

pet.onMessage = (text) => {
  showBubble(text);
};

// ============================================
//  UI 工具函数
// ============================================

function showBubble(text) {
  clearTimeout(bubbleTimeout);
  bubbleText.textContent = text;
  speechBubble.classList.remove('hidden');
  speechBubble.style.animation = 'none';
  speechBubble.offsetHeight;
  speechBubble.style.animation = '';
  bubbleTimeout = setTimeout(() => speechBubble.classList.add('hidden'), 3000);
}

function toggleStatus() {
  clearTimeout(statusTimeout);
  if (statusVisible) {
    statusBars.classList.add('hidden');
    statusVisible = false;
  } else {
    statusBars.classList.remove('hidden');
    statusVisible = true;
    pet.onStatsChange({ ...pet.stats });
    statusTimeout = setTimeout(() => {
      statusBars.classList.add('hidden');
      statusVisible = false;
    }, 5000);
  }
}

function showToast(text) {
  clearTimeout(toastTimeout);
  reminderToastText.textContent = text;
  reminderToast.classList.remove('hidden');
  reminderToast.style.animation = 'none';
  reminderToast.offsetHeight;
  reminderToast.style.animation = '';
  toastTimeout = setTimeout(() => reminderToast.classList.add('hidden'), 4000);
}

// ============================================
//  聊天面板
// ============================================

function toggleChat() {
  chatPanel.classList.toggle('hidden');
  settingsPanel.classList.add('hidden');
  if (!chatPanel.classList.contains('hidden')) {
    chatInput.focus();
  }
}

function addChatMessage(text, type) {
  const msg = document.createElement('div');
  msg.className = `chat-msg ${type === 'bot' ? 'bot-msg' : 'user-msg'}`;
  msg.innerHTML = `
    <span class="msg-avatar">${type === 'bot' ? '🐶' : '👤'}</span>
    <div class="msg-content">${escapeHtml(text)}</div>
  `;
  chatMessages.appendChild(msg);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function addTypingIndicator() {
  removeTypingIndicator();
  const indicator = document.createElement('div');
  indicator.className = 'chat-msg bot-msg';
  indicator.id = 'typing-indicator';
  indicator.innerHTML = `
    <span class="msg-avatar">🐶</span>
    <div class="msg-content typing-indicator">
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
    </div>
  `;
  chatMessages.appendChild(indicator);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function removeTypingIndicator() {
  const indicator = document.getElementById('typing-indicator');
  if (indicator) indicator.remove();
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

async function sendMessage() {
  const text = chatInput.value.trim();
  if (!text) return;

  chatInput.value = '';
  addChatMessage(text, 'user');

  await agent.chat(text);
}

chatSendBtn.addEventListener('click', sendMessage);
chatInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

chatCloseBtn.addEventListener('click', () => chatPanel.classList.add('hidden'));
chatClearBtn.addEventListener('click', () => {
  agent.clearHistory();
  chatMessages.innerHTML = `
    <div class="chat-msg bot-msg">
      <span class="msg-avatar">🐶</span>
      <div class="msg-content">汪！对话已清空~ 有什么需要帮忙的吗？</div>
    </div>
  `;
});

// ============================================
//  设置面板
// ============================================

function toggleSettings() {
  settingsPanel.classList.toggle('hidden');
  chatPanel.classList.add('hidden');
  if (!settingsPanel.classList.contains('hidden')) {
    loadSettingsUI();
  }
}

function loadSettingsUI() {
  settingsProvider.value = agent.config.provider;
  document.getElementById('settings-apikey').value = agent.config.openai.apiKey;
  document.getElementById('settings-baseurl').value = agent.config.openai.baseUrl;
  document.getElementById('settings-model').value = agent.config.openai.model;
  document.getElementById('settings-ollama-url').value = agent.config.ollama.baseUrl;
  document.getElementById('settings-ollama-model').value = agent.config.ollama.model;
  updateProviderUI();
}

function updateProviderUI() {
  const isOpenAI = settingsProvider.value === 'openai';
  document.getElementById('openai-settings').classList.toggle('hidden', !isOpenAI);
  document.getElementById('ollama-settings').classList.toggle('hidden', isOpenAI);
}

settingsProvider.addEventListener('change', updateProviderUI);

settingsSaveBtn.addEventListener('click', () => {
  agent.config.provider = settingsProvider.value;
  agent.config.openai.apiKey = document.getElementById('settings-apikey').value;
  agent.config.openai.baseUrl = document.getElementById('settings-baseurl').value;
  agent.config.openai.model = document.getElementById('settings-model').value;
  agent.config.ollama.baseUrl = document.getElementById('settings-ollama-url').value;
  agent.config.ollama.model = document.getElementById('settings-ollama-model').value;
  agent.saveConfig();
  settingsPanel.classList.add('hidden');
  showBubble('⚙️ 设置已保存！');
});

settingsCloseBtn.addEventListener('click', () => settingsPanel.classList.add('hidden'));

// ============================================
//  番茄钟逻辑
// ============================================

pomo.onTick = (timeRemaining, phase) => {
  pomoTimer.textContent = PomodoroTimer.formatTime(timeRemaining);
};

pomo.onPhaseChange = (phase) => {
  pomoPhaseLabel.textContent = pomo.getPhaseLabel();
  pomoPhaseEmoji.textContent = pomo.getPhaseEmoji();
  pomoTimer.className = 'pomo-timer';
  if (phase === 'break') pomoTimer.classList.add('phase-break');
  if (phase === 'longBreak') pomoTimer.classList.add('phase-longBreak');

  if (phase === 'work') {
    pomoActive = true;
    pet.setState('studying');
    showBubble('🍅 开始专注！加油！');
    hoverToolbar.classList.add('toolbar-pinned');
  } else if (phase === 'break') {
    pet.setState('resting');
    showBubble('☕ 休息一下吧~');
    showToast('☕ 短休息 5 分钟');
  } else if (phase === 'longBreak') {
    pet.setState('playing');
    showBubble('🌴 辛苦了！好好休息！');
    showToast('🌴 长休息 15 分钟！');
  } else if (phase === 'idle') {
    pomoActive = false;
    pet.setState('idle');
    pomoTimer.textContent = '25:00';
    hoverToolbar.classList.remove('toolbar-pinned');
  }
  updatePomoButtons();
};

pomo.onComplete = (count) => {
  pomoCount.textContent = `🍅 × ${count}`;
  showBubble(`🎉 完成了第 ${count} 个番茄！`);
  spawnEffect('🍅', 180, 200, 5);
};

pomo.onReminder = (reminder) => {
  const stateMap = { water: 'drinking', rest: 'resting', eyes: 'resting' };
  const messageMap = {
    water: '💧 主人该喝水啦！', rest: '🧘 主人休息一下吧！',
    eyes: '👀 看看远处，保护眼睛！',
  };
  showToast(messageMap[reminder.id] || reminder.label);
  showBubble(messageMap[reminder.id] || reminder.label);
  const prevState = pet.state;
  pet.setState(stateMap[reminder.id] || 'resting');
  setTimeout(() => {
    if (pomoActive && pomo.phase === 'work') pet.setState('studying');
    else pet.setState('idle');
  }, 5000);
};

function updatePomoButtons() {
  if (pomo.isRunning && !pomo.isPaused) {
    pomoStartBtn.classList.add('hidden');
    pomoPauseBtn.classList.remove('hidden');
  } else {
    pomoStartBtn.classList.remove('hidden');
    pomoPauseBtn.classList.add('hidden');
  }
}

pomoStartBtn.addEventListener('click', (e) => { e.stopPropagation(); pomo.start(); updatePomoButtons(); });
pomoPauseBtn.addEventListener('click', (e) => { e.stopPropagation(); pomo.pause(); updatePomoButtons(); showBubble('⏸ 暂停啦~'); });
pomoStopBtn.addEventListener('click', (e) => { e.stopPropagation(); pomo.stop(); pomoActive = false; updatePomoButtons(); showBubble('⏹ 结束番茄钟~'); });

document.getElementById('reminder-water').addEventListener('change', () => pomo.toggleReminder('water'));
document.getElementById('reminder-rest').addEventListener('change', () => pomo.toggleReminder('rest'));
document.getElementById('reminder-eyes').addEventListener('change', () => pomo.toggleReminder('eyes'));

// ============================================
//  基础交互
// ============================================

let isDragging = false;
let dragStartX = 0;
let dragStartY = 0;

petSprite.addEventListener('mousedown', (e) => {
  if (e.button === 0) {
    isDragging = true;
    dragStartX = e.screenX;
    dragStartY = e.screenY;
    e.preventDefault();
  }
});

document.addEventListener('mousemove', (e) => {
  if (isDragging) {
    const deltaX = e.screenX - dragStartX;
    const deltaY = e.screenY - dragStartY;
    dragStartX = e.screenX;
    dragStartY = e.screenY;
    ipcRenderer.send('window-move', { deltaX, deltaY });
  }
});

document.addEventListener('mouseup', () => { isDragging = false; });

petSprite.addEventListener('dblclick', (e) => {
  pet.petDog();
  spawnHearts(e.clientX, e.clientY);
});

// 右键菜单
petSprite.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  contextMenu.style.left = e.clientX + 'px';
  contextMenu.style.top = e.clientY + 'px';
  contextMenu.classList.remove('hidden');
  contextMenu.style.animation = 'none';
  contextMenu.offsetHeight;
  contextMenu.style.animation = '';
});

document.addEventListener('click', (e) => {
  if (!contextMenu.contains(e.target)) contextMenu.classList.add('hidden');
});

document.querySelectorAll('.menu-item').forEach((item) => {
  item.addEventListener('click', () => {
    const state = item.dataset.state;
    const action = item.dataset.action;

    if (state) {
      if (pomoActive && pomo.phase === 'work') {
        showBubble('🍅 现在在专注呢！');
      } else {
        pet.setState(state);
      }
    } else if (action === 'pet') {
      pet.petDog();
      spawnHearts(180, 300);
    } else if (action === 'status') {
      toggleStatus();
    } else if (action === 'chat') {
      toggleChat();
    } else if (action === 'settings') {
      toggleSettings();
    }

    contextMenu.classList.add('hidden');
  });
});

// ============================================
//  特效
// ============================================

function spawnHearts(x, y) {
  for (let i = 0; i < 5; i++) {
    setTimeout(() => {
      const heart = document.createElement('div');
      heart.className = 'particle heart-particle';
      heart.textContent = '❤️';
      heart.style.left = (x + (Math.random() - 0.5) * 40) + 'px';
      heart.style.top = (y + (Math.random() - 0.5) * 20) + 'px';
      heart.style.fontSize = (12 + Math.random() * 10) + 'px';
      effectsLayer.appendChild(heart);
      setTimeout(() => heart.remove(), 1200);
    }, i * 100);
  }
}

function spawnEffect(emoji, x, y, count = 3) {
  for (let i = 0; i < count; i++) {
    setTimeout(() => {
      const p = document.createElement('div');
      p.className = 'particle';
      p.textContent = emoji;
      p.style.left = (x + (Math.random() - 0.5) * 60) + 'px';
      p.style.top = (y + (Math.random() - 0.5) * 30) + 'px';
      effectsLayer.appendChild(p);
      setTimeout(() => p.remove(), 1500);
    }, i * 150);
  }
}

// IPC
ipcRenderer.on('set-state', (event, state) => {
  if (pomoActive && pomo.phase === 'work') {
    showBubble('🍅 正在专注中~');
  } else {
    pet.setState(state);
  }
});

// ============================================
//  启动
// ============================================
pet.start();
pet.onStatsChange({ ...pet.stats });
