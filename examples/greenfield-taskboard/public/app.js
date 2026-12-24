const form = document.getElementById('taskForm');
const input = document.getElementById('taskInput');
const list = document.getElementById('taskList');

async function loadTasks() {
  const res = await fetch('/api/tasks');
  const tasks = await res.json();
  list.innerHTML = '';
  for (const t of tasks) {
    const li = document.createElement('li');
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = t.done;
    cb.addEventListener('change', async () => {
      await fetch('/api/tasks/' + encodeURIComponent(t.id), {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ done: cb.checked })
      });
      await loadTasks();
    });
    const span = document.createElement('span');
    span.textContent = t.title;
    if (t.done) span.style.textDecoration = 'line-through';
    const del = document.createElement('button');
    del.type = 'button';
    del.textContent = '删除';
    del.addEventListener('click', async () => {
      await fetch('/api/tasks/' + encodeURIComponent(t.id), { method: 'DELETE' });
      await loadTasks();
    });
    li.append(cb, span, del);
    list.append(li);
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = input.value.trim();
  if (!title) return;
  const res = await fetch('/api/tasks', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ title })
  });
  if (res.ok) {
    input.value = '';
    await loadTasks();
  }
});

loadTasks();
