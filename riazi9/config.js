/**
 * تنظیمات اصلی وب‌سایت نمونه سوالات ریاضی پایه نهم (نوبت اول)
 * پوشه مستقل: riazi9 | دامنه: Azarakhshphotonic.ir
 */
window.SITE_CONFIG = {
  courseId: "riazi9",
  courseTitle: "ریاضی پایه نهم",
  courseSubtitle: "نمونه سوالات امتحانی نوبت اول (فصل ۱ تا ۴)",
  domain: "Azarakhshphotonic.ir",
  storagePrefix: "riazi9_",
  classes: ["۹۰۱", "۹۰۲", "سایر"],
  examDurationMinutes: 75,
  excellenceThreshold: 18,
  // لینک Web App گوگل شیت (آماده و متصل — بدون نیاز به ویرایش)
  googleSheetUrl: "https://script.google.com/macros/s/AKfycbxtPioEDAmBTBSw4R1ddHufI4ucmgRDpvE9h0Sz3YkiawPmceh4OBVkY7YctxASNf-qCw/exec",
  chapters: [
    { id: "ch1", num: 1, title: "مجموعه‌ها", file: "chapter1.html", count: 12, lessons: "معرفی، زیرمجموعه، اعمال، احتمال" },
    { id: "ch2", num: 2, title: "عددهای حقیقی", file: "chapter2.html", count: 12, lessons: "گویا، گنگ و محور، قدر مطلق" },
    { id: "ch3", num: 3, title: "استدلال و اثبات در هندسه", file: "chapter3.html", count: 12, lessons: "استدلال، هم‌نهشتی، اثبات، تشابه" },
    { id: "ch4", num: 4, title: "توان و ریشه", file: "chapter4.html", count: 12, lessons: "توان صحیح، نماد علمی، رادیکال" }
  ]
};
