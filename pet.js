/* ============================================
   宠物核心逻辑 - 状态机与属性系统
   ============================================ */

class Pet {
  constructor() {
    // 属性值 (0-100)
    this.stats = {
      hunger: 80,    // 饱食度
      energy: 90,    // 精力值
      knowledge: 30, // 知识值
      happiness: 70, // 快乐值
    };

    // 当前状态
    this.state = 'idle';
    this.previousState = 'idle';

    // 状态配置
    this.stateConfig = {
      idle: {
        label: '💤 发呆中...',
        messages: ['汪~', '主人在忙吗？', '好无聊啊~', '想出去玩！', '嘿嘿~'],
        statChanges: { hunger: -0.3, energy: 0.1, happiness: -0.1 },
      },
      eating: {
        label: '🍖 吃饭中...',
        messages: ['好好吃！', '嗷呜嗷呜~', '肉骨头真香！', '还想再吃！'],
        statChanges: { hunger: 1.5, energy: 0.2, happiness: 0.3 },
        duration: 8000,
      },
      sleeping: {
        label: '😴 睡觉中...',
        messages: ['Zzz...', '做了个好梦~', '呼噜噜~'],
        statChanges: { hunger: -0.2, energy: 1.2, happiness: 0.1 },
        duration: 15000,
      },
      studying: {
        label: '📚 学习中...',
        messages: ['在看书呢！', '学到新东西了！', '这个好难啊...', '原来如此！'],
        statChanges: { hunger: -0.3, energy: -0.4, knowledge: 1.0, happiness: -0.1 },
        duration: 12000,
      },
      playing: {
        label: '🎮 玩耍中...',
        messages: ['太好玩了！', '汪汪汪！', '再来一次！', '好开心！', '接飞盘！'],
        statChanges: { hunger: -0.5, energy: -0.6, happiness: 1.5 },
        duration: 10000,
      },
      walking: {
        label: '🐾 散步中...',
        messages: ['这边有什么？', '空气真好~', '汪！发现新东西！'],
        statChanges: { hunger: -0.4, energy: -0.3, happiness: 0.5 },
        duration: 8000,
      },
      drinking: {
        label: '💧 喝水中...',
        messages: ['咕嘟咕嘟~', '水好好喝！', '补充水分！', '喝完啦~'],
        statChanges: { energy: 0.3, happiness: 0.2 },
        duration: 5000,
      },
      resting: {
        label: '🧘 休息中...',
        messages: ['伸个懒腰~', '休息一下好舒服', '放松放松~', '看看远处~'],
        statChanges: { energy: 0.8, happiness: 0.4 },
        duration: 6000,
      },
    };

    // 计时器
    this.statTimer = null;
    this.autoStateTimer = null;
    this.stateEndTimer = null;
    this.messageTimer = null;

    // 回调
    this.onStateChange = null;
    this.onStatsChange = null;
    this.onMessage = null;
  }

  start() {
    // 每秒更新属性
    this.statTimer = setInterval(() => this.updateStats(), 1000);

    // 每30秒检查是否需要自动切换状态
    this.autoStateTimer = setInterval(() => this.autoDecide(), 30000);

    // 定时随机说话
    this.scheduleMessage();

    this.setState('idle');
  }

  stop() {
    clearInterval(this.statTimer);
    clearInterval(this.autoStateTimer);
    clearTimeout(this.stateEndTimer);
    clearTimeout(this.messageTimer);
  }

  setState(newState) {
    if (this.state === newState) return;

    this.previousState = this.state;
    this.state = newState;

    // 清除之前的状态结束计时器
    clearTimeout(this.stateEndTimer);

    // 如果状态有持续时间，设置自动回到 idle
    const config = this.stateConfig[newState];
    if (config.duration) {
      this.stateEndTimer = setTimeout(() => {
        this.setState('idle');
      }, config.duration);
    }

    if (this.onStateChange) {
      this.onStateChange(newState, this.previousState);
    }

    // 状态切换时说一句话
    this.sayRandom();
  }

  updateStats() {
    const config = this.stateConfig[this.state];
    if (!config) return;

    const changes = config.statChanges;
    for (const [key, delta] of Object.entries(changes)) {
      if (this.stats[key] !== undefined) {
        this.stats[key] = Math.max(0, Math.min(100, this.stats[key] + delta));
      }
    }

    if (this.onStatsChange) {
      this.onStatsChange({ ...this.stats });
    }
  }

  autoDecide() {
    // 只在 idle 状态下自动决策
    if (this.state !== 'idle') return;

    const { hunger, energy, knowledge, happiness } = this.stats;

    // 按优先级判断
    if (hunger < 20) {
      this.setState('eating');
      this.triggerMessage('好饿啊...要吃东西！');
    } else if (energy < 20) {
      this.setState('sleeping');
      this.triggerMessage('好困...要睡觉了...');
    } else if (happiness < 20) {
      this.setState('playing');
      this.triggerMessage('好无聊...想玩！');
    } else if (knowledge < 30 && energy > 50) {
      this.setState('studying');
      this.triggerMessage('去看看书吧~');
    } else if (Math.random() < 0.3) {
      // 30% 概率随机行动
      const actions = ['walking', 'playing'];
      const randomAction = actions[Math.floor(Math.random() * actions.length)];
      this.setState(randomAction);
    }
  }

  sayRandom() {
    const config = this.stateConfig[this.state];
    if (!config || !config.messages) return;

    const msg = config.messages[Math.floor(Math.random() * config.messages.length)];
    this.triggerMessage(msg);
  }

  triggerMessage(text) {
    if (this.onMessage) {
      this.onMessage(text);
    }
  }

  scheduleMessage() {
    const delay = 10000 + Math.random() * 20000; // 10-30秒随机说话
    this.messageTimer = setTimeout(() => {
      this.sayRandom();
      this.scheduleMessage();
    }, delay);
  }

  // 摸摸宠物
  petDog() {
    this.stats.happiness = Math.min(100, this.stats.happiness + 5);
    const responses = ['汪~♥', '好舒服~', '嘿嘿嘿~', '再摸摸！', '尾巴摇摇~'];
    this.triggerMessage(responses[Math.floor(Math.random() * responses.length)]);

    if (this.onStatsChange) {
      this.onStatsChange({ ...this.stats });
    }
  }

  getStateLabel() {
    return this.stateConfig[this.state]?.label || '';
  }
}

// Export for use in renderer
if (typeof module !== 'undefined') {
  module.exports = Pet;
}
