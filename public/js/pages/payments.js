// To'lovlar: qabul qilish, tarix va qarzdorlar.
import { can, get, post, download, loadGroups } from '../api.js';
import {
  html, setHTML, on, pageShell, button, stat, errorBox, formModal, toast, toastError, options, selectHTML, tabs,
  fullName, table, pager, fmtDate, fmtMonth, money, thisMonth, person, badge
} from '../ui.js';

/** To'lov formasi. O'quvchilar ro'yxati tanlangan guruhdan olinadi. */
async function paymentForm({ groups, preset = {}, onDone }) {
  const paid = groups.filter((g) => g.status === 'active');
  const m = formModal({
    title: "To'lov qabul qilish",
    submit: 'Qabul qilish',
    values: { group: preset.group || paid[0]?._id, month: preset.month || thisMonth(), amount: preset.amount, method: 'cash' },
    fields: [
      { name: 'group', label: 'Guruh', type: 'select', options: options(paid), required: true, placeholder: false, half: true },
      { name: 'student', label: "O'quvchi", type: 'select', options: [], required: true, half: true },
      { name: 'amount', label: "Summa (so'm)", type: 'number', min: 1, step: 1000, required: true, half: true },
      { name: 'month', label: 'Qaysi oy uchun', type: 'month', required: true, half: true },
      { name: 'method', label: "To'lov usuli", type: 'select', placeholder: false, options: [{ value: 'cash', label: 'Naqd' }, { value: 'card', label: 'Karta' }] }
    ],
    async onSubmit(v) {
      const { data } = await post('/payments', v);
      toast(data.debt ? `Qabul qilindi. Qolgan qarz: ${money(data.debt)}` : "Qabul qilindi. Oy to'liq to'landi");
      onDone?.();
    }
  });
  const form = m.el.querySelector('form');
  let autoAmount = ''; // forma o'zi qo'ygan summa: guruh almashsa yangilanadi, qo'lda yozilgani saqlanadi
  async function fillStudents() {
    const id = form.elements.group.value;
    if (!id) return;
    try {
      const { data } = await get(`/groups/${id}`);
      setHTML(
        form.elements.student,
        html`<option value="">Tanlang</option>${data.students.map((s) => html`<option value="${s._id}">${fullName(s)}</option>`)}`
      );
      if (preset.student && id === preset.group) form.elements.student.value = preset.student;
      if (id !== form.elements.group.value) return; // bu orada boshqa guruh tanlangan
      const amount = form.elements.amount;
      if (amount.value === '' || amount.value === autoAmount) amount.value = autoAmount = String(data.monthlyFee || '');
    } catch (err) {
      toastError(err);
    }
  }
  form.elements.group.addEventListener('change', fillStudents);
  fillStudents();
}

export default async function paymentsPage(view) {
  const { body, actions } = pageShell(view, { title: "To'lovlar" });
  const groups = await loadGroups();
  const manage = can('payment.manage');
  let current;

  if (manage && groups.length)
    actions.append(button("To'lov qabul qilish", { icon: 'plus', variant: 'primary', onClick: () => paymentForm({ groups, onDone: () => current?.() }) }));

  const filterBar = (state) => html`<div class="filters">
    <input class="input" type="month" name="month" value="${state.month}" aria-label="Oy" />
    ${selectHTML('group', options(groups), state.group, 'Barcha guruhlar')}
    <span class="spacer"></span><span data-extra></span>
  </div>`;

  tabs(
    body,
    [
      { id: 'debtors', label: 'Qarzdorlar' },
      { id: 'history', label: "To'lovlar tarixi" }
    ],
    async (id, pane) => {
      const state = { month: thisMonth(), group: '', page: 1 };
      setHTML(pane, html`${filterBar(state)}<div data-out></div>`);
      const out = pane.querySelector('[data-out]');
      let rows = [];

      const load = (current = async () => {
        try {
          if (id === 'debtors') {
            const { data, meta } = await get('/payments/debtors', { month: state.month, group: state.group });
            rows = data;
            setHTML(
              out,
              html`<div class="stack">
                <div class="grid c3">${stat('wallet', money(meta.totalDebt), 'Jami qarzdorlik', 'red')}${stat('users', meta.count, 'Qarzdorlar soni', 'amber')}</div>
                <div class="card">${table(
                  [
                    { label: "O'quvchi", cell: (r) => person(r.student, r.student?.phone) },
                    { label: 'Guruh', cell: (r) => r.group?.name },
                    { label: "Oylik to'lov", cls: 'right num', cell: (r) => money(r.fee) },
                    { label: "To'langan", cls: 'right num', cell: (r) => money(r.paid) },
                    { label: 'Qarz', cls: 'right num', cell: (r) => html`<b style="color:var(--red)">${money(r.debt)}</b>` },
                    ...(manage ? [{ label: '', cls: 'right', cell: (r, i) => html`<button class="btn sm" data-pay="${i}" type="button">To'lov</button>` }] : [])
                  ],
                  data,
                  `${fmtMonth(state.month)} uchun qarzdor yo'q 🎉`
                )}</div>
              </div>`
            );
          } else {
            const res = await get('/payments', { ...state, limit: 20 });
            setHTML(
              out,
              html`<div class="stack">
                <div class="grid c3">${stat('wallet', money(res.meta.totalAmount), "Jami tushum (filtr bo'yicha)", 'green')}${stat('check', res.meta.total, "To'lovlar soni", 'blue')}</div>
                <div class="card">${table(
                  [
                    { label: 'Sana', cls: 'nowrap', cell: (p) => fmtDate(p.paidAt) },
                    { label: "O'quvchi", cell: (p) => person(p.student) },
                    { label: 'Guruh', cell: (p) => p.group?.name || '—' },
                    { label: 'Oy', cell: (p) => fmtMonth(p.month) },
                    { label: 'Usul', cell: (p) => (p.method === 'card' ? 'Karta' : 'Naqd') },
                    { label: 'Holat', cell: (p) => (p.status === 'paid' ? badge("To'liq", 'green') : badge('Qisman', 'amber')) },
                    { label: 'Qabul qildi', cls: 'muted', cell: (p) => fullName(p.receivedBy) },
                    { label: 'Summa', cls: 'right num', cell: (p) => html`<b>${money(p.amount)}</b>` }
                  ],
                  res.data,
                  "To'lovlar yo'q"
                )}${pager(res.meta)}</div>
              </div>`
            );
          }
        } catch (err) {
          setHTML(out, errorBox(err));
        }
      });

      if (id === 'debtors' && can('report.view'))
        pane.querySelector('[data-extra]').append(
          button('Excel', {
            icon: 'download',
            onClick: () => download('/reports/export', { type: 'debtors', month: state.month, group: state.group }, 'qarzdorlar.xlsx').catch(toastError)
          })
        );
      on(pane, 'change', '.filters .input', (e, input) => {
        state[input.name] = input.value || (input.name === 'month' ? thisMonth() : '');
        state.page = 1;
        load();
      });
      on(pane, 'click', '[data-page]', (e, b) => {
        state.page = Number(b.dataset.page);
        load();
      });
      on(pane, 'click', '[data-pay]', (e, b) => {
        const r = rows[Number(b.dataset.pay)];
        paymentForm({ groups, preset: { group: r.group._id, student: r.student._id, month: r.month, amount: r.debt }, onDone: load });
      });
      await load();
    }
  );
}
