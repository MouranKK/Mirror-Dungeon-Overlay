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
  ];
  const R = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const motionCSS = `.move{transform-box:fill-box;transform-origin:center;animation:float 7s ease-in-out infinite}.spin{transform-box:fill-box;transform-origin:center;animation:turn 50s linear infinite}.pulse{animation:light 4s ease-in-out infinite}.beat{transform-box:fill-box;transform-origin:center;animation:heart 3s infinite}.ray{stroke-dasharray:70 1500;animation:line 6s linear infinite}.rise{animation:rise 7s linear infinite}.fall{animation:fall 12s linear infinite}.ring{transform-box:fill-box;transform-origin:center;animation:ripple 5s ease-out infinite}.wave{transform-box:fill-box;transform-origin:center;animation:eq 2s ease-in-out infinite}@keyframes float{50%{transform:translateY(-14px) rotate(2deg)}}@keyframes turn{to{transform:rotate(360deg)}}@keyframes light{50%{opacity:.3}}@keyframes heart{15%,34%{transform:scale(1.08)}24%,46%{transform:scale(1)}}@keyframes line{to{stroke-dashoffset:-1570}}@keyframes rise{0%,100%{opacity:0}45%{opacity:.85}to{transform:translate(40px,-260px)}}@keyframes fall{0%,100%{opacity:0}30%,75%{opacity:.85}to{transform:translate(-90px,390px)}}@keyframes ripple{from{transform:scale(.5);opacity:0}30%{opacity:.65}to{transform:scale(1.15);opacity:0}}@keyframes eq{50%{transform:scaleY(.24)}}
.mist{animation:wind 21s ease-in-out infinite alternate}.mist2{animation:wind 29s ease-in-out infinite alternate-reverse}.ride{animation:pass 30s linear infinite}.bolt{animation:flash 16s linear infinite}@keyframes wind{to{transform:translate(-145px,12px)}}@keyframes pass{to{transform:translateX(426px)}}@keyframes flash{0%,60%,63%,100%{opacity:0}61%{opacity:.72}}.flap{transform-origin:0 0;animation:beat var(--beat) ease-in-out infinite}.hover{animation:flutter 8s ease-in-out infinite}.fly{animation:flight 15s ease-in-out infinite}.drift{animation:drift 12s ease-in-out infinite}.strand{animation:sway 7s ease-in-out infinite}.glint{animation:silk 9s linear infinite}.art path:last-child{animation:silk 8s linear infinite;stroke-dasharray:40 480}
@keyframes beat{0%,100%{transform:scaleX(1)}42%{transform:scaleX(.54) skewY(-8deg)}68%{transform:scaleX(.94) skewY(1deg)}82%{transform:scaleX(.86)}}
@keyframes flutter{50%{transform:translate(-14px,-22px) rotate(2deg)}}.hover{transform-origin:1220px 340px}.fly{transform-origin:214px 599px}
@keyframes flight{20%{transform:translate(-95px,-65px) rotate(-40deg)}46%{transform:translate(-36px,-206px) rotate(-8deg)}67%{transform:translate(56px,-126px) rotate(17deg)}83%{transform:translate(36px,-40px) rotate(-6deg)}}
@keyframes drift{50%{transform:translate(-142px,-44px)}}@keyframes sway{50%{transform:translateY(-13px)}}@keyframes silk{from{stroke-dashoffset:70}to{stroke-dashoffset:-1752}}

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
    for (const page of document.querySelectorAll('#app .r14page')) {
      const r = page.getBoundingClientRect();
      const visible = r.width && r.right > 20 && r.left < innerWidth - 20;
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
  function arrange(){
    if(!host||!onFloor||!document.querySelector("#app"))return;
    const shadow=host.shadowRoot, app=document.querySelector('#app').getBoundingClientRect(),w=innerWidth,h=innerHeight;
    const compact=app.left<110||w<=701;
    let page=document.querySelector('#sheet .r14page'),end=page?Math.max(page.getBoundingClientRect().top,...Array.from(page.children,e=>e.getBoundingClientRect().bottom)):h*.48;
    const bottom=compact?Math.min(h,page?.getBoundingClientRect().bottom||h):h;
    const height=compact?Math.min(w*.99,Math.max(w*.38,bottom-end+25)):Math.min(h,app.left*2.12);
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
    host.attachShadow({ mode: 'open' }).innerHTML = '<style>' + motionCSS + '</style><style>.wing{position:absolute;overflow:hidden;pointer-events:none}.wing svg,:host([narrow]) .wing svg{position:absolute;inset:0;width:100%;height:100%}.wing.r{mask-image:linear-gradient(90deg,transparent,#000 26%)}.wing.l{mask-image:linear-gradient(270deg,transparent,#000 25%)}</style><div class="wing l">' + art.canvas + '</div>';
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
        art = draw(t, c, ink);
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
