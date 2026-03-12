/* ============================================
   宠物动画系统 - SVG 小狗渲染
   ============================================ */

class PetAnimator {
  constructor(svgElement) {
    this.svg = svgElement;
    this.currentState = 'idle';
    this.animFrame = 0;
    this.animTimer = null;
  }

  setState(state) {
    this.currentState = state;
    this.animFrame = 0;
    this.render();
  }

  render() {
    const drawFn = this.getDrawFunction();
    if (drawFn) {
      drawFn.call(this);
    }
  }

  getDrawFunction() {
    const drawMap = {
      idle: this.drawIdle,
      eating: this.drawEating,
      sleeping: this.drawSleeping,
      studying: this.drawStudying,
      playing: this.drawPlaying,
      walking: this.drawWalking,
      drinking: this.drawDrinking,
      resting: this.drawResting,
    };
    return drawMap[this.currentState] || this.drawIdle;
  }

  // ---- 基础小狗身体部件 ----

  getBodyParts(options = {}) {
    const {
      bodyColor = '#D4915E',
      bellyColor = '#F5DEB3',
      earColor = '#B47A42',
      eyeOpen = true,
      mouthOpen = false,
      tongueOut = false,
      tailAngle = 15,
      headTilt = 0,
      earDroop = 0,
    } = options;

    return `
      <!-- 尾巴 -->
      <g transform="rotate(${tailAngle}, 145, 120)">
        <path d="M145,120 Q170,80 160,55" fill="none" stroke="${bodyColor}" stroke-width="8" stroke-linecap="round"/>
        <circle cx="160" cy="55" r="5" fill="${bodyColor}"/>
      </g>

      <!-- 身体 -->
      <ellipse cx="110" cy="135" rx="45" ry="35" fill="${bodyColor}"/>
      <ellipse cx="110" cy="142" rx="32" ry="22" fill="${bellyColor}"/>

      <!-- 后腿 -->
      <ellipse cx="140" cy="160" rx="12" ry="18" fill="${bodyColor}"/>
      <ellipse cx="140" cy="174" rx="10" ry="6" fill="${earColor}"/>

      <!-- 前腿 -->
      <ellipse cx="82" cy="158" rx="11" ry="20" fill="${bodyColor}"/>
      <ellipse cx="82" cy="174" rx="9" ry="6" fill="${earColor}"/>
      <ellipse cx="98" cy="158" rx="11" ry="20" fill="${bodyColor}"/>
      <ellipse cx="98" cy="174" rx="9" ry="6" fill="${earColor}"/>

      <!-- 头部 -->
      <g transform="rotate(${headTilt}, 80, 105)">
        <!-- 头 -->
        <circle cx="80" cy="100" r="30" fill="${bodyColor}"/>

        <!-- 耳朵 -->
        <g transform="rotate(${-10 - earDroop}, 60, 78)">
          <ellipse cx="55" cy="70" rx="12" ry="20" fill="${earColor}" transform="rotate(-15, 55, 70)"/>
        </g>
        <g transform="rotate(${10 + earDroop}, 100, 78)">
          <ellipse cx="105" cy="70" rx="12" ry="20" fill="${earColor}" transform="rotate(15, 105, 70)"/>
        </g>

        <!-- 脸部 -->
        <ellipse cx="80" cy="108" rx="20" ry="14" fill="${bellyColor}"/>

        <!-- 眼睛 -->
        ${eyeOpen ? `
          <circle cx="68" cy="95" r="5" fill="white"/>
          <circle cx="68" cy="95" r="3" fill="#2C1810"/>
          <circle cx="67" cy="93" r="1.2" fill="white"/>
          <circle cx="92" cy="95" r="5" fill="white"/>
          <circle cx="92" cy="95" r="3" fill="#2C1810"/>
          <circle cx="91" cy="93" r="1.2" fill="white"/>
        ` : `
          <path d="M63,95 Q68,98 73,95" fill="none" stroke="#2C1810" stroke-width="2" stroke-linecap="round"/>
          <path d="M87,95 Q92,98 97,95" fill="none" stroke="#2C1810" stroke-width="2" stroke-linecap="round"/>
        `}

        <!-- 鼻子 -->
        <ellipse cx="80" cy="104" rx="4" ry="3" fill="#2C1810"/>

        <!-- 嘴巴 -->
        ${mouthOpen ? `
          <path d="M74,110 Q80,118 86,110" fill="#FF6B6B" stroke="#2C1810" stroke-width="1.5"/>
          ${tongueOut ? `
            <ellipse cx="80" cy="117" rx="5" ry="7" fill="#FF8A9E"/>
          ` : ''}
        ` : `
          <path d="M74,109 Q77,112 80,109 Q83,112 86,109" fill="none" stroke="#2C1810" stroke-width="1.5" stroke-linecap="round"/>
        `}
      </g>
    `;
  }

  // ---- 各状态绘制 ----

  drawIdle() {
    const tailWag = Math.sin(Date.now() / 300) * 20;
    this.svg.innerHTML = `
      <g>
        ${this.getBodyParts({
          tailAngle: tailWag,
          eyeOpen: true,
        })}
      </g>
    `;

    // 尾巴摇摆动画
    clearInterval(this.animTimer);
    this.animTimer = setInterval(() => {
      const t = Math.sin(Date.now() / 300) * 20;
      const tail = this.svg.querySelector('g > g:first-child');
      if (tail) {
        tail.setAttribute('transform', `rotate(${t}, 145, 120)`);
      }
    }, 50);
  }

  drawEating() {
    clearInterval(this.animTimer);

    const drawFrame = () => {
      const chew = Math.sin(Date.now() / 150) > 0;
      this.svg.innerHTML = `
        <g>
          <!-- 食物碗 -->
          <ellipse cx="55" cy="172" rx="18" ry="6" fill="#8B4513"/>
          <rect x="37" y="164" width="36" height="8" rx="2" fill="#A0522D"/>
          <ellipse cx="55" cy="164" rx="18" ry="6" fill="#CD853F"/>
          <!-- 食物 -->
          <circle cx="50" cy="162" r="3" fill="#D4915E"/>
          <circle cx="56" cy="160" r="2.5" fill="#C4814E"/>
          <circle cx="60" cy="162" r="2" fill="#D4915E"/>

          ${this.getBodyParts({
            headTilt: chew ? 15 : 10,
            mouthOpen: chew,
            tailAngle: 25,
            eyeOpen: !chew,
          })}
        </g>
      `;
    };

    drawFrame();
    this.animTimer = setInterval(drawFrame, 200);
  }

  drawSleeping() {
    clearInterval(this.animTimer);

    this.svg.innerHTML = `
      <g>
        ${this.getBodyParts({
          eyeOpen: false,
          tailAngle: 5,
          headTilt: 10,
          earDroop: 15,
        })}

        <!-- 枕头 -->
        <ellipse cx="60" cy="120" rx="22" ry="10" fill="#B8D4E3" opacity="0.6" transform="rotate(-10, 60, 120)"/>

        <!-- Zzz -->
        <text x="115" y="70" font-size="14" fill="#7c8aff" opacity="0.8" font-weight="bold">
          <animate attributeName="opacity" values="0;1;0" dur="2s" repeatCount="indefinite"/>
          <animate attributeName="y" values="75;60" dur="2s" repeatCount="indefinite"/>
          Z
        </text>
        <text x="130" y="55" font-size="11" fill="#7c8aff" opacity="0.6" font-weight="bold">
          <animate attributeName="opacity" values="0;1;0" dur="2.5s" repeatCount="indefinite" begin="0.5s"/>
          <animate attributeName="y" values="60;45" dur="2.5s" repeatCount="indefinite" begin="0.5s"/>
          z
        </text>
        <text x="142" y="42" font-size="9" fill="#7c8aff" opacity="0.4" font-weight="bold">
          <animate attributeName="opacity" values="0;0.8;0" dur="3s" repeatCount="indefinite" begin="1s"/>
          <animate attributeName="y" values="47;32" dur="3s" repeatCount="indefinite" begin="1s"/>
          z
        </text>

        <!-- 呼吸气泡 -->
        <circle cx="70" cy="112" r="3" fill="white" opacity="0.4">
          <animate attributeName="r" values="2;4;2" dur="3s" repeatCount="indefinite"/>
          <animate attributeName="opacity" values="0.3;0.6;0.3" dur="3s" repeatCount="indefinite"/>
        </circle>
      </g>
    `;

    this.animTimer = null; // SVG animate handles it
  }

  drawStudying() {
    clearInterval(this.animTimer);

    const drawFrame = () => {
      const looking = Math.sin(Date.now() / 800) > 0;
      this.svg.innerHTML = `
        <g>
          <!-- 书本 -->
          <g transform="translate(40, 155)">
            <rect x="0" y="0" width="40" height="28" rx="2" fill="#4A90D9" transform="rotate(-5, 20, 14)"/>
            <rect x="2" y="2" width="36" height="24" rx="1" fill="#F5F5DC" transform="rotate(-5, 20, 14)"/>
            <line x1="20" y1="3" x2="20" y2="25" stroke="#DDD" stroke-width="1" transform="rotate(-5, 20, 14)"/>
            <!-- 文字线条 -->
            <line x1="6" y1="8" x2="17" y2="8" stroke="#AAA" stroke-width="1" transform="rotate(-5, 20, 14)"/>
            <line x1="6" y1="12" x2="16" y2="12" stroke="#AAA" stroke-width="1" transform="rotate(-5, 20, 14)"/>
            <line x1="6" y1="16" x2="15" y2="16" stroke="#AAA" stroke-width="1" transform="rotate(-5, 20, 14)"/>
            <line x1="23" y1="8" x2="34" y2="8" stroke="#AAA" stroke-width="1" transform="rotate(-5, 20, 14)"/>
            <line x1="23" y1="12" x2="33" y2="12" stroke="#AAA" stroke-width="1" transform="rotate(-5, 20, 14)"/>
          </g>

          <!-- 眼镜 -->
          ${this.getBodyParts({
            headTilt: looking ? -5 : 5,
            eyeOpen: true,
            tailAngle: 5,
          })}

          <!-- 小眼镜 -->
          <circle cx="68" cy="95" r="7" fill="none" stroke="#333" stroke-width="1.5" opacity="0.7"/>
          <circle cx="92" cy="95" r="7" fill="none" stroke="#333" stroke-width="1.5" opacity="0.7"/>
          <line x1="75" y1="95" x2="85" y2="95" stroke="#333" stroke-width="1.5" opacity="0.7"/>

          ${looking ? `
            <!-- 思考泡泡 -->
            <circle cx="120" cy="65" r="3" fill="white" opacity="0.7"/>
            <circle cx="128" cy="55" r="5" fill="white" opacity="0.7"/>
            <text x="122" y="42" font-size="12">💡</text>
          ` : ''}
        </g>
      `;
    };

    drawFrame();
    this.animTimer = setInterval(drawFrame, 1000);
  }

  drawPlaying() {
    clearInterval(this.animTimer);

    let frame = 0;
    const drawFrame = () => {
      frame++;
      const jump = Math.abs(Math.sin(Date.now() / 200)) * 20;
      const tongueOut = frame % 3 !== 0;

      this.svg.innerHTML = `
        <g transform="translate(0, ${-jump})">
          ${this.getBodyParts({
            eyeOpen: true,
            mouthOpen: true,
            tongueOut: tongueOut,
            tailAngle: Math.sin(Date.now() / 100) * 30,
            headTilt: Math.sin(Date.now() / 300) * 5,
          })}
        </g>

        <!-- 飞盘 -->
        <g transform="translate(${50 + Math.sin(Date.now() / 500) * 30}, ${30 + Math.cos(Date.now() / 500) * 15})">
          <ellipse cx="0" cy="0" rx="14" ry="5" fill="#FF6B6B" transform="rotate(${Date.now() / 5 % 360})"/>
          <ellipse cx="0" cy="0" rx="8" ry="3" fill="#FF9090" transform="rotate(${Date.now() / 5 % 360})"/>
        </g>

        <!-- 运动线条 -->
        <line x1="160" y1="${140 - jump}" x2="175" y2="${135 - jump}" stroke="#FFD700" stroke-width="2" opacity="0.5"/>
        <line x1="155" y1="${148 - jump}" x2="172" y2="${148 - jump}" stroke="#FFD700" stroke-width="2" opacity="0.4"/>
        <line x1="160" y1="${156 - jump}" x2="175" y2="${161 - jump}" stroke="#FFD700" stroke-width="2" opacity="0.3"/>
      `;
    };

    drawFrame();
    this.animTimer = setInterval(drawFrame, 80);
  }

  drawWalking() {
    clearInterval(this.animTimer);

    let walkOffset = 0;
    const drawFrame = () => {
      walkOffset += 0.5;
      const legAnim = Math.sin(Date.now() / 150) * 5;

      this.svg.innerHTML = `
        <g>
          <!-- 尾巴 -->
          <g transform="rotate(${Math.sin(Date.now() / 200) * 25}, 145, 120)">
            <path d="M145,120 Q170,80 160,55" fill="none" stroke="#D4915E" stroke-width="8" stroke-linecap="round"/>
            <circle cx="160" cy="55" r="5" fill="#D4915E"/>
          </g>

          <!-- 身体 -->
          <ellipse cx="110" cy="135" rx="45" ry="35" fill="#D4915E"/>
          <ellipse cx="110" cy="142" rx="32" ry="22" fill="#F5DEB3"/>

          <!-- 腿 - 走路动画 -->
          <ellipse cx="${140 + legAnim}" cy="160" rx="12" ry="18" fill="#D4915E"/>
          <ellipse cx="${140 + legAnim}" cy="174" rx="10" ry="6" fill="#B47A42"/>
          <ellipse cx="${82 - legAnim}" cy="158" rx="11" ry="20" fill="#D4915E"/>
          <ellipse cx="${82 - legAnim}" cy="174" rx="9" ry="6" fill="#B47A42"/>
          <ellipse cx="${98 + legAnim}" cy="158" rx="11" ry="20" fill="#D4915E"/>
          <ellipse cx="${98 + legAnim}" cy="174" rx="9" ry="6" fill="#B47A42"/>

          <!-- 头 -->
          <circle cx="80" cy="100" r="30" fill="#D4915E"/>
          <g transform="rotate(-10, 60, 78)">
            <ellipse cx="55" cy="70" rx="12" ry="20" fill="#B47A42" transform="rotate(-15, 55, 70)"/>
          </g>
          <g transform="rotate(10, 100, 78)">
            <ellipse cx="105" cy="70" rx="12" ry="20" fill="#B47A42" transform="rotate(15, 105, 70)"/>
          </g>
          <ellipse cx="80" cy="108" rx="20" ry="14" fill="#F5DEB3"/>

          <!-- 眼睛 - 开心 -->
          <circle cx="68" cy="95" r="5" fill="white"/>
          <circle cx="68" cy="95" r="3" fill="#2C1810"/>
          <circle cx="67" cy="93" r="1.2" fill="white"/>
          <circle cx="92" cy="95" r="5" fill="white"/>
          <circle cx="92" cy="95" r="3" fill="#2C1810"/>
          <circle cx="91" cy="93" r="1.2" fill="white"/>

          <!-- 鼻子 -->
          <ellipse cx="80" cy="104" rx="4" ry="3" fill="#2C1810"/>

          <!-- 嘴巴 - 微笑 -->
          <path d="M74,109 Q77,113 80,109 Q83,113 86,109" fill="none" stroke="#2C1810" stroke-width="1.5" stroke-linecap="round"/>

          <!-- 脚印特效 -->
          <g opacity="${0.3 + Math.sin(Date.now() / 500) * 0.2}">
            <circle cx="${170 + (walkOffset % 30)}" cy="178" r="2" fill="#B47A42"/>
            <circle cx="${168 + (walkOffset % 30)}" cy="175" r="1.2" fill="#B47A42"/>
            <circle cx="${172 + (walkOffset % 30)}" cy="175" r="1.2" fill="#B47A42"/>
          </g>
        </g>
      `;
    };

    drawFrame();
    this.animTimer = setInterval(drawFrame, 60);
  }

  drawDrinking() {
    clearInterval(this.animTimer);

    const drawFrame = () => {
      const lapping = Math.sin(Date.now() / 200) > 0;
      this.svg.innerHTML = `
        <g>
          <!-- 水碗 -->
          <ellipse cx="55" cy="172" rx="18" ry="6" fill="#5BA3D9"/>
          <rect x="37" y="164" width="36" height="8" rx="2" fill="#4A90C4"/>
          <ellipse cx="55" cy="164" rx="18" ry="6" fill="#7BC4F5"/>
          <!-- 水面波纹 -->
          <path d="M42,163 Q48,${lapping ? 160 : 162} 55,163 Q62,${lapping ? 166 : 164} 68,163" fill="none" stroke="white" stroke-width="1" opacity="0.5"/>

          ${this.getBodyParts({
            headTilt: lapping ? 18 : 12,
            mouthOpen: lapping,
            tailAngle: Math.sin(Date.now() / 400) * 15 + 10,
            eyeOpen: !lapping,
          })}

          <!-- 水滴特效 -->
          ${lapping ? `
            <circle cx="70" cy="115" r="2" fill="#7BC4F5" opacity="0.7">
              <animate attributeName="cy" values="115;105" dur="0.5s" repeatCount="indefinite"/>
              <animate attributeName="opacity" values="0.7;0" dur="0.5s" repeatCount="indefinite"/>
            </circle>
          ` : ''}
        </g>
      `;
    };

    drawFrame();
    this.animTimer = setInterval(drawFrame, 250);
  }

  drawResting() {
    clearInterval(this.animTimer);

    const drawFrame = () => {
      const stretch = Math.sin(Date.now() / 1000);
      this.svg.innerHTML = `
        <g>
          ${this.getBodyParts({
            eyeOpen: stretch > 0,
            tailAngle: 10 + stretch * 5,
            headTilt: stretch * 8,
            earDroop: 5,
          })}

          <!-- 舒适星星 -->
          <text x="130" y="65" font-size="12" opacity="${0.5 + stretch * 0.3}">
            <animate attributeName="y" values="68;58" dur="3s" repeatCount="indefinite"/>
            ✨
          </text>
          <text x="145" y="80" font-size="10" opacity="${0.4 + stretch * 0.2}">
            <animate attributeName="y" values="83;73" dur="3.5s" repeatCount="indefinite" begin="0.5s"/>
            💫
          </text>

          <!-- 伸懒腰效果线 -->
          ${stretch > 0.5 ? `
            <line x1="55" y1="140" x2="40" y2="135" stroke="#FFD700" stroke-width="1.5" opacity="0.4"/>
            <line x1="140" y1="140" x2="155" y2="135" stroke="#FFD700" stroke-width="1.5" opacity="0.4"/>
          ` : ''}
        </g>
      `;
    };

    drawFrame();
    this.animTimer = setInterval(drawFrame, 100);
  }

  destroy() {
    clearInterval(this.animTimer);
  }
}

// Export
if (typeof module !== 'undefined') {
  module.exports = PetAnimator;
}
