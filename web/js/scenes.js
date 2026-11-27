import { t } from './i18n.js';
import { ic } from './ui.js';

// Each scene is a backdrop plus a live laptop screen. game.js sets data-<task>="waiting|running|done|failed..."
// on the scene root and CSS turns that into visible reactions.

export function avatar(skin = '#c98e6a', hair = '#1d1a24', shirt = '#7c5cff', cls = '') {
  return `<svg class="avatar ${cls}" viewBox="0 0 120 140" aria-hidden="true">
    <path d="M14 140c4-34 22-50 46-50s42 16 46 50z" fill="${shirt}"/>
    <rect x="50" y="70" width="20" height="22" rx="8" fill="${skin}"/>
    <ellipse cx="60" cy="52" rx="26" ry="30" fill="${skin}"/>
    <path d="M33 50c-2-24 14-36 28-36 18 0 30 12 28 34-6-12-18-18-30-16-10 2-18 8-26 18z" fill="${hair}"/>
    <circle class="eye" cx="50" cy="56" r="3" fill="#1b1b22"/><circle class="eye" cx="70" cy="56" r="3" fill="#1b1b22"/>
    <path class="mouth" d="M52 70q8 6 16 0" stroke="#1b1b22" stroke-width="3" fill="none" stroke-linecap="round"/>
  </svg>`;
}

const win = (title, body) => `<div class="screen-win">
  <div class="win-bar"><i></i><i></i><i></i><span>${title}</span></div>
  <div class="win-body">${body}</div></div>`;

const state3 = (wait, ok, fail) => `<span class="st-wait">${wait}</span><span class="st-ok">${ok}</span><span class="st-fail">${fail}</span>`;

const SCENES = {
  lecture: () => `
    <div class="backdrop bus"><div class="bus-win"><div class="trees"></div></div><div class="bus-win"><div class="trees"></div></div><div class="bus-rail"></div></div>
    ${win(t('scene.lecture.app'), `
      <div class="lec-video">
        <div class="board"><i></i><i></i><i></i></div>${avatar('#e0b48f', '#5a5a66', '#2f6fb0', 'prof')}
        <div class="loading">${ic('clock', 'spin')}</div>
      </div>
      <div class="lec-captions" data-for="captions">${state3(t('scene.lecture.cap_wait'), t('scene.lecture.cap_on'), t('scene.lecture.cap_fail'))}</div>
      <div class="lec-notes" data-for="summary"><b>${ic('sparkle')}${t('scene.lecture.summary')}</b>
        <div class="skel"><i></i><i></i><i></i></div>
        <ul class="sum">${t('scene.lecture.points').map(p => `<li>${p}</li>`).join('')}</ul>
        <span class="st-fail">${t('scene.lecture.sum_fail')}</span></div>
      <div class="toast saved">${ic('check')}${t('scene.lecture.saved')}</div>`)}`,

  interview: () => `
    <div class="backdrop cafe"><div class="cafe-lamp"></div><div class="cafe-lamp l2"></div><div class="steam"><i></i><i></i><i></i></div></div>
    ${win(t('scene.interview.app'), `
      <div class="call">
        <div class="tile them">${avatar('#a8714f', '#2b2b2b', '#334155')}<span class="name">${t('scene.interview.them')}</span></div>
        <div class="tile you">
          <div class="room"><i class="poster"></i><i class="poster p2"></i><i class="clothes"></i><i class="clothes c2"></i><i class="cup"></i></div>
          ${avatar('#c98e6a', '#1d1a24', '#7c5cff')}
          <span class="name">${t('scene.interview.you')}</span>
          <span class="chip-ok blur-chip">${ic('sparkle')}${t('scene.interview.blurred')}</span>
        </div>
        <div class="connecting">${ic('clock', 'spin')}${t('scene.interview.connecting')}</div>
      </div>
      <div class="audio" data-for="noise"><span class="clatter">${t('scene.interview.clatter')}</span><span class="clatter c2">${t('scene.interview.clatter2')}</span>
        <div class="wave"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
        <span class="st-ok">${ic('check')}${t('scene.interview.clean')}</span></div>
      <div class="resume-doc">${ic('file')}<span>${t('scene.interview.resume')}</span><em class="polished">${t('scene.interview.polished')}</em></div>`)}`,

  reel: () => `
    <div class="backdrop hostel"><div class="fairy"><i></i><i></i><i></i><i></i><i></i><i></i></div></div>
    ${win(t('scene.reel.app'), `
      <div class="reel-wrap">
        <div class="phone"><div class="phone-bg"></div>${avatar('#b77a55', '#3b2416', '#ff5a8a', 'dancer')}
          <div class="subs">${t('scene.reel.subs')}</div>
          <div class="hearts"><i>${ic('star')}</i><i>${ic('star')}</i><i>${ic('star')}</i></div>
        </div>
        <div class="reel-side">
          <div class="timeline"><i></i><i></i><i></i><i></i></div>
          <div class="render" data-for="render"><span>${t('scene.reel.render')}</span><div class="bar"><i></i></div>
            <b class="st-ok">${t('scene.reel.posted')}</b><b class="st-fail">${t('scene.reel.trend_dead')}</b></div>
          <div class="reel-thumb"><div class="thumb-img"></div><span>${t('scene.reel.thumb')}</span></div>
        </div>
      </div>`)}`,

  game: () => `
    <div class="backdrop night"><div class="stars"></div><div class="neon"></div></div>
    ${win(t('scene.game.app'), `
      <div class="race">
        <div class="sky"></div><div class="road"><div class="lines"></div></div>
        <div class="car">${ic('play')}</div>
        <div class="fps"><b>0</b> FPS</div>
        <div class="boost-tag">${ic('bolt')}${t('scene.game.boost')}</div>
        <div class="loading">${ic('clock', 'spin')}${t('scene.game.loading')}</div>
        <div class="lag">${t('scene.game.lag')}</div>
      </div>
      <div class="squad" data-for="voice_noise">${ic('users')}<span class="st-wait">${t('scene.game.squad_noise')}</span><span class="st-ok">${t('scene.game.squad_clear')}</span><span class="st-fail">${t('scene.game.squad_fail')}</span></div>`)}`,

  future: () => `
    <div class="backdrop future"><div class="calendar">${t('scene.future.when')}</div></div>
    ${win(t('scene.future.app'), `
      <div class="store">${['assistant', 'file_search', 'translate', 'restyle'].map(id => `
        <div class="app-tile" data-app="${id}">
          <div class="app-ic">${ic({ assistant: 'chat', file_search: 'target', translate: 'globe', restyle: 'sparkle' }[id])}</div>
          <b>${t('tasks.' + id)}</b>
          <div class="bar"><i></i></div>
          <span class="st-ok">${t('scene.future.installed')}</span>
          <span class="st-block">${ic('lock')}${t('engine_hint.local')}</span>
        </div>`).join('')}</div>`)}`,
};

export function sceneHTML(id) {
  return `<div class="sc sc-${id}" data-scene="${id}">${SCENES[id]()}<div class="say" hidden></div></div>`;
}
