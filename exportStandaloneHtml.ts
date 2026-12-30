/**
 * Generates and downloads a standalone single-file BS.NET.html containing
 * full HTML + CSS + JavaScript so the user can share it directly with any
 * other MikroTik network owner. Contains zero hardcoded router credentials.
 */
export function downloadStandaloneHtml(): void {
  const htmlContent = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<title>BS.NET — إدارة وتوليد كروت MikroTik User Manager v7</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet" />
<script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js" defer></script>
<style>
  :root{--brand:#0B6E7D;--brand-hover:#095965;--brand-soft:#E6F4F6;--bg:#F4F6F9;--surface:#FFFFFF;--ink:#0F172A;--muted:#475569;--line:#E2E8F0;--danger:#B91C1C}
  *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
  body{margin:0;font-family:"Cairo","Segoe UI",Tahoma,Arial,sans-serif;background:var(--bg);color:var(--ink);direction:rtl}
  .mono{font-family:"JetBrains Mono",ui-monospace,monospace;font-variant-numeric:tabular-nums}
  .hidden{display:none!important}
  .container{max-width:1200px;margin:0 auto;padding:16px}
  .card{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:18px}
  .grid{display:grid;gap:14px}
  @media(min-width:900px){.grid-2{grid-template-columns:1fr 1fr}.grid-main{grid-template-columns:7fr 5fr;align-items:start}.grid-3{grid-template-columns:repeat(3,1fr)}}
  label{display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:5px}
  input[type=text],input[type=password],input[type=number],input[type=tel],select{width:100%;height:44px;padding:0 12px;border:1px solid #CBD5E1;border-radius:12px;background:#fff;font-size:14px;font-family:inherit;color:var(--ink)}
  input:focus,select:focus{outline:none;border-color:var(--brand);box-shadow:0 0 0 3px rgba(11,110,125,.18)}
  .btn{min-height:44px;padding:0 14px;border-radius:12px;border:1px solid transparent;font-family:inherit;font-size:13px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;transition:.15s}
  .btn-primary{background:var(--brand);color:#fff}.btn-primary:hover{background:var(--brand-hover)}
  .btn-outline{background:#fff;border-color:#CBD5E1;color:var(--ink)}.btn-outline:hover{background:#F8FAFC}
  .btn-soft{background:var(--brand-soft);border-color:var(--brand);color:var(--brand)}
  .btn-danger{background:#FEF2F2;color:var(--danger);border-color:#FECACA}
  .btn-sm{min-height:36px;padding:0 11px;font-size:12px;border-radius:10px}
  .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
  .between{justify-content:space-between}
  header.appbar{position:sticky;top:0;z-index:20;background:rgba(255,255,255,.95);backdrop-filter:blur(8px);border-bottom:1px solid var(--line);height:56px}
  .appbar-in{max-width:1200px;height:100%;margin:0 auto;padding:0 16px;display:flex;align-items:center;justify-content:space-between;gap:12px}
  .tabs{display:flex;gap:4px}
  .tab{min-height:38px;padding:0 14px;border:none;background:transparent;border-radius:10px;font-family:inherit;font-weight:700;font-size:13px;color:var(--muted);cursor:pointer}
  .tab.active{background:var(--brand-soft);color:var(--brand)}
  @media(max-width:767px){.tabs-desktop{display:none}body.logged-in{padding-bottom:72px}}
  .bottom-nav{position:fixed;bottom:0;left:0;right:0;height:64px;background:rgba(255,255,255,.96);border-top:1px solid var(--line);display:grid;grid-template-columns:repeat(5,1fr);z-index:30}
  @media(min-width:768px){.bottom-nav{display:none}}
  .bnav-btn{border:none;background:transparent;font-family:inherit;font-size:12px;font-weight:700;color:var(--muted);cursor:pointer}
  .bnav-btn.active{color:var(--brand)}
  .tpl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:10px}
  .tpl-btn{border:1px solid var(--line);border-radius:12px;padding:8px;background:#fff;cursor:pointer;text-align:right;font-family:inherit}
  .tpl-btn.active{border-color:var(--brand);box-shadow:0 0 0 2px rgba(11,110,125,.2)}
  .v-card{position:relative;overflow:hidden;border-radius:1.2mm;width:100%;height:100%;box-sizing:border-box;break-inside:avoid;page-break-inside:avoid}
  .v-card-custom{border:none!important;border-radius:0!important;box-shadow:none!important;background:transparent!important}
  .v-el{position:absolute;transform:translate(-50%,-50%);white-space:pre-line;text-align:center;line-height:1.2;user-select:none}
  .v-el-active{outline:1.5px dashed #0B6E7D;background:rgba(11,110,125,.08);border-radius:4px;padding:1px 4px;z-index:20!important}
  .preview-overlay{position:fixed;inset:0;z-index:100;background:#1E293B;display:flex;flex-direction:column}
  .preview-bar{background:#0F172A;color:#fff;padding:10px 14px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}
  .preview-scroll{flex:1;overflow:auto;padding:16px;display:flex;flex-direction:column;align-items:center;gap:16px}
  .a4-sheet{width:210mm;height:297mm;padding:2.5mm 2.5mm 2mm 2.5mm;background:#fff;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;box-shadow:0 12px 32px rgba(0,0,0,.35);page-break-after:always;break-after:page}
  .a4-sheet-custom{padding:1.5mm}
  .a4-sheet:last-child{page-break-after:auto;break-after:auto}
  .a4-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));grid-template-rows:repeat(12,minmax(0,1fr));gap:0.6mm;flex:1;min-height:0}
  .a4-grid-custom{gap:0.2mm}
  .a4-footer{height:4mm;margin-top:0.8mm;display:flex;align-items:center;justify-content:space-between;font-size:6.5pt;color:#64748b;padding:0 1mm}
  .progress-wrap{position:fixed;inset:0;z-index:120;background:rgba(15,23,42,.82);display:flex;align-items:center;justify-content:center;padding:16px}
  .progress-box{background:#fff;border-radius:16px;padding:24px;width:100%;max-width:360px;text-align:center}
  .bar-bg{height:12px;background:#E2E8F0;border-radius:99px;overflow:hidden;margin:14px 0 8px}
  .bar-fill{height:100%;background:var(--brand);width:0;transition:width .15s}
  .err{background:#FEF2F2;border:1px solid #FCA5A5;color:#991B1B;border-radius:12px;padding:10px 12px;font-size:13px}
  .len-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
  .el-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
  .box-soft{background:#F8FAFC;border:1px solid var(--line);border-radius:12px;padding:12px}
  input[type=range]{width:100%;accent-color:var(--brand);height:28px}
  @media print{
    @page{size:A4 portrait;margin:0}
    body{background:#fff!important}
    .no-print{display:none!important}
    .preview-overlay,.preview-scroll{position:static!important;overflow:visible!important;background:#fff!important;padding:0!important;display:block!important}
    .scale-wrap{transform:none!important;width:210mm!important;height:auto!important;margin:0!important}
    .a4-sheet{box-shadow:none!important;margin:0!important}
  }
</style>
</head>
<body>
<div id="login-view" class="container" style="min-height:100vh;display:flex;align-items:center;justify-content:center">
  <div class="card" style="width:100%;max-width:520px;padding:24px">
    <div class="row between" style="margin-bottom:14px">
      <strong style="font-size:24px;color:var(--brand)" dir="ltr">BS.NET</strong>
      <span style="font-size:12px;color:var(--muted)">MikroTik User Manager v6 / v7</span>
    </div>
    <p style="font-size:13px;color:var(--muted);margin:0 0 14px">اختر نظام الراوتر وأدخل بياناتك أو ابدأ في وضع التجربة / التصميم دون اتصال.</p>
    <form id="login-form" class="grid">
      <div>
        <label>نظام الراوتر (MikroTik RouterOS)</label>
        <input id="r-ver" type="hidden" value="v7" />
        <div class="grid grid-2">
          <button type="button" class="btn btn-soft ver-btn" data-ver="v7">نظام 7 (RouterOS v7)</button>
          <button type="button" class="btn btn-outline ver-btn" data-ver="v6">نظام 6 (RouterOS v6)</button>
        </div>
      </div>
      <div class="grid grid-2">
        <div>
          <label>عنوان الراوتر (IP أو Domain)</label>
          <input id="r-host" type="text" dir="ltr" placeholder="مثال: router.example.net" />
        </div>
        <div>
          <label>البورت (Port)</label>
          <input id="r-port" type="text" dir="ltr" inputmode="numeric" placeholder="80 / 443" />
        </div>
      </div>
      <div class="grid grid-2">
        <div>
          <label>اسم المستخدم</label>
          <input id="r-user" type="text" dir="ltr" placeholder="Username" />
        </div>
        <div>
          <label>كلمة المرور</label>
          <div style="position:relative">
            <input id="r-pass" type="password" dir="ltr" placeholder="Password" style="padding-left:54px" />
            <button type="button" id="toggle-pass" class="btn btn-sm" style="position:absolute;left:4px;top:4px;min-height:36px;background:transparent;color:var(--muted)">إظهار</button>
          </div>
        </div>
      </div>
      <label style="display:flex;align-items:center;gap:8px;font-weight:600;cursor:pointer">
        <input id="r-rem" type="checkbox" style="width:18px;height:18px;accent-color:var(--brand)" />
        <span>تذكر بيانات الاتصال على هذا الجهاز فقط</span>
      </label>
      <div id="login-err" class="err hidden"></div>
      <button type="submit" class="btn btn-primary">اتصال بالراوتر</button>
      <button type="button" id="demo-btn" class="btn btn-outline">وضع التجربة / التصميم بدون راوتر</button>
    </form>
  </div>
</div>

<div id="app-view" class="hidden">
  <header class="appbar no-print">
    <div class="appbar-in">
      <strong style="font-size:20px;color:var(--brand)" dir="ltr">BS.NET</strong>
      <nav class="tabs tabs-desktop">
        <button class="tab active" data-tab="generate">التوليد</button>
        <button class="tab" data-tab="packages">الباقات</button>
        <button class="tab" data-tab="design">التصميم</button>
        <button class="tab" data-tab="cards">الأكتف والبحث</button>
        <button class="tab" data-tab="history">السجل</button>
      </nav>
      <button id="logout-btn" class="btn btn-outline btn-sm">تغيير الراوتر / خروج</button>
    </div>
  </header>

  <main class="container no-print">
    <section id="tab-generate" class="grid grid-main">
      <div class="card grid">
        <h2 style="margin:0;font-size:20px">توليد الكروت</h2>
        <div>
          <label>اختر الباقة</label>
          <select id="g-pkg"></select>
        </div>

        <div>
          <label>صيغة الكرت</label>
          <input id="g-type" type="hidden" value="user_pass" />
          <div class="grid grid-2">
            <button type="button" class="btn btn-soft vtype-btn" data-vtype="user_pass">اسم مستخدم + كلمة مرور</button>
            <button type="button" class="btn btn-outline vtype-btn" data-vtype="user_only">اسم مستخدم فقط</button>
          </div>
        </div>

        <label id="same-pass-wrap" style="display:flex;align-items:center;gap:8px;font-weight:600;cursor:pointer">
          <input id="g-same" type="checkbox" style="width:18px;height:18px;accent-color:var(--brand)" />
          <span>جعل كلمة المرور مطابقة لاسم المستخدم</span>
        </label>

        <div>
          <label>عدد أرقام / خانات الكرت</label>
          <input id="g-len" type="hidden" value="8" />
          <div class="len-grid">
            <button type="button" class="btn btn-outline len-btn" data-len="7">7 أرقام</button>
            <button type="button" class="btn btn-primary len-btn" data-len="8">8 أرقام</button>
            <button type="button" class="btn btn-outline len-btn" data-len="9">9 أرقام</button>
          </div>
        </div>

        <div class="grid" style="gap:8px">
          <button type="button" id="custom-start-toggle" class="btn btn-outline between" style="width:100%">
            <span>أول رقم من عندي والباقي عشوائي</span>
            <span id="custom-start-badge" style="font-size:12px">إيقاف</span>
          </button>
          <div id="custom-start-box" class="box-soft hidden">
            <label>الرقم الأول (البداية):</label>
            <input id="g-start" type="text" dir="ltr" inputmode="numeric" placeholder="مثال: 5 أو 7 أو 9" maxlength="8" />
            <div id="g-start-hint" style="font-size:12px;color:var(--muted);margin-top:6px"></div>
          </div>
        </div>

        <div>
          <label>عدد الكروت (1 – 1000)</label>
          <input id="g-qty" type="text" inputmode="numeric" autocomplete="off" value="60" placeholder="مثال: 60 أو 120" dir="ltr" />
          <div class="row" style="margin-top:8px">
            <button type="button" class="btn btn-soft btn-sm qty-preset" data-q="60">60</button>
            <button type="button" class="btn btn-soft btn-sm qty-preset" data-q="120">120</button>
            <button type="button" class="btn btn-soft btn-sm qty-preset" data-q="300">300</button>
            <button type="button" class="btn btn-soft btn-sm qty-preset" data-q="600">600</button>
            <button type="button" class="btn btn-soft btn-sm qty-preset" data-q="1000">1000</button>
          </div>
        </div>

        <div class="grid grid-2">
          <div id="prefix-wrap"><label>بادئة إضافية (اختياري)</label><input id="g-prefix" type="text" dir="ltr" maxlength="6" placeholder="اختياري" /></div>
          <div><label>نوع الرموز</label><select id="g-charset"><option value="digits">أرقام فقط</option><option value="alnum">أرقام وحروف</option></select></div>
        </div>

        <div id="g-err" class="err hidden"></div>
        <button id="gen-preview-btn" class="btn btn-primary" style="min-height:48px">توليد ومعاينة الكروت</button>
      </div>

      <div class="card">
        <div class="row between" style="margin-bottom:10px">
          <strong>معاينة الكرت</strong>
          <button class="btn btn-soft btn-sm" onclick="switchTab('design')">تعديل التصميم والأماكن</button>
        </div>
        <div id="gen-sample" style="width:100%;max-width:300px;aspect-ratio:39/22;margin:0 auto"></div>
        <p id="gen-meta" style="font-size:12px;color:var(--muted);text-align:center;margin:12px 0 0"></p>
      </div>
    </section>

    <section id="tab-packages" class="hidden grid">
      <div class="row between">
        <h2 style="margin:0;font-size:20px">إدارة الباقات</h2>
        <div class="row">
          <button id="add-demo-pkgs" class="btn btn-outline btn-sm">إضافة باقات نموذجية</button>
          <button id="new-pkg-btn" class="btn btn-primary btn-sm">+ إضافة باقة</button>
        </div>
      </div>
      <form id="pkg-form" class="card grid hidden">
        <strong id="pkg-form-title">إضافة باقة جديدة</strong>
        <div class="grid grid-3">
          <div><label>اسم الباقة / البروفايل (عربي أو إنجليزي)</label><input id="p-profile" type="text" dir="auto" required placeholder="مثال: باقة 200 أو 1D-5GB" /></div>
          <div><label>السعر (رقم أو نص)</label><input id="p-price" type="text" dir="auto" required placeholder="مثال: 200 أو 200 ريال" /></div>
          <div><label>العملة</label><input id="p-cur" type="text" dir="auto" list="bs-cur-list" value="ر.س" placeholder="مثال: ريال أو ر.س أو $" /><datalist id="bs-cur-list"><option value="ر.س"></option><option value="ريال"></option><option value="ر.ي"></option><option value="ج.م"></option><option value="د.ع"></option><option value="د.أ"></option><option value="د.إ"></option><option value="USD"></option><option value="YER"></option><option value="SAR"></option></datalist></div>
          <div><label>الأيام (رقم أو نص)</label><input id="p-days" type="text" dir="auto" placeholder="مثال: 2 أو يومين أو 2 Days" /></div>
          <div><label>الساعات (رقم أو نص)</label><input id="p-hours" type="text" dir="auto" placeholder="مثال: 12 أو 12 ساعة أو 12H" /></div>
          <div><label>الرصيد / الجيجا (اتركه فارغاً لمفتوح)</label><input id="p-gb" type="text" dir="auto" placeholder="مثال: 1جيجا أو 500MB أو مفتوح" /></div>
        </div>
        <div class="row">
          <button type="submit" class="btn btn-primary btn-sm">حفظ الباقة</button>
          <button type="button" id="cancel-pkg-btn" class="btn btn-outline btn-sm">إلغاء</button>
        </div>
      </form>
      <div id="pkg-list" class="grid grid-3"></div>
    </section>

    <section id="tab-design" class="hidden grid grid-main">
      <div class="card grid">
        <div class="row between">
          <h2 style="margin:0;font-size:20px">التصاميم والتخصيص</h2>
          <button type="button" id="upload-btn" class="btn btn-primary btn-sm">إضافة تصميم من الجوال</button>
          <input id="upload-input" type="file" accept="image/*" class="hidden" />
        </div>
        <div class="box-soft" style="display:grid;gap:6px">
          <div class="row between"><label for="d-target-pkg" style="margin:0">تخصيص التصميم لباقة:</label><button type="button" id="d-reset-pkg" class="btn btn-danger btn-sm hidden">العودة للعام</button></div>
          <select id="d-target-pkg"></select>
        </div>
        <label style="display:flex;align-items:center;justify-content:space-between;background:#F8FAFC;border:1px solid var(--line);border-radius:12px;padding:10px 12px;cursor:pointer">
          <span style="font-size:12px;font-weight:700">تنسيق خفيف للطباعة (توفير الحبر)</span>
          <input id="d-eco" type="checkbox" style="width:18px;height:18px;accent-color:var(--brand)" />
        </label>
        <div id="tpl-library" class="tpl-grid"></div>
        <div class="grid grid-2">
          <div>
            <label>اسم الشبكة</label>
            <div style="display:flex;gap:6px"><input id="d-net" type="text" placeholder="أدخل اسم شبكتك" /><button type="button" class="btn btn-danger btn-sm del-field" data-tk="net" data-sk="sNet" data-in="d-net" data-ck="d-snet">حذف</button></div>
          </div>
          <div>
            <label>رقم الدعم الفني</label>
            <div style="display:flex;gap:6px"><input id="d-phone" type="tel" dir="ltr" placeholder="05xxxxxxxx" /><button type="button" class="btn btn-danger btn-sm del-field" data-tk="phone" data-sk="sPhone" data-in="d-phone" data-ck="d-sphone">حذف</button></div>
          </div>
          <div>
            <label>الجيجا (Enter = سطر جديد)</label>
            <div style="display:flex;gap:6px;align-items:flex-start"><textarea id="d-cdata" rows="2" dir="auto" placeholder="اكتب الجيجا أو اتركه للباقة" style="width:100%;padding:8px 10px;border:1px solid #CBD5E1;border-radius:12px;font-family:inherit;font-size:14px;resize:vertical"></textarea><button type="button" class="btn btn-danger btn-sm del-field" data-tk="cData" data-sk="sData" data-in="d-cdata" data-ck="d-sdata">حذف</button></div>
          </div>
          <div>
            <label>السعر (مثال: 5 ر.س)</label>
            <div style="display:flex;gap:6px"><input id="d-cprice" type="text" dir="auto" placeholder="اكتب السعر أو اتركه للباقة" /><button type="button" class="btn btn-danger btn-sm del-field" data-tk="cPrice" data-sk="sPrice" data-in="d-cprice" data-ck="d-sprice">حذف</button></div>
          </div>
          <div>
            <label>الأيام (Enter = سطر جديد)</label>
            <div style="display:flex;gap:6px;align-items:flex-start"><textarea id="d-cdays" rows="2" dir="auto" placeholder="اكتب الأيام أو اتركه للباقة" style="width:100%;padding:8px 10px;border:1px solid #CBD5E1;border-radius:12px;font-family:inherit;font-size:14px;resize:vertical"></textarea><button type="button" class="btn btn-danger btn-sm del-field" data-tk="cDays" data-sk="sDays" data-in="d-cdays" data-ck="d-sdays">حذف</button></div>
          </div>
          <div>
            <label>الساعات (Enter = سطر جديد)</label>
            <div style="display:flex;gap:6px;align-items:flex-start"><textarea id="d-chours" rows="2" dir="auto" placeholder="اكتب الساعات أو اتركه للباقة" style="width:100%;padding:8px 10px;border:1px solid #CBD5E1;border-radius:12px;font-family:inherit;font-size:14px;resize:vertical"></textarea><button type="button" class="btn btn-danger btn-sm del-field" data-tk="cHours" data-sk="sHours" data-in="d-chours" data-ck="d-shours">حذف</button></div>
          </div>
        </div>
        <div class="row" style="gap:6px">
          <button type="button" class="btn btn-outline btn-sm pal-btn" data-bg="#FFFFFF" data-acc="#0F172A" data-txt="#0F172A" data-code="#0F172A">أسود</button>
          <button type="button" class="btn btn-outline btn-sm pal-btn" data-bg="#FFFFFF" data-acc="#0B6E7D" data-txt="#0F172A" data-code="#0B6E7D">أزرق</button>
          <button type="button" class="btn btn-outline btn-sm pal-btn" data-bg="#FFFFFF" data-acc="#0F766E" data-txt="#134E4A" data-code="#0F766E">أخضر</button>
          <button type="button" class="btn btn-outline btn-sm pal-btn" data-bg="#FFFFFF" data-acc="#B45309" data-txt="#451A03" data-code="#92400E">ذهبي</button>
          <button type="button" class="btn btn-outline btn-sm pal-btn" data-bg="#FFFFFF" data-acc="#6D28D9" data-txt="#2E1065" data-code="#5B21B6">بنفسجي</button>
          <button type="button" class="btn btn-outline btn-sm pal-btn" data-bg="#FFFFFF" data-acc="#B91C1C" data-txt="#450A0A" data-code="#991B1B">أحمر</button>
        </div>
        <div class="grid" style="grid-template-columns:repeat(4,1fr)">
          <div><label>خلفية</label><input id="d-bg" type="color" style="width:100%;height:40px" /></div>
          <div><label>شريط/إطار</label><input id="d-acc" type="color" style="width:100%;height:40px" /></div>
          <div><label>النص</label><input id="d-txt" type="color" style="width:100%;height:40px" /></div>
          <div><label>الرمز</label><input id="d-code" type="color" style="width:100%;height:40px" /></div>
        </div>
        <div class="row">
          <label style="display:flex;gap:6px;align-items:center"><input id="d-snet" type="checkbox" /> اسم الشبكة</label>
          <label style="display:flex;gap:6px;align-items:center"><input id="d-sdata" type="checkbox" /> الجيجا</label>
          <label style="display:flex;gap:6px;align-items:center"><input id="d-sdays" type="checkbox" /> الأيام</label>
          <label style="display:flex;gap:6px;align-items:center"><input id="d-shours" type="checkbox" /> الساعات</label>
          <label style="display:flex;gap:6px;align-items:center"><input id="d-sprice" type="checkbox" /> السعر</label>
          <label style="display:flex;gap:6px;align-items:center"><input id="d-sphone" type="checkbox" /> الدعم</label>
        </div>
        <div class="grid" style="border-top:1px solid var(--line);padding-top:12px">
          <div class="row between">
            <strong>حفظ التصميم والتصاميم المحفوظة</strong>
            <button type="button" id="save-design-now" class="btn btn-primary btn-sm">حفظ التصميم الحالي</button>
          </div>
          <form id="save-preset-form" class="row" style="flex-wrap:nowrap">
            <input id="preset-name" type="text" dir="auto" placeholder="اسم الباقة لحفظ التصميم (مثال: أبو 300 أو أبو 500 أو غيره)" />
            <button type="submit" class="btn btn-soft btn-sm" style="white-space:nowrap">حفظ كتصميم جديد</button>
          </form>
          <div id="saved-designs-list" class="grid" style="gap:8px"></div>
        </div>
      </div>

      <div class="card grid">
        <div class="row between">
          <strong>معاينة وتحريك عناصر الكرت</strong>
          <button type="button" id="reset-pos-btn" class="btn btn-outline btn-sm">إعادة ضبط</button>
        </div>
        <div style="position:relative;width:100%;max-width:330px;aspect-ratio:39/22;margin:0 auto">
          <div id="design-sample" style="width:100%;height:100%"></div>
          <div id="d-guide" style="position:absolute;inset:0;pointer-events:none;z-index:30">
            <div style="position:absolute;top:0;bottom:0;left:50%;border-left:1px dashed rgba(11,110,125,.85)"></div>
            <div style="position:absolute;left:0;right:0;top:50%;border-top:1px dashed rgba(11,110,125,.85)"></div>
          </div>
        </div>
        <div class="box-soft" style="display:grid;gap:6px">
          <div class="row between"><strong style="font-size:12px">رقم وهمي لتجربة المكان قبل الطباعة</strong><span id="d-dummy-val" class="mono" dir="ltr" style="font-size:11px;color:var(--brand);font-weight:700">48291736</span></div>
          <div class="len-grid">
            <button type="button" class="btn btn-outline btn-sm len-btn" data-len="7">7 أرقام</button>
            <button type="button" class="btn btn-primary btn-sm len-btn" data-len="8">8 أرقام</button>
            <button type="button" class="btn btn-outline btn-sm len-btn" data-len="9">9 أرقام</button>
          </div>
          <div class="len-grid">
            <button type="button" id="d-center-code" class="btn btn-soft btn-sm">توسيط بالمنتصف</button>
            <button type="button" id="d-toggle-guide" class="btn btn-outline btn-sm">إخفاء الخطوط</button>
            <button type="button" id="d-code-only" class="btn btn-outline btn-sm">الرقم فقط</button>
          </div>
        </div>
        <div class="box-soft" style="display:grid;gap:6px">
          <div class="row between"><strong style="font-size:12px">ضبط أبعاد التصميم (الطول / العرض / الأعلى / الأسفل)</strong><button type="button" id="d-reset-dims" class="btn btn-outline btn-sm" style="min-height:28px;padding:0 8px;font-size:11px">إعادة ضبط</button></div>
          <div class="len-grid">
            <button type="button" class="btn btn-primary btn-sm fit-btn" data-fit="fill">تمديد كامل</button>
            <button type="button" class="btn btn-outline btn-sm fit-btn" data-fit="cover">ملء مع قص</button>
            <button type="button" class="btn btn-outline btn-sm fit-btn" data-fit="contain">كامل بدون قص</button>
          </div>
          <div><label>العرض: <span id="lbl-bw">100</span>%</label><input id="d-bw" type="range" min="50" max="150" value="100" /></div>
          <div><label>الطول: <span id="lbl-bh">100</span>%</label><input id="d-bh" type="range" min="50" max="150" value="100" /></div>
          <div><label>الأعلى (الارتفاع): <span id="lbl-bt">0</span>%</label><input id="d-bt" type="range" min="-25" max="25" value="0" /></div>
          <div><label>الأسفل: <span id="lbl-bb">0</span>%</label><input id="d-bb" type="range" min="-25" max="25" value="0" /></div>
          <div><label>التباعد بين الكروت (A4): <span id="lbl-gap">0.2</span> mm</label><input id="d-gap" type="range" min="0" max="2.5" step="0.1" value="0.2" /></div>
        </div>
        <div class="grid grid-2">
          <button type="button" class="btn btn-soft btn-sm vtype-btn" data-vtype="user_pass">مستخدم + كلمة مرور</button>
          <button type="button" class="btn btn-outline btn-sm vtype-btn" data-vtype="user_only">اسم مستخدم فقط</button>
        </div>
        <div>
          <label>اختر العنصر لتحويل مكانه:</label>
          <div class="el-grid" style="grid-template-columns:repeat(4,1fr)">
            <button type="button" class="btn btn-primary btn-sm el-btn" data-el="code" style="grid-column:span 2">الرمز</button>
            <button type="button" class="btn btn-outline btn-sm el-btn" data-el="network">اسم الشبكة</button>
            <button type="button" class="btn btn-outline btn-sm el-btn" data-el="data">الجيجا</button>
            <button type="button" class="btn btn-outline btn-sm el-btn" data-el="price">السعر</button>
            <button type="button" class="btn btn-outline btn-sm el-btn" data-el="days">الأيام</button>
            <button type="button" class="btn btn-outline btn-sm el-btn" data-el="hours">الساعات</button>
            <button type="button" class="btn btn-outline btn-sm el-btn" data-el="phone">الدعم</button>
          </div>
        </div>
        <div><label>الموقع الأفقي (<span id="lbl-el">الرمز</span>): <span id="lbl-x">50</span>%</label><input id="d-x" type="range" min="4" max="96" /></div>
        <div><label>الموقع العمودي: <span id="lbl-y">52</span>%</label><input id="d-y" type="range" min="6" max="94" /></div>
        <div><label>حجم الخط: <span id="lbl-fs">10.5</span> pt</label><input id="d-fs" type="range" min="3.5" max="22" step="0.5" /></div>
        <div class="box-soft" style="display:grid;gap:6px">
          <label for="quick-preset-name" style="margin:0;font-size:12px;font-weight:700">اسم الباقة لحفظ هذا التصميم (مثال: أبو 300 أو أبو 500 أو غيره)</label>
          <input id="quick-preset-name" type="text" dir="auto" placeholder="اكتب اسم الباقة هنا (مثال: أبو 300 أو أبو 500)" />
          <div id="quick-pkg-chips" class="row" style="gap:4px"></div>
          <button type="button" id="save-design-btn2" class="btn btn-primary">حفظ التصميم</button>
        </div>
      </div>
    </section>

    <section id="tab-cards" class="hidden grid">
      <div class="grid grid-2" style="background:#fff;border:1px solid var(--line);border-radius:14px;padding:4px;gap:6px">
        <button type="button" class="btn btn-primary csub-btn" data-sub="cards">الكروت والأكتف</button>
        <button type="button" class="btn btn-outline csub-btn" data-sub="neighbors">النيبورس (الأجهزة المتصلة)</button>
      </div>

      <div id="sub-cards" class="grid">
        <div class="row between">
          <h2 style="margin:0;font-size:20px">الأكتف والبحث عن الكروت</h2>
        </div>
        <input id="c-search" type="search" placeholder="ابحث عن كرت (اسم المستخدم أو كلمة المرور أو البروفايل)..." />
        <div class="grid" style="grid-template-columns:repeat(2,1fr)">
          <button type="button" class="btn btn-outline cfilter-btn" data-cf="active">الأكتف / قيد التشغيل (<span id="cnt-active">0</span>)</button>
          <button type="button" class="btn btn-outline cfilter-btn" data-cf="valid">غير منتهية (<span id="cnt-valid">0</span>)</button>
          <button type="button" class="btn btn-outline cfilter-btn" data-cf="expired">منتهية (<span id="cnt-expired">0</span>)</button>
          <button type="button" class="btn btn-primary cfilter-btn" data-cf="all">كل الكروت (<span id="cnt-all">0</span>)</button>
        </div>
        <div id="cards-list" class="grid"></div>
      </div>

      <div id="sub-neighbors" class="hidden grid">
        <div class="row between">
          <h2 style="margin:0;font-size:20px">النيبورس — المودمات والأنتينات</h2>
          <button type="button" id="nb-toggle-form" class="btn btn-primary btn-sm">+ إضافة جهاز يدوياً</button>
        </div>
        <form id="nb-form" class="card grid hidden">
          <strong>إضافة مودم أو أنتينا أو راوتر</strong>
          <div class="grid grid-3">
            <div><label>الاسم / الهوية</label><input id="nb-id" type="text" required placeholder="Sector-01 / Modem" /></div>
            <div><label>نوع الجهاز</label><select id="nb-type"><option value="antenna">أنتينا</option><option value="modem">مودم</option><option value="router">راوتر</option><option value="other">أخرى</option></select></div>
            <div><label>عنوان IP</label><input id="nb-ip" type="text" dir="ltr" placeholder="192.168.1.20" /></div>
            <div><label>عنوان MAC</label><input id="nb-mac" type="text" dir="ltr" placeholder="AA:BB:CC:DD:EE:FF" /></div>
            <div><label>الواجهة</label><input id="nb-iface" type="text" dir="ltr" placeholder="ether2" /></div>
            <div><label>الموديل / الشركة</label><input id="nb-plat" type="text" dir="ltr" placeholder="Ubiquiti / TP-Link" /></div>
          </div>
          <div class="row">
            <button type="submit" class="btn btn-primary btn-sm">حفظ الجهاز</button>
            <button type="button" id="nb-cancel" class="btn btn-outline btn-sm">إلغاء</button>
          </div>
        </form>
        <input id="nb-search" type="search" placeholder="ابحث بالاسم أو IP أو MAC أو الواجهة..." />
        <div class="grid" style="grid-template-columns:repeat(2,1fr)">
          <button type="button" class="btn btn-primary nbfilter-btn" data-nf="all">الكل (<span id="nbcnt-all">0</span>)</button>
          <button type="button" class="btn btn-outline nbfilter-btn" data-nf="antenna">أنتينات (<span id="nbcnt-antenna">0</span>)</button>
          <button type="button" class="btn btn-outline nbfilter-btn" data-nf="modem">مودمات (<span id="nbcnt-modem">0</span>)</button>
          <button type="button" class="btn btn-outline nbfilter-btn" data-nf="router">راوترات (<span id="nbcnt-router">0</span>)</button>
        </div>
        <div id="nb-list" class="grid"></div>
      </div>
    </section>

    <section id="tab-history" class="hidden grid">
      <div class="row between">
        <h2 style="margin:0;font-size:20px">سجل الدفعات</h2>
        <button id="clear-hist" class="btn btn-danger btn-sm">مسح السجل</button>
      </div>
      <div id="hist-list" class="grid"></div>
    </section>
  </main>

  <nav class="bottom-nav no-print">
    <button class="bnav-btn active" data-tab="generate">التوليد</button>
    <button class="bnav-btn" data-tab="packages">الباقات</button>
    <button class="bnav-btn" data-tab="design">التصميم</button>
    <button class="bnav-btn" data-tab="cards">الأكتف</button>
    <button class="bnav-btn" data-tab="history">السجل</button>
  </nav>
</div>

<div id="preview-modal" class="preview-overlay hidden">
  <div class="preview-bar no-print">
    <div>
      <strong id="pv-title">معاينة الطباعة A4</strong>
      <div id="pv-sub" style="font-size:11px;color:#94A3B8"></div>
    </div>
    <div class="row">
      <button id="pv-eco" class="btn btn-sm" style="background:rgba(255,255,255,.15);color:#fff">تنسيق خفيف للطباعة</button>
      <button id="pv-gap" class="btn btn-sm" style="background:rgba(255,255,255,.15);color:#fff">الكروت: متقاربة</button>
      <button id="pv-edit" class="btn btn-sm" style="background:rgba(255,255,255,.15);color:#fff">تعديل التصميم/المكان</button>
      <button id="pv-pdf" class="btn btn-primary btn-sm">حفظ PDF مباشرة</button>
      <button id="pv-csv" class="btn btn-sm" style="background:rgba(255,255,255,.15);color:#fff">تصدير CSV</button>
      <button id="pv-print" class="btn btn-outline btn-sm">طباعة</button>
      <button id="pv-close" class="btn btn-sm" style="background:rgba(255,255,255,.15);color:#fff">إغلاق المعاينة</button>
    </div>
  </div>
  <div id="pv-pages" class="preview-scroll"></div>
</div>

<div id="progress-modal" class="progress-wrap hidden no-print">
  <div class="progress-box">
    <strong id="prog-text">جاري تجهيز الصفحات...</strong>
    <div class="bar-bg"><div id="prog-bar" class="bar-fill"></div></div>
    <div id="prog-pct" class="mono" style="font-size:12px;color:var(--muted)">0%</div>
  </div>
</div>

<script>
(function(){
  const LS={router:'bsnet_s_router',pkgs:'bsnet_s_pkgs',design:'bsnet_s_design',pkgDesigns:'bsnet_s_pkg_designs',tpls:'bsnet_s_tpls',hist:'bsnet_s_hist'};
  const BUILTINS=[
    {id:'classic',name:'كلاسيكي اقتصادي',bg:'#FFFFFF',acc:'#0F172A',txt:'#0F172A',code:'#0B6E7D',bar:false},
    {id:'blue',name:'شريط شبكي',bg:'#FFFFFF',acc:'#0B6E7D',txt:'#1E293B',code:'#0F172A',bar:true},
    {id:'green',name:'أخضر زمردي',bg:'#F3FAF7',acc:'#0F766E',txt:'#134E4A',code:'#0B4A46',bar:true},
    {id:'dark',name:'داكن فاخر',bg:'#0F172A',acc:'#38BDF8',txt:'#E2E8F0',code:'#FFFFFF',bar:false},
    {id:'gold',name:'برونزي مميز',bg:'#FFFDF7',acc:'#92400E',txt:'#451A03',code:'#78350F',bar:true}
  ];
  const EL_LABELS={code:'الرمز',network:'اسم الشبكة',data:'الجيجا',days:'الأيام',hours:'الساعات',price:'السعر',phone:'الدعم'};
  const DEF_POS={
    code:{x:50,y:52,fs:10.5},
    network:{x:74,y:12,fs:5.5},
    price:{x:16,y:12,fs:5.5},
    data:{x:84,y:89,fs:4.8},
    days:{x:58,y:89,fs:4.6},
    hours:{x:38,y:89,fs:4.6},
    phone:{x:16,y:89,fs:4.4}
  };
  const load=(k,f)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):f}catch{return f}};
  const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
  const savedD=load(LS.design,{});
  let state={
    pkgs:load(LS.pkgs,[]),
    pkgDesigns:load(LS.pkgDesigns,{}),
    targetPkgId:'',
    pvEco:false,
    tpls:load(LS.tpls,[]),
    hist:load(LS.hist,[]),
    useCustomStart:false,
    selectedEl:'code',
    design:Object.assign({
      tpl:'blue',net:'',phone:'',cData:'',cPrice:'',cDays:'',cHours:'',bg:'#FFFFFF',acc:'#0B6E7D',txt:'#1E293B',code:'#0F172A',
      sNet:true,sDays:true,sHours:true,sData:true,sPrice:true,sPhone:true,eco:false,
      bgFit:'cover',bgW:100,bgH:100,bgT:0,bgB:0,
      pos:JSON.parse(JSON.stringify(DEF_POS))
    },savedD,{pos:Object.assign(JSON.parse(JSON.stringify(DEF_POS)),savedD.pos||{})}),
    editingPkg:null,
    activeBatch:null
  };
  const getPkgDesign=pid=>(pid&&state.pkgDesigns[pid])?state.pkgDesigns[pid]:state.design;
  const activeEd=()=>state.targetPkgId?(state.pkgDesigns[state.targetPkgId]||JSON.parse(JSON.stringify(state.design))):state.design;
  const saveEd=d=>{if(state.targetPkgId){state.pkgDesigns[state.targetPkgId]=d;save(LS.pkgDesigns,state.pkgDesigns);}else{state.design=d;save(LS.design,d);}};
  const $=id=>document.getElementById(id);
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const savedRouter=load(LS.router,null);
  const syncVerBtns=()=>{const v=$('r-ver').value;document.querySelectorAll('.ver-btn').forEach(b=>{const a=b.dataset.ver===v;b.classList.toggle('btn-soft',a);b.classList.toggle('btn-outline',!a);});};
  document.querySelectorAll('.ver-btn').forEach(b=>b.onclick=()=>{$('r-ver').value=b.dataset.ver;syncVerBtns();});
  if(savedRouter){$('r-host').value=savedRouter.host||'';$('r-port').value=savedRouter.port||'';$('r-user').value=savedRouter.user||'';$('r-pass').value=savedRouter.pass||'';$('r-ver').value=savedRouter.ver||'v7';$('r-rem').checked=true;syncVerBtns();}
  $('toggle-pass').onclick=()=>{const i=$('r-pass');const s=i.type==='password';i.type=s?'text':'password';$('toggle-pass').textContent=s?'إخفاء':'إظهار';};
  const enterApp=()=>{document.body.classList.add('logged-in');$('login-view').classList.add('hidden');$('app-view').classList.remove('hidden');renderAll();};
  $('login-form').onsubmit=(e)=>{
    e.preventDefault();
    const host=$('r-host').value.trim(),port=$('r-port').value.trim(),user=$('r-user').value.trim(),pass=$('r-pass').value,ver=$('r-ver').value;
    if(!host||!user){$('login-err').textContent='أدخل عنوان الراوتر واسم المستخدم.';$('login-err').classList.remove('hidden');return;}
    if($('r-rem').checked) save(LS.router,{host,port,user,pass,ver}); else localStorage.removeItem(LS.router);
    $('login-err').classList.add('hidden');
    enterApp();
  };
  $('demo-btn').onclick=enterApp;
  $('logout-btn').onclick=()=>{document.body.classList.remove('logged-in');$('app-view').classList.add('hidden');$('login-view').classList.remove('hidden');};
  window.switchTab=(t)=>{
    ['generate','packages','design','cards','history'].forEach(k=>{$('tab-'+k).classList.toggle('hidden',k!==t);});
    document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===t));
    if(t==='generate'||t==='design') renderPreviews();
    if(t==='cards') renderCardsStatus();
  };
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));

  const firstNum=s=>{
    const n=String(s==null?'':s).replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-1776)).replace(/,/g,'.');
    const m=n.match(/-?\\d+(?:\\.\\d+)?/);
    return m?Number(m[0]):null;
  };
  const isPureNum=s=>/^-?\\d+(?:\\.\\d+)?$/.test(String(s==null?'':s).trim().replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-1776)).replace(/,/g,'.'));
  const pkgPrice=p=>{const t=(p.priceText||'').trim();if(t)return isPureNum(t)?(t+(p.cur?' '+p.cur:'')):t;return p.price+(p.cur?' '+p.cur:'');};
  const pkgData=p=>{const t=(p.gbText||'').trim();if(t)return isPureNum(t)?(t+' GB'):t;return p.gb!=null&&p.gb!==''?p.gb+' GB':'مفتوح';};
  const pkgDays=p=>{const t=(p.daysText||'').trim();if(t)return isPureNum(t)?(t+' يوم'):t;return p.days>0?p.days+' يوم':'';};
  const pkgDaysShort=p=>{const t=(p.daysText||'').trim();if(t)return isPureNum(t)?(t+'ي'):t;return p.days>0?p.days+'ي':'';};
  const pkgHours=p=>{const t=(p.hoursText||'').trim();if(t)return isPureNum(t)?(t+' ساعة'):t;return p.hours>0?p.hours+' ساعة':'';};
  const pkgHoursShort=p=>{const t=(p.hoursText||'').trim();if(t)return isPureNum(t)?(t+'س'):t;return p.hours>0?p.hours+'س':'';};
  const pkgDur=p=>[pkgDays(p),pkgHours(p)].filter(Boolean).join(' · ')||'مفتوح';

  function cardHtml(card,pkg,type,isPrev,highlight,forceEco){
    const d=getPkgDesign(pkg&&pkg.id),p=d.pos||DEF_POS,sc=isPrev?1.9:1;
    const eco=Boolean(forceEco!==undefined?forceEco:d.eco);
    const custom=!eco&&d.tpl.startsWith('c:')?state.tpls.find(x=>'c:'+x.id===d.tpl):null;
    const built=BUILTINS.find(x=>x.id===d.tpl)||BUILTINS[0];
    const bar=!eco&&!custom&&built.bar;
    const colFor=(y,isPrice)=>eco?(isPrice?d.acc:'#0F172A'):(custom?d.txt:((bar&&y<=24)?'#FFFFFF':(isPrice&&!bar?d.acc:d.txt)));
    const sh=(custom&&!eco)?'text-shadow:0 1px 2px rgba(0,0,0,.45);':'';
    const act=k=>(highlight&&state.selectedEl===k)?'v-el-active':'';
    const cDays=(d.cDays||'').trim(),cHours=(d.cHours||'').trim(),cData=(d.cData||'').trim(),cPrice=(d.cPrice||'').trim();
    const netText=d.sNet?(d.net||(custom?'':pkg.profile)):'';
    const dataText=d.sData?(cData||pkgData(pkg)):'';
    const daysText=d.sDays?(cDays||pkgDaysShort(pkg)):'';
    const hoursText=d.sHours?(cHours||pkgHoursShort(pkg)):'';
    const priceText=d.sPrice?(cPrice||pkgPrice(pkg)):'';
    const phoneText=d.sPhone?d.phone:'';

    const safeCFs=Math.max(4,Math.min(24,Number(p.code.fs)||10.5));
    const cFs=(safeCFs*sc).toFixed(2)+'pt',lFs=(Math.max(3,safeCFs*.48)*sc).toFixed(2)+'pt';
    const codeInner=type==='user_only'
      ?'<div class="mono" style="font-weight:700;font-size:'+cFs+'">'+esc(card.u)+'</div>'
      :'<div style="display:flex;flex-direction:column;gap:'+(isPrev?'3px':'.4mm')+'">'+
        '<div class="mono" style="font-size:'+cFs+';font-weight:700"><span style="font-size:'+lFs+';opacity:.75;color:'+colFor(p.code.y,false)+'">U: </span>'+esc(card.u)+'</div>'+
        '<div class="mono" style="font-size:'+cFs+';font-weight:700"><span style="font-size:'+lFs+';opacity:.75;color:'+colFor(p.code.y,false)+'">P: </span>'+esc(card.p||card.u)+'</div></div>';

    const bw=Math.max(50,Math.min(150,Number(d.bgW!=null?d.bgW:100)));
    const bh=Math.max(50,Math.min(150,Number(d.bgH!=null?d.bgH:100)));
    const bt=Math.max(-25,Math.min(25,Number(d.bgT!=null?d.bgT:0)));
    const bb=Math.max(-25,Math.min(25,Number(d.bgB!=null?d.bgB:0)));
    const bfit=(d.bgFit==='contain'||d.bgFit==='fill'||d.bgFit==='cover')?d.bgFit:(custom?'fill':'cover');
    let html='<div class="v-card'+(custom?' v-card-custom':'')+'" style="background:'+(custom?'transparent':(eco?'#FFFFFF':d.bg))+';border:'+(custom?'none':((isPrev?'1px':'.25mm')+' solid '+d.acc))+'">';
    if(custom){
      const bgEl=bfit==='fill'
        ?'<img src="'+custom.data+'" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:'+bw+'%;height:'+bh+'%;max-width:none;max-height:none;display:block;pointer-events:none" crossorigin="anonymous"/>'
        :'<div style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:'+bw+'%;height:'+bh+'%;background-image:url(\\''+custom.data+'\\');background-size:'+bfit+';background-position:center;background-repeat:no-repeat;pointer-events:none"></div>';
      html+='<div style="position:absolute;top:'+bt+'%;bottom:'+bb+'%;left:0;right:0;overflow:hidden;pointer-events:none">'+bgEl+'</div>';
    }else{
      html+='<div style="position:absolute;top:'+bt+'%;bottom:'+bb+'%;left:0;right:0;display:flex;align-items:center;justify-content:center;overflow:hidden;pointer-events:none"><div style="position:relative;width:'+bw+'%;height:'+bh+'%;flex-shrink:0"><div style="position:absolute;top:0;left:0;right:0;height:24%;background:'+(bar?d.acc:'transparent')+';border-bottom:'+(bar?'none':'.18mm solid '+d.acc+'40')+'"></div><div style="position:absolute;bottom:0;left:0;right:0;height:22%;border-top:.15mm solid '+d.acc+'32"></div></div></div>';
    }
    if(netText) html+='<div dir="auto" class="v-el '+act('network')+'" style="left:'+p.network.x+'%;top:'+p.network.y+'%;font-size:'+(p.network.fs*sc).toFixed(2)+'pt;font-weight:700;color:'+colFor(p.network.y,false)+';'+sh+'">'+esc(netText)+'</div>';
    if(priceText) html+='<div dir="auto" class="v-el mono '+act('price')+'" style="left:'+p.price.x+'%;top:'+p.price.y+'%;font-size:'+(p.price.fs*sc).toFixed(2)+'pt;font-weight:800;color:'+colFor(p.price.y,true)+';'+sh+'">'+esc(priceText)+'</div>';
    html+='<div dir="ltr" class="v-el '+act('code')+'" style="left:'+p.code.x+'%;top:'+p.code.y+'%;color:'+(eco?'#0F172A':d.code)+';text-align:center;'+sh+'">'+codeInner+'</div>';
    if(dataText) html+='<div dir="auto" class="v-el mono '+act('data')+'" style="left:'+p.data.x+'%;top:'+p.data.y+'%;font-size:'+(p.data.fs*sc).toFixed(2)+'pt;font-weight:700;color:'+colFor(p.data.y,false)+';'+sh+'">'+esc(dataText)+'</div>';
    if(daysText) html+='<div dir="auto" class="v-el mono '+act('days')+'" style="left:'+p.days.x+'%;top:'+p.days.y+'%;font-size:'+(p.days.fs*sc).toFixed(2)+'pt;font-weight:600;color:'+colFor(p.days.y,false)+';'+sh+'">'+esc(daysText)+'</div>';
    if(hoursText) html+='<div dir="auto" class="v-el mono '+act('hours')+'" style="left:'+p.hours.x+'%;top:'+p.hours.y+'%;font-size:'+(p.hours.fs*sc).toFixed(2)+'pt;font-weight:600;color:'+colFor(p.hours.y,false)+';'+sh+'">'+esc(hoursText)+'</div>';
    if(phoneText) html+='<div dir="ltr" class="v-el mono '+act('phone')+'" style="left:'+p.phone.x+'%;top:'+p.phone.y+'%;font-size:'+(p.phone.fs*sc).toFixed(2)+'pt;font-weight:600;color:'+colFor(p.phone.y,false)+';'+sh+'">'+esc(phoneText)+'</div>';
    return html+'</div>';
  }

  function renderPkgs(){
    const sel=$('g-pkg');const prev=sel.value;
    sel.innerHTML=state.pkgs.length?state.pkgs.map(p=>'<option value="'+p.id+'">'+esc(p.profile)+' — '+esc(pkgPrice(p))+' — '+esc(pkgDur(p))+' — '+esc(pkgData(p))+'</option>').join(''):'<option value="">أضف باقة أولاً من تبويب الباقات</option>';
    if(prev&&state.pkgs.some(p=>p.id===prev)) sel.value=prev;
    $('pkg-list').innerHTML=state.pkgs.length?state.pkgs.map(p=>'<div class="card grid"><div class="row between"><strong dir="auto" class="mono">'+esc(p.profile)+'</strong><strong dir="auto" style="color:var(--brand)">'+esc(pkgPrice(p))+'</strong></div><div dir="auto" style="font-size:12px;color:var(--muted)">'+esc(pkgDur(p))+' · '+esc(pkgData(p))+'</div><div class="row"><button class="btn btn-soft btn-sm" onclick="editPkg(\\''+p.id+'\\')">تعديل</button><button class="btn btn-danger btn-sm" onclick="delPkg(\\''+p.id+'\\')">حذف</button></div></div>').join(''):'<div class="card" style="grid-column:1/-1;text-align:center;color:var(--muted)">لا توجد باقات بعد. اضغط "+ إضافة باقة" أو "إضافة باقات نموذجية".</div>';
  }
  window.editPkg=(id)=>{const p=state.pkgs.find(x=>x.id===id);if(!p)return;state.editingPkg=id;$('pkg-form-title').textContent='تعديل الباقة';$('p-profile').value=p.profile;$('p-price').value=(p.priceText!=null&&p.priceText!=='')?p.priceText:String(p.price);$('p-cur').value=p.cur;$('p-days').value=(p.daysText!=null&&p.daysText!=='')?p.daysText:(p.days>0?String(p.days):'');$('p-hours').value=(p.hoursText!=null&&p.hoursText!=='')?p.hoursText:(p.hours>0?String(p.hours):'');$('p-gb').value=(p.gbText!=null&&p.gbText!=='')?p.gbText:(p.gb!=null&&p.gb!==''?String(p.gb):'');$('pkg-form').classList.remove('hidden');};
  window.delPkg=(id)=>{state.pkgs=state.pkgs.filter(x=>x.id!==id);save(LS.pkgs,state.pkgs);renderAll();};
  $('new-pkg-btn').onclick=()=>{state.editingPkg=null;$('pkg-form-title').textContent='إضافة باقة جديدة';$('pkg-form').reset();$('p-cur').value='ر.س';$('p-days').value='1';$('p-hours').value='';$('p-gb').value='';$('pkg-form').classList.remove('hidden');};
  $('cancel-pkg-btn').onclick=()=>$('pkg-form').classList.add('hidden');
  $('add-demo-pkgs').onclick=()=>{state.pkgs.push({id:'d'+Date.now(),profile:'1D-5GB',price:5,cur:'ر.س',days:1,hours:24,gb:5},{id:'d'+(Date.now()+1),profile:'30D-UNL',price:50,cur:'ر.س',days:30,hours:0,gb:null});save(LS.pkgs,state.pkgs);renderAll();};
  $('pkg-form').onsubmit=(e)=>{
    e.preventDefault();
    const rawPr=$('p-price').value.trim(),rawD=$('p-days').value.trim(),rawH=$('p-hours').value.trim(),rawG=$('p-gb').value.trim();
    const item={
      id:state.editingPkg||'p'+Date.now(),
      profile:$('p-profile').value.trim(),
      price:firstNum(rawPr)||0,
      priceText:rawPr&&!isPureNum(rawPr)?rawPr:undefined,
      cur:$('p-cur').value.trim(),
      days:rawD?Math.max(0,firstNum(rawD)||0):0,
      daysText:rawD&&!isPureNum(rawD)?rawD:undefined,
      hours:rawH?Math.max(0,firstNum(rawH)||0):0,
      hoursText:rawH&&!isPureNum(rawH)?rawH:undefined,
      gb:rawG?firstNum(rawG):null,
      gbText:rawG&&!isPureNum(rawG)?rawG:undefined
    };
    if(!item.profile) return;
    if(state.editingPkg) state.pkgs=state.pkgs.map(x=>x.id===state.editingPkg?item:x); else state.pkgs.unshift(item);
    save(LS.pkgs,state.pkgs);$('pkg-form').classList.add('hidden');renderAll();
  };

  function syncDesignInputs(){
    const tsel=$('d-target-pkg');
    if(tsel){
      tsel.innerHTML='<option value="">التصميم العام (لكل الباقات غير المخصصة)</option>'+state.pkgs.map(p=>'<option value="'+p.id+'">'+esc(p.profile)+(state.pkgDesigns[p.id]?' (تصميم خاص ✓)':'')+'</option>').join('');
      tsel.value=state.targetPkgId&&state.pkgs.some(p=>p.id===state.targetPkgId)?state.targetPkgId:'';
      $('d-reset-pkg').classList.toggle('hidden',!(state.targetPkgId&&state.pkgDesigns[state.targetPkgId]));
    }
    const d=activeEd();
    $('d-net').value=d.net;$('d-phone').value=d.phone;$('d-cdata').value=d.cData||'';$('d-cprice').value=d.cPrice||'';$('d-cdays').value=d.cDays||'';$('d-chours').value=d.cHours||'';
    $('d-bg').value=d.bg;$('d-acc').value=d.acc;$('d-txt').value=d.txt;$('d-code').value=d.code;
    $('d-eco').checked=Boolean(d.eco);
    $('d-snet').checked=d.sNet;$('d-sdays').checked=d.sDays;$('d-shours').checked=d.sHours;$('d-sdata').checked=d.sData;$('d-sprice').checked=d.sPrice;$('d-sphone').checked=d.sPhone;
    const bw=d.bgW!=null?d.bgW:100,bh=d.bgH!=null?d.bgH:100,bt=d.bgT!=null?d.bgT:0,bb=d.bgB!=null?d.bgB:0,bf=d.bgFit||(d.tpl.startsWith('c:')?'fill':'cover'),gp=d.cardGap!=null?d.cardGap:(d.tpl.startsWith('c:')?0.2:0.6);
    $('d-bw').value=bw;$('d-bh').value=bh;$('d-bt').value=bt;$('d-bb').value=bb;$('d-gap').value=gp;
    $('lbl-bw').textContent=bw;$('lbl-bh').textContent=bh;$('lbl-bt').textContent=bt;$('lbl-bb').textContent=bb;$('lbl-gap').textContent=Number(gp).toFixed(1);
    document.querySelectorAll('.fit-btn').forEach(x=>{const a=x.dataset.fit===bf;x.classList.toggle('btn-primary',a);x.classList.toggle('btn-outline',!a);});
    const ep=d.pos[state.selectedEl]||d.pos.code;
    $('lbl-el').textContent=EL_LABELS[state.selectedEl];
    $('d-x').value=ep.x;$('d-y').value=ep.y;$('d-fs').value=ep.fs;
    $('lbl-x').textContent=ep.x;$('lbl-y').textContent=ep.y;$('lbl-fs').textContent=ep.fs;
  }
  document.querySelectorAll('.fit-btn').forEach(b=>b.onclick=()=>{const d=activeEd();d.bgFit=b.dataset.fit;saveEd(d);syncDesignInputs();renderPreviews();});
  $('d-reset-dims').onclick=()=>{const d=activeEd();d.bgFit=d.tpl.startsWith('c:')?'fill':'cover';d.bgW=100;d.bgH=100;d.bgT=0;d.bgB=0;d.cardGap=d.tpl.startsWith('c:')?0.2:0.6;saveEd(d);syncDesignInputs();renderPreviews();};
  ['d-bw','d-bh','d-bt','d-bb','d-gap'].forEach(id=>$(id).oninput=()=>{const d=activeEd();d.bgW=Number($('d-bw').value);d.bgH=Number($('d-bh').value);d.bgT=Number($('d-bt').value);d.bgB=Number($('d-bb').value);d.cardGap=Number($('d-gap').value);$('lbl-bw').textContent=d.bgW;$('lbl-bh').textContent=d.bgH;$('lbl-bt').textContent=d.bgT;$('lbl-bb').textContent=d.bgB;$('lbl-gap').textContent=d.cardGap.toFixed(1);saveEd(d);renderPreviews();});
  $('d-target-pkg').onchange=()=>{state.targetPkgId=$('d-target-pkg').value;syncDesignInputs();renderLibrary();renderPreviews();};
  $('d-reset-pkg').onclick=()=>{if(!state.targetPkgId)return;delete state.pkgDesigns[state.targetPkgId];save(LS.pkgDesigns,state.pkgDesigns);syncDesignInputs();renderLibrary();renderPreviews();};
  document.querySelectorAll('.pal-btn').forEach(b=>b.onclick=()=>{const d=activeEd();Object.assign(d,{bg:b.dataset.bg,acc:b.dataset.acc,txt:b.dataset.txt,code:b.dataset.code});saveEd(d);syncDesignInputs();renderPreviews();});
  let editingTplId=null,editingPresetId=null;
  function renderLibrary(){
    const cur=activeEd();
    const builtins=BUILTINS.map(t=>'<button class="tpl-btn '+(cur.tpl===t.id?'active':'')+'" onclick="pickTpl(\\''+t.id+'\\')"><div style="height:36px;border-radius:6px;background:'+t.bg+';border:1px solid '+t.acc+';margin-bottom:6px;overflow:hidden"><div style="height:8px;background:'+t.acc+'"></div></div><div style="font-size:11px;font-weight:700">'+esc(t.name)+'</div></button>').join('');
    const customs=state.tpls.map(t=>{
      const actions=editingTplId===t.id
        ?'<div style="display:flex;gap:4px;margin-top:4px"><input id="edit-tpl-name" type="text" dir="auto" value="'+esc(t.name)+'" placeholder="مثال: أبو 300" style="padding:4px 6px;font-size:11px;min-height:28px"/><button type="button" class="btn btn-primary btn-sm" style="min-height:28px;padding:0 8px" onclick="saveRenameTpl(\\''+esc(t.id)+'\\')">حفظ</button></div>'
        :'<div style="display:flex;gap:4px;margin-top:4px"><button class="btn btn-soft btn-sm" style="flex:1;min-height:28px;padding:0 6px" onclick="startRenameTpl(\\''+esc(t.id)+'\\')">تسمية</button><button class="btn btn-danger btn-sm" style="flex:1;min-height:28px;padding:0 6px" onclick="delCustom(\\''+esc(t.id)+'\\')">حذف</button></div>';
      return '<div class="tpl-btn '+(cur.tpl==='c:'+t.id?'active':'')+'"><div onclick="pickCustom(\\''+esc(t.id)+'\\')" style="cursor:pointer"><img src="'+t.data+'" style="width:100%;height:36px;object-fit:cover;border-radius:6px"/><div style="font-size:11px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(t.name)+'</div></div>'+actions+'</div>';
    }).join('');
    $('tpl-library').innerHTML=builtins+customs;
  }
  window.startRenameTpl=(id)=>{editingTplId=id;renderLibrary();const inp=$('edit-tpl-name');if(inp)inp.focus();};
  window.saveRenameTpl=(id)=>{const inp=$('edit-tpl-name');const nm=inp?inp.value.trim():'';if(nm){state.tpls=state.tpls.map(x=>x.id===id?Object.assign({},x,{name:nm}):x);save(LS.tpls,state.tpls);}editingTplId=null;renderLibrary();};
  window.pickTpl=(id)=>{const t=BUILTINS.find(x=>x.id===id);if(!t)return;const d=activeEd();Object.assign(d,{tpl:t.id,bg:t.bg,acc:t.acc,txt:t.txt,code:t.code});saveEd(d);syncDesignInputs();renderLibrary();renderPreviews();};
  window.pickCustom=(id)=>{const d=activeEd();d.tpl='c:'+id;saveEd(d);renderLibrary();renderPreviews();};
  window.delCustom=(id)=>{state.tpls=state.tpls.filter(x=>x.id!==id);if(state.design.tpl==='c:'+id)state.design.tpl='blue';save(LS.tpls,state.tpls);save(LS.design,state.design);renderLibrary();renderPreviews();};
  $('upload-btn').onclick=()=>$('upload-input').click();
  $('upload-input').onchange=(e)=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{const img=new Image();img.onload=()=>{const scale=(cw,ch,q)=>{const k=Math.min(1,cw/img.width,ch/img.height);const w=Math.max(1,Math.round(img.width*k)),h=Math.max(1,Math.round(img.height*k));const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,w,h);ctx.drawImage(img,0,0,w,h);return c.toDataURL('image/jpeg',q);};let data=scale(600,360,0.72);if(data.length>95000)data=scale(480,300,0.6);if(data.length>75000)data=scale(420,260,0.52);const t={id:''+Date.now(),name:f.name.slice(0,18),data};state.tpls.unshift(t);const d=activeEd();d.tpl='c:'+t.id;d.eco=false;d.bg='#FFFFFF';d.bgFit='fill';d.bgW=100;d.bgH=100;d.bgT=0;d.bgB=0;d.cardGap=0.2;d.sNet=false;d.sDays=false;d.sHours=false;d.sData=false;d.sPrice=false;d.sPhone=false;d.pos=d.pos||JSON.parse(JSON.stringify(DEF_POS));d.pos.code.x=50;d.pos.code.y=50;state.selectedEl='code';$('d-guide').classList.remove('hidden');$('d-toggle-guide').textContent='إخفاء الخطوط';save(LS.tpls,state.tpls);saveEd(d);syncDesignInputs();renderLibrary();renderPreviews();};img.src=r.result;};r.readAsDataURL(f);};
  $('d-center-code').onclick=()=>{const d=activeEd();d.pos.code.x=50;d.pos.code.y=50;state.selectedEl='code';saveEd(d);syncDesignInputs();renderPreviews();};
  $('d-toggle-guide').onclick=()=>{const h=$('d-guide').classList.toggle('hidden');$('d-toggle-guide').textContent=h?'خطوط التوسيط':'إخفاء الخطوط';};
  $('d-code-only').onclick=()=>{const d=activeEd();d.sNet=false;d.sDays=false;d.sHours=false;d.sData=false;d.sPrice=false;d.sPhone=false;d.pos.code.x=50;d.pos.code.y=50;state.selectedEl='code';$('d-guide').classList.remove('hidden');$('d-toggle-guide').textContent='إخفاء الخطوط';saveEd(d);syncDesignInputs();renderPreviews();};
  $('reset-pos-btn').onclick=()=>{const d=activeEd();d.pos=JSON.parse(JSON.stringify(DEF_POS));saveEd(d);syncDesignInputs();renderPreviews();};
  document.querySelectorAll('.el-btn').forEach(b=>b.onclick=()=>{
    state.selectedEl=b.dataset.el;
    document.querySelectorAll('.el-btn').forEach(x=>{const a=x.dataset.el===state.selectedEl;x.classList.toggle('btn-primary',a);x.classList.toggle('btn-outline',!a);});
    syncDesignInputs();renderPreviews();
  });
  ['d-net','d-phone','d-cdata','d-cprice','d-cdays','d-chours','d-bg','d-acc','d-txt','d-code','d-eco','d-snet','d-sdays','d-shours','d-sdata','d-sprice','d-sphone','d-x','d-y','d-fs'].forEach(id=>{
    $(id).oninput=()=>{
      const d=activeEd();
      d.net=$('d-net').value;d.phone=$('d-phone').value;d.cData=$('d-cdata').value;d.cPrice=$('d-cprice').value;d.cDays=$('d-cdays').value;d.cHours=$('d-chours').value;
      if(id==='d-net'&&d.net.trim()) $('d-snet').checked=true;
      if(id==='d-phone'&&d.phone.trim()) $('d-sphone').checked=true;
      if(id==='d-cdata'&&d.cData.trim()) $('d-sdata').checked=true;
      if(id==='d-cprice'&&d.cPrice.trim()) $('d-sprice').checked=true;
      if(id==='d-cdays'&&d.cDays.trim()) $('d-sdays').checked=true;
      if(id==='d-chours'&&d.cHours.trim()) $('d-shours').checked=true;
      d.bg=$('d-bg').value;d.acc=$('d-acc').value;d.txt=$('d-txt').value;d.code=$('d-code').value;d.eco=$('d-eco').checked;
      d.sNet=$('d-snet').checked;d.sDays=$('d-sdays').checked;d.sHours=$('d-shours').checked;d.sData=$('d-sdata').checked;d.sPrice=$('d-sprice').checked;d.sPhone=$('d-sphone').checked;
      const ep=d.pos[state.selectedEl];
      ep.x=Number($('d-x').value);ep.y=Number($('d-y').value);ep.fs=Number($('d-fs').value);
      $('lbl-x').textContent=ep.x;$('lbl-y').textContent=ep.y;$('lbl-fs').textContent=ep.fs;
      saveEd(d);renderPreviews();
    };
  });
  document.querySelectorAll('.del-field').forEach(b=>b.onclick=()=>{
    const d=activeEd();
    d[b.dataset.tk]='';d[b.dataset.sk]=false;
    $(b.dataset.in).value='';$(b.dataset.ck).checked=false;
    saveEd(d);renderPreviews();
  });

  function renderPreviews(){
    const pkg=state.pkgs.find(p=>p.id===$('g-pkg').value)||state.pkgs[0]||{profile:'PROFILE',price:5,cur:'ر.س',days:1,hours:24,gb:5};
    const type=$('g-type').value,len=Number($('g-len').value)||8,cs=state.useCustomStart?$('g-start').value.trim().replace(/\\s+/g,''):'';
    const rem=state.useCustomStart?Math.max(1,len-cs.length):len;
    const sampleU=(state.useCustomStart?cs:$('g-prefix').value.trim())+'482917365'.slice(0,rem);
    const sampleP=type==='user_only'?undefined:($('g-same').checked?sampleU:((state.useCustomStart?cs:'')+'930516248'.slice(0,rem)));
    $('same-pass-wrap').classList.toggle('hidden',type==='user_only');
    if($('d-dummy-val')) $('d-dummy-val').textContent='482917365'.slice(0,len);
    $('gen-sample').innerHTML=cardHtml({u:sampleU,p:sampleP},pkg,type,true,false);
    $('design-sample').innerHTML=cardHtml({u:'482917365'.slice(0,len),p:type==='user_only'?undefined:($('g-same').checked?'482917365'.slice(0,len):'930516248'.slice(0,len))},pkg,type,true,true);
    const rawQty=$('g-qty').value.replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-1776)).replace(/[^\\d]/g,'');
    const qty=rawQty?Math.floor(Number(rawQty)):0;
    const pages=qty>0?Math.ceil(qty/60):0;
    $('gen-meta').textContent=(qty>=1&&qty<=1000)?(qty+' كرتاً ('+len+' أرقام) = '+pages+' صفحة A4 (60 كرتاً لكل صفحة)'):'أدخل عدد الكروت بين 1 و 1000';
    if(state.useCustomStart){
      $('g-start-hint').textContent=cs?'سيبدأ كل كرت بـ '+cs+' + '+(len-cs.length)+' أرقام عشوائية (مثال: '+sampleU+')':'أدخل الرقم الأول المطلوب في بداية كل كرت';
    }
  }
  function syncVTypeBtns(){const t=$('g-type').value;document.querySelectorAll('.vtype-btn').forEach(b=>{const a=b.dataset.vtype===t;b.classList.toggle('btn-soft',a);b.classList.toggle('btn-outline',!a);});}
  document.querySelectorAll('.vtype-btn').forEach(b=>b.onclick=()=>{$('g-type').value=b.dataset.vtype;syncVTypeBtns();renderPreviews();});
  document.querySelectorAll('.len-btn').forEach(b=>b.onclick=()=>{
    $('g-len').value=b.dataset.len;
    document.querySelectorAll('.len-btn').forEach(x=>{const a=x.dataset.len===b.dataset.len;x.classList.toggle('btn-primary',a);x.classList.toggle('btn-outline',!a);});
    renderPreviews();
  });
  $('custom-start-toggle').onclick=()=>{
    state.useCustomStart=!state.useCustomStart;
    $('custom-start-box').classList.toggle('hidden',!state.useCustomStart);
    $('prefix-wrap').classList.toggle('hidden',state.useCustomStart);
    $('custom-start-badge').textContent=state.useCustomStart?'مفعّل':'إيقاف';
    $('custom-start-toggle').classList.toggle('btn-soft',state.useCustomStart);
    $('custom-start-toggle').classList.toggle('btn-outline',!state.useCustomStart);
    if(state.useCustomStart&&!$('g-start').value)$('g-start').value='5';
    renderPreviews();
  };
  ['g-pkg','g-same','g-qty','g-start','g-prefix','g-charset'].forEach(id=>$(id).oninput=renderPreviews);
  document.querySelectorAll('.qty-preset').forEach(b=>b.onclick=()=>{$('g-qty').value=b.dataset.q;renderPreviews();});

  function rand(len,alpha){let s='';for(let i=0;i<len;i++)s+=alpha[Math.floor(Math.random()*alpha.length)];return s;}
  $('gen-preview-btn').onclick=()=>{
    const pkg=state.pkgs.find(p=>p.id===$('g-pkg').value);
    if(!pkg){$('g-err').textContent='أضف باقة أولاً من تبويب الباقات.';$('g-err').classList.remove('hidden');return;}
    const rawQty=$('g-qty').value.replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-1776)).replace(/[^\\d]/g,'');
    const qty=rawQty?Math.floor(Number(rawQty)):0,len=Math.floor(Number($('g-len').value)),type=$('g-type').value,same=$('g-same').checked;
    const cs=state.useCustomStart?$('g-start').value.trim().replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-1776)).replace(/\\s+/g,''):'';
    const rem=state.useCustomStart?len-cs.length:len;
    const prefix=state.useCustomStart?cs:$('g-prefix').value.trim();
    const alpha=$('g-charset').value==='digits'?'0123456789':'23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    if(state.useCustomStart&&(!cs||rem<1)){$('g-err').textContent='أدخل الرقم الأول المطلوب بحيث يكون أقل من طول الكرت الإجمالي.';$('g-err').classList.remove('hidden');return;}
    if(qty<1||qty>1000){$('g-err').textContent='عدد الكروت يجب أن يكون بين 1 و 1000.';$('g-err').classList.remove('hidden');return;}
    if(qty>Math.pow(alpha.length,rem)){$('g-err').textContent='عدد الخانات لا يكفي لتوليد '+qty+' كرتاً بدون تكرار. اختر 8 أو 9 أرقام.';$('g-err').classList.remove('hidden');return;}
    $('g-err').classList.add('hidden');
    const used=new Set(),cards=[];
    while(cards.length<qty){const u=prefix+rand(rem,alpha);if(used.has(u))continue;used.add(u);cards.push({u,p:type==='user_only'?undefined:(same?u:(state.useCustomStart?cs+rand(rem,alpha):rand(rem,alpha)))});}
    const batch={id:'b'+Date.now(),at:new Date().toISOString(),pkg:Object.assign({},pkg),type,cards};
    state.hist.unshift(batch);save(LS.hist,state.hist);renderHist();openPreview(batch);
  };

  function openPreview(batch,keepEco){
    state.activeBatch=batch;
    if(!keepEco) state.pvEco=Boolean(getPkgDesign(batch.pkg.id).eco);
    $('pv-eco').textContent=state.pvEco?'تنسيق خفيف: مفعّل':'تنسيق خفيف للطباعة';
    $('pv-eco').style.background=state.pvEco?'#15803D':'rgba(255,255,255,.15)';
    const total=Math.ceil(batch.cards.length/60),last=batch.cards.length%60||60;
    $('pv-title').textContent='معاينة الطباعة A4 — '+batch.pkg.profile;
    $('pv-sub').textContent=batch.cards.length+' كرتاً · '+total+' صفحة'+(total>1?' (الأخيرة: '+last+')':'');
    const vw=window.innerWidth,sc=Math.min(1,Math.max(.38,(vw-32)/794));
    const isCustSheet=!state.pvEco&&getPkgDesign(batch.pkg.id).tpl.startsWith('c:');
    if(!keepEco) state.pvGap=getPkgDesign(batch.pkg.id).cardGap!=null?Number(getPkgDesign(batch.pkg.id).cardGap):(isCustSheet?0.2:0.5);
    $('pv-gap').textContent=state.pvGap===0?'الكروت: متلاصقة (0 مم)':(state.pvGap>=1?'الكروت: متباعدة':'الكروت: متقاربة');
    let out='';
    for(let i=0;i<total;i++){
      const slice=batch.cards.slice(i*60,(i+1)*60);
      out+='<div class="scale-wrap" style="width:'+Math.round(794*sc)+'px;height:'+Math.round(1123*sc)+'px"><div class="a4-sheet'+(isCustSheet?' a4-sheet-custom':'')+'" style="transform:scale('+sc+');transform-origin:top right"><div class="a4-grid'+(isCustSheet?' a4-grid-custom':'')+'" style="gap:'+state.pvGap+'mm">'+slice.map(c=>cardHtml(c,batch.pkg,batch.type,false,false,state.pvEco)).join('')+'</div><div class="a4-footer"><span dir="auto">'+esc(batch.pkg.profile)+' · '+esc(pkgPrice(batch.pkg))+' · '+esc(pkgData(batch.pkg))+'</span><strong>صفحة '+(i+1)+' من '+total+' ('+slice.length+' كرتاً)</strong><span dir="ltr" class="mono">BS.NET</span></div></div></div>';
    }
    $('pv-pages').innerHTML=out;
    $('preview-modal').classList.remove('hidden');
  }
  $('pv-eco').onclick=()=>{if(!state.activeBatch)return;state.pvEco=!state.pvEco;openPreview(state.activeBatch,true);};
  $('pv-gap').onclick=()=>{if(!state.activeBatch)return;state.pvGap=state.pvGap===0?1.2:(state.pvGap>=1?0.2:0);openPreview(state.activeBatch,true);};
  $('pv-close').onclick=()=>$('preview-modal').classList.add('hidden');
  $('pv-edit').onclick=()=>{$('preview-modal').classList.add('hidden');if(state.activeBatch){state.targetPkgId=state.activeBatch.pkg.id;}switchTab('design');};
  $('pv-print').onclick=()=>window.print();
  $('pv-csv').onclick=()=>{
    const b=state.activeBatch;if(!b)return;
    const q=s=>'"'+String(s==null?'':s).replace(/"/g,'""')+'"';
    const csv='\\uFEFFusername,password,profile,price,data\\r\\n'+b.cards.map(c=>[q(c.u),q(c.p||''),q(b.pkg.profile),q(pkgPrice(b.pkg)),q(pkgData(b.pkg))].join(',')).join('\\r\\n');
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'}));
    const a=document.createElement('a');a.href=url;a.download='BS.NET_'+b.pkg.profile+'_'+b.cards.length+'.csv';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  $('pv-pdf').onclick=async()=>{
    const batch=state.activeBatch;if(!batch)return;
    if(typeof window.html2pdf!=='function'){window.print();return;}
    const sheets=[...document.querySelectorAll('#pv-pages .a4-sheet')];
    $('progress-modal').classList.remove('hidden');
    try{
      const stage=document.createElement('div');stage.style.cssText='position:fixed;left:-9999px;top:0;width:210mm;background:#fff';document.body.appendChild(stage);
      const wrap=document.createElement('div');
      sheets.forEach((s,i)=>{const cl=s.cloneNode(true);cl.style.transform='none';cl.style.boxShadow='none';wrap.appendChild(cl);$('prog-text').textContent='جاري تجهيز الصفحات... '+(i+1)+' / '+sheets.length;const pct=Math.round(((i+1)/sheets.length)*100);$('prog-bar').style.width=pct+'%';$('prog-pct').textContent=pct+'%';});
      stage.appendChild(wrap);
      await new Promise(r=>setTimeout(r,30));
      await window.html2pdf().set({margin:0,filename:'BS.NET_'+batch.pkg.profile+'_'+batch.cards.length+'.pdf',image:{type:'jpeg',quality:.92},html2canvas:{scale:2,useCORS:true,logging:false},jsPDF:{unit:'mm',format:'a4',orientation:'portrait'}}).from(wrap).save();
      document.body.removeChild(stage);
    }catch{window.print();}
    finally{$('progress-modal').classList.add('hidden');}
  };

  function renderHist(){
    $('hist-list').innerHTML=state.hist.length?state.hist.map(b=>'<div class="card row between"><div><strong dir="ltr" class="mono">'+esc(b.pkg.profile)+'</strong><div style="font-size:12px;color:var(--muted)">'+b.cards.length+' كرتاً · '+Math.ceil(b.cards.length/60)+' صفحة · '+new Date(b.at).toLocaleString('ar')+'</div></div><div class="row"><button class="btn btn-soft btn-sm" onclick="openHist(\\''+b.id+'\\')">معاينة / PDF</button><button class="btn btn-danger btn-sm" onclick="delHist(\\''+b.id+'\\')">حذف</button></div></div>').join(''):'<div class="card" style="text-align:center;color:var(--muted)">لا توجد دفعات محفوظة بعد.</div>';
  }
  window.openHist=(id)=>{const b=state.hist.find(x=>x.id===id);if(b)openPreview(b);};
  window.delHist=(id)=>{state.hist=state.hist.filter(x=>x.id!==id);save(LS.hist,state.hist);renderHist();};
  $('clear-hist').onclick=()=>{state.hist=[];save(LS.hist,[]);renderHist();};

  const statuses=load('bsnet_s_statuses',{});let cFilter='all';
  window.setCardSt=(u,st)=>{statuses[u]=st;save('bsnet_s_statuses',statuses);renderCardsStatus();};
  function renderCardsStatus(){
    const q=($('c-search').value||'').trim().toLowerCase(),seen=new Set(),all=[];
    state.hist.forEach(b=>b.cards.forEach(c=>{if(seen.has(c.u))return;seen.add(c.u);all.push({u:c.u,p:c.p||'',prof:b.pkg.profile,st:statuses[c.u]||'valid'});}));
    const cnt={all:all.length,active:0,valid:0,expired:0};all.forEach(x=>cnt[x.st]++);
    $('cnt-all').textContent=cnt.all;$('cnt-active').textContent=cnt.active;$('cnt-valid').textContent=cnt.valid;$('cnt-expired').textContent=cnt.expired;
    document.querySelectorAll('.cfilter-btn').forEach(b=>{const a=b.dataset.cf===cFilter;b.classList.toggle('btn-primary',a);b.classList.toggle('btn-outline',!a);});
    const list=all.filter(x=>(cFilter==='all'||x.st===cFilter)&&(!q||x.u.toLowerCase().includes(q)||x.p.toLowerCase().includes(q)||x.prof.toLowerCase().includes(q)));
    const lbl={active:'قيد التشغيل',valid:'غير منتهي',expired:'منتهي'};
    const col={active:'#15803D',valid:'#0B6E7D',expired:'#B91C1C'};
    $('cards-list').innerHTML=list.length?list.slice(0,100).map(x=>'<div class="card row between"><div><strong dir="ltr" class="mono">'+esc(x.u)+'</strong> '+(x.p?'<span class="mono" style="font-size:12px;color:var(--muted)" dir="ltr">P:'+esc(x.p)+'</span>':'')+' · <strong style="font-size:12px;color:'+col[x.st]+'">'+lbl[x.st]+'</strong><div style="font-size:11px;color:var(--muted)" dir="ltr">'+esc(x.prof)+'</div></div><div class="row"><button class="btn btn-sm '+(x.st==='active'?'btn-primary':'btn-outline')+'" onclick="setCardSt(\\''+esc(x.u)+'\\',\\'active\\')">قيد التشغيل</button><button class="btn btn-sm '+(x.st==='valid'?'btn-soft':'btn-outline')+'" onclick="setCardSt(\\''+esc(x.u)+'\\',\\'valid\\')">غير منتهي</button><button class="btn btn-sm '+(x.st==='expired'?'btn-danger':'btn-outline')+'" onclick="setCardSt(\\''+esc(x.u)+'\\',\\'expired\\')">منتهي</button></div></div>').join(''):'<div class="card" style="text-align:center;color:var(--muted)">لا توجد كروت مطابقة حالياً.</div>';
  }
  document.querySelectorAll('.cfilter-btn').forEach(b=>b.onclick=()=>{cFilter=b.dataset.cf;renderCardsStatus();});
  $('c-search').oninput=renderCardsStatus;

  let neighbors=load('bsnet_s_neighbors',[]),nbFilter='all';
  document.querySelectorAll('.csub-btn').forEach(b=>b.onclick=()=>{
    const sub=b.dataset.sub;
    $('sub-cards').classList.toggle('hidden',sub!=='cards');
    $('sub-neighbors').classList.toggle('hidden',sub!=='neighbors');
    document.querySelectorAll('.csub-btn').forEach(x=>{const a=x.dataset.sub===sub;x.classList.toggle('btn-primary',a);x.classList.toggle('btn-outline',!a);});
    if(sub==='neighbors') renderNeighbors();
  });
  $('nb-toggle-form').onclick=()=>$('nb-form').classList.toggle('hidden');
  $('nb-cancel').onclick=()=>$('nb-form').classList.add('hidden');
  $('nb-form').onsubmit=(e)=>{
    e.preventDefault();
    const idn=$('nb-id').value.trim();if(!idn)return;
    neighbors.unshift({id:'n'+Date.now(),identity:idn,type:$('nb-type').value,ip:$('nb-ip').value.trim()||'—',mac:$('nb-mac').value.trim().toUpperCase()||'—',iface:$('nb-iface').value.trim()||'—',plat:$('nb-plat').value.trim()||'—'});
    save('bsnet_s_neighbors',neighbors);$('nb-form').reset();$('nb-form').classList.add('hidden');renderNeighbors();
  };
  window.delNb=(id)=>{neighbors=neighbors.filter(x=>x.id!==id);save('bsnet_s_neighbors',neighbors);renderNeighbors();};
  function renderNeighbors(){
    const q=($('nb-search').value||'').trim().toLowerCase();
    const cnt={all:neighbors.length,antenna:0,modem:0,router:0};
    neighbors.forEach(n=>{if(cnt[n.type]!==undefined)cnt[n.type]++;});
    $('nbcnt-all').textContent=cnt.all;$('nbcnt-antenna').textContent=cnt.antenna;$('nbcnt-modem').textContent=cnt.modem;$('nbcnt-router').textContent=cnt.router;
    document.querySelectorAll('.nbfilter-btn').forEach(b=>{const a=b.dataset.nf===nbFilter;b.classList.toggle('btn-primary',a);b.classList.toggle('btn-outline',!a);});
    const list=neighbors.filter(n=>(nbFilter==='all'||n.type===nbFilter)&&(!q||n.identity.toLowerCase().includes(q)||n.ip.toLowerCase().includes(q)||n.mac.toLowerCase().includes(q)||n.iface.toLowerCase().includes(q)||n.plat.toLowerCase().includes(q)));
    const lbl={antenna:'أنتينا',modem:'مودم',router:'راوتر',other:'جهاز شبكة'};
    const col={antenna:'#0B6E7D',modem:'#15803D',router:'#1D4ED8',other:'#475569'};
    $('nb-list').innerHTML=list.length?list.map(n=>'<div class="card row between"><div><strong>'+esc(n.identity)+'</strong> · <strong style="font-size:12px;color:'+(col[n.type]||'#475569')+'">'+(lbl[n.type]||'جهاز')+'</strong><div class="mono" dir="ltr" style="font-size:11px;color:var(--muted)">IP: '+esc(n.ip)+' · MAC: '+esc(n.mac)+' · '+esc(n.iface)+(n.plat&&n.plat!=='—'?' · '+esc(n.plat):'')+'</div></div><button class="btn btn-danger btn-sm" onclick="delNb(\\''+esc(n.id)+'\\')">حذف</button></div>').join(''):'<div class="card" style="text-align:center;color:var(--muted)">لا توجد أجهزة في قائمة النيبورس حالياً.</div>';
  }
  document.querySelectorAll('.nbfilter-btn').forEach(b=>b.onclick=()=>{nbFilter=b.dataset.nf;renderNeighbors();});
  $('nb-search').oninput=renderNeighbors;

  let savedDesigns=load('bsnet_s_saved_designs',[]);
  const flashSaved=(btn,msg,orig)=>{btn.textContent=msg;btn.style.background='#15803D';setTimeout(()=>{btn.textContent=orig;btn.style.background='';},2200);};
  const cloneD=()=>JSON.parse(JSON.stringify(activeEd()));
  const renameActiveCustom=(nm)=>{const d=activeEd();if(!nm||!d.tpl||!d.tpl.startsWith('c:'))return;const cid=d.tpl.slice(2);state.tpls=state.tpls.map(x=>x.id===cid?Object.assign({},x,{name:nm}):x);save(LS.tpls,state.tpls);renderLibrary();};
  const renderQuickPkgChips=()=>{
    const el=$('quick-pkg-chips');if(!el)return;
    el.innerHTML=state.pkgs.slice(0,6).map(p=>'<button type="button" class="btn btn-outline btn-sm qpkg-chip" data-nm="'+esc(p.profile)+'" style="min-height:28px;padding:0 8px;font-size:11px">'+esc(p.profile)+'</button>').join('');
    el.querySelectorAll('.qpkg-chip').forEach(b=>b.onclick=()=>window.fillPkgPresetName(b.dataset.nm||''));
  };
  window.fillPkgPresetName=(nm)=>{$('quick-preset-name').value=nm;$('preset-name').value=nm;$('save-design-btn2').textContent='حفظ التصميم لـ "'+nm+'"';};
  $('quick-preset-name').oninput=()=>{const v=$('quick-preset-name').value;$('preset-name').value=v;$('save-design-btn2').textContent=v.trim()?('حفظ التصميم لـ "'+v.trim()+'"'):'حفظ التصميم';};
  $('preset-name').oninput=()=>{const v=$('preset-name').value;$('quick-preset-name').value=v;$('save-design-btn2').textContent=v.trim()?('حفظ التصميم لـ "'+v.trim()+'"'):'حفظ التصميم';};
  const doSaveNamed=(rawName,btn,orig)=>{
    const d=activeEd();saveEd(d);
    const trimmed=(rawName||'').trim();
    if(trimmed){
      savedDesigns.unshift({id:'ds'+Date.now(),name:trimmed,design:cloneD(),at:new Date().toISOString()});
      save('bsnet_s_saved_designs',savedDesigns);
      renameActiveCustom(trimmed);
      $('preset-name').value='';$('quick-preset-name').value='';
      renderSavedDesigns();
      flashSaved(btn,'تم حفظ التصميم لـ "'+trimmed+'" ✓','حفظ التصميم');
      return;
    }
    flashSaved(btn,'تم حفظ التصميم ✓',orig);
  };
  $('save-design-now').onclick=()=>doSaveNamed($('preset-name').value,$('save-design-now'),'حفظ التصميم الحالي');
  $('save-design-btn2').onclick=()=>doSaveNamed($('quick-preset-name').value,$('save-design-btn2'),'حفظ التصميم');
  $('save-preset-form').onsubmit=(e)=>{
    e.preventDefault();
    const d=activeEd();
    const nm=$('preset-name').value.trim()||[d.net,d.cData,d.cDays].filter(Boolean).join(' - ')||('تصميم '+(savedDesigns.length+1));
    doSaveNamed(nm,$('save-design-btn2'),'حفظ التصميم');
  };
  window.applyPreset=(id)=>{const p=savedDesigns.find(x=>x.id===id);if(!p)return;saveEd(JSON.parse(JSON.stringify(p.design)));syncDesignInputs();renderLibrary();renderPreviews();};
  window.startRenamePreset=(id)=>{editingPresetId=id;renderSavedDesigns();const inp=$('edit-preset-name');if(inp)inp.focus();};
  window.saveRenamePreset=(id)=>{const inp=$('edit-preset-name');const nm=inp?inp.value.trim():'';if(nm){savedDesigns=savedDesigns.map(x=>x.id===id?Object.assign({},x,{name:nm,at:new Date().toISOString()}):x);save('bsnet_s_saved_designs',savedDesigns);}editingPresetId=null;renderSavedDesigns();};
  window.updatePreset=(id)=>{savedDesigns=savedDesigns.map(x=>x.id===id?Object.assign({},x,{design:cloneD(),at:new Date().toISOString()}):x);save('bsnet_s_saved_designs',savedDesigns);saveEd(activeEd());renderSavedDesigns();};
  window.delPreset=(id)=>{savedDesigns=savedDesigns.filter(x=>x.id!==id);save('bsnet_s_saved_designs',savedDesigns);renderSavedDesigns();};
  function renderSavedDesigns(){
    $('saved-designs-list').innerHTML=savedDesigns.length?savedDesigns.map(p=>{
      if(editingPresetId===p.id){
        return '<div class="box-soft" style="display:flex;gap:6px;align-items:center"><input id="edit-preset-name" type="text" dir="auto" value="'+esc(p.name)+'" placeholder="مثال: أبو 300 أو أبو 500"/><button type="button" class="btn btn-primary btn-sm" onclick="saveRenamePreset(\\''+esc(p.id)+'\\')">حفظ</button><button type="button" class="btn btn-outline btn-sm" onclick="editingPresetId=null;renderSavedDesigns()">إلغاء</button></div>';
      }
      return '<div class="box-soft row between"><div><strong>'+esc(p.name)+'</strong><div style="font-size:11px;color:var(--muted)">'+esc([p.design.net,p.design.cData,p.design.cDays,p.design.cHours,p.design.cPrice].filter(Boolean).join(' · ')||'تصميم مخصص')+'</div></div><div class="row"><button type="button" class="btn btn-primary btn-sm" onclick="applyPreset(\\''+esc(p.id)+'\\')">تطبيق</button><button type="button" class="btn btn-outline btn-sm" onclick="startRenamePreset(\\''+esc(p.id)+'\\')">الاسم</button><button type="button" class="btn btn-outline btn-sm" onclick="updatePreset(\\''+esc(p.id)+'\\')">تحديث</button><button type="button" class="btn btn-danger btn-sm" onclick="delPreset(\\''+esc(p.id)+'\\')">حذف</button></div></div>';
    }).join(''):'<div style="font-size:12px;color:var(--muted)">لا توجد تصاميم محفوظة بأسماء بعد.</div>';
  }

  function renderAll(){renderPkgs();renderLibrary();syncDesignInputs();renderQuickPkgChips();renderPreviews();renderHist();renderCardsStatus();renderNeighbors();renderSavedDesigns();}
})();
</script>
</body>
</html>`;

  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'BS.NET.html';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
