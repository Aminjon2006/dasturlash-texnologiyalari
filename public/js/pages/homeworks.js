// Uyga vazifalar (faqat matn).
import { auth, can, get, post, patch, del, loadGroups } from '../api.js';
import {
  html, setHTML, on, pageShell, button, icon, empty, errorBox, skeleton, formModal, clean, toast, toastError, options, selectHTML,
  confirmDialog, fullName, fmtDay, utcDay, isoDay, addDays, badge, pager
} from '../ui.js';

/** values.lesson berilsa, vazifa shu darsga bog'lanadi (dars sahifasidan chaqirilganda) */
export function homeworkForm({ groups, homework, values = {}, onDone }) {
  formModal({
    title: homework ? 'Vazifani tahrirlash' : 'Uyga vazifa berish',
    values: homework
      ? { ...homework, group: homework.group?._id, dueDate: utcDay(homework.dueDate) }
      : { group: groups[0]?._id, dueDate: isoDay(addDays(3)), ...values },
    fields: [
      ...(homework ? [] : [{ name: 'group', label: 'Guruh', type: 'select', options: options(groups), required: true, placeholder: false, half: true }]),
      { name: 'dueDate', label: 'Topshirish muddati', type: 'date', half: true },
      { name: 'title', label: 'Sarlavha', required: true, placeholder: 'Masalan: Kasrlar, 1–20 mashqlar' },
      { name: 'description', label: 'Tavsif', type: 'textarea', placeholder: 'Nima qilish kerakligini yozing' }
    ],
    async onSubmit(v) {
      if (homework) await patch(`/homeworks/${homework._id}`, v);
      else await post('/homeworks', clean({ ...v, lesson: values.lesson }));
      toast(homework ? 'Vazifa yangilandi' : "Vazifa berildi, o'quvchilarga bildirishnoma yuborildi");
      onDone?.();
    }
  });
}

export default async function homeworksPage(view) {
  const { body, actions } = pageShell(view, { title: 'Uyga vazifalar' });
  const groups = await loadGroups();
  const editable = can('homework.create');
  const state = { group: '', upcoming: '', page: 1 };
  let rows = [];

  if (editable && groups.length) actions.append(button('Vazifa berish', { icon: 'plus', variant: 'primary', onClick: () => homeworkForm({ groups, onDone: load }) }));

  setHTML(
    body,
    html`<div class="filters">
        ${selectHTML('group', options(groups), '', 'Barcha guruhlar')}
        ${selectHTML('upcoming', [{ value: 'true', label: 'Faqat muddati kelmaganlar' }], '', 'Hammasi')}
      </div>
      <div data-list></div>`
  );
  const list = body.querySelector('[data-list]');

  async function load() {
    setHTML(list, skeleton());
    try {
      const { data, meta } = await get('/homeworks', { ...state, limit: 12 });
      rows = data;
      const now = Date.now();
      setHTML(
        list,
        data.length
          ? html`<div class="grid auto">
                ${data.map((h) => {
                  const late = h.dueDate && new Date(h.dueDate).getTime() + 86400000 < now;
                  const mine = h.createdBy?._id === auth.user._id || can('user.manage', 'group.create');
                  return html`<div class="card card-pad" style="display:grid;gap:10px;align-content:start">
                    <div class="row" style="justify-content:space-between">${badge(h.group?.name || 'Guruh', 'primary')}
                      ${h.dueDate ? badge(`Muddat: ${fmtDay(h.dueDate, { year: false })}`, late ? '' : 'amber') : ''}</div>
                    <h3 style="font-size:16px">${h.title}</h3>
                    ${h.description ? html`<p class="muted" style="white-space:pre-wrap">${h.description}</p>` : ''}
                    <div class="row" style="justify-content:space-between;margin-top:auto">
                      <span class="muted small">${fullName(h.createdBy)}</span>
                      ${editable && mine
                        ? html`<div class="row" style="gap:4px">
                            <button class="btn sm ghost icon" data-edit="${h._id}" title="Tahrirlash" type="button">${icon('edit', 16)}</button>
                            <button class="btn sm ghost icon danger" data-del="${h._id}" title="O'chirish" type="button">${icon('trash', 16)}</button>
                          </div>`
                        : ''}
                    </div>
                  </div>`;
                })}
              </div>
              ${meta.total > meta.limit ? html`<div class="card" style="margin-top:16px">${pager(meta)}</div>` : ''}`
          : html`<div class="card">${empty("Uyga vazifalar yo'q", 'book')}</div>`
      );
    } catch (err) {
      setHTML(list, errorBox(err));
    }
  }

  on(body, 'change', '.filters .input', (e, input) => {
    state[input.name] = input.value;
    state.page = 1;
    load();
  });
  on(body, 'click', '[data-page]', (e, b) => {
    state.page = Number(b.dataset.page);
    load();
  });
  on(body, 'click', '[data-edit]', (e, b) => homeworkForm({ groups, homework: rows.find((h) => h._id === b.dataset.edit), onDone: load }));
  on(body, 'click', '[data-del]', async (e, b) => {
    const h = rows.find((x) => x._id === b.dataset.del);
    if (!(await confirmDialog(`"${h.title}" vazifasi o'chirilsinmi?`, { ok: "O'chirish" }))) return;
    try {
      await del(`/homeworks/${h._id}`);
      toast("Vazifa o'chirildi");
      load();
    } catch (err) {
      toastError(err);
    }
  });
  load();
}
