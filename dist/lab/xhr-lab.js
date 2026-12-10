(function () {
  'use strict';

  // Inject only the constructor in tests; the page always uses the browser's native XHR.
  function requestJson(url, Xhr = XMLHttpRequest) {
    return new Promise((resolve, reject) => {
      const request = new Xhr();
      request.open('GET', url, true);
      request.timeout = 8000;
      request.onload = () => {
        if (request.status < 200 || request.status >= 300) {
          reject(new Error('读取失败（HTTP ' + request.status + '）。'));
          return;
        }
        try {
          resolve(JSON.parse(request.responseText));
        } catch {
          reject(new Error('资料不是有效的 JSON。'));
        }
      };
      request.onerror = () => reject(new Error('网络请求失败，请检查静态站点是否仍在运行。'));
      request.ontimeout = () => reject(new Error('请求超时。'));
      request.onabort = () => reject(new Error('请求已取消。'));
      request.send();
    });
  }

  function mountLab(doc, protocol, loadJson = requestJson) {
    const button = doc.getElementById('load');
    const status = doc.getElementById('status');
    const panel = doc.getElementById('materials');
    if (protocol !== 'http:' && protocol !== 'https:') {
      button.disabled = true;
      status.textContent = '此演示不能直接从本地文件（file://）发请求。请通过 HTTP 静态服务器打开；离线主页面仍可直接使用。';
      return;
    }
    button.disabled = false;
    status.textContent = '尚未加载。点击「加载资料」发起同源请求。';
    button.addEventListener('click', async () => {
      if (button.disabled) return;
      button.disabled = true;
      button.textContent = '加载中…';
      status.textContent = '正在请求 field-notes.json…';
      panel.hidden = true;
      panel.replaceChildren();
      panel.setAttribute('aria-busy', 'true');
      try {
        const data = await loadJson('./field-notes.json');
        if (!data || typeof data.title !== 'string' || !Array.isArray(data.facts) ||
            !data.facts.every(fact => fact && typeof fact.label === 'string' && typeof fact.value === 'string')) {
          throw new Error('资料字段格式不正确。');
        }
        const title = doc.createElement('h3');
        title.textContent = data.title;
        const list = doc.createElement('ul');
        for (const fact of data.facts) {
          const item = doc.createElement('li');
          item.textContent = fact.label + '：' + fact.value;
          list.appendChild(item);
        }
        panel.replaceChildren(title, list);
        panel.hidden = false;
        status.textContent = '加载成功：读取到 ' + data.facts.length + ' 条资料。';
        button.textContent = '重新加载';
      } catch (error) {
        status.textContent = (error instanceof Error ? error.message : '无法读取资料。') + ' 可点击「重试」。';
        button.textContent = '重试';
      } finally {
        panel.setAttribute('aria-busy', 'false');
        button.disabled = false;
      }
    });
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { requestJson, mountLab };
  else mountLab(document, location.protocol);
})();
