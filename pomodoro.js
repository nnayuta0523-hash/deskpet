/* ============================================
   番茄钟 & 定时提醒系统
   ============================================ */

class PomodoroTimer {
  constructor() {
    // 番茄钟配置（秒）
    this.workDuration = 25 * 60;   // 25分钟工作
    this.breakDuration = 5 * 60;   // 5分钟休息
    this.longBreakDuration = 15 * 60; // 15分钟长休息（每4轮）

    // 状态
    this.isRunning = false;
    this.isPaused = false;
    this.phase = 'idle'; // idle | work | break | longBreak
    this.timeRemaining = 0;
    this.completedPomos = 0;
    this.timer = null;

    // 提醒系统
    this.reminders = [];
    this.reminderTimers = [];
    this.defaultReminders = [
      { id: 'water', label: '💧 喝水', interval: 30 * 60, enabled: true },  // 30分钟
      { id: 'rest', label: '🧘 休息一下', interval: 45 * 60, enabled: true }, // 45分钟
      { id: 'eyes', label: '👀 看看远处', interval: 20 * 60, enabled: true }, // 20分钟
    ];

    // 回调
    this.onTick = null;        // (timeRemaining, phase) => void
    this.onPhaseChange = null; // (phase) => void
    this.onReminder = null;    // (reminder) => void
    this.onComplete = null;    // (completedPomos) => void
  }

  // ---- 番茄钟控制 ----

  start() {
    if (this.isRunning && !this.isPaused) return;

    if (this.isPaused) {
      // 继续
      this.isPaused = false;
    } else {
      // 全新开始
      this.phase = 'work';
      this.timeRemaining = this.workDuration;
    }

    this.isRunning = true;

    if (this.onPhaseChange) {
      this.onPhaseChange(this.phase);
    }

    this.timer = setInterval(() => this.tick(), 1000);

    // 启动提醒
    this.startReminders();
  }

  pause() {
    if (!this.isRunning || this.isPaused) return;
    this.isPaused = true;
    clearInterval(this.timer);
    this.timer = null;
  }

  stop() {
    this.isRunning = false;
    this.isPaused = false;
    this.phase = 'idle';
    this.timeRemaining = 0;
    clearInterval(this.timer);
    this.timer = null;

    this.stopReminders();

    if (this.onPhaseChange) {
      this.onPhaseChange('idle');
    }
    if (this.onTick) {
      this.onTick(0, 'idle');
    }
  }

  reset() {
    this.completedPomos = 0;
    this.stop();
  }

  tick() {
    if (this.timeRemaining > 0) {
      this.timeRemaining--;

      if (this.onTick) {
        this.onTick(this.timeRemaining, this.phase);
      }
    } else {
      // 时间到，切换阶段
      this.switchPhase();
    }
  }

  switchPhase() {
    clearInterval(this.timer);
    this.timer = null;

    if (this.phase === 'work') {
      this.completedPomos++;

      if (this.onComplete) {
        this.onComplete(this.completedPomos);
      }

      // 每4个番茄钟后长休息
      if (this.completedPomos % 4 === 0) {
        this.phase = 'longBreak';
        this.timeRemaining = this.longBreakDuration;
      } else {
        this.phase = 'break';
        this.timeRemaining = this.breakDuration;
      }
    } else {
      // 休息结束，回到工作
      this.phase = 'work';
      this.timeRemaining = this.workDuration;
    }

    if (this.onPhaseChange) {
      this.onPhaseChange(this.phase);
    }

    // 自动继续
    this.timer = setInterval(() => this.tick(), 1000);
  }

  // ---- 定时提醒 ----

  startReminders() {
    this.stopReminders(); // 先清理

    this.defaultReminders.forEach(reminder => {
      if (!reminder.enabled) return;

      const timerId = setInterval(() => {
        if (this.onReminder) {
          this.onReminder({ ...reminder });
        }
      }, reminder.interval * 1000);

      this.reminderTimers.push(timerId);
    });
  }

  stopReminders() {
    this.reminderTimers.forEach(id => clearInterval(id));
    this.reminderTimers = [];
  }

  toggleReminder(reminderId) {
    const reminder = this.defaultReminders.find(r => r.id === reminderId);
    if (reminder) {
      reminder.enabled = !reminder.enabled;

      // 如果运行中，重启提醒
      if (this.isRunning) {
        this.startReminders();
      }
    }
  }

  // ---- 格式化 ----

  static formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  getPhaseLabel() {
    const labels = {
      idle: '准备开始',
      work: '🍅 专注中',
      break: '☕ 短休息',
      longBreak: '🌴 长休息',
    };
    return labels[this.phase] || '';
  }

  getPhaseEmoji() {
    const emojis = { idle: '🍅', work: '🍅', break: '☕', longBreak: '🌴' };
    return emojis[this.phase] || '🍅';
  }
}

// Export
if (typeof module !== 'undefined') {
  module.exports = PomodoroTimer;
}
