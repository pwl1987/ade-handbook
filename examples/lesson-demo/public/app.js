const form = document.querySelector('#task-form');
const input = document.querySelector('#title');
const list = document.querySelector('#tasks');
const status = document.querySelector('#status');
async function api(path, options) {
  const response = await fetch(path, options);
  if (!response.ok) throw new Error(`操作失败（${response.status}）`);
  return response.status === 204 ? null : response.json();
}
async function render() {
  const tasks = await api('/api/tasks');
  list.replaceChildren();
  for (const task of tasks) {
    const li = document.createElement('li');
    li.classList.toggle('done', task.done);
    const title = document.createElement('span');
    title.textContent = task.title;
    const toggle = document.createElement('button');
    toggle.textContent = task.done ? '恢复' : '完成';
    toggle.addEventListener('click', async () => {
      try {
        await api('/api/tasks/' + task.id, { method: 'PATCH', headers: {'content-type':'application/json'}, body: JSON.stringify({done: !task.done}) });
        await render();
        status.textContent = '已更新';
      } catch (error) { status.textContent = error.message; }
    });
    const remove = document.createElement('button');
    remove.textContent = '删除';
    remove.addEventListener('click', async () => {
      try { await api('/api/tasks/' + task.id, { method: 'DELETE' }); await render(); status.textContent = '已删除'; }
      catch (error) { status.textContent = error.message; }
    });
    li.append(title, toggle, remove);
    list.append(li);
  }
}
form.addEventListener('submit', async event => {
  event.preventDefault();
  try {
    await api('/api/tasks', { method: 'POST', headers: {'content-type':'application/json'}, body: JSON.stringify({title: input.value}) });
    input.value = '';
    await render();
    status.textContent = '已添加';
    input.focus();
  } catch (error) { status.textContent = error.message; }
});
render().catch(error => { status.textContent = error.message; });
