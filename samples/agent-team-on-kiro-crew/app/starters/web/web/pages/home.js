// 模板自带的占位首页：开发加了自己的页面以后，可以改掉或者从 pages/index.js 里拿掉。
import { html } from '../lib/format.js'

export function render(state = {}) {
  return String(html`<section class="hero glass panel">
    <p class="eyebrow">桃源科技</p>
    <h1 class="display">${state.title || '新頁面'}</h1>
    <p class="muted">這個專案使用公司網頁範本，頁面尚未實作。</p>
  </section>`)
}

export function mount(root) {
  root.innerHTML = render({})
}
