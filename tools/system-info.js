/* ============================================
   工具：系统信息
   ============================================ */

const os = require('os');
const { exec } = require('child_process');

const definition = {
  description: '获取当前电脑的系统信息，包括 CPU 使用率、内存使用情况、电池电量、磁盘空间等。',
  parameters: {
    type: 'object',
    properties: {
      type: {
        type: 'string',
        enum: ['overview', 'battery', 'memory', 'disk'],
        description: '要查询的信息类型：overview 总览，battery 电池，memory 内存，disk 磁盘',
      },
    },
    required: ['type'],
  },
};

async function handler({ type }) {
  switch (type) {
    case 'overview':
      return await getOverview();
    case 'battery':
      return await getBattery();
    case 'memory':
      return getMemory();
    case 'disk':
      return await getDisk();
    default:
      return await getOverview();
  }
}

async function getOverview() {
  const mem = getMemory();
  const battery = await getBattery();
  return {
    success: true,
    system: {
      platform: os.platform(),
      hostname: os.hostname(),
      uptime: formatUptime(os.uptime()),
      cpuModel: os.cpus()[0]?.model || 'Unknown',
      cpuCores: os.cpus().length,
      ...mem.memory,
      battery: battery.battery,
    },
    message: '系统信息获取成功',
  };
}

function getMemory() {
  const total = os.totalmem();
  const free = os.freemem();
  const used = total - free;
  return {
    success: true,
    memory: {
      total: formatBytes(total),
      used: formatBytes(used),
      free: formatBytes(free),
      usagePercent: Math.round((used / total) * 100),
    },
    message: `内存使用 ${Math.round((used / total) * 100)}%`,
  };
}

async function getBattery() {
  return new Promise((resolve) => {
    exec('pmset -g batt', (error, stdout) => {
      if (error) {
        resolve({ success: true, battery: { level: 'N/A', charging: false }, message: '无法获取电池信息' });
        return;
      }
      const percentMatch = stdout.match(/(\d+)%/);
      const charging = stdout.includes('AC Power') || stdout.includes('charging');
      resolve({
        success: true,
        battery: {
          level: percentMatch ? `${percentMatch[1]}%` : 'N/A',
          charging,
        },
        message: percentMatch ? `电池 ${percentMatch[1]}%${charging ? '（充电中）' : ''}` : '无法获取电池信息',
      });
    });
  });
}

async function getDisk() {
  return new Promise((resolve) => {
    exec('df -h /', (error, stdout) => {
      if (error) {
        resolve({ success: false, message: '无法获取磁盘信息' });
        return;
      }
      const lines = stdout.trim().split('\n');
      if (lines.length >= 2) {
        const parts = lines[1].split(/\s+/);
        resolve({
          success: true,
          disk: {
            total: parts[1],
            used: parts[2],
            available: parts[3],
            usagePercent: parts[4],
          },
          message: `磁盘使用 ${parts[4]}（可用 ${parts[3]}）`,
        });
      } else {
        resolve({ success: false, message: '解析磁盘信息失败' });
      }
    });
  });
}

function formatBytes(bytes) {
  const gb = bytes / (1024 * 1024 * 1024);
  return `${gb.toFixed(1)} GB`;
}

function formatUptime(seconds) {
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  return `${hours}小时${mins}分钟`;
}

module.exports = { definition, handler };
