// E'lonlar: markaz bo'yicha yoki guruhga.
import { auth, can, get, post, loadGroups } from '../api.js';
import {
  html, setHTML, on, pageShell, button, icon, empty, errorBox, skeleton, formModal, clean, toast, options, selectHTML, fullName, timeAgo, badge, pager
} from '../ui.js';

export default async function announcementsPage(view) {
  const { body, actions } = pageShell(view, { title: "E'lonlar" });
  const groups = await loadGroups();
  const staff = can('user.manage', 'group.create'); // markaz bo'yicha e'lonni faqat xodim yuboradi
  // Sardor faqat o'zi sardor bo'lgan guruhga yubora oladi (boshqa guruhlarini esa ko'radi)
  const targets = staff || can('lesson.manage') ? groups : groups.filter((g) => g.leader?._id === auth.user._id);
  const state = { group: '', page: 1 };

  if (can('announcement.send') && (staff || targets.length))
    actions.append(
      button("E'lon yuborish", {
        icon: 'megaphone',
        variant: 'primary',
        onClick: () =>
          formModal({
            title: "Yangi e'lon",
            submit: 'Yuborish',
            values: { group: staff ? '' : targets[0]?._id },
            fields: [
              {
                name: 'group', label: 'Kimga', type: 'select', options: options(targets), required: !staff,
                placeholder: staff ? 'Butun markazga' : false,
                hint: staff ? "Guruh tanlansa: o'quvchilar, ota-onalar va mas'ul o'qituvchiga boradi" : "Guruh o'quvchilari va ota-onalariga boradi"
              },
              { name: 'title', label: 'Sarlavha', required: true, placeholder: 'Masalan: Ertaga imtihon' },
              { name: 'body', label: 'Matn', type: 'textarea', required: true }
            ],
            async onSubmit(v) {
              await post('/announcements', clean(v));
              toast("E'lon yuborildi");
              load();
            }
          })
      })
    );

  setHTML(
    body,
    html`<div class="filters">${selectHTML('group', options(groups), '', "Barcha e'lonlar")}</div>
      <div data-list style="max-width:820px"></div>`
  );
  const list = body.querySelector('[data-list]');

  async function load() {
    setHTML(list, skeleton());
    try {
      const { data, meta } = await get('/announcements', { ...state, limit: 10 });
      setHTML(
        list,
        data.length
          ? html`<div class="stack">
              ${data.map(
                (a) => html`<article class="card card-pad" style="display:grid;gap:10px">
                  <div class="row" style="align-items:flex-start;gap:14px">
                    <span class="stat-icon">${icon('megaphone', 20)}</span>
                    <div class="grow">
                      <h3 style="font-size:16.5px">${a.title}</h3>
                      <div class="muted small">${fullName(a.author)} · ${timeAgo(a.createdAt)}</div>
                    </div>
                    ${a.group ? badge(a.group.name, 'primary') : badge('Butun markaz', 'green')}
                  </div>
                  <p style="white-space:pre-wrap">${a.body}</p>
                </article>`
              )}
              ${meta.total > meta.limit ? html`<div class="card">${pager(meta)}</div>` : ''}
            </div>`
          : html`<div class="card">${empty("E'lonlar yo'q", 'megaphone')}</div>`
      );
    } catch (err) {
      setHTML(list, errorBox(err));
    }
  }
  on(body, 'change', '.filters .input', (e, input) => {
    state.group = input.value;
    state.page = 1;
    load();
  });
  on(body, 'click', '[data-page]', (e, b) => {
    state.page = Number(b.dataset.page);
    load();
  });
  load();
}
