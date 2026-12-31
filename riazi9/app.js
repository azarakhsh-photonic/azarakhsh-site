/**
 * منطق تعاملی سایت ریاضی پایه نهم (نوبت اول)
 * شامل: هدر مخفی‌شونده خودکار، فونت A-/A+، حالت شب/روز، تمام‌صفحه،
 * وضعیت سوالات و مرور شب امتحان، آزمون جامع با تایمر و قفل پاسخ، و ارسال بی‌صدا به گوگل شیت.
 */
(function () {
  "use strict";

  const CFG = window.SITE_CONFIG || {};
  const PREFIX = CFG.storagePrefix || "riazi9_";
  const KEYS = {
    theme: PREFIX + "theme",
    fontSize: PREFIX + "fontSize",
    progress: PREFIX + "progress",
    student: PREFIX + "student",
    examScores: PREFIX + "examScores",
    lastExam: PREFIX + "lastExam"
  };

  function toFa(num) {
    const d = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
    return String(num).replace(/\d/g, (x) => d[Number(x)]);
  }

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {}
  }

  function showToast(msg) {
    let el = document.getElementById("appToast");
    if (!el) {
      el = document.createElement("div");
      el.id = "appToast";
      el.className = "toast";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove("show"), 2600);
  }

  /* ---------------- 1. ارسال بی‌صدا به گوگل شیت ---------------- */
  function sendToGoogleSheet(payload) {
    const url = CFG.googleSheetUrl;
    if (!url || !url.startsWith("http")) return;
    const student = loadJSON(KEYS.student, null);
    if (!student || !student.name) return;

    const progressMap = loadJSON(KEYS.progress, {});
    const masteredCount = Object.values(progressMap).filter((v) => v === "mastered").length;
    const totalQ = 48;
    const percent = Math.round((masteredCount / totalQ) * 100);

    const bodyObj = Object.assign(
      {
        name: student.name,
        studentName: student.name,
        className: student.className,
        class: student.className,
        course: CFG.courseTitle || "ریاضی پایه نهم",
        courseId: CFG.courseId || "riazi9",
        page: document.body.dataset.pageTitle || document.title,
        pageId: document.body.dataset.page || "index",
        action: "بازدید صفحه",
        progress: percent + "%",
        score: "",
        details: "",
        timestamp: new Date().toLocaleString("fa-IR")
      },
      payload || {}
    );

    try {
      const jsonStr = JSON.stringify(bodyObj);
      fetch(url, {
        method: "POST",
        mode: "no-cors",
        keepalive: true,
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: jsonStr
      }).catch(() => {});
    } catch (_) {
      // ارسال بی‌صدا: هیچ خطایی به دانش‌آموز نشان داده نمی‌شود
    }
  }

  /* ---------------- 2. کنترل‌های هدر (تم، سایز فونت، تمام‌صفحه، اسکرول کرومی) ---------------- */
  function initThemeAndFont() {
    const savedTheme = localStorage.getItem(KEYS.theme) || "light";
    document.documentElement.setAttribute("data-theme", savedTheme);
    updateThemeBtn(savedTheme);

    let fs = parseFloat(localStorage.getItem(KEYS.fontSize) || "15.5");
    if (isNaN(fs) || fs < 13 || fs > 21) fs = 15.5;
    document.documentElement.style.setProperty("--font-size-base", fs + "px");

    const btnInc = document.getElementById("btnFontInc");
    const btnDec = document.getElementById("btnFontDec");
    const btnTheme = document.getElementById("btnTheme");
    const btnFull = document.getElementById("btnFullscreen");

    if (btnInc) {
      btnInc.addEventListener("click", () => {
        fs = Math.min(20, +(fs + 1).toFixed(1));
        document.documentElement.style.setProperty("--font-size-base", fs + "px");
        localStorage.setItem(KEYS.fontSize, String(fs));
      });
    }
    if (btnDec) {
      btnDec.addEventListener("click", () => {
        fs = Math.max(13, +(fs - 1).toFixed(1));
        document.documentElement.style.setProperty("--font-size-base", fs + "px");
        localStorage.setItem(KEYS.fontSize, String(fs));
      });
    }
    if (btnTheme) {
      btnTheme.addEventListener("click", () => {
        const cur = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", cur);
        localStorage.setItem(KEYS.theme, cur);
        updateThemeBtn(cur);
      });
    }
    if (btnFull) {
      btnFull.addEventListener("click", () => {
        if (!document.fullscreenElement) {
          (document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen || (() => {})).call(document.documentElement);
        } else {
          (document.exitFullscreen || document.webkitExitFullscreen || (() => {})).call(document);
        }
      });
    }
  }

  function updateThemeBtn(theme) {
    const btn = document.getElementById("btnTheme");
    if (!btn) return;
    btn.textContent = theme === "dark" ? "☀️" : "🌙";
    btn.title = theme === "dark" ? "حالت روز" : "حالت شب";
  }

  function initAutoHideHeader() {
    const bar = document.getElementById("topBar");
    if (!bar) return;
    let lastY = window.scrollY;
    let ticking = false;

    window.addEventListener(
      "scroll",
      () => {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(() => {
          const y = window.scrollY;
          const delta = y - lastY;
          if (y <= 48) {
            bar.classList.remove("is-hidden");
          } else if (delta > 8) {
            bar.classList.add("is-hidden");
          } else if (delta < -6) {
            bar.classList.remove("is-hidden");
          }
          lastY = y;
          ticking = false;
        });
      },
      { passive: true }
    );
  }

  /* ---------------- 3. پنجره ثبت حضور (فرمانده‌ی نور) ---------------- */
  function initAttendanceModal() {
    const modal = document.getElementById("attendanceModal");
    if (!modal) return;

    const nameInput = document.getElementById("studentNameInput");
    const classBtns = modal.querySelectorAll(".class-btn");
    const errEl = document.getElementById("attendanceError");
    const submitBtn = document.getElementById("attendanceSubmit");
    const editBtn = document.getElementById("editProfileBtn");
    let selectedClass = "";

    function setSelectedClass(cls) {
      selectedClass = cls;
      classBtns.forEach((b) => b.classList.toggle("selected", b.dataset.cls === cls));
    }

    classBtns.forEach((btn) => {
      btn.addEventListener("click", () => setSelectedClass(btn.dataset.cls));
    });

    function refreshStudentDisplay() {
      const st = loadJSON(KEYS.student, null);
      const pill = document.getElementById("studentPillText");
      if (pill && st && st.name) {
        pill.textContent = st.name + " (" + st.className + ")";
      }
    }

    function openModal() {
      const st = loadJSON(KEYS.student, null);
      if (st) {
        nameInput.value = st.name || "";
        setSelectedClass(st.className || "");
      }
      errEl.textContent = "";
      modal.classList.add("open");
      setTimeout(() => nameInput.focus(), 100);
    }

    if (editBtn) {
      editBtn.addEventListener("click", openModal);
    }

    submitBtn.addEventListener("click", () => {
      const nm = (nameInput.value || "").trim();
      if (nm.length < 3) {
        errEl.textContent = "لطفاً نام و نام خانوادگی خود را کامل وارد کنید.";
        return;
      }
      if (!selectedClass) {
        errEl.textContent = "لطفاً کلاس خود را انتخاب کنید.";
        return;
      }
      const profile = { name: nm, className: selectedClass, savedAt: new Date().toISOString() };
      saveJSON(KEYS.student, profile);
      modal.classList.remove("open");
      refreshStudentDisplay();
      showToast("حضور شما ثبت شد. موفق باشید!");
      sendToGoogleSheet({ action: "ثبت حضور", details: "ورود دانش‌آموز" });
    });

    nameInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") submitBtn.click();
    });

    const existing = loadJSON(KEYS.student, null);
    if (!existing || !existing.name) {
      openModal();
    } else {
      refreshStudentDisplay();
      // ثبت بی‌صدای بازدید صفحه (حداکثر یک بار در هر نشست برای هر صفحه)
      const visitKey = PREFIX + "visited_" + (document.body.dataset.page || "index");
      if (!sessionStorage.getItem(visitKey)) {
        sessionStorage.setItem(visitKey, "1");
        sendToGoogleSheet({ action: "بازدید صفحه" });
      }
    }
  }

  /* ---------------- 4. سیستم یادگیری سوالات فصل‌ها ---------------- */
  function initChapterQuestions() {
    const cards = document.querySelectorAll(".q-card[data-qid]");
    if (!cards.length) return;

    const progress = loadJSON(KEYS.progress, {});
    let activeFilter = "all";

    function syncCardUI(card) {
      const qid = card.dataset.qid;
      const st = progress[qid] || "";
      card.classList.toggle("status-mastered", st === "mastered");
      card.classList.toggle("status-review", st === "review");
      const btnM = card.querySelector(".btn-mastered");
      const btnR = card.querySelector(".btn-review");
      if (btnM) btnM.classList.toggle("active", st === "mastered");
      if (btnR) btnR.classList.toggle("active", st === "review");
    }

    function updateCountersAndFilter() {
      let total = cards.length;
      let mastered = 0;
      let review = 0;
      let pending = 0;
      let visible = 0;

      cards.forEach((card) => {
        const st = progress[card.dataset.qid] || "";
        if (st === "mastered") mastered++;
        else if (st === "review") review++;
        else pending++;

        const show =
          activeFilter === "all" ||
          (activeFilter === "review" && st === "review") ||
          (activeFilter === "mastered" && st === "mastered") ||
          (activeFilter === "pending" && !st);

        card.style.display = show ? "" : "none";
        if (show) visible++;
      });

      const setTxt = (id, v) => {
        const el = document.getElementById(id);
        if (el) el.textContent = toFa(v);
      };
      setTxt("cntAll", total);
      setTxt("cntReview", review);
      setTxt("cntPending", pending);
      setTxt("cntMastered", mastered);

      const pct = Math.round((mastered / total) * 100);
      const fill = document.getElementById("chapterProgressFill");
      const lbl = document.getElementById("chapterProgressLabel");
      if (fill) fill.style.width = pct + "%";
      if (lbl) lbl.textContent = toFa(mastered) + " از " + toFa(total) + " سوال تسلط یافتید (" + toFa(pct) + "٪)";

      const emptyEl = document.getElementById("emptyFilterMsg");
      if (emptyEl) emptyEl.style.display = visible === 0 ? "block" : "none";
    }

    cards.forEach((card) => {
      syncCardUI(card);

      const btnHint = card.querySelector(".btn-hint");
      const hintBox = card.querySelector(".hint-box");
      if (btnHint && hintBox) {
        btnHint.addEventListener("click", () => {
          const isOpen = hintBox.classList.toggle("open");
          btnHint.classList.toggle("open", isOpen);
        });
      }

      const btnSol = card.querySelector(".btn-sol");
      const solBox = card.querySelector(".sol-box");
      if (btnSol && solBox) {
        btnSol.addEventListener("click", () => {
          const isOpen = solBox.classList.toggle("open");
          btnSol.classList.toggle("open", isOpen);
          btnSol.textContent = isOpen ? "🙈 بستن پاسخ تشریحی" : "✅ مشاهده پاسخ تشریحی";
        });
      }

      const btnM = card.querySelector(".btn-mastered");
      const btnR = card.querySelector(".btn-review");
      if (btnM) {
        btnM.addEventListener("click", () => {
          const qid = card.dataset.qid;
          progress[qid] = progress[qid] === "mastered" ? "" : "mastered";
          if (!progress[qid]) delete progress[qid];
          saveJSON(KEYS.progress, progress);
          syncCardUI(card);
          updateCountersAndFilter();
        });
      }
      if (btnR) {
        btnR.addEventListener("click", () => {
          const qid = card.dataset.qid;
          progress[qid] = progress[qid] === "review" ? "" : "review";
          if (!progress[qid]) delete progress[qid];
          saveJSON(KEYS.progress, progress);
          syncCardUI(card);
          updateCountersAndFilter();
        });
      }
    });

    document.querySelectorAll(".filter-chip[data-filter]").forEach((chip) => {
      chip.addEventListener("click", () => {
        activeFilter = chip.dataset.filter;
        document.querySelectorAll(".filter-chip[data-filter]").forEach((c) => c.classList.toggle("active", c === chip));
        updateCountersAndFilter();
      });
    });

    updateCountersAndFilter();
  }

  /* ---------------- 5. داشبورد صفحه اصلی ---------------- */
  function initHomeDashboard() {
    if (document.body.dataset.page !== "index") return;
    const progress = loadJSON(KEYS.progress, {});
    const chapters = CFG.chapters || [];
    let totalQ = 0;
    let totalMastered = 0;
    let totalReview = 0;

    chapters.forEach((ch) => {
      totalQ += ch.count;
      let m = 0;
      let r = 0;
      for (let i = 1; i <= ch.count; i++) {
        const st = progress[ch.id + "_q" + i];
        if (st === "mastered") m++;
        else if (st === "review") r++;
      }
      totalMastered += m;
      totalReview += r;

      const pct = Math.round((m / ch.count) * 100);
      const fill = document.getElementById("prog_" + ch.id);
      const txt = document.getElementById("txt_" + ch.id);
      const rev = document.getElementById("rev_" + ch.id);
      if (fill) fill.style.width = pct + "%";
      if (txt) txt.textContent = toFa(m) + " از " + toFa(ch.count) + " تسلط";
      if (rev) rev.textContent = r > 0 ? toFa(r) + " مرور" : "آماده تمرین";
    });

    const overallPct = totalQ ? Math.round((totalMastered / totalQ) * 100) : 0;
    const setTxt = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.textContent = v;
    };
    setTxt("dashMastered", toFa(totalMastered) + " / " + toFa(totalQ));
    setTxt("dashReview", toFa(totalReview));
    setTxt("dashPercent", toFa(overallPct) + "٪");

    const overallFill = document.getElementById("dashProgressFill");
    if (overallFill) overallFill.style.width = overallPct + "%";

    const lastExam = loadJSON(KEYS.lastExam, null);
    const examBadge = document.getElementById("lastExamBadge");
    if (examBadge && lastExam && typeof lastExam.score === "number") {
      examBadge.textContent = "آخرین نمره ثبت‌شده: " + toFa(lastExam.score.toFixed(2).replace(/\.00$/, "")) + " از ۲۰";
    }
  }

  /* ---------------- 6. صفحه آزمون جامع ۲۰ نمره‌ای ---------------- */
  function initFinalExam() {
    if (document.body.dataset.page !== "final-exam") return;

    const examCards = document.querySelectorAll(".q-card[data-exam-q]");
    const savedScores = loadJSON(KEYS.examScores, {});
    let examLocked = true;
    let totalSec = (CFG.examDurationMinutes || 75) * 60;
    let remainingSec = totalSec;
    let timerId = null;
    let timerRunning = false;

    const timerText = document.getElementById("timerDisplay");
    const timerBox = document.getElementById("timerBox");
    const btnTimerToggle = document.getElementById("btnTimerToggle");
    const btnTimerReset = document.getElementById("btnTimerReset");
    const btnLockToggle = document.getElementById("btnLockToggle");
    const lockNotice = document.getElementById("lockNotice");

    function renderTimer() {
      const m = Math.floor(remainingSec / 60);
      const s = remainingSec % 60;
      if (timerText) {
        timerText.textContent = toFa(String(m).padStart(2, "0")) + ":" + toFa(String(s).padStart(2, "0"));
      }
      if (timerBox) {
        timerBox.classList.toggle("urgent", remainingSec <= 300);
      }
    }

    function startTimer() {
      if (timerRunning) return;
      timerRunning = true;
      if (btnTimerToggle) btnTimerToggle.textContent = "⏸ توقف";
      timerId = setInterval(() => {
        if (remainingSec > 0) {
          remainingSec--;
          renderTimer();
        } else {
          stopTimer();
          setLockState(false);
          showToast("زمان آزمون به پایان رسید! اکنون می‌توانید پاسخ‌ها را بررسی کنید.");
        }
      }, 1000);
    }

    function stopTimer() {
      timerRunning = false;
      clearInterval(timerId);
      if (btnTimerToggle) btnTimerToggle.textContent = "▶ شروع زمان";
    }

    if (btnTimerToggle) {
      btnTimerToggle.addEventListener("click", () => (timerRunning ? stopTimer() : startTimer()));
    }
    if (btnTimerReset) {
      btnTimerReset.addEventListener("click", () => {
        stopTimer();
        remainingSec = totalSec;
        renderTimer();
      });
    }

    function setLockState(locked) {
      examLocked = locked;
      if (btnLockToggle) {
        btnLockToggle.classList.toggle("locked", locked);
        btnLockToggle.textContent = locked ? "🔒 حالت آزمون (پاسخ قفل)" : "🔓 حالت تصحیح (پاسخ باز)";
      }
      if (lockNotice) {
        lockNotice.textContent = locked
          ? "حالت آزمون فعال است: ابتدا روی کاغذ حل کنید، سپس قفل پاسخ را باز کرده و برگه خود را نمره دهید."
          : "حالت تصحیح فعال است: پاسخ‌های تشریحی باز شدند. نمره هر سوال را انتخاب کنید تا کارنامه محاسبه شود.";
      }
      examCards.forEach((card) => {
        const bh = card.querySelector(".btn-hint");
        const bs = card.querySelector(".btn-sol");
        const hb = card.querySelector(".hint-box");
        const sb = card.querySelector(".sol-box");
        if (bh) bh.disabled = locked;
        if (bs) bs.disabled = locked;
        if (locked) {
          if (hb) hb.classList.remove("open");
          if (sb) sb.classList.remove("open");
          if (bh) bh.classList.remove("open");
          if (bs) {
            bs.classList.remove("open");
            bs.textContent = "✅ مشاهده پاسخ تشریحی";
          }
        }
      });
    }

    if (btnLockToggle) {
      btnLockToggle.addEventListener("click", () => {
        setLockState(!examLocked);
        if (!examLocked && timerRunning) stopTimer();
      });
    }

    // دکمه‌های راهنمایی و پاسخ تشریحی آزمون
    examCards.forEach((card) => {
      const bh = card.querySelector(".btn-hint");
      const hb = card.querySelector(".hint-box");
      if (bh && hb) {
        bh.addEventListener("click", () => {
          if (examLocked) return;
          const open = hb.classList.toggle("open");
          bh.classList.toggle("open", open);
        });
      }
      const bs = card.querySelector(".btn-sol");
      const sb = card.querySelector(".sol-box");
      if (bs && sb) {
        bs.addEventListener("click", () => {
          if (examLocked) return;
          const open = sb.classList.toggle("open");
          bs.classList.toggle("open", open);
          bs.textContent = open ? "🙈 بستن پاسخ تشریحی" : "✅ مشاهده پاسخ تشریحی";
        });
      }

      // انتخاب نمره هر سوال
      const qid = card.dataset.examQ;
      const pills = card.querySelectorAll(".score-pill");
      const savedVal = savedScores[qid];
      pills.forEach((pill) => {
        if (savedVal !== undefined && parseFloat(pill.dataset.val) === savedVal) {
          pill.classList.add("selected");
        }
        pill.addEventListener("click", () => {
          pills.forEach((p) => p.classList.remove("selected"));
          pill.classList.add("selected");
          savedScores[qid] = parseFloat(pill.dataset.val);
          saveJSON(KEYS.examScores, savedScores);
          recalcTotal();
        });
      });
    });

    function recalcTotal() {
      let sum = 0;
      let graded = 0;
      examCards.forEach((card) => {
        const qid = card.dataset.examQ;
        if (typeof savedScores[qid] === "number") {
          sum += savedScores[qid];
          graded++;
        }
      });
      sum = Math.round(sum * 100) / 100;

      const scoreEl = document.getElementById("finalScoreValue");
      const gradedEl = document.getElementById("gradedCountText");
      const praiseEl = document.getElementById("praiseMessage");

      const formatted = sum % 1 === 0 ? String(sum) : sum.toFixed(2).replace(/0$/, "");
      if (scoreEl) scoreEl.textContent = toFa(formatted) + " از ۲۰";
      if (gradedEl) gradedEl.textContent = toFa(graded) + " از " + toFa(examCards.length) + " سوال نمره‌گذاری شده";

      if (praiseEl) {
        if (graded === 0) {
          praiseEl.className = "praise-box try";
          praiseEl.textContent = "پس از پایان آزمون، قفل پاسخ را باز کنید و نمره هر سوال را وارد نمایید تا وضعیت کارنامه نمایش داده شود.";
        } else if (sum >= (CFG.excellenceThreshold || 18)) {
          praiseEl.className = "praise-box elite";
          praiseEl.textContent = "✨ درخشش خیره‌کننده! نمره عالی بالای ۱۸ را کسب کردی؛ تحسین ویژه از طرف فرمانده‌ی نور به پاس دقت و تلاش درخشان تو در ریاضی نهم!";
        } else if (sum >= 15) {
          praiseEl.className = "praise-box good";
          praiseEl.textContent = "👏 عملکرد بسیار خوب! تسلط خوبی داری؛ با مرور چند سوالی که نمره کامل نگرفتی، به‌راحتی به نمره ۲۰ می‌رسی.";
        } else {
          praiseEl.className = "praise-box try";
          praiseEl.textContent = "💪 شروع خوبی است! سوالاتی را که اشکال داشتی دوباره در فصل‌های مربوطه تمرین کن و یک بار دیگر آزمون را تکرار کن.";
        }
      }
      return { sum, graded, formatted };
    }

    const btnSendReport = document.getElementById("btnSendReport");
    if (btnSendReport) {
      btnSendReport.addEventListener("click", () => {
        const res = recalcTotal();
        if (res.graded === 0) {
          showToast("ابتدا نمره حداقل یک سوال را انتخاب کنید.");
          return;
        }
        const st = loadJSON(KEYS.student, { name: "دانش‌آموز", className: "—" });
        const elapsedMin = Math.max(1, Math.round((totalSec - remainingSec) / 60));
        saveJSON(KEYS.lastExam, { score: res.sum, graded: res.graded, date: new Date().toISOString() });

        sendToGoogleSheet({
          action: "ارسال کارنامه آزمون جامع",
          score: res.formatted + "/20",
          details: "تعداد سوالات نمره‌دهی‌شده: " + res.graded + " از " + examCards.length + " | زمان: " + elapsedMin + " دقیقه"
        });

        const reportText =
          "📊 کارنامه آزمون جامع نوبت اول ریاضی نهم\n" +
          "👤 نام: " + st.name + " | کلاس: " + st.className + "\n" +
          "🎯 نمره کل: " + toFa(res.formatted) + " از ۲۰\n" +
          "⏱ زمان ثبت‌شده: " + toFa(elapsedMin) + " دقیقه\n" +
          "🌐 Azarakhshphotonic.ir/riazi9";

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(reportText).catch(() => {});
        }
        showToast("کارنامه ثبت شد و متن آن در حافظه کپی گردید ✅");
      });
    }

    renderTimer();
    setLockState(true);
    recalcTotal();
  }

  document.addEventListener("DOMContentLoaded", () => {
    initThemeAndFont();
    initAutoHideHeader();
    initAttendanceModal();
    initChapterQuestions();
    initHomeDashboard();
    initFinalExam();
  });
})();
