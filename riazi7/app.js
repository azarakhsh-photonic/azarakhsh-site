/* اسکریپت تعاملی بانک نمونه سوالات ریاضی هفتم */
(function () {
  const STORAGE_KEY = 'riazi7_exam_progress_v1';
  const PREFS_KEY = 'riazi7_exam_prefs_v1';

  const toFa = (n) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);

  function loadProgress() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); }
    catch { return {}; }
  }

  function saveProgress(data) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch {}
  }

  function loadPrefs() {
    try { return JSON.parse(localStorage.getItem(PREFS_KEY) || '{}'); }
    catch { return {}; }
  }

  function savePrefs(prefs) {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch {}
  }

  // تنظیمات اولیه تم و اندازه فونت
  const prefs = loadPrefs();
  if (prefs.theme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
  let fontScale = prefs.fontScale || 1;
  document.documentElement.style.setProperty('--font-scale', fontScale);

  // دکمه تغییر حالت شب/روز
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
      savePrefs(prefs);
      syncThemeBtn();
    });
  }

  // دکمه تغییر اندازه فونت
  const fontPlus = document.getElementById('btn-font-plus');
  const fontMinus = document.getElementById('btn-font-minus');
  function updateFont(delta) {
    fontScale = Math.min(1.25, Math.max(0.85, +(fontScale + delta).toFixed(2)));
    document.documentElement.style.setProperty('--font-scale', fontScale);
    prefs.fontScale = fontScale;
    savePrefs(prefs);
  }
  if (fontPlus) fontPlus.addEventListener('click', () => updateFont(0.08));
  if (fontMinus) fontMinus.addEventListener('click', () => updateFont(-0.08));

  // دکمه حالت تمام‌صفحه (Fullscreen API)
  const fsBtn = document.getElementById('btn-fullscreen');
  function syncFsBtn() {
    if (!fsBtn) return;
    const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    fsBtn.classList.toggle('active', isFs);
    fsBtn.innerHTML = isFs ? '✕ خروج' : '⛶ تمام‌صفحه';
  }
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
        // در برخی مرورگرهای iOS تمام‌صفحه با Add to Home Screen فعال می‌شود
        alert('برای نمایش تمام‌صفحه در گوشی خود می‌توانید از منوی مرورگر گزینه «افزودن به صفحه اصلی» (Add to Home Screen) را بزنید.');
      }
      syncFsBtn();
    });
    document.addEventListener('fullscreenchange', syncFsBtn);
    document.addEventListener('webkitfullscreenchange', syncFsBtn);
  }

  // تعامل با کارت‌های سوال
  const progress = loadProgress();
  const qCards = Array.from(document.querySelectorAll('.q-card[data-qid]'));
  let examModeLocked = false;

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
        saveProgress(progress);
        applyCardStatus(card, progress[qid]);
        updatePageProgress();
        applyCurrentFilter();
      });
    }
    if (reviewBtn) {
      reviewBtn.addEventListener('click', () => {
        progress[qid] = progress[qid] === 'review' ? null : 'review';
        if (!progress[qid]) delete progress[qid];
        saveProgress(progress);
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

  // باز و بسته کردن همه پاسخ‌ها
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

  // داشبورد صفحه اصلی (نمایش آمار کل فصول)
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

  // موتور ویژه آزمون جامع (تایمر، حالت آزمون/مطالعه و محاسبه نمره از ۲۰)
  const examRoot = document.getElementById('exam-engine');
  if (examRoot) {
    let secondsLeft = 75 * 60;
    let timerId = null;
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

    // محاسبه‌گر نمره از ۲۰
    const scores = {};
    const scoreValEl = document.getElementById('score-total-val');
    const scoreMsgEl = document.getElementById('score-feedback');

    function updateTotalScore() {
      const total = Object.values(scores).reduce((a, b) => a + b, 0);
      const formatted = toFa(Number(total.toFixed(2)).toString().replace('.', '/'));
      if (scoreValEl) scoreValEl.textContent = `${formatted} از ۲۰`;
      if (scoreMsgEl) {
        if (Object.keys(scores).length === 0) {
          scoreMsgEl.textContent = 'پس از حل هر سوال، پاسخ تشریحی را ببینید و نمره خود را در پایین هر کارت انتخاب کنید.';
        } else if (total >= 18) {
          scoreMsgEl.textContent = '🌟 عالی و درخشان! کاملاً آماده امتحان نوبت اول هستی.';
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
  }
})();
