const test = require('node:test');
const assert = require('node:assert/strict');
const { requestJson, mountLab } = require('../src/lab/xhr-lab.js');
const field = require('../src/lab/field-notes.json');

function respond(event, status, responseText) {
  return class {
    open(method, url, async) {
      assert.equal(method, 'GET');
      assert.equal(url, './field-notes.json');
      assert.equal(async, true);
    }
    send() {
      assert.equal(this.timeout, 8000);
      this.status = status;
      this.responseText = responseText;
      queueMicrotask(() => this['on' + event]());
    }
  };
}

test('XHR fetches and parses the static map notes', async () => {
  const value = await requestJson('./field-notes.json', respond('load', 200, JSON.stringify(field)));
  assert.deepEqual(value, field);
  assert.equal(value.facts.length, 4);
});

test('XHR distinguishes HTTP failure from successful responses', async () => {
  await assert.rejects(requestJson('./field-notes.json', respond('load', 404, '{}')), /HTTP 404/);
});

test('XHR rejects malformed JSON', async () => {
  await assert.rejects(requestJson('./field-notes.json', respond('load', 200, '{')), /有效的 JSON/);
});

test('XHR rejects network errors, timeouts and cancellations', async () => {
  for (const [event, message] of [['error', /网络请求失败/], ['timeout', /请求超时/], ['abort', /已取消/]]) {
    await assert.rejects(requestJson('./field-notes.json', respond(event)), message);
  }
});

function makeDom() {
  function element() {
    return {
      children: [], attrs: {},
      setAttribute(name, value) { this.attrs[name] = value; },
      replaceChildren(...children) { this.children = children; },
      appendChild(child) { this.children.push(child); },
      addEventListener(type, callback) { this[type] = callback; }
    };
  }
  const nodes = { load: element(), status: element(), materials: element() };
  return { nodes, doc: { getElementById: id => nodes[id], createElement: element } };
}

test('lab reports failure, then retries and displays readable map notes', async () => {
  const { doc, nodes } = makeDom();
  let calls = 0;
  mountLab(doc, 'http:', url => {
    assert.equal(url, './field-notes.json');
    return requestJson(url, ++calls === 1 ? respond('load', 404, '') : respond('load', 200, JSON.stringify(field)));
  });
  let pending = nodes.load.click();
  assert.equal(nodes.load.disabled, true);
  assert.equal(nodes.materials.attrs['aria-busy'], 'true');
  await pending;
  assert.match(nodes.status.textContent, /HTTP 404/);
  assert.equal(nodes.load.textContent, '重试');
  assert.equal(nodes.load.disabled, false);
  assert.equal(nodes.materials.hidden, true);
  await nodes.load.click();
  assert.equal(calls, 2);
  assert.match(nodes.status.textContent, /4 条资料/);
  assert.equal(nodes.materials.children[0].textContent, field.title);
  assert.equal(nodes.materials.children[1].children.length, field.facts.length);
  assert.equal(nodes.materials.hidden, false);
  assert.equal(nodes.materials.attrs['aria-busy'], 'false');
});

test('lab does not attempt XHR on file URLs', () => {
  const { doc, nodes } = makeDom();
  mountLab(doc, 'file:', () => assert.fail('should not request'));
  assert.equal(nodes.load.disabled, true);
  assert.equal(nodes.load.click, undefined);
  assert.match(nodes.status.textContent, /HTTP 静态服务器/);
});
