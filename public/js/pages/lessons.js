// Dars jadvali va dars sahifasi (davomat + baholar).
import { auth, can, get, post, patch, del, loadGroups, loadUsers } from '../api.js';
import {
  html, raw, setHTML, on, pageShell, button, icon, empty, errorBox, skeleton, formModal, clean, emptyToNull, confirmDialog, toast, toastError, options, selectHTML,
  isoDay, addDays, utcDay, fmtDay, fullName, lessonBadge, attBadge, ATT, LESSON_STATUS, person, badge
} from '../ui.js';
import { homeworkForm } from './homeworks.js';

const subjectOptions = (groups, groupId) => options(groups.find((g) => g._id === groupId)?.subjects || []);

/** Dars qo'shish yoki jadval tuzish formasi. Fan ro'yxati tanlangan guruhga bog'liq. */
async function lessonForm({ groups, generate = false, presetGroup, onDone }) {
  const teachers = can('user.view', 'user.manage') ? await loadUsers('TEACHER') : [];
  const first = presetGroup || groups[0]?._id || '';
  const m = formModal({
    title: generate ? 'Jadval tuzish' : "Dars qo'shish",
    submit: generate ? 'Jadval tuzish' : "Qo'shish",
    intro: generate ? "Guruhning dars kunlari bo'yicha tanlangan oraliqqa darslar yaratiladi. Mavjud darslar takrorlanmaydi." : '',
    values: { group: first, date: isoDay(), from: isoDay(), to: isoDay(addDays(30)) },
    fields: [
      { name: 'group', label: 'Guruh', type: 'select', options: options(groups), required: true, half: true },
      { name: 'subject', label: 'Fan', type: 'select', options: subjectOptions(groups, first), required: true, half: true },
      ...(generate
        ? [
            { name: 'from', label: 'Boshlanish', type: 'date', required: true, half: true },
            { name: 'to', label: 'Tugash', type: 'date', required: true, half: true }
          ]
        : [
            { name: 'date', label: 'Sana', type: 'date', required: true, half: true },
            { name: 'startTime', label: 'Boshlanish vaqti', type: 'time', half: true, hint: "Bo'sh qolsa guruh vaqti olinadi" },
            { name: 'topic', label: 'Mavzu', placeholder: 'Masalan: Kasrlar' }
          ]),
      ...(teachers.length
        ? [{ name: 'teacher', label: "O'qituvchi", type: 'select', options: options(teachers, fullName), placeholder: "Guruhning mas'ul o'qituvchisi" }]
        : [])
    ],
    async onSubmit(v) {
      if (generate) {
        const { data } = await post('/lessons/generate', clean(v));
        toast(data.created ? `${data.created} ta dars yaratildi` : 'Yangi dars yaratilmadi (hammasi mavjud)');
      } else {
        await post('/lessons', clean(v));
        toast("Dars qo'shildi");
      }
      onDone?.();
    }
  });
  // Guruh almashsa, fanlar ro'yxatini yangilaymiz
  const form = m.el.querySelector('form');
  const fillSubjects = () => {
    const opts = subjectOptions(groups, form.elements.group.value);
    setHTML(form.elements.subject, opts.map((o) => html`<option value="${o.value}">${o.label}</option>`));
  };
  form.elements.group.addEventListener('change', fillSubjects);
  fillSubjects();
}
export { lessonForm };

/* ---------- Ro'yxat ---------- */
export async function lessonsPage(view) {
  const { body, actions } = pageShell(view, { title: 'Dars jadvali', sub: 'Darsni oching — davomat va baholar shu yerda' });
  const groups = await loadGroups();
  const state = { group: '', status: '', from: isoDay(addDays(-7)), to: isoDay(addDays(7)) };

  if (can('lesson.manage') && groups.length) {
    actions.append(
      button('Jadval tuzish', { icon: 'wand', onClick: () => lessonForm({ groups, generate: true, onDone: load }) }),
      button("Dars qo'shish", { icon: 'plus', variant: 'primary', onClick: () => lessonForm({ groups, onDone: load }) })
    );
  }

  setHTML(
    body,
    html`<div class="filters">
        ${selectHTML('group', options(groups), '', 'Barcha guruhlar')}
        ${selectHTML('status', Object.entries(LESSON_STATUS).map(([value, [label]]) => ({ value, label })), '', 'Barcha holatlar')}
        <input class="input" type="date" name="from" value="${state.from}" aria-label="Dan" />
        <input class="input" type="date" name="to" value="${state.to}" aria-label="Gacha" />
      </div>
      <div data-list></div>`
  );
  const list = body.querySelector('[data-list]');
  on(body, 'change', '.filters .input', (e, input) => {
    state[input.name] = input.value;
    load();
  });

  async function load() {
    setHTML(list, skeleton());
    try {
      const { data, meta } = await get('/lessons', { ...state, limit: 100 });
      if (!data.length) return setHTML(list, html`<div class="card">${empty("Bu oraliqda dars yo'q", 'calendar')}</div>`);
      const byDay = new Map();
      for (const l of [...data].sort((a, b) => new Date(a.date) - new Date(b.date) || (a.startTime || '').localeCompare(b.startTime || ''))) {
        const key = utcDay(l.date);
        if (!byDay.has(key)) byDay.set(key, []);
        byDay.get(key).push(l);
      }
      const today = isoDay();
      setHTML(
        list,
        html`<div class="stack">
          ${[...byDay].map(
            ([day, items]) => html`<div class="card">
              <div class="card-head"><h3>${fmtDay(day, { weekday: true })}</h3>${day === today ? badge('Bugun', 'primary') : ''}</div>
              <div class="card-body list">
                ${items.map(
                  (l) => html`<a class="list-item" href="#/lessons/${l._id}">
                    <div class="timebox">${l.startTime || '—'}<small>${l.endTime || ''}</small></div>
                    <div class="grow"><div class="title">${l.group?.name} · ${l.subject?.name}</div>
                      <div class="muted small">${fullName(l.teacher)}${l.topic ? ` · ${l.topic}` : ''}</div></div>
                    ${lessonBadge(l.status)}${icon('chevronRight')}
                  </a>`
                )}
              </div>
            </div>`
          )}
          ${meta.total > data.length ? html`<p class="muted small">Faqat birinchi ${data.length} ta dars ko'rsatildi. Oraliqni qisqartiring.</p>` : ''}
        </div>`
      );
    } catch (err) {
      setHTML(list, errorBox(err));
    }
  }
  load();
}

/* ---------- Bitta dars ---------- */
export async function lessonPage(view, { id }) {
  const shell = pageShell(view, { title: 'Dars', back: '#/lessons' });
  const [{ data: att }, { data: lesson }] = await Promise.all([get(`/lessons/${id}/attendance`), get(`/lessons/${id}`)]);
  const roster = att.roster;
  // Ruxsatdan tashqari, dars aynan shu foydalanuvchiniki ekanini server aytadi (att.canMark, att.canGrade)
  const canMark = can('attendance.mark') && att.canMark && lesson.status !== 'cancelled';
  const canGrade = can('grade.set') && att.canGrade && lesson.status !== 'cancelled';
  const seeGrades = can('grade.set', 'grade.view_all');
  const grades = seeGrades ? (await get('/grades', { lesson: id, type: 'lesson', limit: 100 }).catch(() => ({ data: [] }))).data : [];
  const gradeOf = new Map(grades.map((g) => [g.student?._id, g]));

  shell.setTitle(`${lesson.group?.name} · ${lesson.subject?.name}`, `${fmtDay(lesson.date, { weekday: true })} · ${lesson.startTime || ''}–${lesson.endTime || ''}`);

  if (can('lesson.manage') && att.canGrade) {
    shell.actions.append(
      button('Tahrirlash', {
        icon: 'edit',
        onClick: () =>
          formModal({
            title: 'Darsni tahrirlash',
            values: { ...lesson, date: utcDay(lesson.date) },
            fields: [
              { name: 'topic', label: 'Mavzu' },
              { name: 'date', label: 'Sana', type: 'date', required: true, half: true },
              { name: 'status', label: 'Holat', type: 'select', placeholder: false, half: true, options: Object.entries(LESSON_STATUS).map(([value, [label]]) => ({ value, label })) },
              { name: 'startTime', label: 'Boshlanish', type: 'time', half: true },
              { name: 'endTime', label: 'Tugash', type: 'time', half: true }
            ],
            async onSubmit(v) {
              await patch(`/lessons/${id}`, emptyToNull(v));
              toast('Dars yangilandi');
              lessonPage(view, { id });
            }
          })
      })
    );
  }
  if (can('homework.create')) {
    shell.actions.append(
      button('Uyga vazifa', { icon: 'book', onClick: () => homeworkForm({ groups: [lesson.group], values: { group: lesson.group._id, lesson: id }, lessonId: id }) })
    );
  }

  // Mahalliy holat: saqlanmagan o'zgarishlar
  const status = new Map(roster.map((r) => [r.student._id, r.status]));
  const dirtyAtt = new Set();

  setHTML(
    shell.body,
    html`<div class="stack">
      <div class="card card-pad">
        <div class="row wrap" style="gap:26px">
          <dl class="kv"><dt>O'qituvchi</dt><dd>${fullName(lesson.teacher)}</dd><dt>Mavzu</dt><dd>${lesson.topic || '—'}</dd></dl>
          <dl class="kv"><dt>Holat</dt><dd>${lessonBadge(lesson.status)}</dd>${canMark || seeGrades || can('attendance.view_all') ? html`<dt>O'quvchilar</dt><dd>${roster.length} nafar</dd>` : ''}</dl>
        </div>
      </div>
      <div class="card">
        <div class="card-head">
          <h3>${canGrade ? 'Davomat va baholar' : 'Davomat'}</h3>
          <div class="row">
            ${canMark ? html`<button class="btn sm" data-all-present type="button">${icon('check', 15)} Hammasi keldi</button>` : ''}
            ${canMark || canGrade ? html`<button class="btn primary sm" data-save type="button">Saqlash</button>` : ''}
          </div>
        </div>
        ${roster.length
          ? html`<div class="table-wrap"><table class="table">
              <thead><tr><th>#</th><th>O'quvchi</th><th>Davomat</th>${seeGrades ? html`<th class="right">Baho (5 ball)</th>` : ''}</tr></thead>
              <tbody>
                ${roster.map(
                  (r, i) => html`<tr data-student="${r.student._id}">
                    <td class="muted">${i + 1}</td>
                    <td>${person(r.student, r.note)}</td>
                    <td>${canMark
                      ? html`<div class="seg">${Object.entries(ATT).map(
                          ([key, [label]]) => html`<button type="button" class="${key} ${r.status === key ? 'on' : ''}" data-status="${key}">${label}</button>`
                        )}</div>`
                      : attBadge(r.status)}</td>
                    ${seeGrades
                      ? html`<td class="right">${canGrade
                          ? html`<input class="input sm num" data-score type="number" min="0" max="5" step="0.5" style="width:84px;text-align:right"
                              value="${gradeOf.get(r.student._id)?.score ?? ''}" placeholder="—" aria-label="Baho" />`
                          : gradeOf.has(r.student._id) ? badge(`${gradeOf.get(r.student._id).score} / ${gradeOf.get(r.student._id).maxScore}`, 'primary') : raw('<span class="muted">—</span>')}</td>`
                      : ''}
                  </tr>`
                )}
              </tbody>
            </table></div>`
          : empty("Guruhda o'quvchi yo'q", 'users')}
      </div>
      ${lesson.status === 'cancelled' ? html`<p class="muted">Bekor qilingan darsga davomat va baho qo'yilmaydi.</p>` : ''}
    </div>`
  );

  function setStatus(row, key) {
    status.set(row.dataset.student, key);
    dirtyAtt.add(row.dataset.student);
    row.querySelectorAll('[data-status]').forEach((b) => b.classList.toggle('on', b.dataset.status === key));
  }
  on(shell.body, 'click', '[data-status]', (e, b) => setStatus(b.closest('tr'), b.dataset.status));
  on(shell.body, 'click', '[data-all-present]', () =>
    shell.body.querySelectorAll('tr[data-student]').forEach((row) => !status.get(row.dataset.student) && setStatus(row, 'present'))
  );

  on(shell.body, 'click', '[data-save]', async (e, btn) => {
    btn.disabled = true;
    try {
      const done = [];
      // 1) Davomat: faqat o'zgarganlari
      const records = [...dirtyAtt].map((student) => ({ student, status: status.get(student) }));
      if (records.length) {
        await post(`/lessons/${id}/attendance`, { records });
        done.push('davomat');
      }
      // 2) Baholar: yangisi ommaviy qo'shiladi, o'zgargani PATCH qilinadi
      if (canGrade) {
        const fresh = [];
        const edits = [];
        const removed = [];
        for (const row of shell.body.querySelectorAll('tr[data-student]')) {
          const v = row.querySelector('[data-score]').value;
          const old = gradeOf.get(row.dataset.student);
          if (v === '') {
            if (old) removed.push(old);
            continue;
          }
          const score = Number(v);
          if (!(score >= 0 && score <= 5)) throw new Error("Baho 0 dan 5 gacha bo'lishi kerak");
          if (!old) fresh.push({ student: row.dataset.student, score });
          else if (old.score !== score) edits.push({ id: old._id, score });
        }
        if (removed.length && !(await confirmDialog(`${removed.length} ta baho o'chirilsinmi?`, { ok: "O'chirish" }))) removed.length = 0;
        if (fresh.length) await post('/grades/bulk', { type: 'lesson', lesson: id, maxScore: 5, grades: fresh });
        await Promise.all([
          ...edits.map((e) => patch(`/grades/${e.id}`, { score: e.score })),
          ...removed.map((g) => del(`/grades/${g._id}`))
        ]);
        if (fresh.length || edits.length || removed.length) done.push('baholar');
      }
      toast(done.length ? `Saqlandi: ${done.join(' va ')}` : "O'zgarish yo'q");
      if (done.length) lessonPage(view, { id });
    } catch (err) {
      toastError(err);
    } finally {
      btn.disabled = false;
    }
  });

  // Foydalanuvchi o'zining dars holatini ko'radi (o'quvchi)
  if (!canMark && !seeGrades && roster.length === 1 && roster[0].student._id === auth.user._id) {
    shell.body.querySelector('.card-head h3').textContent = 'Mening davomatim';
  }
}
