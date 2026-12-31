# بانک نمونه سوالات امتحانی ریاضی هفتم (نسخه ۲)

## تغییرات نسخه ۲
- حذف علامت سیگما (∑) و جایگزینی با آیکون مینیمال نور.
- باریک‌تر و مینیمال‌تر شدن نوار بالا و نوار ناوبری پایین گوشی.
- مخفی‌شدن خودکار نوار بالا هنگام اسکرول به پایین و نمایش مجدد هنگام اسکرول به بالا (مشابه مرورگر کروم).
- درج محترمانه و جداگانه نام دبیر («محمدحسن پورصالحی» در شناسنامه و فوتر) و لقب («فرمانده نور» در ایستگاه ثبت حضور، نقشه راه مطالعه و کارنامه آزمون).
- سامانه ثبت حضور و گزارش بازدید دانش‌آموزان متصل به Google Sheets (رایگان و نامحدود).

## کد Google Apps Script برای ثبت خودکار بازدید دانش‌آموزان در گوگل شیت
```javascript
function doPost(e) { return handleRequest(e); }
function doGet(e)  { return handleRequest(e); }

function handleRequest(e) {
  var lock = LockService.getScriptLock();
  lock.tryLock(10000);
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        "تاریخ و ساعت",
        "نام و نام خانوادگی",
        "کلاس",
        "صفحه بازدیدشده",
        "نوع فعالیت",
        "پیشرفت مطالعه",
        "نمره آزمون"
      ]);
    }
    var p = (e && e.parameter) ? e.parameter : {};
    var tehranTime = Utilities.formatDate(new Date(), "Asia/Tehran", "yyyy/MM/dd HH:mm:ss");
    sheet.appendRow([
      p.clientTime || tehranTime,
      p.name || "نامشخص",
      p.className || "-",
      p.page || "-",
      p.action || "بازدید",
      p.progress || "-",
      p.score || "-"
    ]);
    return ContentService.createTextOutput("OK").setMimeType(ContentService.MimeType.TEXT);
  } finally {
    lock.releaseLock();
  }
}
```
پس از دریافت لینک Web App از گوگل، آن را داخل فایل `config.js` روبه‌روی `trackerUrl` قرار دهید.

