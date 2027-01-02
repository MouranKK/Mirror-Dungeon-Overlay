// 每个队伍绑定固定的绘图编号。图形只来自本文件内的矢量路径。
// 场景使用独立的 Shadow DOM，避免 SVG 渐变和动画名称影响攻略页面。
(() => {
  'use strict';
  if (typeof window.matchMedia !== 'function') return;
  const scenes = [
    ['poiseRuptureTeam', '7de2c6', '134d44'],
    ['despairRodion', 'a1cafa', '233f73'],
    ['burnVideo', 'ffb078', '702b12'],
    ['wedgeVideo', 'f3d594', '69501c'],
    ['wedgeOutis', 'e1b486', '543725'],
    ['middleTeam', 'e7a6ed', '562652'],
    ['crimsonSinclair', 'ff938b', '691626'],
    ['crimsonRing', 'fa9ab2', '641c3e'],
    ['noirCharge', '7fe1ef', '164553'],
    ['noirHonglu', 'efbc80', '55341e'],
    ['noirYisang', 'd3c19a', '494035'],
    ['jeongIshmael', 'ffb0cd', '663049'],
    ['wildHeathcliff', 'bda9ff', '322856'],
    ['pinkyVideo', 'ff9ca8', '521626'],
    ['drunkenSinclair', 'b5cc72', '33441f'],
    ['noirIshmael', 'f0a383', '2b2650'], // R206：自己的染色室场景，见 drawDyehouse
// R227<
    ['gyCharge', 'ecd58a', '3a2f17'], // 自己的圣域场景，见 drawSanctum
// >R227
  ];
  window.MD_TEAM_COLOR = (id) => '#' + (id === 'default-blue' ? 'a8c9eb' : (scenes.find((x) => x[0] === id) || [0, 'c8c2d4'])[1]); // R307：配色列表的小色块
  const R = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const motionCSS = `.move{transform-box:fill-box;transform-origin:center;animation:float 7s ease-in-out infinite}.spin{transform-box:fill-box;transform-origin:center;animation:turn 50s linear infinite}.pulse{animation:light 4s ease-in-out infinite}.beat{transform-box:fill-box;transform-origin:center;animation:heart 3s infinite}.ray{stroke-dasharray:70 1500;animation:line 6s linear infinite}.rise{animation:rise 7s linear infinite}.fall{animation:fall 12s linear infinite}.ring{transform-box:fill-box;transform-origin:center;animation:ripple 5s ease-out infinite}.wave{transform-box:fill-box;transform-origin:center;animation:eq 2s ease-in-out infinite}@keyframes float{50%{transform:translateY(-14px) rotate(2deg)}}@keyframes turn{to{transform:rotate(360deg)}}@keyframes light{50%{opacity:.3}}@keyframes heart{15%,34%{transform:scale(1.08)}24%,46%{transform:scale(1)}}@keyframes line{to{stroke-dashoffset:-1570}}@keyframes rise{0%,100%{opacity:0}45%{opacity:.85}to{transform:translate(40px,-260px)}}@keyframes fall{0%,100%{opacity:0}30%,75%{opacity:.85}to{transform:translate(-90px,390px)}}@keyframes ripple{from{transform:scale(.5);opacity:0}30%{opacity:.65}to{transform:scale(1.15);opacity:0}}@keyframes eq{50%{transform:scaleY(.24)}}
.mist{animation:wind 21s ease-in-out infinite alternate}.mist2{animation:wind 29s ease-in-out infinite alternate-reverse}.ride{animation:pass 30s linear infinite}.bolt{animation:flash 16s linear infinite}@keyframes wind{to{transform:translate(-145px,12px)}}@keyframes pass{to{transform:translateX(426px)}}@keyframes flash{0%,60%,63%,100%{opacity:0}61%{opacity:.72}}.flap{transform-origin:0 0;animation:beat var(--beat) ease-in-out infinite}.hover{animation:flutter 8s ease-in-out infinite}.fly{animation:flight 15s ease-in-out infinite}.drift{animation:drift 12s ease-in-out infinite}.strand{animation:sway 7s ease-in-out infinite}.glint{animation:silk 9s linear infinite}.art path:last-child{animation:silk 8s linear infinite;stroke-dasharray:40 480}
@keyframes beat{0%,100%{transform:scaleX(1)}42%{transform:scaleX(.54) skewY(-8deg)}68%{transform:scaleX(.94) skewY(1deg)}82%{transform:scaleX(.86)}}
@keyframes flutter{50%{transform:translate(-14px,-22px) rotate(2deg)}}.hover{transform-origin:1220px 340px}.fly{transform-origin:214px 599px}
@keyframes flight{20%{transform:translate(-95px,-65px) rotate(-40deg)}46%{transform:translate(-36px,-206px) rotate(-8deg)}67%{transform:translate(56px,-126px) rotate(17deg)}83%{transform:translate(36px,-40px) rotate(-6deg)}}
@keyframes dySway{50%{transform:rotate(.9deg)}}.dySway{transform-box:fill-box;transform-origin:50% 0;animation:dySway 8s ease-in-out infinite}@keyframes dyDip{50%{transform:translateY(13px)}}.dyDip{animation:dyDip 7s ease-in-out infinite}@keyframes drift{50%{transform:translate(-142px,-44px)}}@keyframes sway{50%{transform:translateY(-13px)}}@keyframes silk{from{stroke-dashoffset:70}to{stroke-dashoffset:-1752}}

:host{display:block}svg{display:block;width:100%;height:100%}
:host([paused]) *{animation-play-state:paused!important}
@media(prefers-reduced-motion:reduce){:host(:not([force])) *{animation:none!important}:host(:not([force])) .bolt{opacity:0}}
:host([narrow]) svg{position:absolute;left:0;right:0;bottom:0;height:min(100%,max(62vh,120vw))}
`;
  // 先绘制主体和环境，再为窄幅的阵容横标单独构图。
  function draw(t, c, ink) {
    let seed = 45 + t * 178,
      r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let fan = `<g transform="translate(1290 557) rotate(-32)" stroke="#f3d18b">${R(18, (i) => `<g transform="rotate(${i * 7 - 60})"><path d="M0 0L-24 -373L24 -373Z" fill="${i % 2 ? '#17594e' : '#0f3734'}" stroke-width=".7"/><path d="M-22 -355H22 M-19 -278H19 M0 0V-365" opacity=".6"/><path d="M0 -314l7 9-7 9-7-9Z" fill="#d6bf7c"/></g>`)}<circle r="14" fill="#182a29"/></g>`;
    let snake = `<g fill="none" stroke-linecap="round"><path id="coil" d="M-50 83C490 315 -195 424 174 610S295 743 660 851" stroke="#b3b576" stroke-width="82"/><use href="#coil" stroke="#0a302d" stroke-width="79"/><use href="#coil" stroke="#438573" stroke-width="76" stroke-dasharray="1 13" stroke-linecap="butt"/><use href="#coil" stroke="#a5c8a6" stroke-width="2"/></g>`;
    let sword = (x, y, s, d) =>
      `<g transform="translate(${x} ${y}) rotate(${d}) scale(${s})" stroke="#abd9f6"><path d="M0 -380L22 -44 0 0 -22 -44Z" fill="#24456d"/><path d="M0 -380V0L-22 -44Z" fill="#a4ceea"/><path d="M0 0V115 M-74 -45Q0 47 74 -45L43 -3H-43Z" stroke-width="6" fill="#172a48"/><path d="M0 -45L21 -14 0 17 -21 -14Z" fill="#0b1a38" stroke-width="3"/></g>`;
    let shards = R(52, (i) => {
      let x = i % 2 ? r() * 310 : 1090 + r() * 310;
      return `<path transform="translate(${x} ${r() * 840}) rotate(${r() * 90}) scale(${r()})" d="M0 -115L24 -14 0 73 -14 0Z M0 -115L0 73" stroke="#92c9ff" fill="#4976b5" opacity="${0.07 + r() * 0.28}"/>`;
    });
    let art = [
      snake +
        fan +
        R(
          4,
          (i) =>
            `<path d="M0 855V${530 + i * 59}L180 ${639 + i * 36}L450 540L880 709L1120 ${505 + i * 50}L1280 615L1400 ${490 + i * 59}V855Z" fill="#0a2627" opacity=".5" stroke="#70bc99"/>`,
        ) +
        R(
          20,
          (i) =>
            `<path transform="translate(${r() * 1400} ${r() * 820}) rotate(${r() * 360})" d="M0 0Q7 -12 22 0Q12 5 0 0" fill="#f8cc84" opacity="${r() * 0.7}"/>`,
        ),
      shards +
        sword(131, 501, 1.1, 13) +
        sword(1250, 460, 1, -14) +
        R(
          14,
          (i) =>
            `<ellipse cx="710" cy="752" rx="${80 + i * 65}" ry="${8 + i * i * 0.75}" fill="none" stroke="#9bd4ff" opacity=".29"/>`,
        ) +
        `<path d="M710 693 Q650 766 710 762Q770 766 710 693" fill="#86bceb" opacity=".7"/>`,
    ][t];

    let shine = `<defs><radialGradient id="halo"><stop stop-color="#${c}" stop-opacity=".37"/><stop offset="1" stop-color="#${c}" stop-opacity="0"/></radialGradient></defs><ellipse cx="1220" cy="340" rx="305" ry="346" fill="url(#halo)"/><ellipse cx="152" cy="537" rx="220" ry="290" fill="url(#halo)"/>`;
    let details = [
      `<g transform="translate(1290 557) rotate(-32)">${R(18, (i) => `<g transform="rotate(${i * 7 - 60})" stroke="#f7daa2" stroke-width=".85" fill="none"><path d="M-22 -348H22 M-20 -333H20 M-17 -268H17M0 -275Q-24 -247 0 -228Q24 -247 0 -275Z M0 -229L7 -180L0 -154L-7 -180Z"/></g>`)}</g>${R(14, (i) => `<path d="M-20 ${703 + i * 6} Q230 620 555 749T1440 677" fill="none" stroke="#a1e3bd" opacity=".23"/>`)}`,
      `${[131, 1250].map((x, j) => `<g transform="translate(${x} ${j ? 440 : 485})" stroke="#92c4ff" fill="none" opacity=".53">${R(5, (i) => `<circle r="${96 + i * 9}" stroke-dasharray="${i == 2 ? '1 5' : '180 12'}"/>`)}${R(12, (i) => `<path transform="rotate(${i * 30})" d="M0 -97L8 -124L0 -160L-8 -124Z"/>`)}</g>`).join('')}`,
    ][t];

    let gold = '#eecd90',
      C = 'currentColor',
      dark = '#111018',
      metal = 'url(#metal)',
      tone = 'url(#tone)';
    const G = (tr, x, cl = '') => `<g transform="${tr}"><g class="${cl}">${x}</g></g>`,
      P = (d, f = 'none', s = C, w = 1, cl = '') =>
        `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" class="${cl}"/>`,
      O = (x, y, u, v = u, f = 'none', s = C, cl = '') =>
        `<ellipse cx="${x}" cy="${y}" rx="${u}" ry="${v}" fill="${f}" stroke="${s}" class="${cl}"/>`,
      B = (x, y, w, h, f = dark, k = 5) =>
        `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${k}" fill="${f}" stroke="currentColor"/>`,
      T = (s, y, z = 24) =>
        `<text y="${y}" fill="${gold}" text-anchor="middle" font-family="Georgia" font-size="${z}" letter-spacing="4">${s}</text>`,
      rad = (n, f) => R(n, (i) => G('rotate(' + (360 * i) / n + ')', f(i))),
      at = (x, y, q, z = 1, d = 0, cl = '') =>
        G('translate(' + x + ' ' + y + ') rotate(' + d + ') scale(' + z + ')', q, cl);
    let left = '',
      right = '',
      bottom = '',
      mark = '',
      skyArt = '',
      dust = '';
    let halo = O(0, 0, 146) + O(0, 0, 154) + rad(72, (i) => P('M0 -152v' + (i % 6 ? 7 : 20)));
    let spear =
      P('M-5 470V-90H5V470Z', tone) +
      P('M0 -214L28 -57L0 -84L-28 -57Z', metal, gold) +
      P('M0 -200V-85L-21 -68Z', dark) +
      R(6, (i) => B(-9, -45 + i * 9, 18, 5, metal));
    let gear =
      O(0, 0, 108, 108, tone) +
      O(0, 0, 95) +
      O(0, 0, 39, 39, dark) +
      rad(24, (i) => P('M-8 -108V-122H8V-108', tone) + (i % 3 ? '' : P('M0 -40V-94', 'none', gold, 5)));
    let threads = (d, n = 8) =>
      R(n, (i) => G('translate(0 ' + i * 7 + ')', P(d, 'none', i == 3 ? gold : C, 0.7))) +
      P(d, 'none', '#ffefce', 2, 'ray');
    if (t < 2) {
      skyArt = art + details;
      mark = t ? at(0, 40, sword(0, 0, 0.46, 25)) : at(0, 85, fan.replace('1290 557', '0 0'), 0.5);
      if (!t)
        skyArt = skyArt
          .replaceAll('<path transform="translate(', '<path class="fall" transform="translate(')
          .replaceAll('class="fall" transform', 'class="pulse" transform');
      else skyArt = skyArt.replaceAll('<ellipse cx="710"', '<ellipse class="ring" cx="710"');
    }

    // 烧震
    if (t === 2) {
      left =
        O(0, 0, 104, 104, tone, gold, 'pulse') +
        rad(52, (i) => P('M0 -112V-' + (i % 2 ? 200 : 270), 'none', gold, 0.7)) +
        P('M-210 35H210M-178 51H170M-130 68H140', 'none', dark, 10);
      mark =
        B(-38, -97, 76, 184, metal) +
        B(-42, 77, 84, 9, tone) +
        O(0, -97, 38, 12, dark) +
        O(0, -97, 28, 7) +
        T('Ⅲ', 49, 30);
      right = at(52, 45, mark, 1.2, 22) + at(-58, -60, mark, 1, -21, 'move');
      bottom = R(12, (i) =>
        P('M-10 830 Q' + (180 + i * 14) + ' 490 620 770T1420 ' + (530 + i * 24), 'none', C, 0.7),
      );
    }
    if (t === 3 || t === 4) {
      mark = at(0, 0, spear, 0.85, 52);
      left = G('', halo, 'spin') + rad(12, () => P('M0 -30L4 -70L0 -132L-4 -70Z', tone));
      right = at(0, 0, spear, 1, -24, 'move');

      // 楔子呼震
      if (t === 3) {
        right += at(0, 0, spear, 0.92, 38) + at(0, 0, spear, 1, 7);
        left += at(0, 0, spear, 0.95, 64);
      } else {
        left =
          O(0, 96, 155, 28, tone) +
          O(0, 98, 120, 14) +
          P('M90 0Q180 -40 150 30Q140 58 86 58', 'none', gold, 10) +
          P('M-110 -22Q-98 101 -55 94H55Q98 101 110 -22Z', metal) +
          O(0, -22, 110, 24, dark) +
          O(0, -18, 94, 16, '#522d1d') +
          G(
            '',
            R(4, (i) => P('M' + (i * 21 - 42) + ' -38q-48 -40 2 -98t-4 -112', 'none', C, 1.5)),
            'move',
          );
      }
      bottom = threads(t === 3 ? 'M0 810L1400 520' : 'M0 620 Q310 875 1400 680', 5);
    }

    // 超级中指
    if (t === 5) {
      left = at(
        0,
        0,
        B(-127, -164, 254, 328, tone) +
          B(-112, -149, 224, 298) +
          P('M-91 -145V149', 'none', gold, 3) +
          T('V', -42, 62) +
          R(9, (i) => P('M-60 ' + i * 13 + 'h' + (89 + r() * 52))),
        1,
        -13,
      );
      mark = B(-31, -62, 62, 124, tone, 31) + B(-16, -45, 32, 90, dark, 16);
      right = G(
        '',
        R(10, (i) =>
          at(Math.sin(i * 0.65) * 76, i * 81 - 360, mark, i % 2 ? 0.78 : 1, -30 * Math.cos(i * 0.65)),
        ),
        'move',
      );
      bottom = R(22, (i) =>
        at(
          i * 68,
          640 + 140 * Math.sin((i / 21) * Math.PI),
          mark,
          0.7,
          92 - 20 * Math.cos((i / 21) * Math.PI),
        ),
      );
    }

    // 红神辛
    if (t === 6) {
      left = G('', halo + rad(9, () => P('M0 0Q-60 -68 0 -132Q60 -68 0 0Z', tone, gold)), 'spin');
      mark =
        P('M0 96C-220 -70 -46 -140 0 -54C46 -140 220 -70 0 96Z', tone, gold, 3) +
        P('M-117 0H-33L-12 -35L5 39L22 -12L38 0H117', 'none', gold, 3);
      right = halo + rad(16, () => P('M-21 -125L0 -182L7 -129Z', tone)) + G('', mark, 'beat');
      bottom = threads('M0 700H490L545 652L608 781L684 692L765 700H1400', 4);
    }

    // 红神血充
    if (t === 7) {
      mark =
        R(5, (i) => P('M-145 ' + (i * 18 - 36) + 'H155')) +
        R(3, (i) =>
          at(
            i * 65 - 65,
            32 - i * 20,
            O(0, 0, 16, 10, metal) + P('M15 0V-89l26 16', 'none', gold, 4),
            1,
            -12,
            'move',
          ),
        );
      right = at(
        0,
        0,
        B(-142, -182, 284, 364, metal) +
          B(-128, -168, 256, 336, tone) +
          B(-116, -156, 232, 312) +
          P('M-32 -118Q0 -83 32 -118L12 95Q33 122 0 114Q-33 122 -12 95Z', metal) +
          mark,
        1,
        9,
      );
      left = R(12, (i) => G('rotate(' + i * 15 + ')', O(0, 0, 52, 188))) + G('', mark, 'move');
      bottom = threads('M0 745C400 530 820 920 1400 590', 5);
    }

    // 充震黑派
    if (t === 8) {
      mark = P('M-46 -112H46V-94H16V95L0 147L-16 95V-94H-46Z', metal) + P('M0 -90V120', 'none', dark, 3);
      right = R(5, (i) =>
        at((i - 2) * 69, -90 + 120 * Math.sin(i * 0.79), mark, 0.76, (i - 2) * 9, i == 2 ? 'move' : ''),
      );
      left = at(
        0,
        0,
        B(-18, -60, 36, 320, tone) +
          B(-129, -111, 258, 126, metal) +
          B(-96, -111, 192, 126, dark) +
          T('Ⅲ', -29, 53),
        1,
        -27,
        'move',
      );
      bottom = R(8, (i) =>
        threads(
          'M0 ' + (510 + i * 18) + 'H' + (190 + i * 24) + 'l170 164H' + (900 + i * 17) + 'l152 -152H1400',
          1,
        ),
      );
    }

    // 经理宝
    if (t === 9) {
      mark =
        B(-75, -160, 150, 246, metal, 75) +
        R(11, (i) => B(-58, -115 + i * 16, 116, 7, dark)) +
        P('M-94 -54V9Q-94 111 0 111Q94 111 94 9V-54M0 111V188M-64 188H64', 'none', gold, 9);
      right = mark + T('3F', 55, 26);
      left =
        R(5, (i) =>
          O(0, 0, 65 + i * 29, 65 + i * 29, 'none', C, 'ring').replace(
            'class=',
            'style="animation-delay:-' + i + 's" class=',
          ),
        ) + T('ON AIR', 10, 23);
      bottom = R(49, (i) => {
        let h = r() * 114 + 8;
        return B(i * 29, 732 - h / 2, 7, h, tone).replace(
          '<rect',
          '<rect class="wave" style="animation-delay:-' + r() * 2 + 's"',
        );
      });
    }

    // 黑派箱
    if (t === 10) {
      left = at(-52, 90, gear, 1.15, 0, 'spin') + at(73, -103, gear, 0.77, 0, 'spin');
      mark =
        B(-160, -58, 320, 116, '#422b20') +
        T('B3F', 22, 67) +
        R(2, (i) => P('M-150 ' + (i ? 46 : -46) + 'h300').replace('<path', '<path stroke-dasharray="6 4"'));
      right = at(
        0,
        0,
        R(2, (i) =>
          at(
            0,
            i ? 100 : -100,
            B(-153, -45, 306, 90, metal, 22) +
              R(30, (j) => P('M' + (j * 9 - 133) + ' -40v80', 'none', dark, 3)),
          ),
        ) + mark,
        1,
        -12,
      );
      bottom = threads('M0 740H1400', 5) + R(62, (i) => P('M' + i * 23 + ' 710l11 15', 'none', gold, 2));
    }

    // 花札玛
    if (t === 11) {
      mark =
        rad(5, () => P('M0 0 Q-60 -48 -13 -98L0 -81L13 -98Q60 -48 0 0', tone, gold)) + O(0, 0, 12, 12, metal);
      let card =
        B(-88, -142, 176, 284, metal) +
        B(-80, -134, 160, 268) +
        O(0, -55, 54, 54, '#ae354d') +
        P('M-75 -18L0 25L73 -32L26 44L-13 53L-67 103L-32 29Z', '#fff0d8') +
        P('M10 33Q57 -3 45 -67L66 -64', 'none', '#fff0d8', 7);
      left =
        at(-54, -45, card, 1, -17) +
        at(40, 59, B(-88, -142, 176, 284, tone) + mark + T('桜', 116), 1, 15, 'move');
      right = at(0, 0, card, 1.42, 12);
      bottom = R(60, (i) => P('M' + i * 24 + ' 830q-4 -' + (r() * 130 + 44) + ' 64 -166', 'none', gold, 1));
    }

    // 狼夫
    if (t === 12) {
      left =
        O(0, -97, 139, 139, tone) +
        R(6, (i) =>
          at(
            i * 70 - 170,
            90 + r() * 90,
            P('M-8 114V-49H-49V-65H-8V-107H8V-65H49V-49H8V114Z', dark),
            r() * 0.6 + 0.55,
            -9 + i * 3,
          ),
        );
      mark =
        P(
          'M-125 190Q-114 60 -8 -42L-56 -23L-20 -100L38 -127L55 -189L66 -128L93 -171L89 -95L157 17L131 49L50 6Q92 99 74 185Z',
          tone,
        ) +
        P('M-130 100L-71 -31L-125 3L-46 -104L6 -116L-25 -72L-12 -38Z', metal) +
        P('M61 -74L90 -62L68 -60Z', '#fff') +
        P('M50 6L4 -30L-58 153M103 -65L50 6', 'none', gold, 2);
      right = at(0, 0, mark, 1, -6, 'move');
      bottom = R(10, (i) =>
        P(
          'M-5 ' + (630 + i * 9) + 'Q420 ' + (480 + i * 28) + ' 790 720T1450 ' + (630 + i * 10),
          'none',
          C,
          2,
          'move',
        ),
      );
    }
    const gradients =
      '<defs><linearGradient id="hide" x2="1" y2=".65"><stop stop-color="#552315"/><stop offset=".4" stop-color="#c07640"/><stop offset=".7" stop-color="#874222"/><stop offset="1" stop-color="#38170c"/></linearGradient><linearGradient id="metal" x2=".9" y2=".3"><stop stop-color="#48312c"/><stop offset=".28" stop-color="#fee4aa"/><stop offset=".54" stop-color="#946335"/><stop offset="1" stop-color="#f9d7a1"/></linearGradient><linearGradient id="tone" x2=".8" y2="1"><stop stop-color="#' +
      ink +
      '"/><stop offset=".45" stop-color="#' +
      c +
      '"/><stop offset=".54" stop-color="#' +
      ink +
      '"/><stop offset="1" stop-color="#101019"/></linearGradient></defs>';
    dust = R(t === 11 ? 18 : 14, (i) => {
      let x = r() * 1400,
        y = r() * 820;
      return at(
        x,
        y,
        t === 11 || t === 0
          ? G('', P('M0 0Q-15 -20 6 -18Q16 -8 0 0', t === 0 ? gold : C), 'fall').replace(
              'class="fall"',
              'class="fall" style="animation-delay:-' + r() * 12 + 's"',
            )
          : O(0, 0, r() * 2.7, 2, gold, gold, t == 2 ? 'rise' : 'pulse').replace(
              'class=',
              'style="animation-delay:-' + r() * 7 + 's" class=',
            ),
      );
    });

    // 烧震
    if (t === 2) {
      right += G(
        '',
        R(10, (i) =>
          at(
            -168 + i * 37,
            260 + r() * 60,
            P('M0 0Q-55 -64 5 -129 Q-15 -198 37 -247Q8 -176 48 -115Q83 -48 0 0', tone, gold),
            0.4 + r() * 0.6,
            -12,
            'pulse',
          ),
        ),
        'move',
      );
      left += at(
        -12,
        136,
        R(5, (i) => G('rotate(' + i * 11 + ')', P('M-140 12L192 -61L-68 30Z', metal))),
        0.85,
      );
    }

    // 红神辛
    if (t === 6) {
      right += rad(12, () => P('M0 -145Q45 -116 76 -132L56 -113L70 -130', 'none', gold, 2));
      left += rad(9, () => O(0, -130, 6, 6, metal));
    }
    if (t === 7) left += rad(8, () => P('M0 -176L6 -200L0 -190L-6 -200Z', metal));

    // 充震黑派
    if (t === 8) {
      left += G('', halo, 'spin');
      right += P('M-169 -114L-93 44L-75 12L0 213L77 40L90 72L170 -118', 'none', '#e3ffff', 2, 'ray');
    }
    if (t === 10)
      right += R(2, (i) =>
        G('translate(0 ' + (i ? 100 : -100) + ')', P('M-143 0H152', 'none', '#fffbd2', 3, 'ray')),
      );
    if (t === 1) skyArt += P('M710 622Q680 685 710 677Q740 685 710 622', tone, C, 1, 'move');
    if (t === 0) skyArt += P('M1040 320Q1170 204 1370 182', 'none', gold, 3, 'ray');
    if (t === 3)
      skyArt += at(
        1220,
        366,
        rad(32, (i) => P('M0 -12V-' + (r() * 119 + 18), 'none', gold, 1, i % 4 ? '' : 'pulse')),
      );
    if (t === 12)
      skyArt += R(8, (i) =>
        O(110 + i * 180, 666 + r() * 130, 305, 46, tone, 'none', 'move').replace(
          '<ellipse',
          '<ellipse opacity=".13"',
        ),
      );

    if (!t) {
      let coil = skyArt.match(/id="coil" d="([^"]+)"/)[1];
      skyArt = skyArt.replaceAll('<use href="#coil"', '<path d="' + coil + '"');
    }
    let far = '',
      near = '',
      mid = '',
      night = '';
    const shade = '#0e0d18',
      layer = (v, x) => '<g opacity="' + v + '">' + x + '</g>',
      shape = (d, f = shade) => P(d, f, 'none'),
      line = (d, w = 1) => P(d, 'none', C, w),
      win = (x, y, w, h) =>
        at(
          x,
          y,
          shape('M0 0V-' + h + 'q' + w / 2 + ' -' + w + ' ' + w + ' 0V0Z', r() > 0.77 ? gold : '#3a344b'),
        ),
      windows = (n, m) => R(n, (i) => R(m, (k) => win(12 + i * 17, -15 - k * 29, 6, 13))),
      hill = (y, a) =>
        shape('M-50 850L-50 ' + y + R(30, (i) => 'L' + i * 51 + ' ' + (y - r() * a)) + 'V850Z'),
      fog = (y) =>
        G(
          '',
          R(10, (i) => O(i * 177 - 100, y + r() * 45, 290, 54, 'url(#haze)', 'none')),
          'mist',
        ),
      bars = (h) => R(22, (i) => line('M' + i * 72 + ' ' + h + 'L700 460')),
      plant = (x, y, z) =>
        at(
          x,
          y,
          R(8, (i) => G('rotate(' + (i * 11 - 36) + ')', shape('M0 0Q-8 -55 14 -108Q-1 -46 0 0'))),
          z,
        );
    let haze =
      '<defs><radialGradient id="haze"><stop stop-color="#' +
      c +
      '" stop-opacity=".22"/><stop offset="1" stop-color="#' +
      c +
      '" stop-opacity="0"/></radialGradient></defs>';
    let city = (y, n) =>
      R(23, (i) => at(i * 65, y, shape('M0 0V-180H55V0Z') + windows(3, 5), 0.54 + r() * n));
    let arch =
      shape('M-88 0V-440H88V0H62V-243Q62 -299 0 -357Q-62 -299 -62 -243V0Z') +
      line('M-68 0V-245Q-68 -307 0 -370Q68 -307 68 -245V0') +
      line('M-85 -395H85M-85 -387H85M-86 -35H85') +
      R(2, (i) => at(i ? 74 : -74, -250, line('M0 210V-130') + O(0, 0, 5, 5, metal)));
    let bough =
      shape('M0 0Q190 82 230 172L320 202L214 189L182 148L91 121L162 125L57 67L0 64Z') +
      R(34, (i) =>
        at(
          r() * 290,
          50 + r() * 110,
          rad(5, () => O(0, 6, 4, 6, C, 'none')),
          0.27 + r() * 0.57,
        ),
      );

    // 狼夫
    if (t === 12) {
      let black = '#100e20',
        mist = '#9588c6',
        sil = (p, f = black) => P(p, f, 'none');
      let moon =
        O(161, 180, 104, 104, 'url(#luna)', 'none') +
        R(37, (i) =>
          O(160 + r() * 136 - 68, 180 + r() * 128 - 64, r() * 14, 5, '#8c7cbd', 'none').replace(
            '<ellipse',
            '<ellipse opacity=".13"',
          ),
        );
      let tower = (x, y, w, h) =>
        at(
          x,
          y,
          sil('M0 0V-' + h + 'H' + w + 'V0Z') +
            sil('M-5 -' + h + 'l' + (w / 2 + 5) + ' -' + w + 'l' + (w / 2 + 5) + ' ' + w + 'Z') +
            P('M' + w / 2 + ' -' + h + 'v-' + (w + 20), 'none', black, 2) +
            R(3, (k) =>
              R(3, (j) =>
                P(
                  'M' + ((w * (j + 1)) / 4 - 2) + ' ' + (-h + 19 + k * 27) + 'v11h4v-11l-2 -3Z',
                  r() > 0.68 ? '#e6c08e' : '#393354',
                  'none',
                ),
              ),
            ),
        );
      let manor =
        sil('M-20 491L43 421L145 401L274 432L422 539V655H-20Z') +
        at(
          0,
          432,
          tower(91, 0, 155, 89) +
            tower(49, 2, 54, 154) +
            tower(176, 1, 47, 126) +
            tower(245, 22, 52, 119) +
            tower(114, -5, 37, 101) +
            sil('M125 0V-44Q142 -78 159 -44V0Z', '#44375a'),
        );
      let trees = R(64, (i) => {
        let x = r() * 1500;
        return at(
          x,
          490 + 65 * Math.sin(x * 0.015),
          sil('M0 -112L-12 -63L-5 -68L-17 -33L-9 -37L-24 0H24L9 -37L17 -33L5 -68L12 -63Z', '#241e40'),
          0.3 + r() * 0.83,
        );
      });
      let cloud = (y, k) =>
        G(
          '',
          R(9, (i) => O(i * 215 - 120, y + 28 * Math.sin(i * 2 + k), 310, 40 + k * 10, 'url(#fog)', 'none')),
          k % 2 ? 'mist' : 'mist2',
        );
      let horse =
        sil(
          'M-86 -40Q-68 -76 -43 -55Q-18 -43 14 -55L34 -86L45 -99L46 -111L54 -102L60 -109L58 -97L79 -79L73 -70L52 -77L44 -46L37 -33L61 -12L52 10L48 8L49 -9L19 -24L30 11L22 9L6 -21L-34 -26L-48 -3L-78 8L-76 2L-56 -10L-49 -34L-70 -24L-93 -11L-95 -15L-69 -40Q-85 -56 -116 -30Q-102 -55 -86 -40Z',
        ) +
        sil(
          'M-26 -44L-20 -87L-10 -97L-15 -111L-6 -121L6 -116L8 -101L3 -95L15 -77L38 -78L36 -71L12 -70L3 -55L4 -38Z',
        ) +
        sil('M-13 -95Q-56 -104 -101 -76L-67 -80L-89 -65L-15 -76Z', '#211931') +
        P('M-99 -77L-21 -96L-10 -108M47 -99L74 -81M-35 -53L4 -51', 'none', '#9f8bd4', 1.4) +
        O(60, -91, 2, 1, '#e6daff', 'none');
      let riders = R(16, (n) => {
        let i = n - 4,
          k = (i + 6) % 3;
        return at(30 + i * 142, 572 + 17 * Math.sin(k * 2), horse, 0.46 + k * 0.12, 0);
      });
      let grave = R(14, (i) =>
        at(
          i * 114,
          721 + 44 * Math.sin(i),
          sil('M-9 70V-38H-43V-53H-9V-87H9V-53H43V-38H9V70Z', '#0b0915') +
            P('M-43 -53H-9V-87H9', 'none', '#716293'),
          0.52 + r() * 0.82,
          12 * r() - 6,
        ),
      );
      let bolt = P(
        'M1360 -10L1305 53L1322 49L1212 158L1256 93L1230 99L1280 31M1305 53L1379 46L1344 65',
        'none',
        '#d1c0ff',
        1.6,
        'bolt',
      );
      let defs2 =
        '<defs><radialGradient id="luna"><stop stop-color="#eee4ff"/><stop offset="1" stop-color="#a99bdc"/></radialGradient><radialGradient id="fog"><stop stop-color="#a48adb" stop-opacity=".26"/><stop offset="1" stop-color="#826aac" stop-opacity="0"/></radialGradient><linearGradient id="mane" x2=".6" y2="1"><stop stop-color="#fff1bc"/><stop offset=".5" stop-color="#91718d"/><stop offset="1" stop-color="#302245"/></linearGradient></defs>';
      left = right = bottom = '';
      skyArt =
        defs2 +
        O(165, 184, 331, 325, 'url(#fog)', 'none') +
        moon +
        cloud(200, 0) +
        trees +
        manor +
        bolt +
        'PLACEHOLDER' +
        cloud(463, 1) +
        sil('M0 574Q324 510 750 568T1400 556V840H0Z', '#29213f') +
        G('', riders, 'ride') +
        cloud(573, 2) +
        sil('M0 615Q370 527 834 590T1400 602V840H0Z', '#151126') +
        cloud(630, 3) +
        grave +
        sil('M0 730Q430 645 813 727T1400 707V841H0Z', '#090916') +
        cloud(770, 4);
      const ruin = at(
        1156,
        488,
        shape('M-125 45V-217L-99 -196L-91 -310L-59 -354L-34 -291L-31 -240L0 -276L25 -209L84 -234V42Z') +
          at(-89, -55, windows(7, 5)) +
          P('M-99 -196L-91 -310L-59 -354L-34 -291L-31 -240L0 -276L25 -209L84 -234', 'none', '#9384bc'),
      );
      let ruins =
        layer(0.63, ruin) +
        fog(365) +
        at(1320, 530, arch, 1.03) +
        at(
          1400,
          520,
          shape(
            'M-50 0L-97 -169L-219 -246L-104 -201L-146 -355L-238 -402L-151 -374L-167 -481L-124 -370L-100 -311L-48 -392L-5 -428L-65 -345L-89 -253L0 -163V0Z',
          ),
        ) +
        layer(0.72, plant(1350, 530, 1.4));
      skyArt = skyArt.replace('PLACEHOLDER', layer(0.6, hill(495, 135)) + ruins);
      mark = at(0, 23, horse, 0.65);
    }

    // 小指良
    if (t === 13) {
      let butterfly = (x, y, s, d) =>
        `<g transform="translate(${x} ${y}) rotate(${d}) scale(${s})" stroke="#ffa8ac" stroke-width="1.3">${[-1, 1].map((z) => `<g transform="scale(${z} 1)"><g class="flap" style="--beat:${s > 1 ? 3.6 : s > 0.4 ? 1.12 : 1.65}s"><path fill="url(#wing)" d="M0 0 Q46 -98 154 -115 Q134 -91 137 -52 Q120 -8 64 1 Q112 19 68 53 Q47 58 57 86 Q28 79 0 0Z"/>${R(8, (i) => `<path d="M0 0 Q${40 + i * 9} ${-65 + i * 14} ${147 - i * 12} ${-108 + i * 24}" fill="none" opacity=".48"/>`)}${R(7, (i) => `<ellipse cx="${124 - i * 10}" cy="${-79 + i * 20}" rx="3" ry="6" transform="rotate(25 ${124 - i * 10} ${-79 + i * 20})" fill="#ffc994" opacity=".65"/>`)}<path d="M0 0 Q7 -30 25 -34" fill="none"/></g></g>`).join('')}<ellipse rx='3' ry='19' fill='#431527'/></g>`;
      let web = `<g transform="translate(65 175)" fill="none" stroke="#ee828f" opacity=".4">${R(
        18,
        (i) =>
          `<path transform="rotate(${i * 20})" d="M0 0L800 0 ${R(11, (j) => {
            let u = j * j * 5 + 24;
            return 'M' + u + ' 0 Q' + u * 0.86 + ' ' + u * 0.16 + ' ' + u * 0.94 + ' ' + u * 0.342;
          })}"/>`,
      )}</g>`;
      let slash = R(
        14,
        (i) =>
          `<path d="M-70 ${800 + i * 4} L1460 ${50 + i * 19} L${500 + i * 23} ${514 + i * 6}Z" fill="${i % 2 ? '#dc264e' : '#ab68cf'}" opacity=".13"/>`,
      );
      let art =
        web +
        slash +
        '<g class="hover">' +
        butterfly(1220, 340, 1.27, -27) +
        '</g><g class="fly">' +
        butterfly(214, 599, 0.5, 25) +
        '</g>' +
        R(
          10,
          (i) =>
            `<path class="strand" style="animation-delay:-${i * 0.34}s" d="M-40 ${445 + i * 13} Q435 ${1040 - i * 16} 1020 756T1450 ${470 + i * 27}" fill="none" stroke="#fe557d" opacity=".52"/>`,
        ) +
        '<g class="drift">' +
        butterfly(992, 740, 0.26, 18) +
        '</g>';
      let banner = `<g transform="translate(422 60)" fill="none" stroke="#fb9ac5" stroke-width=".7" opacity=".6">${R(13, (j) => `<path transform="rotate(${j * 27.69})" d="M0 0L170 0 M36 0 Q29 8 32 17 M68 0Q55 16 60 32 M112 0Q90 22 99 52"/>`)}</g>${R(8, (j) => `<path d="M${225 + j * 12} 134 L${477 + j * 7} -12 l-185 103Z" fill="${j % 2 ? '#906aff' : '#fa346c'}" opacity=".29"/>`)}<path d="M220 128L472 0 305 90Z" fill="#ffd4f5"/><path d="M267 0 Q402 118 510 78 M264 -6Q400 116 510 73" stroke="#fa4b77" fill="none"/>`;
      let details = `<g fill="#ffd1bb">${R(65, (i) => `<circle transform="translate(65 175) rotate(${20 * (i % 18)})" cx="${24 + 5 * (i % 11) ** 2}" r="${i % 4 == 0 ? 2 : 1}" opacity=".66"/>`)}</g>${R(16, (i) => `<path d="M-60 ${670 + i * 5}C260 420 520 972 1110 715S1370 370 1460 434" stroke="#ef7188" opacity=".18" fill="none"/>`)}`;
      const defs =
        '<defs><linearGradient id="wing" x2="1" y2="1"><stop stop-color="#e54d72"/><stop offset=".5" stop-color="#520e33"/><stop offset="1" stop-color="#bb234a"/></linearGradient></defs>';
      skyArt = defs + art + details;
      night = banner;
      dust = '';
    }
    if (t < 12) {
      // 呼破
      if (t === 0) {
        let roof =
          shape(
            'M-175 -83Q-126 -46 -9 -128L0 -145L9 -128Q130 -45 175 -83L150 -52L98 -44V12H-98V-44L-150 -52Z',
          ) +
          line('M-172 -81Q-90 -48 0 -132Q90 -48 172 -81M-144 -50H144') +
          at(-81, 10, windows(9, 1));
        near =
          at(186, 655, roof + at(0, -97, roof, 0.76) + at(0, -169, roof, 0.48), 0.86) +
          layer(0.84, hill(729, 84)) +
          fog(675);
        far = layer(0.44, at(1140, 665, roof, 0.63) + at(1270, 675, roof, 0.8));
      }

      // 绝望罗
      if (t === 1) {
        far =
          layer(
            0.39,
            R(10, (i) => at(62 + i * 147, 556, arch, 0.89)),
          ) + fog(488);
        near = R(29, (i) =>
          at(
            i * 51,
            653 + r() * 71,
            shape('M0 0L35 -24L71 0L27 7Z', '#1c243b') + line('M0 0L35 -24L71 0'),
            r() + 0.4,
          ),
        );
      }

      // 烧震
      if (t === 2) {
        far = layer(0.62, city(600, 1.1)) + fog(520);
        near =
          layer(0.8, city(739, 0.8)) +
          hill(795, 64) +
          R(16, (i) => at(i * 98, 763, O(0, 0, 2, 2, gold, gold, 'rise')));
      }

      // 楔子呼震
      if (t === 3) {
        far =
          layer(
            0.57,
            at(
              0,
              560,
              R(15, (i) => at(i * 101, 0, arch, 0.57)),
            ),
          ) + fog(536);
        near =
          layer(0.5, bars(850) + R(8, (i) => line('M0 ' + (625 + i * i * 4) + 'H1400'))) +
          R(3, (i) => at(130 + i * 95, 745, spear, 0.47, 64 + i * 6));
      }

      // 楔子奥
      if (t === 4) {
        far =
          layer(0.5, city(580, 1.6)) +
          layer(0.48, R(7, (i) => B(i * 242, -10, 9, 625, shade)) + line('M0 178H1400M0 474H1400', 9));
        near =
          shape('M0 567H1400V820H0Z') +
          layer(
            0.28,
            R(9, (i) => line('M0 ' + (566 + i * 31) + 'H1400')),
          ) +
          at(200, 678, B(-142, -54, 284, 108, tone) + B(-132, -48, 264, 96) + T('WEDGE', 8), 0.96, -9) +
          at(1190, 686, O(0, 0, 171, 29, tone) + O(0, 0, 154, 21, shade));
      }

      // 超级中指
      if (t === 5) {
        far = layer(
          0.52,
          R(11, (i) => at(i * 144, 605, arch, 0.82)),
        );
        near =
          layer(
            0.48,
            R(10, (i) =>
              at(i * 166, 755, B(-64, -54, 130, 120, shade) + T(['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ'][i % 5], -5, 32)),
            ),
          ) + fog(754);
      }

      // 红神辛
      if (t === 6) {
        far =
          layer(
            0.55,
            R(8, (i) => at(90 + i * 186, 622, arch, 1.12)),
          ) + fog(487);
        near =
          R(26, (i) =>
            at(
              i * 57,
              795,
              shape('M-16 0V-96H16V0Z') +
                O(0, -96, 16, 4, metal) +
                P('M0 -98Q-17 -114 3 -133Q14 -110 0 -98', gold, gold, 1, 'pulse'),
              0.28 + r() * 0.81,
            ),
          ) + layer(0.7, threads('M0 588Q600 837 1400 587', 3));
      }

      // 红神血充
      if (t === 7) {
        far =
          layer(
            0.5,
            R(12, (i) =>
              at(
                i * 124,
                470,
                B(-58, -175, 115, 250, metal) + B(-52, -169, 103, 238, shade) + O(0, -50, 36, 73, tone),
              ),
            ),
          ) + layer(0.42, bars(840));
        near =
          R(10, (i) =>
            at(
              i * 157,
              675,
              O(0, 44, 24, 5, metal) +
                B(-3, -33, 6, 76, metal) +
                O(0, -37, 9, 9, metal) +
                P('M0 -35Q78 48 157 -35', 'none', '#bf3656', 5),
            ),
          ) + fog(748);
      }

      // 充震黑派
      if (t === 8) {
        far = layer(0.42, city(600, 1.8) + R(7, (i) => at(i * 243, 100, gear, 1.1))) + fog(538);
        near =
          layer(
            0.5,
            R(14, (i) =>
              at(106 * i, 779, O(0, 0, 49, 49, shade) + O(0, 0, 34, 34, tone) + O(0, 0, 11, 11, shade)),
            ),
          ) + line('M0 720H1400', 4);
      }

      // 经理宝
      if (t === 9) {
        far =
          layer(0.58, city(601, 1.5)) +
          layer(
            0.65,
            R(2, (i) =>
              at(
                i ? 1320 : 80,
                612,
                shape('M-53 0L0 -477L53 0H39L0 -384L-39 0Z') +
                  R(12, (k) => line('M-' + k * 4 + ' ' + (-401 + k * 33) + 'l' + k * 8 + ' 33')) +
                  O(0, -477, 4, 4, gold, gold, 'pulse'),
              ),
            ),
          );
        near = layer(
          0.58,
          B(-20, 648, 1450, 167, shade) +
            R(29, (i) => at(i * 51, 771, line('M0 -96V19') + B(-10, -r() * 73, 20, 13, metal))),
        );
      }

      // 黑派箱
      if (t === 10) {
        far = layer(
          0.65,
          R(22, (i) =>
            at(
              i * 68,
              0,
              line('M0 0V107') +
                B(-16, 90, 32, 35, metal) +
                shape('M-30 122H30L18 200L30 288L0 330L-30 288L-18 200Z', '#231a17'),
            ),
          ),
        );
        near =
          layer(
            0.54,
            R(17, (i) => at(i * 90, 726, gear, 0.38)),
          ) + line('M0 665H1400M0 779H1400', 4);
      }

      // 花札玛
      if (t === 11) {
        far = layer(0.62, hill(635, 155)) + fog(510);
        near =
          at(0, 0, bough) +
          G('translate(1400 0) scale(-1 1)', bough) +
          R(33, (i) => plant(i * 44, 835, 0.48 + r() * 0.81)) +
          fog(755);
      }
      skyArt = far + skyArt;
    }
    let ribbon;

    const fine = (d, col = gold, w = 0.85) => P(d, 'none', col, w),
      frame = (w, h) =>
        B(-w, -h, 2 * w, 2 * h, metal, 1) +
        B(5 - w, 5 - h, 2 * w - 10, 2 * h - 10, shade, 1) +
        B(11 - w, 11 - h, 2 * w - 22, 2 * h - 22, 'none', 1) +
        R(4, (i) => O((w - 8) * (i % 2 ? 1 : -1), (h - 8) * (i < 2 ? 1 : -1), 2, 2, gold)),
      beam = (d) => layer(0.12, shape(d, C)),
      light = (x, y, w) => O(x, y, w, w, 'url(#haze)', 'none');
    let rose =
      rad(
        12,
        () =>
          P('M0 -12Q-33 -48 0 -123Q33 -48 0 -12Z', tone, gold) + O(0, -99, 5, 9, metal) + fine('M0 -14V-83'),
      ) + O(0, 0, 17, 17, metal);
    let hall = R(4, (i) =>
      at(
        64 + 96 * i,
        322 + 30 * i,
        frame(62, 143) +
          layer(
            0.7,
            rad(5 + i, () => O(0, -37, 14, 38, tone, gold)),
          ) +
          T(['I', 'II', 'III', 'IV'][i], 108, 16),
        1 - i * 0.18,
      ),
    );
    let silk = R(9, (i) =>
      fine(
        'M' +
          (40 + i * 29) +
          ' -10Q' +
          (110 + i * 27) +
          ' ' +
          (334 + i * 34) +
          ' ' +
          (368 - i * 21) +
          ' ' +
          (540 + i * 31),
        '#ea4168',
        i % 3 ? 1 : 2,
      ),
    );
    let bamboo = R(4, (i) =>
      at(
        i * 42,
        0,
        R(7, (j) =>
          at(
            0,
            j * 95,
            shape('M0 0H10L8 92H2Z') +
              fine('M0 0H10') +
              R(3, (k) =>
                G('rotate(' + (35 + k * 24) + ')', P('M0 0Q17 -40 0 -82Q-7 -28 0 0Z', '#193735', C, 0.5)),
              ),
          ),
        ),
        1,
        i * 8 - 13,
      ),
    );
    let panes = R(6, (i) =>
      at(
        i * 76,
        0,
        B(0, 0, 72, 185, 'none', 1) + fine('M0 33H72M36 0V33L0 0M36 33L72 0M0 134H72M36 134V185'),
      ),
    );
    let pipes = R(7, (i) =>
      at(
        32 + i * 40,
        0,
        line('M0 0V' + (86 + (i % 3) * 50), 2) +
          B(-7, 58 + (i % 3) * 50, 14, 22, metal) +
          O(0, 101 + (i % 3) * 50, 22, 22, dark),
      ),
    );
    let gantry = R(12, (i) =>
      at(i * 120, 0, P('M0 0L60 85L120 0M0 85H120M0 0H120', 'none', shade, 11) + line('M0 5L60 90L120 5')),
    );
    let cloth =
      shape(
        'M-54 0Q-79 14 -80 43L-46 59L-63 137L-25 154L17 143L61 162L71 90L49 51L81 25L42 0Q0 25 -54 0Z',
        '#382621',
      ) +
      fine(
        'M-51 8L-70 39L-38 56L-52 130L-23 146L19 135L55 151L62 92L42 51L69 27L40 9Q0 32 -51 8Z',
        gold,
        1.4,
      ).replace('<path', '<path stroke-dasharray="5 4"');
    let ledger =
      frame(116, 156) +
      B(-103, -145, 206, 290, '#2c1931') +
      R(12, (i) => fine('M-76 ' + (-117 + i * 21) + 'h153', '#875984')) +
      R(7, (i) => fine('M-68 ' + (-108 + i * 21) + 'l11 -6 5 6 9 -8 8 5 21 -4 8 5 18 -8 11 7 15 -8')) +
      at(51, 81, O(0, 0, 33, 33, '#742336', gold) + O(0, 0, 27) + T('V', 12, 36), 1, -12);
    let forge = R(4, (i) =>
      at(
        i * 105,
        0,
        B(-18, -10, 36, 205 + i * 37, tone) +
          B(-29, 174 + i * 37, 58, 37, metal) +
          B(-9, 211 + i * 37, 18, 126, shade) +
          P('M-19 319L0 380L19 319Z', metal),
        0.86,
      ),
    );
    let speed = R(17, (i) =>
      layer(
        0.2 + r() * 0.6,
        fine('M' + r() * 255 + ' ' + (600 + r() * 200) + 'l' + (250 + r() * 340) + ' -450', i % 2 ? gold : C),
      ),
    );

    // 呼破
    if (t === 0) {
      skyArt = skyArt.slice(skyArt.indexOf('<g transform="translate(1290 557)')) || skyArt;
      skyArt = layer(0.5, hill(476, 204)) + fog(356) + skyArt;
      left =
        at(-148, -332, bamboo) +
        at(
          11,
          -115,
          O(0, 0, 98, 98, '#abc6a6', 'none') + layer(0.3, shape('M-120 20L47 -4L-60 25L130 33L-120 42Z')),
        );
      near += layer(
        0.7,
        R(17, (i) => P('M0 ' + (717 + i * 6) + 'q240 -26 376 1', 'none', C, 0.7)),
      );
    }

    // 烧震
    if (t === 2) {
      left = at(
        0,
        -68,
        O(0, 0, 108, 108, '#f7af64', 'none') +
          layer(
            0.35,
            rad(52, (i) => fine('M0 -117V-' + (143 + r() * 225))),
          ) +
          light(0, 0, 254),
      );
      right = at(
        -63,
        40,
        shape('M-130 284V-145H-102V-219H-66V-146H32V-324H58V-146H107V-92H168V284Z') +
          at(-122, 247, windows(15, 11)) +
          R(3, (i) =>
            at(
              95 + i * 49,
              0,
              B(0, -260, 23, 304, shade, 1) + R(4, (k) => B(-3, -250 + k * 18, 29, 4, tone)),
            ),
          ),
      );
      near =
        layer(0.68, city(688, 1.2)) +
        fog(602) +
        hill(801, 57) +
        '' +
        R(30, (i) =>
          at(
            r() * 1400,
            740 + r() * 100,
            O(0, 0, 1, 5, gold, gold, 'rise').replace(
              '<ellipse',
              '<ellipse style="animation-delay:-' + r() * 7 + 's"',
            ),
          ),
        );
      bottom = layer(0.6, threads('M0 685L1400 370', 3));
    }

    // 楔子呼震
    if (t === 3) {
      left = at(-91, 145, spear, 1.24, 25) + at(41, 103, spear, 0.96, 42);
      right = at(-78, -50, spear, 1.55, -34) + at(-179, -385, speed);
      near += fog(580) + layer(0.56, at(46, 0, speed));
      bottom = layer(0.35, bars(820));
    }

    // 楔子奥
    if (t === 4) {
      left = at(-12, 140, left, 0.83);
      right = at(22, -27, spear, 1.1, 20);
      skyArt += layer(0.5, at(0, 0, panes, 1.05)) + beam('M0 35L290 0L699 566H426Z');
      near +=
        at(
          1160,
          656,
          frame(131, 72) + R(7, (i) => fine('M-103 ' + (-45 + i * 14) + 'H' + (47 + r() * 53))),
          1,
          -9,
        ) + at(1264, 706, O(0, 0, 29, 29, metal) + T('W', 7, 19));
    }

    // 超级中指
    if (t === 5) {
      left = at(0, 70, ledger, 1.2, -14);
      right = at(0, 0, right, 1.14, 18);
      skyArt +=
        layer(0.46, at(1200, 282, halo, 1.3)) +
        layer(
          0.56,
          R(6, (i) =>
            at(
              1100 + i * 60,
              0,
              R(6, (k) => at(0, k * 55, mark, 0.49)),
            ),
          ),
        );
      near = layer(0.65, hill(816, 74)) + fog(716);
    }

    // 红神辛
    if (t === 6) {
      skyArt =
        layer(
          0.65,
          R(8, (i) => at(92 + i * 182, 624, arch, 1.34)),
        ) + fog(526);
      left = at(0, -130, rose, 1.15) + beam('M-100 -139L63 -217L323 342H42Z');
      right = at(0, -91, rose, 1.03);
      bottom = R(9, (i) => B(100 - i * 26, 574 + i * 31, 1200 + i * 52, 31, shade, 0));
      near += R(2, (i) =>
        at(
          i ? 1250 : 150,
          541,
          O(0, -16, 87, 31, tone) +
            P('M-80 0L-36 69L-57 163H57L36 69L80 0Z', shade, gold) +
            O(0, -25, 62, 18, '#942137') +
            P('M0 -134Q-39 -71 0 -58Q39 -71 0 -134', tone, gold, 1, 'move'),
        ),
      );
    }

    // 红神血充
    if (t === 7) {
      skyArt =
        layer(0.42, bars(844) + fine('M0 0L700 448L1400 0')) +
        layer(0.47, at(0, 0, hall, 0.9) + G('translate(1400 0) scale(-.9 .9)', hall));
      left = at(-153, -360, silk);
      right = at(
        -35,
        12,
        frame(122, 191) +
          rad(2, () => P('M-27 -143Q0 -115 27 -143L10 -33L-5 29L-9 -31Z', metal)) +
          layer(
            0.5,
            rad(12, () => O(0, -56, 18, 49)),
          ) +
          T('I', 158),
        1,
        4,
      );
      bottom = layer(0.45, G('translate(1400 0) scale(-1 1)', silk));
    }

    // 充震黑派
    if (t === 8) {
      skyArt = city(665, 1.6) + gantry + fog(486);
      left = at(-145, -310, forge) + at(-30, 233, gear, 1.15, 0, 'spin');
      right =
        at(-122, -338, forge) +
        at(
          60,
          66,
          B(-91, -126, 182, 252, tone) +
            B(-77, -113, 154, 226, shade) +
            R(6, (i) => B(-56, -94 + i * 33, 112, 24, i > 1 ? C : dark)),
          0.8,
        );
      bottom = R(6, (i) =>
        threads(
          'M0 ' + (572 + i * 17) + 'H174L286 ' + (685 + i * 17) + 'H1055L1174 ' + (562 + i * 17) + 'H1400',
          1,
        ),
      );
    }

    // 黑派箱
    if (t === 10) {
      skyArt =
        gantry +
        layer(
          0.52,
          R(9, (i) => at(70 + i * 166, 139, cloth, 0.86)),
        ) +
        fog(318);
      left = at(0, 15, cloth, 1.95, -11) + at(0, 27, mark, 0.76, -11);
      right = at(12, 99, right, 0.9);
      near =
        at(
          0,
          716,
          R(16, (i) => at(i * 97, 0, gear, 0.38)),
        ) + fine('M0 658H1400M0 775H1400', gold, 4);
      bottom = '';
    }
    let panel = [
      at(425, 87, bamboo, 0.46, 174) + at(367, 96, mark, 0.53),
      at(
        425,
        47,
        rad(7, () => P('M0 -14L7 -54L0 -96L-7 -54Z', tone)),
      ) + at(342, 73, sword(0, 0, 0.37, 61)),
      at(402, 84, O(0, 0, 66, 66, metal) + rad(44, () => fine('M0 -70V-104'))) +
        at(260, 109, city(0, 1), 0.34),
      at(
        393,
        43,
        R(3, (i) => at(i * 34, 18 * i, spear, 0.45, 66)),
      ),
      at(282, 0, panes, 0.61) + at(424, 10, left, 0.28),
      at(363, 51, ledger, 0.44, -17) + R(5, (i) => at(405 + i * 24, 103 - i * 26, mark, 0.43, 40)),
      at(410, 68, rose, 0.84),
      at(254, -55, hall, 0.33) + at(296, -46, silk, 0.44),
      at(295, -65, forge, 0.56) + at(480, 87, gear, 0.44),
      R(28, (i) => {
        let h = 9 + 54 * r();
        return B(275 + i * 8, 52 - h / 2, 4, h, tone);
      }) + at(440, 55, mark, 0.24),
      at(431, 34, cloth, 0.76, -15) + at(363, 55, mark, 0.52, -15),
      G('translate(510 0) scale(-.65 .65)', bough) + at(380, 51, mark, 0.32),
      at(357, 66, mark, 0.6) + at(452, 68, mark, 1),
      night,
    ][t];
    ribbon = panel;

    // 狼夫
    if (t === 12) {
      let spires = R(6, (i) =>
        at(
          i * 16,
          0,
          shape('M0 0V-30L9 -55L18 -30V0Z') + fine('M9 -55v-9', C) + win(6, -14, 3, 6),
          [0.64, 0.81, 1.15, 0.7, 0.9, 0.55][i],
        ),
      );
      ribbon =
        O(412, 44, 40, 40, '#dfd6ff', 'none') +
        layer(0.65, at(345, 86, spires, 0.95)) +
        shape('M250 97Q397 50 510 82V110H250Z') +
        at(371, 76, mark, 0.45) +
        at(453, 83, mark, 0.86) +
        fine('M290 92Q351 67 423 76M392 89L467 91', C) +
        R(5, (i) => at(329 + i * 15, 18 + 6 * Math.sin(i), line('M-5 0L0 2L4 -1')));
    }

    // 红神血充
    if (t === 7) {
      let drop =
        P('M0 -29C-4 -13 -18 -2 -18 10A18 18 0 0 0 18 10C18 -2 4 -13 0 -29Z', '#cf2046', '#ffb7a0', 1.5) +
        fine('M-11 14Q-15 5 -6 -3', '#ffdab5', 2);
      ribbon =
        R(3, (i) =>
          at(
            342 + i * 44,
            56,
            frame(23, 36) + rad(5, () => O(0, -12, 3, 11, tone)),
            0.64 + i * 0.17,
            -13 + i * 9,
          ),
        ) +
        R(7, (i) =>
          fine('M260 ' + i * 16 + 'Q361 ' + (132 - 14 * i) + ' 447 49T520 ' + i * 11, '#e44462', 1.2),
        ) +
        at(
          444,
          50,
          O(0, 0, 39, 39, '#39091d', gold) +
            rad(14, () => P('M-4 -34L0 -46L4 -34Z', metal)) +
            O(0, 0, 32) +
            drop,
          1,
          -6,
        );
    }

    // 烧震
    if (t === 2) {
      let shell =
        mark +
        R(4, (i) => fine('M-34 ' + (47 + i * 6) + 'H34', '#603315', 2)) +
        fine('M-29 -82V39M-20 -79V39', '#fff0b2', 2);
      near +=
        at(1100, 667, shell, 0.3, -53) +
        at(1200, 626, shell, 0.39, 28, 'move') +
        at(1300, 573, shell, 0.31, 61);
    }

    // 黑派箱
    if (t === 10) {
      let outline =
        'M-48 -76Q-25 -62 0 -81Q23 -63 48 -76L80 -49Q48 -22 61 8L85 44L52 83Q13 59 -8 86Q-34 63 -61 79L-84 43Q-48 16 -59 -15L-79 -49Z';
      let hide =
        P(outline, 'url(#hide)', '#f0bd82', 2) +
        at(0, 0, fine(outline, '#ffcd91', 1.6).replace('<path', '<path stroke-dasharray="4 3"'), 0.91) +
        // 皮革颗粒合成一条路径：原来每块 300 个独立图形，整张背景约 1.5 万个，绘制很慢
        layer(
          0.28,
          fine(
            R(300, () => {
              const x = 93 * r() - 46,
                y = 118 * r() - 59,
                z = 0.8 + r(),
                a = (r() * 160 * Math.PI) / 180,
                cs = Math.cos(a) * z,
                sn = Math.sin(a) * z,
                n = (v) => v.toFixed(2);
              return 'M' + n(x) + ' ' + n(y) + 'q' + n(cs + sn) + ' ' + n(sn - cs) + ' ' + n(2 * cs) + ' ' + n(2 * sn);
            }),
            '#421c10',
            0.9,
          ),
        ) +
        layer(0.6, fine('M-40 -47Q-13 -32 -24 19T-16 57M18 -51Q2 -7 31 54', '#5a2717', 1.3));
      let clips = R(2, (i) =>
        at(
          i ? 45 : -45,
          -72,
          O(0, 0, 5, 5, dark, gold) + B(-7, -16, 14, 20, metal, 1) + line('M0 -16V-225', 1.4),
        ),
      );
      skyArt =
        gantry +
        layer(
          0.66,
          R(10, (i) => at(69 + i * 143, 177, hide + clips, 0.69)),
        ) +
        fog(268);
      left = at(-4, 46, hide + clips, 1.76) + at(30, 87, mark, 0.48, -9);
      ribbon = at(421, 57, hide + clips, 0.71, 9) + at(413, 57, mark, 0.31, -9);
    }

    // 醉辛：竹影月夜（用户 2026-12-22 选 A）
    if (t === 14) {
      const cane = (x, w, col, d, n = 9, h = 104) =>
        G('translate(' + x + ' -40) rotate(' + d + ')', R(n, (i) =>
          '<rect y="' + i * h + '" width="' + w + '" height="' + (h - 5) + '" rx="' + w / 5 + '" fill="' + col + '"/><path d="M' + w * 0.26 + ' ' + (i * h + 9) + 'v' + (h - 26) + '" stroke="#e6f0b8" stroke-opacity=".2" stroke-width="' + w * 0.1 + '"/>'));
      const leaf = (x, y, d, s, col, cl = '') =>
        G('translate(' + x + ' ' + y + ') rotate(' + d + ') scale(' + s + ')', '<path d="M0 0Q14-7 34 0Q14 6 0 0Z" fill="' + col + '"/>', cl);
      const leaves = (x0, x1, y0, y1, n, a, b) =>
        R(n, (i) => leaf(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), 20 + r() * 120, a + r() * b, i % 3 ? '#7f9d4d' : '#a9c46a', i % 5 ? '' : 'move'));
      const moon = (x, y, s) =>
        G('translate(' + x + ' ' + y + ') scale(' + s + ')', '<circle r="43" fill="#ecdfa4"/><circle cx="-12" cy="-11" r="7" fill="#d5c688" opacity=".6"/><circle cx="16" cy="12" r="10" fill="#d5c688" opacity=".5"/>');
      skyArt =
        light(1130, 190, 260) + moon(1130, 190, 2.1) +
        layer(0.5, cane(300, 13, '#40562a', 3) + cane(372, 9, '#40562a', -2) + cane(1010, 10, '#40562a', 2) + cane(960, 7, '#40562a', -3)) +
        fog(470);
      far = layer(0.8, shape('M0 640Q240 560 520 625T1010 600T1400 630V820H0Z', '#223016')) + fog(600);
      left = right = bottom = mark = dust = '';
      near =
        cane(44, 30, '#5d7a34', 2) + cane(118, 38, '#77964a', -2) + cane(206, 24, '#516b30', 3) +
        cane(1216, 24, '#516b30', -3) + cane(1290, 38, '#77964a', 2) + cane(1360, 30, '#5d7a34', -2) +
        leaves(20, 300, 20, 560, 34, 1.5, 2.1) + leaves(1190, 1390, 330, 760, 26, 1.5, 2) +
        shape('M0 748Q300 690 640 744T1400 726V820H0Z', '#1a2611');
      // 上下边渐隐，竹子和地面不会被齐齐切断
      const fade = (x) => '<g mask="url(#bmMask)">' + x + '</g>';
      near = '<defs><linearGradient id="bmFade" x2="0" y2="1"><stop stop-color="#000"/><stop offset=".2" stop-color="#fff"/><stop offset=".88" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="bmMask" maskUnits="userSpaceOnUse" x="0" y="0" width="1400" height="820"><rect width="1400" height="820" fill="url(#bmFade)"/></mask></defs>' + fade(near);
      far = fade(far);
      skyArt = fade(skyArt);
      ribbon =
        moon(376, 40, 0.62) + shape('M250 84q56-12 104 0t146-5v31H250Z', '#223016') +
        G('translate(0 0)', cane(412, 8, '#5d7a34', -3, 6, 28) + cane(430, 12, '#77964a', 2, 6, 28) + cane(468, 9, '#516b30', -4, 6, 28)) +
        R(20, (i) => leaf(412 + r() * 80, r() * 88, 20 + r() * 120, 0.5 + r() * 0.6, i % 3 ? '#7f9d4d' : '#a9c46a'));
    }

    // 横幅使用自带渐变定义的独立 SVG，避免跨页面引用。
    let canvas = `<svg viewBox="0 0 1400 820" preserveAspectRatio="none">${gradients}${shine}${haze}<g opacity=".8">${skyArt}${at(180, 359, left)}${at(1220, 366, right)}<g opacity=".56">${bottom}</g>${near}${dust}</g></svg>`;

    const xml =
      '<svg xmlns="http://www.w3.org/2000/svg" color="#' +
      c +
      '" viewBox="0 0 500 100" preserveAspectRatio="xMaxYMid slice">' +
      gradients +
      ribbon +
      '</svg>';
    return { canvas, banner: 'url("data:image/svg+xml,' + encodeURIComponent(xml) + '")' };
  }
// R227<
  // R227（用户 2026-12-26 选甲“圣域”）：光翼展开怪 · 充能震颤队自己的背景，不借别队的。
  // 元素都出自黑唐「黑派 品牌经理」自己的人格故事和立绘：立着的大锤、插进地里的光钉、写满符号的圣域、金光和黑色碎片。own＝队伍专属配色，其他配色只换色调
  function drawSanctum(c, ink, own) {
 let seed=1031+97;const r=()=>(seed=(seed*16807)%2147483647)/2147483647,f=x=>+x.toFixed(1),RAD=Math.PI/180;
 const hex=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)),mix=(a,b,k)=>'#'+hex(a).map((x,i)=>Math.round(x+(hex(b)[i]-x)*k).toString(16).padStart(2,'0')).join('');
 const G=(t,x,k='')=>`<g${t?` transform="${t}"`:''}${k?` class="${k}"`:''}>${x}</g>`,P=(d,fill='none',st='',w=1,o='')=>`<path d="${d}" fill="${fill}"${st?` stroke="${st}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`:''}${o?' '+o:''}/>`;
 let defs='',n=0;
 const lin=(L,vert=true)=>{const id='nq'+n++;defs+=`<linearGradient id="${id}" ${vert?'x2="0" y2="1"':''}>${L.map(([o,q,a=1])=>`<stop offset="${o}" stop-color="${q}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;return `url(#${id})`};
 const rad=(q,a)=>{const id='nq'+n++;defs+=`<radialGradient id="${id}"><stop stop-color="${q}" stop-opacity="${a}"/><stop offset="1" stop-color="${q}" stop-opacity="0"/></radialGradient>`;return `url(#${id})`};
 const glow=(x,y,rx,ry,q,a,k='')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${rad(q,a)}"${k?` class="${k}"`:''}/>`;
 const gold='#'+c,pale=mix(c,'ffffff',.62),deep=mix(c,'2a1d08',.55),dim=mix(c,'14100a',.72);let obs,obsV,nailG;
 const set=()=>{obs=lin([[0,'#6b6045'],[.16,'#37301f'],[.5,'#17140f'],[.86,'#0b0a09'],[1,'#3a3120']]);obsV=lin([[0,'#0c0b0a'],[.16,'#4a4129'],[.3,'#1b1711'],[.7,'#0d0c0b'],[.9,'#3d3521'],[1,'#0c0b0a']],false);nailG=lin([[0,deep],[.28,gold],[.5,'#fffdf2'],[.72,gold],[1,deep]],false)};
 // 光钉：钉尖在原点朝下，宽钉帽在上，照立绘：分瓣的钉帽、几层棱角的钉颈、细长钉身、矛尖
 const nail=(x,y,L,w,rot,a=1,k='')=>{const Y=q=>f(-L*q),X=q=>f(w*q);
  const nk=[[.5,.7],[1.45,.755],[.85,.8],[1.9,.87],[1.15,.925],[2.3,.965]],neck='M'+nk.map(([q,h])=>X(q)+' '+Y(h)).join('L')+'L'+nk.slice().reverse().map(([q,h])=>X(-q)+' '+Y(h)).join('L')+'Z';
  const tip=`M0 0L${X(1.35)} ${Y(.17)}L${X(.55)} ${Y(.25)}H${X(-.55)}L${X(-1.35)} ${Y(.17)}Z`,R=w*4.6,ry=w*1.5,cy=-L*.985;
  let seg='';for(let i=0;i<10;i++){const t0=(i+.18)*36*RAD,t1=(i+.82)*36*RAD,p=(t,q)=>f(Math.cos(t)*R*q)+' '+f(cy+Math.sin(t)*ry*q);seg+=`M${p(t0,.86)}L${p(t1,.86)}L${p(t1,.48)}L${p(t0,.48)}Z`}
  return G(`translate(${x} ${y}) rotate(${rot})`,G('',`<g opacity="${a}">`+glow(0,f(-L*.5),w*5,L*.62,gold,.34)+glow(0,f(cy),R*1.7,R*1.1,gold,.4)+P(`M${X(-.5)} ${Y(.22)}L${X(-.5)} ${Y(.74)}H${X(.5)}L${X(.5)} ${Y(.22)}Z`,nailG)+P(neck,nailG,'#fff8dc',.8)+P(`M0 ${Y(.7)}V${Y(.965)}M${X(-1.9)} ${Y(.87)}L0 ${Y(.845)}L${X(1.9)} ${Y(.87)}`,'none',deep,.9,'opacity=".7"')+P(tip,nailG,'#fffbe8',.8)+P(`M0 ${Y(.01)}V${Y(.24)}`,'none',deep,.9,'opacity=".6"')+
   `<ellipse cy="${f(cy+w*.5)}" rx="${f(R)}" ry="${f(ry)}" fill="${deep}"/><ellipse cy="${f(cy)}" rx="${f(R)}" ry="${f(ry)}" fill="${pale}" stroke="#fffdf0" stroke-width="1"/>`+P(seg,gold,'',0,'opacity=".75"')+`<ellipse cy="${f(cy)}" rx="${f(R*.38)}" ry="${f(ry*.38)}" fill="#fffdf2"/></g>`,k))};
 // 大锤：锤头是横放的黑色圆柱（长槽＋金边），两端是一圈圈的台阶；锤柄朝下
 const hammer=(x,y,s,rot,sh=430)=>{const L=150,H=74,ring=(cx,w,h)=>P(`M${cx-w/2} ${-h}H${cx+w/2}V${h}H${cx-w/2}Z`,obs,'#0a0908',1)+P(`M${cx-w/2+1.5} ${-h+2}V${h-2}`,'none',gold,1.5,'opacity=".75"');
  let sl='';for(const [yy,hh] of [[-50,15],[-23,19],[8,20],[38,16]])sl+=P(`M${-L+34} ${yy}h${2*L-68}q9 ${hh/2} 0 ${hh}h${-(2*L-68)}q-9 ${-hh/2} 0 ${-hh}Z`,'#060505',deep,1.6)+P(`M${-L+36} ${yy+hh-1}h${2*L-72}`,'none',gold,1.4,'opacity=".7"');
  const face=(cx,q)=>`<ellipse cx="${cx}" rx="17" ry="${H+9}" fill="${lin([[0,'#5a5036'],[.5,'#1a1610'],[1,'#0b0a09']])}" stroke="${gold}" stroke-width="2"/><ellipse cx="${cx+q}" rx="11" ry="${H-14}" fill="#0e0c0a" stroke="${deep}" stroke-width="1.6"/><ellipse cx="${cx+q}" rx="5" ry="${H-44}" fill="${dim}"/>`;
  return G(`translate(${x} ${y}) rotate(${rot}) scale(${s})`,(d=>P(`M-12 ${60*d}H12L10 ${sh}H-10Z`,obsV,'#0a0908',1)+P(`M-5 ${(H+34)*d}V${sh-10*d}`,'none',gold,1.4,'opacity=".6"')+P(`M-26 ${(H-4)*d}H26L20 ${(H+20)*d}H15L13 ${(H+52)*d}H-13L-15 ${(H+20)*d}H-20Z`,obsV,gold,1.5)+[.3,.34,.62,.66].map(q=>P(`M-12 ${f(sh*q)}H12`,'none',gold,2,'opacity=".7"')).join('')+P(`M-14 ${sh-8*d}H14L18 ${sh+8*d}L10 ${sh+28*d}H-10L-18 ${sh+8*d}Z`,obsV,gold,1.4))(sh<0?-1:1)+
   P(`M${-L} ${-H}H${L}V${H}H${-L}Z`,obs)+P(`M${-L} ${-H+3}H${L}`,'none',gold,2.2,'opacity=".8"')+P(`M${-L} ${H-2}H${L}`,'none',gold,1.4,'opacity=".5"')+P(`M${-L+20} ${-H+9}H${L-20}V${-H+17}H${-L+20}Z`,'#fff0c0','',0,'opacity=".16"')+P(`M${-L+20} ${H-16}H${L-20}V${H-9}H${-L+20}Z`,gold,'',0,'opacity=".1"')+sl+ring(L-8,16,H+5)+ring(L+8,14,H+9)+ring(-L+8,16,H+5)+face(-L-5,-3)+P(`M${L+15} ${-H-9}q10 ${H+9} 0 ${2*H+18}Z`,obs,deep,1.2))};
 // 衣料上爬开的符号：只用直线和折角
 const GL=['M0 0H16V16H0ZM0 0L16 16','M0 16L8 0L16 16ZM4 8H12','M0 0H16L8 16Z','M0 0V16H16M6 0V10H16','M8 0V16M0 6L8 0L16 6M0 13H16','M0 0H16V16M0 6H10V16','M8 0L16 8L8 16L0 8ZM8 0V16'];
 const glyph=(x,y,s,rot,a,w=1.5)=>G(`translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${s}) translate(-8 -8)`,P(GL[Math.floor(r()*GL.length)],'none',gold,w/s*1.0,`opacity="${a}"`));
 const shard=(x,y,q,dark)=>{const t=r()*6.28,p=[0,2.2+r()*.5,4.1+r()*.6].map(o=>f(x+Math.cos(t+o)*q*(.6+r()*.7))+' '+f(y+Math.sin(t+o)*q*(.6+r()*.7)));return P('M'+p.join('L')+'Z',dark?'#080706':gold,dark?deep:'#fff6d2',dark?.9:.6,`opacity="${dark?.85:f(.35+r()*.45)}"`)};
 const shards=(m,X0,X1,Y0,Y1,big=11)=>{let o='';for(let i=0;i<m;i++)o+=shard(f(X0+r()*(X1-X0)),f(Y0+r()*(Y1-Y0)),3+r()*r()*big,r()<.38);return o};
 const rays=(x,y,R,m,a,a0=0,a1=360)=>{let o='';const g=rad(gold,a);for(let i=0;i<m;i++){const t=(a0+(a1-a0)*(i+r()*.7)/m)*RAD,w=(.6+r()*1.8)*RAD,l=R*(.55+r()*.45);o+=`M${x} ${y}L${f(x+Math.cos(t-w)*l)} ${f(y+Math.sin(t-w)*l)}L${f(x+Math.cos(t+w)*l)} ${f(y+Math.sin(t+w)*l)}Z`}const id='nq'+n++;defs+=`<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="${f(R*.62)}"><stop stop-color="${gold}" stop-opacity="${a}"/><stop offset=".5" stop-color="${gold}" stop-opacity="${f(a*.42)}"/><stop offset="1" stop-color="${gold}" stop-opacity="0"/></radialGradient>`;return P(o,`url(#${id})`)};
 // 圣域：地上一圈圈的光环，环间写着符号
 const sanctum=(x,y,R,sq,a=1)=>{let o=glow(x,y,R*1.25,R*sq*1.4,gold,.3*a,'pulse');for(const [q,w] of [[1,2.4],[.95,1],[.72,1.6],[.36,1.4]])o+=`<ellipse cx="${x}" cy="${y}" rx="${f(R*q)}" ry="${f(R*q*sq)}" fill="none" stroke="${gold}" stroke-width="${w}" opacity="${f(.62*a)}"/>`;
  for(let i=0;i<30;i++){const t=i*12*RAD,q=.835;o+=G(`translate(${f(x+Math.cos(t)*R*q)} ${f(y+Math.sin(t)*R*q*sq)}) scale(1 ${sq*1.15})`,glyph(0,0,R/330,i*12+90,f(.6*a),1.5))}
  let d='';for(let i=0;i<8;i++){const p=t=>f(x+Math.cos(t)*R*.72)+' '+f(y+Math.sin(t)*R*.72*sq);d+=`M${p(i*45*RAD)}L${p((i*45+135)*RAD)}`}return o+P(d,'none',gold,1,`opacity="${f(.34*a)}"`)};
 const base=glow(700,430,900,460,'#'+ink,.55);
 const HARD='6b6045 37301f 17140f 0b0a09 3a3120 0c0b0a 4a4129 1b1711 0d0c0b 3d3521 5a5036 1a1610 0a0908 060505 0e0c0a 080706 0c0a08'.split(' ');
 const tone=s=>own?s:s.replace(/#([0-9a-f]{6})\b/gi,(m,h)=>/^fff/i.test(h)?mix(c,'ffffff',.86):HARD.includes(h)?mix('0a0b10',c,hex(h).reduce((x,y)=>x+y)/640):m);
 set();const scene=base+rays(1200,720,720,26,.24,180,360)+rays(180,748,600,20,.18,185,355)+sanctum(1180,752,300,.2)+sanctum(180,764,250,.2,.85)+
   nail(300,560,190,7,24,.42,'mist')+nail(470,600,190,6,20,.28)+nail(930,600,190,6,-20,.28)+
   hammer(1236,676,.74,-7,-640)+nail(1072,764,236,10,-15,1)+nail(1368,768,214,8.5,13,.9)+
   nail(164,774,272,12.5,16,1)+nail(52,756,226,9.5,9,.85)+nail(292,760,214,9,27,.92,'dyDip')+
   [[164,774],[52,756],[292,760],[1072,764],[1368,768]].map(([x,y])=>glow(x,y,64,15,'#fff4c8',.55)).join('')+shards(44,0,420,480,770)+shards(48,980,1400,470,770)+shards(14,420,980,420,700,7);
 const canvas=tone(`<svg viewBox="0 0 1400 820" preserveAspectRatio="none"><defs>${defs}</defs><g opacity=".84">${scene}</g></svg>`);
 defs='';n=200;set();
 const top=rays(430,92,190,18,.3,185,355)+sanctum(420,88,84,.17)+hammer(440,64,.2,-6,-560)+nail(352,92,104,3.2,18,1)+nail(316,90,82,2.5,14,.75)+nail(390,86,70,2.2,24,.8)+nail(490,90,84,2.6,-14,.85)+shards(20,290,500,14,86,4);
 const xml=tone(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 100" preserveAspectRatio="xMaxYMid slice"><defs>${defs}</defs>${top}</svg>`);
 return {canvas,banner:'url("data:image/svg+xml,'+encodeURIComponent(xml)+'")'};
  }
// >R227
  // R206 / R207（用户 2026-12-25）：黑派玛自己的背景，不借别队的。R207 按她的官方人格故事重画：
  // 一个人守着染色室，六只手照看染缸、把线浸进去再捞出来；有人靠近时尖腿会自己刺出去；一直想做一条天蓝色的连衣裙；屋里到处是溅开的颜色。
  // 立绘里的气泡状染料团、机械手拉着的红线也在这里。tone：own 用自己的蓝→红，blue 是默认蓝，其他配色按那套主色深浅；裙子一直是天蓝色
  function drawDyehouse(c, ink, tone) {
    let seed = 207;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647, f = (v) => +v.toFixed(1), RAD = Math.PI / 180;
    const hex = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
    const mix = (a, b, k) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * k).toString(16).padStart(2, '0')).join('');
    const stops = tone === 'own' ? ['3a68cc', '4f97dd', '7663c8', '9d4a97', 'bd4a62', 'd9705a', 'e6a869'] : tone === 'blue' ? ['1f4fa8', '2f74c9', '4a90dc', '5b7fd0', '6aa6e6', '8dc0f0', 'b8dcfb'] : [0.15, 0.35, 0.5, 0.62, 0.75, 0.88, 1].map((k) => mix(ink, c, k).slice(1));
    const S = (k) => { const x = Math.max(0, Math.min(0.9999, k)) * (stops.length - 1), i = Math.floor(x); return mix(stops[i], stops[i + 1], x - i); };
    const cool = S(0.12), red = S(0.66), dark = '#0d0e18';
    const G = (t, x, k = '') => `<g${t ? ` transform="${t}"` : ''}${k ? ` class="${k}"` : ''}>${x}</g>`;
    const P = (d, fill = 'none', st = '', w = 1, o = '') => `<path d="${d}" fill="${fill}"${st ? ` stroke="${st}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"` : ''}${o ? ' ' + o : ''}/>`;
    let defs = '', n = 0;
    const lin = (list, v = true) => { const id = 'dy' + n++; defs += `<linearGradient id="${id}" ${v ? 'x2="0" y2="1"' : ''}>${list.map(([o, col, a = 1]) => `<stop offset="${o}" stop-color="${col}" stop-opacity="${a}"/>`).join('')}</linearGradient>`; return `url(#${id})`; };
    const rad = (col, a) => { const id = 'dy' + n++; defs += `<radialGradient id="${id}"><stop stop-color="${col}" stop-opacity="${a}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>`; return `url(#${id})`; };
    const glow = (x, y, rx, ry, col, a, k = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${rad(col, a)}"${k ? ` class="${k}"` : ''}/>`;
    let metal, plate, brass;
    const setMetal = () => { metal = lin([[0, '#8d8797'], [0.22, '#544e60'], [0.6, '#2c2836'], [1, '#17141f']]); plate = lin([[0, '#6d6678'], [0.3, '#3b3646'], [1, '#14121b']]); brass = '#b99b62'; };
    // 一节机械肢：在自己的坐标里横着画，明暗才会跟着转
    const seg = (p, q, a, b, o = {}) => {
      const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy), m = f(L * 0.4), a2 = a / 2, b2 = b / 2;
      let x = P(`M0 ${-a2}Q${m} ${f(-a2 * 1.18)} ${f(L)} ${-b2}V${b2}Q${m} ${f(a2 * 1.12)} 0 ${a2}Z`, o.fill || metal, '#0c0a12', 1.4) + P(`M${f(L * 0.06)} ${f(-a2 * 0.62)}Q${m} ${f(-a2 * 0.86)} ${f(L * 0.94)} ${f(-b2 * 0.6)}`, 'none', o.edge || '#cfc6d6', 1.3, 'opacity=".5"');
      if (o.bands) for (let i = 0; i < o.bands; i++) { const k = 0.2 + (i * 0.62) / Math.max(1, o.bands - 1 || 1), h = (a + (b - a) * k) / 2; x += P(`M${f(L * k)} ${f(-h * 1.08)}V${f(h * 1.06)}`, 'none', brass, 2.6) + P(`M${f(L * k + 3)} ${f(-h)}V${f(h)}`, 'none', '#0c0a12', 1.2, 'opacity=".6"'); }
      if (o.wound) for (let i = 0; i < 11; i++) { const k = 0.3 + i * 0.028, h = (a + (b - a) * k) / 2; x += P(`M${f(L * k)} ${f(-h * 1.14)}L${f(L * k + 4)} ${f(h * 1.12)}`, 'none', i % 3 ? '#d8b25a' : '#f2d48a', 2.4); }
      return G(`translate(${f(p[0])} ${f(p[1])}) rotate(${f(Math.atan2(dy, dx) / RAD)})`, x);
    };
    const joint = (p, q, w = 1) => `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(q)}" fill="#1b1824" stroke="${brass}" stroke-width="${2 * w}"/><circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(q * 0.42)}" fill="#7a7286"/>`;
    // 溅开的染料
    const splat = (x, y, R, col, a = 0.8) => {
      const m = 13, pt = Array.from({ length: m }, (_, i) => { const v = r(), q = R * (v > 0.8 ? 1.35 + r() * 0.5 : 0.62 + v * 0.42), z = ((i + r() * 0.5) / m) * 6.283; return [Math.cos(z) * q, Math.sin(z) * q]; });
      let d = ''; pt.forEach((p, i) => { const q = pt[(i + 1) % m], mx = f((p[0] + q[0]) / 2), my = f((p[1] + q[1]) / 2); d += i ? `Q${f(p[0])} ${f(p[1])} ${mx} ${my}` : `M${mx} ${my}`; });
      const z = pt[1], y0 = pt[0]; d += `Q${f(y0[0])} ${f(y0[1])} ${f((y0[0] + z[0]) / 2)} ${f((y0[1] + z[1]) / 2)}Z`;
      for (let i = 0; i < 9; i++) { const t = r() * 6.283, q = R * (1.2 + r() * 1.5), s = f(R * (0.05 + r() * r() * 0.26)); d += `M${f(Math.cos(t) * q - s)} ${f(Math.sin(t) * q)}a${s} ${s} 0 1 0 ${f(s * 2)} 0a${s} ${s} 0 1 0 ${f(-s * 2)} 0Z`; }
      return `<path transform="translate(${x} ${y})" d="${d}" fill="${col}" opacity="${a}"/>`;
    };
    // 机械手：手腕在原点朝右伸。返回图和五个指尖（全图坐标），红线从指尖出发
    const POSE = {
      spread: [[-66, -34, -8], [-26, -2, 20], [-7, 12, 34], [12, 32, 54], [31, 52, 74]],
      pinch: [[-58, -14, 14], [-34, -8, 40], [2, 34, 70], [16, 52, 92], [30, 68, 108]],
      hold: [[-44, 6, 40], [-14, 26, 66], [-2, 40, 82], [10, 54, 98], [22, 68, 112]],
    };
    const hand = (x, y, s, rot, pose, flip = 1) => {
      const B = [[14, -20], [55, -18], [60, -6], [58, 7], [51, 19]], LN = [[27, 23, 17], [31, 23, 18], [35, 26, 20], [32, 24, 18], [25, 18, 15]], W = [14, 12, 12.5, 12, 10.5], tips = [];
      let far = '', near = '';
      [4, 3, 2, 1, 0].forEach((i) => {
        let p = B[i], o = '';
        LN[i].forEach((l, j) => { const a = POSE[pose][i][j] * RAD, q = [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l]; o += seg(p, q, W[i] * (1 - j * 0.16), j === 2 ? W[i] * 0.26 : W[i] * (0.84 - j * 0.16), { fill: plate }) + joint(p, W[i] * (0.52 - j * 0.06), 0.6); p = q; });
        tips[i] = p; if (i) far += o; else near = o;
      });
      const palm = P('M-4 -15Q18 -29 50 -27Q66 -22 66 -4Q66 20 52 27Q22 30 -4 15Z', metal, '#0c0a12', 1.6) + P('M8 -15Q28 -21 48 -19M12 14Q30 20 48 18', 'none', '#cfc6d6', 1.3, 'opacity=".4"') + P('M20 -8H48L52 0L48 9H20L15 0Z', '#1f1b29', brass, 1.5) + `<circle cx="33" cy="0" r="4.5" fill="${red}" opacity=".85"/>`;
      const ca = Math.cos(rot * RAD), sa = Math.sin(rot * RAD), w = (p) => { const X = p[0] * s, Y = p[1] * s * flip; return [x + X * ca - Y * sa, y + X * sa + Y * ca]; };
      return { svg: G(`translate(${x} ${y}) rotate(${rot}) scale(${s} ${s * flip})`, far + palm + near + joint([-4, 0], 13)), tips: tips.map(w) };
    };
    const arm = (pts, a, b) => { let o = ''; for (let i = 0; i < pts.length - 1; i++) { const k = i / (pts.length - 1), w = a + (b - a) * k; o += seg(pts[i], pts[i + 1], w, w * 0.78, { bands: 2 }); if (i) o += joint(pts[i], w * 0.56, 1.2); } return o; };
    // 尖腿：大腿缠着黄线，小腿一路收成针尖
    const leg = (hip, knee, tip, w) => seg(knee, tip, w * 0.72, 0.6, { edge: '#efe6d6' }) + seg(hip, knee, w, w * 0.74, { wound: 1, bands: 1 }) + joint(knee, w * 0.5, 1.3) + P(`M${f(tip[0] - 26)} ${f(tip[1] + 3)}q26 9 52 0`, 'none', '#000', 5, 'opacity=".4"');
    const thread = (p, q, sag, w = 1.7, col = red, a = 0.9) => P(`M${f(p[0])} ${f(p[1])}Q${f((p[0] + q[0]) / 2)} ${f((p[1] + q[1]) / 2 + sag)} ${f(q[0])} ${f(q[1])}`, 'none', col, w, `opacity="${a}"`);
    // 从天花板垂下来的气泡状染料团
    const cluster = (x, w, h, k, a = 1) => {
      const col = S(k), lite = S(k + 0.1); let o = glow(x, h * 0.45, w * 1.5, h * 0.85, col, 0.42 * a);
      for (let i = 0; i < 17; i++) { const v = r(), y = v * h * 0.86, half = (w / 2) * (1 - v * 0.78), cx = f(x + (r() * 2 - 1) * half), R = f((w / 7) * (1.25 - v * 0.55) * (0.7 + r() * 0.6)); o += `<circle cx="${cx}" cy="${f(y)}" r="${R}" fill="${mix(col.slice(1), '0d0e18', 0.62)}" fill-opacity=".72" stroke="${lite}" stroke-width="2" stroke-opacity=".8"/>` + P(`M${f(cx - R * 0.55)} ${f(y - R * 0.2)}Q${f(cx - R * 0.42)} ${f(y - R * 0.62)} ${cx} ${f(y - R * 0.64)}`, 'none', '#fff', 1.6, 'opacity=".35"'); }
      for (let i = 0; i < 4; i++) { const dx = f(x + (i - 1.5) * w * 0.12), y0 = f(h * (0.72 + r() * 0.12)), l = f(30 + r() * 80); o += P(`M${dx} ${y0}v${l}`, 'none', col, 3.4) + `<circle cx="${dx}" cy="${f(y0 + l)}" r="4.2" fill="${lite}"/>`; }
      return a < 1 ? `<g opacity="${a}">${o}</g>` : o;
    };
    // 染缸：铜箍圆缸，液面自己发光，缸身溅满颜色
    const vat = (x, y, w, h, col, col2) => {
      const e = w * 0.2, side = `M${-w} 0C${-w * 1.02} ${h * 0.5} ${-w * 0.9} ${h * 0.85} ${-w * 0.8} ${h}A${w * 0.8} ${e * 0.8} 0 0 0 ${w * 0.8} ${h}C${w * 0.9} ${h * 0.85} ${w * 1.02} ${h * 0.5} ${w} 0Z`;
      const hoop = (k, q) => P(`M${-w * q} ${h * k}A${w * q} ${e * 0.95} 0 0 0 ${w * q} ${h * k}`, 'none', '#8f6a45', 7) + P(`M${-w * q} ${h * k - 2}A${w * q} ${e * 0.95} 0 0 0 ${w * q} ${h * k - 2}`, 'none', '#d1a873', 1.4);
      return glow(x, y - 20, w * 1.7, w * 1.0, col, 0.45, 'pulse') + G(`translate(${x} ${y})`,
        P(side, lin([[0, '#1a1826'], [0.18, '#45415a'], [0.42, '#252236'], [0.8, '#12111c'], [1, '#2d2a40']], false)) + hoop(0.3, 0.985) + hoop(0.76, 0.89) +
        splat(f(-w * 0.42), f(h * 0.6), w * 0.11, S(0.92), 0.75) + splat(f(w * 0.36), f(h * 0.62), w * 0.13, S(0.7), 0.7) + splat(f(-w * 0.02), f(h * 0.86), w * 0.08, S(0.36), 0.8) +
        `<ellipse rx="${w}" ry="${f(e)}" fill="#5d5874"/><ellipse rx="${f(w * 0.93)}" ry="${f(e * 0.88)}" fill="${dark}"/><ellipse cy="4" rx="${f(w * 0.9)}" ry="${f(e * 0.8)}" fill="${lin([[0, col2], [0.55, col], [1, mix(col.slice(1), '0d0e18', 0.45)]])}"/>` +
        [0.72, 0.5, 0.27].map((q, i) => `<ellipse cx="${i * 6 - 8}" cy="5" rx="${f(w * q)}" ry="${f(e * 0.8 * q)}" fill="none" stroke="#fff" stroke-opacity="${f(0.2 + i * 0.1)}" stroke-width="1.6"/>`).join('') +
        [-0.55, 0.12, 0.62].map((q, i) => P(`M${f(w * q)} ${f(e * 0.75)}q${3 + i} ${20 + i * 9} -1 ${34 + i * 12}`, 'none', col, 4)).join(''));
    };
    const steam = (x, y, s, col, k) => G(`translate(${x} ${y}) scale(${s})`, G('', [[0, 0, 70, 44], [38, -58, 60, 50], [-14, -116, 74, 46]].map((q) => glow(...q, col, 0.15)).join(''), k));
    // 天蓝色连衣裙：还没做完，立在人台上，下摆有白色的假缝线
    const dress = (x, y, s) => {
      const body = 'M-34 -196C-24 -184 24 -184 34 -196L52 -190C50 -160 44 -146 47 -118C46 -92 36 -78 34 -62C62 -10 104 78 132 176C112 190 96 176 78 188C58 200 42 184 20 194C0 202 -20 184 -42 194C-62 202 -80 180 -100 190C-114 194 -124 184 -132 176C-104 78 -62 -10 -34 -62C-36 -78 -46 -92 -47 -118C-44 -146 -50 -160 -52 -190Z';
      return glow(x, y, 210 * s, 270 * s, '#7cc7f2', 0.3, 'pulse') + G(`translate(${x} ${y}) scale(${s})`,
        P('M0 180V262M-44 268Q0 250 44 268', 'none', '#6f6879', 7) + P('M-15 -196Q-13 -224 0 -226Q13 -224 15 -196Q0 -188 -15 -196Z', '#4b4556', '#8d8599', 1.6) +
        G('', P(body, lin([[0, '#a9def8'], [0.34, '#7cc4ef'], [0.36, '#8fd0f4'], [0.75, '#5fb0e6'], [1, '#4a97d6']]), '#d7f0fd', 1.6) +
          P('M-14 -58C-26 10 -52 100 -62 186M8 -58C12 20 10 110 2 192M24 -58C44 10 70 100 84 182M-28 -58C-52 10 -88 100 -112 184', 'none', '#2f78b8', 7, 'opacity=".22"') + P('M-6 -58C-14 20 -28 110 -34 188M16 -58C28 20 40 110 46 188', 'none', '#fff', 4, 'opacity=".25"') +
          P('M-35 -66Q0 -54 35 -66L36 -50Q0 -38 -36 -50Z', '#dff3fd') + P('M-10 -52L-22 -8M-4 -50L-8 0', 'none', '#dff3fd', 5) +
          P('M0 -188V-68M-30 -180Q-22 -130 -28 -70M30 -180Q22 -130 28 -70', 'none', '#fff', 1.6, 'stroke-dasharray="6 5" opacity=".75"') + P('M-122 160Q-90 176 -60 172T0 178T62 172T122 160', 'none', '#fff', 2, 'stroke-dasharray="8 6" opacity=".85"') +
          [[-60, 172], [0, 178], [62, 172]].map(([a, b]) => P(`M${a - 5} ${b - 12}L${a + 3} ${b + 6}`, 'none', '#f4f0e4', 1.8) + `<circle cx="${a - 5}" cy="${b - 13}" r="3" fill="${red}"/>`).join(''), 'dySway'));
    };
    // 手里捞着的线束：上半截是本色，浸过的下半截上了色
    const skein = (x, y, len, k, w = 34) => { let o = ''; for (let i = 0; i < 11; i++) { const a = f(x - w / 2 + i * (w / 10)), d = `M${x} ${y}C${a} ${f(y + 18)} ${a} ${f(y + len * 0.5)} ${f(a + r() * 5 - 2)} ${f(y + len + r() * 10)}`; o += P(d, 'none', lin([[0, '#cfc6dc'], [0.4, '#a79cc4'], [0.62, S(k)], [1, S(k + 0.1)]]), 2.6); } return o; };

    // —— 整张背景 ——
    setMetal();
    const H1 = hand(196, 420, 0.92, 96, 'pinch', -1), H2 = hand(322, 540, 0.72, 128, 'hold'), H3 = hand(62, 468, 0.66, 62, 'spread', -1);
    const H4 = hand(1090, 176, 0.86, 48, 'spread', -1), H5 = hand(1068, 452, 0.72, 4, 'pinch'), H6 = hand(1352, 604, 0.74, 196, 'pinch', -1);
    const seam = [[1192, 250], [1204, 292], [1250, 300], [1238, 256], [1222, 236]];
    const floor = P('M0 742H1400V820H0Z', lin([[0, '#1b1929', 0.92], [1, '#08080f']])) + glow(180, 776, 330, 42, cool, 0.42) + glow(1220, 780, 330, 40, '#6bb9ec', 0.36) + glow(700, 784, 260, 30, S(0.5), 0.3) + P('M0 742H1400', 'none', '#46415c', 1.6);
    const stains = [[60, 792, 20, 0.92], [372, 772, 17, 0.7], [452, 796, 13, 0.3], [640, 782, 15, 0.1], [742, 800, 19, 0.84], [930, 778, 14, 0.42], [1040, 800, 18, 0.62], [1356, 794, 17, 0.2], [1148, 804, 12, 0.94]].map(([x, y, q, k]) => G(`translate(0 ${f(y * 0.55)}) scale(1 .45)`, splat(x, y, q * 1.5, S(k), 0.7))).join('') +
      [[28, 330, 16, 0.86], [352, 296, 14, 0.62], [286, 160, 11, 0.94], [1034, 330, 15, 0.16], [1376, 420, 17, 0.36], [1330, 250, 11, 0.9], [520, 420, 15, 0.7], [860, 470, 17, 0.2], [690, 360, 12, 0.92]].map(([x, y, q, k]) => splat(x, y, q, S(k), 0.4)).join('');
    const scene = cluster(470, 120, 210, 0.3, 0.5) + cluster(650, 100, 170, 0.46, 0.42) + cluster(850, 128, 220, 0.62, 0.5) + cluster(986, 90, 150, 0.8, 0.45) +
      cluster(64, 128, 262, 0.36) + cluster(238, 112, 196, 0.12) + cluster(1318, 150, 236, 0.66) + cluster(1186, 78, 120, 0.86, 0.8) + floor + stains +
      `<g opacity=".6">${steam(566, 640, 0.6, S(0.42), 'mist2') + vat(566, 678, 72, 64, S(0.4), S(0.52)) + steam(812, 640, 0.6, S(0.7), 'mist') + vat(812, 678, 72, 64, S(0.64), S(0.78))}</g>` +
      // 横过整间屋子的红线
      thread(H3.tips[1], H4.tips[4], 210, 1.8, red, 0.6) + thread(H3.tips[2], H4.tips[3], 268, 1.6, red, 0.5) + thread(H2.tips[1], H5.tips[1], 150, 1.6, red, 0.5) +
      // 左：三只手照看染缸
      arm([[-30, 250], [10, 372], [62, 468]], 38, 26) + H3.svg + vat(178, 636, 146, 122, cool, S(0.26)) +
      G('', arm([[252, -20], [262, 214], [196, 420]], 46, 30) + skein(f(H1.tips[1][0]), f(H1.tips[1][1]), 124, 0.1) + H1.svg, 'dyDip') + P('M118 640a62 9 0 0 0 124 0', 'none', '#fff', 1.6, 'opacity=".35"') +
      arm([[404, -20], [424, 332], [322, 540]], 38, 25) + H2.svg + thread(H3.tips[3], [150, 646], 20) + steam(110, 600, 1.1, S(0.2), 'mist') + steam(262, 590, 0.85, S(0.36), 'mist2') +
      // 右：尖腿护着天蓝色的裙子，三只手在缝
      leg([1420, 330], [1300, 122], [1372, 768], 44) + leg([1424, 214], [1146, 62], [1036, 764], 48) + dress(1218, 474, 1.02) +
      arm([[980, -20], [1022, 78], [1090, 176]], 40, 28) + H4.tips.map((p, i) => thread(p, seam[i], 16 + i * 4)).join('') + H4.svg +
      arm([[914, -20], [940, 330], [1068, 452]], 38, 25) + thread(H5.tips[1], [1172, 408], 12) + thread([1172, 408], [1262, 412], 10, 1.6) + H5.svg +
      arm([[1424, 512], [1410, 588], [1352, 604]], 34, 25) + thread(H6.tips[1], [1280, 648], 14) + thread([1280, 648], [1154, 652], 14, 1.6) + H6.svg +
      splat(1112, 250, 9, S(0.92), 0.8) + splat(214, 318, 9, S(0.7), 0.8) + splat(1000, 392, 7, S(0.2), 0.85);
    const view = `<svg viewBox="0 0 1400 820" preserveAspectRatio="none"><defs>${defs}</defs><g opacity=".86">${scene}</g></svg>`;

    // —— 队伍横幅：左边留给文字，右边是裙子、机械手和红线 ——
    defs = ''; n = 100; setMetal();
    const b1 = hand(368, 20, 0.36, 38, 'spread', -1), b2 = hand(486, 78, 0.32, 190, 'pinch', -1);
    const ribbon = glow(330, 40, 110, 70, cool, 0.3) + glow(480, 40, 90, 70, red, 0.24) + G('scale(.42)', cluster(748, 100, 150, 0.36, 0.7) + cluster(1132, 110, 130, 0.66, 0.6)) +
      splat(306, 74, 6, S(0.9), 0.5) + splat(342, 88, 5, S(0.66), 0.5) + splat(478, 26, 5, S(0.3), 0.5) + dress(432, 64, 0.21) +
      thread([262, 104], b1.tips[2], 14, 1, red, 0.6) + thread([292, 104], b1.tips[3], 10, 1, red, 0.6) + [[424, 30], [427, 40], [436, 42], [439, 32]].map((q, i) => thread(b1.tips[i + 1], q, 5, 1)).join('') + thread(b2.tips[1], [440, 92], 4, 1) +
      arm([[326, -16], [342, -4], [368, 20]], 15, 11) + b1.svg + arm([[510, 60], [503, 74], [486, 78]], 13, 10) + b2.svg;
    const xml = `<svg xmlns="http://www.w3.org/2000/svg" color="#${c}" viewBox="0 0 500 100" preserveAspectRatio="xMaxYMid slice"><defs>${defs}</defs>${ribbon}</svg>`;
    return { canvas: view, banner: 'url("data:image/svg+xml,' + encodeURIComponent(xml) + '")' };
  }

  // 仅在队伍或配色改变时重画，避免随楼层刷新重启动画。
  let current = '',
    host,
    art,
    motion = false,
    onFloor = true; // R81b：开局准备（选队页）不放动态大背景，进楼层才放
  const wide = window.matchMedia('(min-width: 701px)');
  function pause() {
    host?.toggleAttribute('paused', !onFloor || !motion || document.hidden);
    host?.toggleAttribute('force', motion === 'force');
    queueMotion();
  }
  // 背景动画由这里每秒推进约 10 次。交给浏览器会每秒整张重画 60 次，静止不动也占满主线程。
  // 换层后的半秒先停住，让内容先显示。
  const MOTION_MS = 100;
  let motionTimer = 0,
    motionAnims = null,
    motionQueued = false,
    motionHold = 0;
  function queueMotion() {
    motionHold = performance.now() + 500;
    if (motionQueued) return;
    motionQueued = true;
    // 等这一帧画完再读动画列表：提前读会逼浏览器把整页样式多算一遍。
    requestAnimationFrame(() => setTimeout(() => {
      motionQueued = false;
      clearInterval(motionTimer);
      motionTimer = 0;
      motionAnims = null;
      if (!host || !host.isConnected || host.hasAttribute('paused')) return;
      const all = host.shadowRoot.getAnimations?.({ subtree: true }) || host.shadowRoot.getAnimations?.() || [];
      for (const a of all) a.pause();
      if (!all.length) return;
      motionAnims = all;
      motionTimer = setInterval(() => {
        if (document.hidden || performance.now() < motionHold) return;
        for (const a of motionAnims) a.currentTime = (Number(a.currentTime) || 0) + MOTION_MS;
      }, MOTION_MS);
    }, 0));
  }
  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', () => queueMotion());
  // R86：窄屏（手机、缩窄的窗口）也画背景，只在卡片下面的空白里露出来（方案 B）。
  // 每个 .r14page 记下内容到哪里为止（--r86h），CSS 用它让内容区不透明、下面透明。
  let measureQueued = false;
  function measure() {
    measureQueued = false;
    const root = document.documentElement;
    const web = root.classList.contains('mdWeb');
    const needHeight = !web || root.hasAttribute('data-scene-narrow');
    // 一次读完所有坐标再写样式，避免每个页签都触发整页重新布局。
    const heights = [];
    let end = 0;
    // R306：只认露出最多的那一页；滑动换页时旁边那页也露一点，以前会按两页里长的那页算
    const pages = [...document.querySelectorAll('#app .r14page')], shown = p => { const r = p.getBoundingClientRect(); return Math.min(r.right, innerWidth) - Math.max(r.left, 0); };
    const current = pages.reduce((a, p) => shown(p) > (a ? shown(a) : 0) ? p : a, null);
    for (const page of pages) {
      const r = page.getBoundingClientRect();
      const visible = page === current;
      let bottom = 0;
      for (const kid of page.children) {
        const y = visible || !web ? kid.getBoundingClientRect().bottom : 0;
        if (visible) end = Math.max(end, y);
        if (needHeight) bottom = Math.max(bottom, web ? kid.offsetTop + kid.offsetHeight : y - r.top + page.scrollTop);
      }
      if (needHeight) heights.push([page, Math.ceil(bottom + (web ? 14 : 6)) + 'px']);
    }
    arrange();
    const px = Math.ceil(end) + 'px';
    if (root.style.getPropertyValue('--r117end') !== px) root.style.setProperty('--r117end', px);
    for (const [page,h] of heights) {
      if (page.style.getPropertyValue('--r86h') !== h) page.style.setProperty('--r86h', h);
    }
  }
  function queueMeasure() {
    if (measureQueued) return;
    measureQueued = true;
    requestAnimationFrame(measure);
  }
  if (typeof MutationObserver === 'function') {
    new MutationObserver(queueMeasure).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['open', 'class', 'hidden'] });
  }
  // R306：换页（横向滑动）、滚动、图片载入、改窗口大小后都重新量一次
  let settle = 0;
  const remeasure = () => { queueMeasure(); clearTimeout(settle); settle = setTimeout(queueMeasure, 160); };
  document.addEventListener('scroll', e => { if (e.target.closest?.('#app')) remeasure(); }, { capture: true, passive: true });
  document.addEventListener('load', e => { if (e.target.closest?.('#app')) remeasure(); }, true);
  window.addEventListener('resize', remeasure);
  function arrange(){
    if(!host||!onFloor||!document.querySelector("#app"))return;
    const shadow=host.shadowRoot, app=document.querySelector('#app').getBoundingClientRect(),w=innerWidth,h=innerHeight;
    const compact=app.left<110||w<=701;
    let page=document.querySelector('#sheet .r14page'),end=page?Math.max(page.getBoundingClientRect().top,...Array.from(page.children,e=>e.getBoundingClientRect().bottom)):h*.48;
    const bottom=compact?Math.min(h,page?.getBoundingClientRect().bottom||h):h;
    // R306：桌面版整张图铺满内容区，不再只画在下面的空白里（会被切成半截）
    const full=!document.documentElement.classList.contains('mdWeb');
    const height=compact?Math.min(w*.99,full?bottom-(page?.getBoundingClientRect().top||0):Math.max(w*.38,bottom-end+25)):Math.min(h,app.left*2.12);
    const geometry=[compact,w,h,app.left,bottom,height].join('/');
    if(host.dataset.geometry===geometry)return;
    host.dataset.geometry=geometry;
    queueMotion(); // 左右分栏显示 / 隐藏后，动画对象会重建
    // 窄窗口只显示一张完整图。需要左右分栏时才创建右侧副本。
    const single=compact&&w/height>1.38;
    if(!shadow.querySelector('.wing.r')&&!single){
      const right=document.createElement('div');
      right.className='wing r';
      right.innerHTML=art.canvas.replace(/id="([^"]+)"/g,'id="rt$1"').replace(/url\(#/g,'url(#rt').replace(/href="#/g,'href="#rt');
      shadow.append(right);
    }
    for(let el of shadow.querySelectorAll('.wing')){
      const right=el.classList.contains('r'),width=compact?Math.min(w*.62,height*.68):app.left+12;
      el.style.cssText='height:'+height+'px;width:'+width+'px;bottom:'+(compact?h-bottom:Math.max(0,(h-height)*.38))+'px;'+(right?'right':'left')+':0';
      if(single){
        el.style.display=right?'none':'block';el.style.width='100%';el.style.maskImage='none';el.style.bottom=(h-bottom)+'px';el.querySelector('svg').setAttribute('viewBox','0 0 1400 820');el.querySelector('svg').setAttribute('preserveAspectRatio','xMidYMid slice');continue
      }
      const v=el.querySelector('svg'),span=width/height*820;
      v.setAttribute('viewBox',(right?1400-span:0)+' 0 '+span+' 820');
      v.setAttribute('preserveAspectRatio','xMidYMid meet')
    }
  }
  
  function layout() {
    const root = document.documentElement;
    const narrow = !wide.matches;
    if (!art || !onFloor) {
      // 仅复用当前队伍。换队时仍会释放旧背景。
      if(host)host.style.visibility='hidden';
      pause();
      root.removeAttribute('data-scene-narrow');
      return;
    }
    root.toggleAttribute('data-scene-narrow', narrow);
    if (narrow) queueMeasure();
    if (host) {
      host.style.visibility='';
      host.toggleAttribute('narrow', narrow);
      queueMeasure();
      return;
    }
    host = document.createElement('div');
    host.id = 'mdScene';
    host.setAttribute('aria-hidden', 'true');
    const ambCSS = `
      @keyframes wingBreath{0%,100%{transform:translate3d(0,0,0) scale(1);opacity:.86}50%{transform:translate3d(0,-5px,0) scale(1.024);opacity:1}}
      @keyframes moteRise{0%{transform:translate3d(0,0,0) scale(.6);opacity:0}18%{opacity:.78}82%{opacity:.55}100%{transform:translate3d(var(--dx,14px),-165px,0) scale(1.15);opacity:0}}
      .atmo{position:absolute;inset:0;pointer-events:none;background:
        radial-gradient(rgba(255,255,255,.04) 1px,transparent 1px),
        linear-gradient(125deg,color-mix(in srgb,currentColor 14%,transparent) 0%,transparent 36%,transparent 64%,color-mix(in srgb,currentColor 12%,transparent) 100%),
        radial-gradient(ellipse 42% 48% at 14% 78%,color-mix(in srgb,currentColor 20%,transparent),transparent 72%),
        radial-gradient(ellipse 42% 48% at 86% 76%,color-mix(in srgb,currentColor 18%,transparent),transparent 72%);
        background-size:24px 24px,100% 100%,100% 100%,100% 100%}
      .wing{position:absolute;overflow:hidden;pointer-events:none;will-change:transform,opacity;animation:wingBreath 14s ease-in-out infinite}
      .wing.r{animation-delay:-7s}
      .wing svg,:host([narrow]) .wing svg{position:absolute;inset:0;width:100%;height:100%;filter:drop-shadow(0 0 18px color-mix(in srgb,currentColor 34%,transparent)) saturate(1.18) contrast(1.06)}
      .wing.r{mask-image:linear-gradient(90deg,transparent,#000 30%,#000 88%,transparent),linear-gradient(180deg,transparent,#000 18%,#000 92%,transparent);mask-composite:intersect;-webkit-mask-image:linear-gradient(90deg,transparent,#000 30%)}
      .wing.l{mask-image:linear-gradient(270deg,transparent,#000 30%,#000 88%,transparent),linear-gradient(180deg,transparent,#000 18%,#000 92%,transparent);mask-composite:intersect;-webkit-mask-image:linear-gradient(270deg,transparent,#000 30%)}
      .motes{position:absolute;inset:0;pointer-events:none;overflow:hidden}
      :host([narrow]) .motes,:host([narrow]) .atmo{display:none}
      .motes i{position:absolute;bottom:5%;width:var(--s,4px);height:var(--s,4px);border-radius:50%;background:currentColor;box-shadow:0 0 12px currentColor,0 0 4px #fff;opacity:0;animation:moteRise var(--d,11s) linear var(--dl,0s) infinite}
      @media(prefers-reduced-motion:reduce){.wing,.motes i{animation:none!important}.motes{display:none}}
    `;
    const motes = [
      [6,4,11,0,16],[14,3,13,-4,-12],[21,5,10,-7,10],[10,3,15,-9,18],
      [79,4,12,-2,-14],[86,5,10,-6,12],[92,3,14,-10,-16],[83,3,11,-8,14]
    ].map(([l,s,d,dl,dx])=>`<i style="left:${l}%;--s:${s}px;--d:${d}s;--dl:${dl}s;--dx:${dx}px"></i>`).join('');
    host.attachShadow({ mode: 'open' }).innerHTML = '<style>' + motionCSS + ambCSS + '</style><div class="atmo"></div><div class="wing l">' + art.canvas + '</div><div class="motes">' + motes + '</div>';
    host.toggleAttribute('narrow', narrow);
    // 窄屏保留左侧主体（各队左边都是标志性建筑 / 人物），按高度裁切
    if (narrow) host.shadowRoot.querySelector('svg')?.setAttribute('preserveAspectRatio', 'xMinYMax slice');
    pause();
    document.body.prepend(host);queueMeasure();
  }
  window.MD_TEAM_SCENE = (team, palette, on, floor) => {
    const root = document.documentElement;
    onFloor = floor !== false;
    if (team === 'gyPoise') team = 'poiseRuptureTeam'; if (team === 'gyWedge') team = 'wedgeVideo';
    const t = scenes.findIndex((x) => x[0] === team);
    const key = t < 0 ? '' : team + '/' + palette;
    motion = on;
    if (key !== current) {
      current = key;
      host?.remove();
      host = null;
      art = null;
      root.removeAttribute('data-scene');
      for (const k of ['--scene-banner', '--scene-ink', '--scene-color']) root.style.removeProperty(k);
      if (key) {
        const [, c, ink] = palette === 'default-blue' ? ['', 'a8c9eb', '1f3d60'] : scenes.find((x) => x[0] === palette) || scenes[t]; // 默认蓝：图案照旧，主色换蓝
        art = /*R227<*/team === 'gyCharge' ? drawSanctum(c, ink, c === scenes[t][1]) : /*>R227*/team === 'noirIshmael' ? drawDyehouse(c, ink, palette === 'default-blue' ? 'blue' : c === scenes[t][1] ? 'own' : '') : draw(t, c, ink);
        root.style.setProperty('--scene-banner', art.banner);
        root.style.setProperty('--scene-ink', '#' + ink);
        root.style.setProperty('--scene-color', '#' + c);
        root.dataset.scene = team;
      }
    }
    layout();
    pause();
  };
  window.addEventListener('resize', layout);
  document.addEventListener('visibilitychange', pause);
})();
