(() => {
  'use strict';
  if (parent === window) return;
  let parentOrigin;
  try {
    parentOrigin = new URL(document.referrer).origin;
    const allowedParents = ['http://127.0.0.1:8000', 'http://localhost:8000'];
    if (parentOrigin !== location.origin && !allowedParents.includes(parentOrigin)) return;
  } catch { return; }
  document.documentElement.dataset.mengsuEmbed = 'true';
  const send = type => parent.postMessage({ type }, parentOrigin);
  let manualGender = '男';
  let profileGender = '';
  let lastIdentity;
  let lastName;
  function syncState(event) {
    const { user, gender } = event.detail;
    const identity = user?.id || null;
    const name = user?.name || '';
    if (identity && identity === lastIdentity && name !== lastName) send('mengsu:profile-change');
    lastName = name;
    const nextGender = gender === '男' || gender === '女' ? gender : '';
    if (identity !== lastIdentity || nextGender !== profileGender) {
      if (identity !== lastIdentity) {
        manualGender = '男';
        parent.postMessage({ type: identity ? 'mengsu:safety-auth' : 'mengsu:safety-logout' }, parentOrigin);
      }
      lastIdentity = identity;
      profileGender = nextGender;
      document.querySelector('.mengsu-role-panel')?.remove();
    }
    rolePanel();
  }
  // The health app owns account loading; reuse its validated state instead of
  // fetching the same identity and records again or polling every five seconds.
  window.addEventListener('mengsu:health-state', syncState);
  window.addEventListener('storage', event => {
    if (event.key === 'mengsu-auth-change') window.dispatchEvent(new Event('focus'));
  });
  function rolePanel() {
    if ((location.hash.slice(1) || 'home') !== 'home') return;
    const page = document.querySelector('#page');
    if (!page || page.querySelector('.mengsu-role-panel')) return;
    const gender = profileGender || manualGender;
    const panel = document.createElement('section');
    panel.className = 'mengsu-role-panel';
    panel.setAttribute('aria-labelledby', 'mengsu-role-title');
    panel.classList.add('is-companion');
    panel.innerHTML = `<header class="cx-intro"><small>花屿星　/　健康陪伴</small><h2 id="mengsu-role-title">Hi，今天过得好吗？</h2><p>我会一直在这里陪着你。</p></header>
      <img class="cx-avatar" src="/avatars/health-avatar-${gender === '女' ? 'female' : 'male'}-clean.webp" alt="${gender}生陪伴形象">
      <a class="cx-space" href="#profile">我的空间 ↗</a>
      <div class="cx-left"><a href="#challenges"><small>每日习惯</small><strong>健康打卡</strong></a><a href="#sleep"><small>夜间记录</small><strong>睡眠手记</strong></a></div>
      <nav class="cx-right" aria-label="健康快捷入口"><a href="#exercise">日常锻炼 ↗</a><a href="#diet">饮食健康 ↗</a><a href="#vision">视力记录 ↗</a></nav>
      <p class="cx-bubble">今天也给自己一点时间，<br>一起出去走走吗？</p>
      ${profileGender ? '<a class="cx-switch" href="#profile">形象随档案 · 查看 ↗</a>' : `<button class="cx-switch" type="button" data-gender="${gender === '男' ? '女' : '男'}">⇄　切换形象</button>`}`;
    panel.querySelectorAll('[data-gender]').forEach(button => button.addEventListener('click', () => {
      if (profileGender) return;
      manualGender = button.dataset.gender;
      panel.remove();
      rolePanel();
    }));
    page.prepend(panel);
  }
  function mount() {
    // Keep the original account menu, but open the shared login for guests.
    document.addEventListener('click', event => {
      const account = event.target.closest('#topAccountButton, a[href^="/account/"]');
      if (!account || (lastIdentity && account.tagName !== 'A')) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      send('mengsu:login');
    }, true);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'mengsu-return-entry';
    button.textContent = '返回主页面';
    button.addEventListener('click', () => send('mengsu:return-entry'));
    const actions = document.querySelector('.top-actions');
    if (actions) actions.prepend(button);
    else { button.classList.add('mengsu-return-floating'); document.body.append(button); }
    const menu = document.querySelector('.sidebar nav');
    menu?.addEventListener('click', event => { if (event.target.closest('a[data-route]')) document.querySelector('.sidebar')?.classList.remove('open'); });
    const page = document.querySelector('#page');
    if (page) {
      const observer = new MutationObserver(() => { if ((location.hash.slice(1) || 'home') === 'home') window.setTimeout(rolePanel, 0); });
      observer.observe(page, { childList: true, subtree: true });
      window.addEventListener('hashchange', rolePanel);
    }
    rolePanel();
    send('mengsu:safety-ready');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
})();
