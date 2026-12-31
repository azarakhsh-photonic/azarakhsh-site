/* اسکریپت تعاملی بانک نمونه سوالات ریاضی هفتم - نسخه ۲ */
(function () {
  const STORAGE_KEY = 'riazi7_exam_progress_v1';
  const PREFS_KEY = 'riazi7_exam_prefs_v1';
  const STUDENT_KEY = 'riazi7_student_v1';
  const SKIP_SESSION_KEY = 'riazi7_checkin_skipped';

  const toFa = (n) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);

  function loadJSON(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key) || 'null') || fallback; }
    catch { return fallback; }
  }

  function saveJSON(key, data) {
    try { localStorage.setItem(key, JSON.stringify(data)); } catch {}
  }

  // ================= ۱. تم و اندازه فونت =================
  const prefs = loadJSON(PREFS_KEY, {});
  if (prefs.theme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
  let fontScale = prefs.fontScale || 1;
  document.documentElement.style.setProperty('--font-scale', fontScale);

  const themeBtn = document.getElementById('btn-theme');
  function syncThemeBtn() {
    if (!themeBtn) return;
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    themeBtn.textContent = isDark ? '☀️' : '🌙';
    themeBtn.title = isDark ? 'حالت روز' : 'حالت شب';
  }
  syncThemeBtn();
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      if (isDark) {
        document.documentElement.removeAttribute('data-theme');
        prefs.theme = 'light';
      } else {
        document.documentElement.setAttribute('data-theme', 'dark');
        prefs.theme = 'dark';
      }
      saveJSON(PREFS_KEY, prefs);
      syncThemeBtn();
    });
  }

  const fontPlus = document.getElementById('btn-font-plus');
  const fontMinus = document.getElementById('btn-font-minus');
  function updateFont(delta) {
    fontScale = Math.min(1.25, Math.max(0.85, +(fontScale + delta).toFixed(2)));
    document.documentElement.style.setProperty('--font-scale', fontScale);
    prefs.fontScale = fontScale;
    saveJSON(PREFS_KEY, prefs);
  }
  if (fontPlus) fontPlus.addEventListener('click', () => updateFont(0.08));
  if (fontMinus) fontMinus.addEventListener('click', () => updateFont(-0.08));

  // ================= ۲. دکمه تمام‌صفحه =================
  const fsBtn = document.getElementById('btn-fullscreen');
  function syncFsBtn() {
    if (!fsBtn) return;
    const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    fsBtn.classList.toggle('active', isFs);
    fsBtn.textContent = isFs ? '✕' : '⛶';
    fsBtn.title = isFs ? 'خروج از تمام‌صفحه' : 'نمایش تمام‌صفحه';
  }
  syncFsBtn();
  if (fsBtn) {
    fsBtn.addEventListener('click', async () => {
      try {
        if (!document.fullscreenElement && !document.webkitFullscreenElement) {
          const el = document.documentElement;
          if (el.requestFullscreen) await el.requestFullscreen();
          else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
        } else {
          if (document.exitFullscreen) await document.exitFullscreen();
          else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
        }
      } catch (e) {
        alert('برای نمایش تمام‌صفحه در گوشی خود می‌توانید از منوی مرورگر گزینه «افزودن به صفحه اصلی» (Add to Home Screen) را بزنید.');
      }
      syncFsBtn();
    });
    document.addEventListener('fullscreenchange', syncFsBtn);
    document.addEventListener('webkitfullscreenchange', syncFsBtn);
  }

  // ================= ۳. مخفی‌شدن خودکار نوار بالا مثل مرورگر کروم =================
  const topbar = document.querySelector('.topbar');
  if (topbar) {
    let lastScrollY = window.scrollY || 0;
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const currentY = Math.max(0, window.scrollY || 0);
        const delta = currentY - lastScrollY;
        if (currentY <= 24) {
          topbar.classList.remove('topbar-hidden');
        } else if (delta > 8 && currentY > 64) {
          topbar.classList.add('topbar-hidden');
        } else if (delta < -6) {
          topbar.classList.remove('topbar-hidden');
        }
        lastScrollY = currentY;
        ticking = false;
      });
    }, { passive: true });
  }

  // ================= ۴. تعامل با کارت‌های سوال و پیشرفت =================
  const progress = loadJSON(STORAGE_KEY, {});
  const qCards = Array.from(document.querySelectorAll('.q-card[data-qid]'));
  let examModeLocked = false;

  function getOverallProgressSummary() {
    const knownCount = Object.values(progress).filter((v) => v === 'known').length;
    return `${toFa(knownCount)} از ۶۲ سوال`;
  }

  function applyCardStatus(card, status) {
    card.classList.remove('status-known', 'status-review');
    const knownBtn = card.querySelector('.chk-btn.known');
    const reviewBtn = card.querySelector('.chk-btn.review');
    if (knownBtn) knownBtn.classList.remove('active');
    if (reviewBtn) reviewBtn.classList.remove('active');
    if (status === 'known') {
      card.classList.add('status-known');
      if (knownBtn) knownBtn.classList.add('active');
    } else if (status === 'review') {
      card.classList.add('status-review');
      if (reviewBtn) reviewBtn.classList.add('active');
    }
  }

  function updatePageProgress() {
    if (!qCards.length) return;
    let known = 0, review = 0;
    qCards.forEach((c) => {
      const st = progress[c.dataset.qid];
      if (st === 'known') known++;
      if (st === 'review') review++;
    });
    const total = qCards.length;
    const pct = Math.round((known / total) * 100);
    const fill = document.getElementById('page-progress-fill');
    const txt = document.getElementById('page-progress-text');
    const sub = document.getElementById('page-progress-sub');
    if (fill) fill.style.width = pct + '%';
    if (txt) txt.textContent = toFa(pct) + '٪ تسلط';
    if (sub) {
      sub.innerHTML = `<span>بلد بودم: <b>${toFa(known)}</b> از ${toFa(total)}</span><span>نیاز به مرور: <b>${toFa(review)}</b></span>`;
    }
  }

  qCards.forEach((card) => {
    const qid = card.dataset.qid;
    if (progress[qid]) applyCardStatus(card, progress[qid]);

    const hintBtn = card.querySelector('.btn-hint');
    const hintBox = card.querySelector('.hint-box');
    const ansBtn = card.querySelector('.btn-answer');
    const ansBox = card.querySelector('.answer-box');
    const lockedMsg = card.querySelector('.exam-locked-msg');

    if (hintBtn && hintBox) {
      hintBtn.addEventListener('click', () => {
        if (examModeLocked) {
          if (lockedMsg) lockedMsg.classList.add('show');
          return;
        }
        const open = hintBox.classList.toggle('show');
        hintBtn.textContent = open ? '💡 بستن راهنمایی' : '💡 راهنمایی';
      });
    }

    if (ansBtn && ansBox) {
      ansBtn.addEventListener('click', () => {
        if (examModeLocked) {
          if (lockedMsg) lockedMsg.classList.add('show');
          return;
        }
        const open = ansBox.classList.toggle('show');
        ansBtn.classList.toggle('open', open);
        ansBtn.textContent = open ? '🙈 پنهان کردن پاسخ' : '✅ مشاهده پاسخ تشریحی';
      });
    }

    const knownBtn = card.querySelector('.chk-btn.known');
    const reviewBtn = card.querySelector('.chk-btn.review');
    if (knownBtn) {
      knownBtn.addEventListener('click', () => {
        progress[qid] = progress[qid] === 'known' ? null : 'known';
        if (!progress[qid]) delete progress[qid];
        saveJSON(STORAGE_KEY, progress);
        applyCardStatus(card, progress[qid]);
        updatePageProgress();
        applyCurrentFilter();
      });
    }
    if (reviewBtn) {
      reviewBtn.addEventListener('click', () => {
        progress[qid] = progress[qid] === 'review' ? null : 'review';
        if (!progress[qid]) delete progress[qid];
        saveJSON(STORAGE_KEY, progress);
        applyCardStatus(card, progress[qid]);
        updatePageProgress();
        applyCurrentFilter();
      });
    }
  });

  updatePageProgress();

  // فیلتر کردن سوالات
  let activeFilter = 'all';
  const filterBtns = document.querySelectorAll('.pill-btn[data-filter]');
  const emptyFilter = document.getElementById('empty-filter');

  function applyCurrentFilter() {
    if (!qCards.length) return;
    let visible = 0;
    qCards.forEach((card) => {
      const st = progress[card.dataset.qid] || 'unseen';
      let show = true;
      if (activeFilter === 'review') show = st === 'review';
      else if (activeFilter === 'known') show = st === 'known';
      else if (activeFilter === 'unseen') show = st === 'unseen';
      card.classList.toggle('hidden-by-filter', !show);
      if (show) visible++;
    });
    if (emptyFilter) emptyFilter.classList.toggle('show', visible === 0);
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeFilter = btn.dataset.filter;
      applyCurrentFilter();
    });
  });

  const btnOpenAll = document.getElementById('btn-open-all');
  const btnCloseAll = document.getElementById('btn-close-all');
  if (btnOpenAll) {
    btnOpenAll.addEventListener('click', () => {
      if (examModeLocked) {
        alert('ابتدا از حالت آزمون خارج شوید تا پاسخ‌ها باز شوند.');
        return;
      }
      qCards.forEach((card) => {
        const ansBox = card.querySelector('.answer-box');
        const ansBtn = card.querySelector('.btn-answer');
        if (ansBox && ansBtn) {
          ansBox.classList.add('show');
          ansBtn.classList.add('open');
          ansBtn.textContent = '🙈 پنهان کردن پاسخ';
        }
      });
    });
  }
  if (btnCloseAll) {
    btnCloseAll.addEventListener('click', () => {
      qCards.forEach((card) => {
        const ansBox = card.querySelector('.answer-box');
        const ansBtn = card.querySelector('.btn-answer');
        const hintBox = card.querySelector('.hint-box');
        const hintBtn = card.querySelector('.btn-hint');
        if (ansBox && ansBtn) {
          ansBox.classList.remove('show');
          ansBtn.classList.remove('open');
          ansBtn.textContent = '✅ مشاهده پاسخ تشریحی';
        }
        if (hintBox && hintBtn) {
          hintBox.classList.remove('show');
          hintBtn.textContent = '💡 راهنمایی';
        }
      });
    });
  }

  // داشبورد صفحه اصلی
  const homeStatsEl = document.getElementById('home-progress-root');
  if (homeStatsEl) {
    const chapters = [
      { prefix: 'ch1-', count: 12, elId: 'stat-ch1' },
      { prefix: 'ch2-', count: 12, elId: 'stat-ch2' },
      { prefix: 'ch3-', count: 12, elId: 'stat-ch3' },
      { prefix: 'ch4-', count: 12, elId: 'stat-ch4' },
      { prefix: 'fe-',  count: 14, elId: 'stat-fe'  }
    ];
    let totalQ = 0, totalKnown = 0, totalReview = 0;
    chapters.forEach((ch) => {
      let k = 0, r = 0;
      for (let i = 1; i <= ch.count; i++) {
        const st = progress[ch.prefix + i];
        if (st === 'known') k++;
        if (st === 'review') r++;
      }
      totalQ += ch.count;
      totalKnown += k;
      totalReview += r;
      const el = document.getElementById(ch.elId);
      if (el) el.textContent = `تسلط: ${toFa(k)} از ${toFa(ch.count)}`;
    });
    const pct = Math.round((totalKnown / totalQ) * 100);
    const fill = document.getElementById('home-progress-fill');
    const txt = document.getElementById('home-progress-text');
    const sub = document.getElementById('home-progress-sub');
    if (fill) fill.style.width = pct + '%';
    if (txt) txt.textContent = `${toFa(pct)}٪ پیشرفت کل`;
    if (sub) {
      sub.innerHTML = `<span>تسلط کامل: <b>${toFa(totalKnown)}</b> از ${toFa(totalQ)} سوال</span><span>نیاز به مرور: <b>${toFa(totalReview)}</b></span>`;
    }
    const resetBtn = document.getElementById('btn-reset-progress');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (confirm('آیا مطمئن هستید که می‌خواهید سابقه مطالعه و تیک‌های خودارزیابی را پاک کنید؟')) {
          localStorage.removeItem(STORAGE_KEY);
          location.reload();
        }
      });
    }
  }

  // ================= ۵. سامانه ثبت حضور و گزارش بازدید به گوگل شیت =================
  const cfg = window.RIAZI7_CONFIG || {};
  const trackerUrl = (cfg.trackerUrl || '').trim();
  const classOptions = Array.isArray(cfg.classes) && cfg.classes.length ? cfg.classes : ['۷۰۱', '۷۰۲', 'سایر'];
  const pageName = document.body.dataset.pageName || document.title.split('|')[0].trim();

  function getShamsiNow() {
    try {
      return new Intl.DateTimeFormat('fa-IR', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit'
      }).format(new Date());
    } catch {
      return new Date().toLocaleString('fa-IR');
    }
  }

  function sendAttendance(student, action, scoreText) {
    if (!trackerUrl || !student || !student.name) return false;
    try {
      const params = new URLSearchParams();
      params.append('clientTime', getShamsiNow());
      params.append('name', student.name);
      params.append('className', student.className || 'نامشخص');
      params.append('page', pageName);
      params.append('action', action || 'بازدید صفحه');
      params.append('progress', getOverallProgressSummary());
      params.append('score', scoreText || '-');

      fetch(trackerUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: params.toString()
      }).catch(() => {});
      return true;
    } catch {
      return false;
    }
  }

  let student = loadJSON(STUDENT_KEY, null);
  let pendingScoreCallback = null;

  // تزریق خودکار نوار حضور و پنجره ثبت نام در صفحه
  const mainContainer = document.querySelector('main.container');
  const studentBar = document.createElement('div');
  studentBar.className = 'student-bar';
  studentBar.id = 'student-bar';

  const overlay = document.createElement('div');
  overlay.className = 'checkin-overlay';
  overlay.id = 'checkin-overlay';
  const chipsHtml = classOptions.map((c, idx) =>
    `<button type="button" class="class-chip${idx === 0 ? ' active' : ''}" data-class="${c}">${c}</button>`
  ).join('');

  overlay.innerHTML = `
    <div class="checkin-modal" role="dialog" aria-modal="true" aria-labelledby="checkin-title">
      <div class="checkin-badge">✦ ایستگاه آموزشی فرمانده‌ی نور</div>
      <h2 id="checkin-title">ثبت حضور دانش‌آموز</h2>
      <p>نام و نام خانوادگی خودت را یک بار وارد کن تا حضورت در لیست مطالعه دبیر ثبت شود (در بازدیدهای بعدی خودکار ذخیره می‌ماند).</p>
      <form id="checkin-form" novalidate>
        <div class="checkin-field">
          <label class="checkin-label" for="student-name-input">نام و نام خانوادگی</label>
          <input class="checkin-input" id="student-name-input" type="text" placeholder="مثلاً: علی محمدی" autocomplete="name" maxlength="60" required>
          <div class="checkin-error" id="checkin-error">لطفاً نام و نام خانوادگی خود را کامل وارد کنید.</div>
        </div>
        <div class="checkin-field">
          <span class="checkin-label">کلاس</span>
          <div class="class-chips" id="class-chips">${chipsHtml}</div>
          <input class="checkin-input" id="custom-class-input" type="text" placeholder="شماره یا نام کلاس خود را بنویسید" style="display:none; margin-top:8px;" maxlength="30">
        </div>
        <button type="submit" class="checkin-submit">ثبت حضور و شروع مطالعه ✓</button>
        <button type="button" class="checkin-skip" id="checkin-skip">فعلاً بدون ثبت نام وارد می‌شوم</button>
      </form>
    </div>
  `;

  if (mainContainer) {
    const heroEl = mainContainer.querySelector('.hero');
    if (heroEl && heroEl.nextSibling) {
      mainContainer.insertBefore(studentBar, heroEl.nextSibling);
    } else {
      mainContainer.prepend(studentBar);
    }
    document.body.appendChild(overlay);
  }

  let selectedClass = classOptions[0];
  const nameInput = overlay.querySelector('#student-name-input');
  const errEl = overlay.querySelector('#checkin-error');
  const customClassInput = overlay.querySelector('#custom-class-input');
  const chipBtns = overlay.querySelectorAll('.class-chip');

  chipBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      chipBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      selectedClass = btn.dataset.class;
      if (customClassInput) {
        customClassInput.style.display = selectedClass === 'سایر' ? 'block' : 'none';
      }
    });
  });

  function openCheckinModal() {
    if (student && student.name && nameInput) {
      nameInput.value = student.name;
    }
    errEl.classList.remove('show');
    overlay.classList.add('open');
    setTimeout(() => { if (nameInput) nameInput.focus(); }, 100);
  }

  function closeCheckinModal() {
    overlay.classList.remove('open');
  }

  function renderStudentBar() {
    if (!studentBar) return;
    if (student && student.name) {
      const clsText = student.className ? ` (کلاس ${student.className})` : '';
      studentBar.innerHTML = `
        <div class="student-bar-info">
          <span class="student-dot"></span>
          <span>سلام <b>${student.name}</b>${clsText} • حضورت ثبت شد</span>
        </div>
        <button type="button" class="student-bar-btn" id="btn-edit-student">ویرایش</button>
      `;
    } else {
      studentBar.innerHTML = `
        <div class="student-bar-info">
          <span class="student-dot pending"></span>
          <span>حضورت هنوز ثبت نشده است</span>
        </div>
        <button type="button" class="student-bar-btn" id="btn-edit-student">ثبت حضور ✎</button>
      `;
    }
    const editBtn = studentBar.querySelector('#btn-edit-student');
    if (editBtn) editBtn.addEventListener('click', openCheckinModal);
  }

  function logPageVisitOnce() {
    if (!student || !student.name) return;
    const visitKey = 'riazi7_visited_' + location.pathname;
    if (sessionStorage.getItem(visitKey)) return;
    sessionStorage.setItem(visitKey, '1');
    sendAttendance(student, 'بازدید صفحه', '-');
  }

  const checkinForm = overlay.querySelector('#checkin-form');
  if (checkinForm) {
    checkinForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const rawName = (nameInput.value || '').trim();
      if (rawName.length < 3) {
        errEl.classList.add('show');
        return;
      }
      let finalClass = selectedClass;
      if (selectedClass === 'سایر' && customClassInput && customClassInput.value.trim()) {
        finalClass = customClassInput.value.trim();
      }
      student = { name: rawName, className: finalClass };
      saveJSON(STUDENT_KEY, student);
      sessionStorage.removeItem(SKIP_SESSION_KEY);
      renderStudentBar();
      closeCheckinModal();
      // ارسال فوری حضور
      sessionStorage.setItem('riazi7_visited_' + location.pathname, '1');
      sendAttendance(student, 'ثبت حضور و ورود', '-');
      if (typeof pendingScoreCallback === 'function') {
        const cb = pendingScoreCallback;
        pendingScoreCallback = null;
        cb();
      }
    });
  }

  const skipBtn = overlay.querySelector('#checkin-skip');
  if (skipBtn) {
    skipBtn.addEventListener('click', () => {
      sessionStorage.setItem(SKIP_SESSION_KEY, '1');
      pendingScoreCallback = null;
      closeCheckinModal();
    });
  }

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) {
      sessionStorage.setItem(SKIP_SESSION_KEY, '1');
      pendingScoreCallback = null;
      closeCheckinModal();
    }
  });

  renderStudentBar();
  if (student && student.name) {
    logPageVisitOnce();
  } else if (!sessionStorage.getItem(SKIP_SESSION_KEY)) {
    setTimeout(openCheckinModal, 450);
  }

  // ================= ۶. موتور ویژه آزمون جامع =================
  const examRoot = document.getElementById('exam-engine');
  if (examRoot) {
    let secondsLeft = 75 * 60;
    let timerId = null;
    let currentScoreFormatted = '۰ از ۲۰';
    const timerDisplay = document.getElementById('timer-display');
    const btnStart = document.getElementById('btn-timer-start');
    const btnReset = document.getElementById('btn-timer-reset');
    const btnModeExam = document.getElementById('mode-exam');
    const btnModeStudy = document.getElementById('mode-study');

    function renderTimer() {
      const m = Math.floor(secondsLeft / 60);
      const s = secondsLeft % 60;
      if (timerDisplay) {
        timerDisplay.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      }
    }
    renderTimer();

    if (btnStart) {
      btnStart.addEventListener('click', () => {
        if (timerId) {
          clearInterval(timerId);
          timerId = null;
          btnStart.textContent = '▶ ادامه';
        } else {
          timerId = setInterval(() => {
            if (secondsLeft > 0) {
              secondsLeft--;
              renderTimer();
            } else {
              clearInterval(timerId);
              timerId = null;
              alert('⏰ زمان آزمون به پایان رسید! اکنون به حالت تصحیح و مشاهده پاسخ‌ها بروید و نمره خود را محاسبه کنید.');
              setExamMode(false);
            }
          }, 1000);
          btnStart.textContent = '⏸ توقف';
        }
      });
    }

    if (btnReset) {
      btnReset.addEventListener('click', () => {
        if (timerId) { clearInterval(timerId); timerId = null; }
        secondsLeft = 75 * 60;
        renderTimer();
        if (btnStart) btnStart.textContent = '▶ شروع';
      });
    }

    function setExamMode(locked) {
      examModeLocked = locked;
      document.body.classList.toggle('exam-mode-locked', locked);
      if (btnModeExam) btnModeExam.classList.toggle('active', locked);
      if (btnModeStudy) btnModeStudy.classList.toggle('active', !locked);
      if (locked) {
        qCards.forEach((c) => {
          const a = c.querySelector('.answer-box');
          const b = c.querySelector('.btn-answer');
          const h = c.querySelector('.hint-box');
          const hb = c.querySelector('.btn-hint');
          if (a) a.classList.remove('show');
          if (b) { b.classList.remove('open'); b.textContent = '✅ مشاهده پاسخ تشریحی'; }
          if (h) h.classList.remove('show');
          if (hb) hb.textContent = '💡 راهنمایی';
        });
      } else {
        document.querySelectorAll('.exam-locked-msg').forEach((m) => m.classList.remove('show'));
      }
    }

    if (btnModeExam) btnModeExam.addEventListener('click', () => setExamMode(true));
    if (btnModeStudy) btnModeStudy.addEventListener('click', () => setExamMode(false));

    const scores = {};
    const scoreValEl = document.getElementById('score-total-val');
    const scoreMsgEl = document.getElementById('score-feedback');
    const btnSendScore = document.getElementById('btn-send-score');
    const scoreStatusEl = document.getElementById('send-score-status');

    function updateTotalScore() {
      const total = Object.values(scores).reduce((a, b) => a + b, 0);
      const formatted = toFa(Number(total.toFixed(2)).toString().replace('.', '/'));
      currentScoreFormatted = `${formatted} از ۲۰`;
      if (scoreValEl) scoreValEl.textContent = currentScoreFormatted;
      if (scoreMsgEl) {
        if (Object.keys(scores).length === 0) {
          scoreMsgEl.textContent = 'پس از حل هر سوال، پاسخ تشریحی را ببینید و نمره خود را در پایین هر کارت انتخاب کنید.';
        } else if (total >= 18) {
          scoreMsgEl.textContent = '🌟 درخشان! فرمانده‌ی نور به این تلاش و پشتکار افتخار می‌کنه.';
        } else if (total >= 15) {
          scoreMsgEl.textContent = '👏 بسیار خوب! با مرور چند نکته کوچک به نمره ۲۰ می‌رسی.';
        } else if (total >= 12) {
          scoreMsgEl.textContent = '👍 قابل قبول است؛ سوالات اشتباه را علامت «نیاز به مرور» بزن و دوباره حل کن.';
        } else {
          scoreMsgEl.textContent = '💪 نگران نباش! هر فصل را جداگانه از منوی پایین تمرین کن تا کامل مسلط شوی.';
        }
      }
    }

    document.querySelectorAll('.grade-row').forEach((row) => {
      const qid = row.dataset.qid;
      const btns = row.querySelectorAll('.grade-btn');
      btns.forEach((btn) => {
        btn.addEventListener('click', () => {
          btns.forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          scores[qid] = parseFloat(btn.dataset.val);
          updateTotalScore();
        });
      });
    });

    if (btnSendScore) {
      btnSendScore.addEventListener('click', () => {
        const doSend = () => {
          if (!trackerUrl) {
            if (scoreStatusEl) scoreStatusEl.textContent = 'ℹ️ هنوز لینک گوگل شیت در فایل config.js تنظیم نشده است.';
            return;
          }
          sendAttendance(student, 'ثبت کارنامه آزمون جامع', currentScoreFormatted);
          if (scoreStatusEl) scoreStatusEl.textContent = `✅ کارنامه شما (${currentScoreFormatted}) با موفقیت برای دبیر ثبت شد!`;
        };
        if (!student || !student.name) {
          pendingScoreCallback = doSend;
          openCheckinModal();
        } else {
          doSend();
        }
      });
    }
  }
})();
