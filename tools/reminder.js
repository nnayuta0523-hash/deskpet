/* ============================================
   工具：定时提醒（Agent 版）
   ============================================ */

const timers = new Map();

const definition = {
  description: '设置一个定时提醒，到时间后弹出通知。可以设置分钟数和提醒内容。',
  parameters: {
    type: 'object',
    properties: {
      minutes: {
        type: 'number',
        description: '多少分钟后提醒',
      },
      message: {
        type: 'string',
        description: '提醒内容',
      },
    },
    required: ['minutes', 'message'],
  },
};

// 提醒回调（由 renderer 设置）
let onReminderTrigger = null;

function setReminderCallback(callback) {
  onReminderTrigger = callback;
}

async function handler({ minutes, message }) {
  if (minutes <= 0 || minutes > 1440) {
    return { success: false, message: '提醒时间须在 1-1440 分钟之间' };
  }

  const id = Date.now();
  const triggerAt = new Date(Date.now() + minutes * 60 * 1000);

  const timer = setTimeout(() => {
    if (onReminderTrigger) {
      onReminderTrigger(message);
    }
    timers.delete(id);
  }, minutes * 60 * 1000);

  timers.set(id, { message, timer, triggerAt });

  return {
    success: true,
    id,
    triggerAt: triggerAt.toLocaleTimeString('zh-CN'),
    message: `已设置提醒：${minutes}分钟后（${triggerAt.toLocaleTimeString('zh-CN')}）提醒"${message}"`,
  };
}

module.exports = { definition, handler, setReminderCallback };
