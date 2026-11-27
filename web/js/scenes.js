import { t } from './i18n.js';
import { ic } from './ui.js';

// Each scene is a backdrop plus a live laptop screen. game.js sets data-<task>="waiting|running|done|failed..."
// on the scene root and CSS turns that into visible reactions.

export function avatar(skin = '#c98e6a', hair = '#1d1a24', shirt = '#3a4a6b', cls = '') {
  return `<svg class="avatar ${cls}" viewBox="0 0 120 140" aria-hidden="true">
    <path d="M10 140c3-36 24-54 50-54s47 18 50 54z" fill="${shirt}"/>
    <path d="M48 74h24v18a12 12 0 0 1-24 0z" fill="${skin}" opacity=".9"/>
    <ellipse cx="60" cy="50" rx="24" ry="28" fill="${skin}"/>
    <path d="M35 46c0-22 13-32 26-32 16 0 27 11 26 31-6-9-16-14-27-13-10 1-18 6-25 14z" fill="${hair}"/>
    <path d="M36 52c3 12 12 22 24 22s21-10 24-22" fill="none" stroke="#000" stroke-opacity=".08" stroke-width="6"/>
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
          ${avatar('#c98e6a', '#1d1a24', '#3a4a6b')}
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
        <div class="phone"><div class="phone-bg"></div>${avatar('#b77a55', '#3b2416', '#e85a8a', 'dancer')}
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
