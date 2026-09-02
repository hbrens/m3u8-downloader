// ==UserScript==
// @name         Jable 一键下载 (HT-DLP UI)
// @namespace    https://github.com/ht-dlp-ui/jable
// @version      1.0.1
// @description  在 jable.tv 列表页和详情页注入一键下载按钮，直接调用 m3u8dl:// 协议唤起 HT-DLP UI，省掉猫抓 4 步
// @author       ht-dlp-ui
// @match        *://jable.tv/*
// @match        *://*.jable.tv/*
// @match        *://jable.io/*
// @match        *://*.jable.io/*
// @match        *://jable.fun/*
// @match        *://*.jable.fun/*
// @match        *://*.jable.*/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  console.log('[HT-DLP] userscript loaded', location.href);

  const PROTOCOL = 'm3u8dl';
  const REFERER = 'https://jable.tv/';

  function sanitizeTitle(t) {
    return t.replace(/["\\]/g, '_').replace(/\s+/g, ' ').trim().slice(0, 80) || 'video';
  }

  function getTitle() {
    const og = document.querySelector('meta[property="og:title"]');
    if (og && og.content) return sanitizeTitle(og.content);
    const h1 = document.querySelector('h1');
    if (h1 && h1.textContent) return sanitizeTitle(h1.textContent);
    return sanitizeTitle(document.title.replace(/ - Jable.*$/i, ''));
  }

  function extractHlsFromHtml(html) {
    // 匹配 var hlsUrl = 'https://...m3u8'  yt-dlp 也是靠这个
    // 兼容 var/window 前缀、= 赋值和 : 对象属性、单双引号
    const patterns = [
      /(?:var\s+|window\.)?hlsUrl\s*=\s*["']([^"']+\.m3u8[^"']*)["']/,
      /(?:var\s+|window\.)?hlsUrl\s*:\s*["']([^"']+\.m3u8[^"']*)["']/,
      /https?:\/\/[^"'\s<>]+\.m3u8[^"'\s<>]*/
    ];
    for (const p of patterns) {
      const m = html.match(p);
      if (m) return m[1] ?? m[0];
    }
    return null;
  }

  function extractHlsFromCurrentPage() {
    // 优先从全局变量拿（页面 JS 已执行）
    try {
      if (typeof unsafeWindow !== 'undefined' && unsafeWindow.hlsUrl) return unsafeWindow.hlsUrl;
      // @ts-ignore
      if (window.hlsUrl) return window.hlsUrl;
    } catch {}
    return extractHlsFromHtml(document.documentElement.innerHTML);
  }

  function triggerDownload(m3u8Url, title, webpageUrl) {
    const safeTitle = title.replace(/"/g, '\\"');
    // --webpage-url 追加在最末：接收端靠第一个 https:// 定位 m3u8 URL，
    // 放末尾不干扰其解析；万一被截断，损失的是网址而非 m3u8 地址
    const url = `${PROTOCOL}://"${m3u8Url}" --save-name "${safeTitle}" --headers "Referer:${REFERER}" --webpage-url "${webpageUrl}"`;
    // 用隐藏 iframe 触发协议，避免页面跳转
    const a = document.createElement('a');
    a.href = url;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    // 兜底
    setTimeout(() => { window.location.href = url; }, 100);
    toast(`已发送下载：${title}`);
  }

  function toast(msg) {
    let el = document.getElementById('ht-dlp-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'ht-dlp-toast';
      Object.assign(el.style, {
        position: 'fixed', bottom: '24px', left: '50%', transform: 'translateX(-50%)',
        background: 'rgba(18,18,18,0.92)', color: '#fff', padding: '10px 16px',
        borderRadius: '10px', fontSize: '13px', zIndex: '999999',
        boxShadow: '0 8px 24px rgba(0,0,0,0.3)', backdropFilter: 'blur(8px)',
        transition: 'opacity 0.3s', maxWidth: '80vw', textAlign: 'center'
      });
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.opacity = '1';
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.style.opacity = '0'; }, 2500);
  }

  // ========== 详情页 ==========
  function injectDetailBtn() {
    if (!location.pathname.match(/\/videos\/[\w-]+\/?/)) return;
    if (document.getElementById('ht-dlp-detail-btn')) return;
    const btn = document.createElement('button');
    btn.id = 'ht-dlp-detail-btn';
    btn.textContent = '⬇ 一键下载';
    Object.assign(btn.style, {
      position: 'fixed', bottom: '24px', right: '24px', zIndex: '2147483647',
      padding: '12px 20px', borderRadius: '999px', border: 'none',
      background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', color: '#fff',
      fontSize: '15px', fontWeight: '700', cursor: 'pointer',
      boxShadow: '0 8px 24px rgba(99,102,241,0.5)', display: 'inline-flex', alignItems: 'center', gap: '6px'
    });
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      btn.textContent = '⏳ 解析中...';
      let url = extractHlsFromCurrentPage();
      if (!url) {
        // 尝试重新 fetch 当前页（带 cookie，能过盾）
        try {
          const html = await fetch(location.href, { credentials: 'include' }).then(r => r.text());
          url = extractHlsFromHtml(html);
        } catch {}
      }
      btn.disabled = false;
      if (url) {
        btn.textContent = '⬇ 一键下载';
        triggerDownload(url, getTitle(), location.href);
      } else {
        btn.textContent = '❌ 未找到 m3u8';
        toast('未找到 hlsUrl，请刷新页面后重试，或用猫抓兜底');
        setTimeout(() => btn.textContent = '⬇ 解析下载', 2000);
      }
    });

    document.body.appendChild(btn);
    // 额外再往标题旁塞一个小按钮（如果容器存在）
    const container = document.querySelector('h1')?.parentElement;
    if (container && !container.querySelector('.ht-dlp-inline-btn')) {
      const inline = btn.cloneNode(true);
      inline.id = '';
      inline.className = 'ht-dlp-inline-btn';
      Object.assign(inline.style, { position: 'static', padding: '6px 12px', fontSize: '13px', borderRadius: '8px', bottom: 'auto', right: 'auto' });
      inline.textContent = '⬇ 下载';
      inline.addEventListener('click', () => btn.click());
      container.appendChild(inline);
    }
  }

  // ========== 列表页 ==========
  function injectListBtns() {
    const cards = document.querySelectorAll('a[href*="/videos/"]');
    cards.forEach(a => {
      // 只处理视频卡片，避免导航链接
      if (!a.href.match(/\/videos\/[\w-]+\/?$/)) return;
      const card = a.closest('.video-img-box, .col-6, .col-sm-4, .col-lg-3') || a;
      if (card.querySelector('.ht-dlp-list-btn')) return;
      // 确保父容器可定位
      const style = getComputedStyle(card);
      if (style.position === 'static') card.style.position = 'relative';

      const btn = document.createElement('button');
      btn.className = 'ht-dlp-list-btn';
      btn.title = '一键下载';
      btn.textContent = '⬇';
      Object.assign(btn.style, {
        position: 'absolute', bottom: '8px', right: '8px', width: '32px', height: '32px',
        borderRadius: '50%', border: 'none', background: 'rgba(99,102,241,0.92)', color: '#fff',
        fontSize: '14px', cursor: 'pointer', zIndex: '99', display: 'flex',
        alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
        opacity: '1', transition: 'opacity 0.2s', border: '2px solid #fff'
      });

      btn.addEventListener('click', async (e) => {
        e.preventDefault(); e.stopPropagation();
        btn.textContent = '…'; btn.disabled = true;
        const videoUrl = a.href;
        const title = sanitizeTitle(a.getAttribute('title') || a.querySelector('img')?.alt || videoUrl.split('/').filter(Boolean).pop());
        const fetchDetail = () => fetch(videoUrl, {
          credentials: 'include',
          referrer: REFERER
        }).then(r => r.text());
        try {
          const html = await fetchDetail();
          let hls = extractHlsFromHtml(html);
          if (!hls) {
            // 偶发返回反爬/降级页，重试一次
            hls = extractHlsFromHtml(await fetchDetail());
          }
          if (hls) {
            triggerDownload(hls, title, videoUrl);
          } else {
            toast('未找到播放地址，请进详情页一键下载');
          }
        } catch (err) {
          toast('解析失败，请进详情页一键下载');
        }
        btn.textContent = '⬇'; btn.disabled = false;
      });
      card.appendChild(btn);
    });
  }

  // 初始化 + 监听 PJAX/无限滚动
  function init() {
    injectDetailBtn();
    injectListBtns();
  }
  init();
  // jable 列表是异步加载，监听 DOM 变化
  const obs = new MutationObserver(() => init());
  obs.observe(document.body, { childList: true, subtree: true });
  setInterval(init, 2000);
  // 调试提示
  setTimeout(() => toast('HT-DLP 脚本已加载'), 800);
})();
