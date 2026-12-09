export const dynamic="force-dynamic";
const html=String.raw`<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="description" content="تسجيل الدخول إلى أوفر أتيليه">
<title>تسجيل الدخول | Offer Atelier</title>
<style>
:root{font:16px/1.5 system-ui,"Segoe UI",Tahoma,Arial,sans-serif;color:#142625;background:#edf2ef;--green:#08483c;--ink:#142625;--muted:#4e605b;--line:#d7e1dc}
*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;grid-template-rows:auto 1fr auto;background:radial-gradient(ellipse at 50% 38%,#f8faf8 10%,transparent 74%)}
button,input{font:inherit}button{cursor:pointer}button:focus-visible,input:focus-visible{outline:2px solid #007a60;outline-offset:3px}[hidden]{display:none!important}
.top,.foot{width:min(100% - 40px,1160px);margin-inline:auto;display:flex;align-items:center;justify-content:space-between}.top{padding-block:22px;border-bottom:1px solid var(--line)}
.brand{display:inline-flex;align-items:center;gap:10px;font-size:1.125rem;font-weight:750;letter-spacing:-.035em;direction:ltr}.mark{width:32px;height:32px;border-radius:9px;background:var(--green);color:#fff;display:grid;place-items:center}
.tag{font-size:.8125rem;color:var(--muted);border:1px solid var(--line);padding:4px 10px;border-radius:5px;white-space:nowrap}
main{display:grid;place-items:center;padding:32px 16px}.card{width:min(100%,460px);border:1px solid var(--line);background:#fff;border-radius:22px;padding:34px;box-shadow:0 18px 50px #103c2b0c}
h1{margin:0 0 5px;font-size:clamp(1.65rem,5vw,2rem);line-height:1.35;letter-spacing:-.025em}.sub{margin:0;color:var(--muted)}.intro{margin-bottom:22px}
.switch{display:grid;grid-template-columns:1fr 1fr;gap:3px;background:#edf3ef;border-radius:10px;padding:4px;margin-bottom:23px}
.switch button{border:0;background:transparent;color:var(--muted);font-weight:650;padding:9px;border-radius:7px}.switch [aria-pressed=true]{color:var(--green);background:#fff;box-shadow:0 1px 4px #133f2b20}
.field{margin-bottom:15px}.field label{display:block;font-weight:650;font-size:.94rem;margin-bottom:5px}.field input{width:100%;border:1px solid #bfcfc7;color:var(--ink);border-radius:8px;background:#fff;min-height:47px;padding:10px 12px}.field input::placeholder{color:#687871}.pw{position:relative}.pw input{padding-right:76px}.pw button{position:absolute;right:3px;top:3px;bottom:3px;min-width:65px;border:0;border-radius:6px;background:transparent;color:var(--green);font-weight:700;font-size:.875rem}.pw button:hover{background:#eef5f1}
.options{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px 14px;margin:-1px 0 18px;font-size:.875rem}
.remember{display:inline-flex;align-items:center;gap:7px;min-height:40px}.remember input{accent-color:var(--green);width:17px;height:17px;margin:0}
.link{padding:8px 0;border:0;background:transparent;color:var(--green);font-weight:650;min-height:38px}.link:hover{text-decoration:underline}
.primary{display:block;width:100%;min-height:47px;border:0;background:var(--green);color:#fff;border-radius:9px;font-weight:750}.primary:hover{background:#0c594a}
.result{margin:14px 0 0;padding:10px 12px;border-radius:8px;background:#edf6f0;color:#064739;font-size:.9rem}
.tools{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 12px;border-top:1px solid #e8efeb;margin-top:19px;padding-top:8px;color:var(--muted);font-size:.8125rem}.tools .link{font-size:.8125rem}
.foot{justify-content:center;text-align:center;color:var(--muted);border-top:1px solid var(--line);padding-block:14px;font-size:.875rem}
@media(max-width:480px){.top,.foot{width:calc(100% - 32px)}.top{padding-block:15px}main{padding:22px 12px}.card{padding:23px 18px;border-radius:16px}.brand{font-size:1rem}.intro{margin-bottom:17px}.switch{margin-bottom:18px}.foot{font-size:.8125rem}}
</style>
</head>
<body>
<header class="top"><div class="brand" lang="en"><span class="mark" aria-hidden="true"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M3 20h18M5 20V9l7-4v15m0 0V3l7 4v13M8 12v2m0 2v2m7-8v2m0 2v2"/></svg></span>Offer Atelier</div><span class="tag">مساحة العمل</span></header>
<main>
<section class="card" aria-labelledby="title">
<div class="intro"><h1 id="title">تسجيل الدخول</h1><p class="sub" id="subtitle">ادخل على مساحة عمل العروض.</p></div>
<nav class="switch" id="switcher" aria-label="طريقة الدخول"><button type="button" data-mode="login" aria-pressed="true">تسجيل الدخول</button><button type="button" data-mode="register" aria-pressed="false">إنشاء حساب</button></nav>
<form id="entry" method="post" action="/api/workspace-account">
<div class="field" id="nameField" hidden><label for="fullName">الاسم الكامل</label><input id="fullName" autocomplete="name" placeholder="الاسم الأول واسم العائلة" disabled></div>
<div class="field"><label for="email">البريد الإلكتروني</label><input id="email" type="email" autocomplete="username" dir="ltr" placeholder="name@example.com" required></div>
<div class="field" id="passwordField"><label for="pass">كلمة السر</label><div class="pw"><input id="pass" type="password" autocomplete="current-password" dir="ltr" required><button type="button" id="toggle" aria-controls="pass" aria-pressed="false">إظهار</button></div></div>
<div class="options" id="loginOptions"><label class="remember"><input type="checkbox" id="remember">خليك فاكرني ٣٠ يوم</label><button type="button" class="link" data-mode="forgot">نسيت كلمة السر؟</button></div>
<button class="primary" id="submit" type="submit">تسجيل الدخول</button>
<p class="result" id="notice" role="status" hidden></p>
</form>
<div class="tools" id="back" hidden><button type="button" class="link" data-mode="login">رجوع لتسجيل الدخول</button></div>
</section>
</main>
<footer class="foot">العملاء يفتحوا لينك الأوفر من غير تسجيل دخول.</footer>
<script src="/workspace-login.js" defer></script>
</body>
</html>
`;
export function GET(){return new Response(html,{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"private,no-store","Content-Security-Policy":"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff","X-Robots-Tag":"noindex"}});}
