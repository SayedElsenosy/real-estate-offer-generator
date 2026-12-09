(() => {
  const $=id=>document.getElementById(id), form=$("entry"),name=$("fullName"),email=$("email"),pass=$("pass"),toggle=$("toggle"),submit=$("submit"),notice=$("notice");
  const query=new URLSearchParams(location.search), fragment=new URLSearchParams(location.hash.slice(1));
  let invite=fragment.get("activation")||"";
  let passwordLink=fragment.get("password")||"";
  if(location.hash)history.replaceState(null,"",location.pathname+location.search);
  let mode="login", busy=false;
  const copy={
    login:["تسجيل الدخول","ادخل على مساحة عمل العروض.","تسجيل الدخول"],
    register:["إنشاء حساب","اكتب بياناتك عشان تبدأ تستخدم السيستم.","إنشاء حساب"],
    claim:["تفعيل حساب الإدارة","اكتب اسمك واختار كلمة سر لحسابك.","تفعيل الحساب"],
    password:["اختار كلمة السر","اللينك ده للاستخدام مرة واحدة. اكتب كلمة سر جديدة لحسابك.","حفظ كلمة السر"],
    forgot:["استعادة كلمة السر","تواصل مع مسؤول السيستم علشان يساعدك تستعيد حسابك."],
  };
  const errors={slow:"محاولات كتير. جرّب تاني بعد شوية.",register:"ماقدرناش نسجّل الإيميل ده. لو عندك حساب، سجّل دخول.",credentials:"الإيميل أو كلمة السر مش صح.",invite:"لينك التفعيل منتهي أو اتستخدم قبل كده.",invalid:"راجع البيانات وحاول تاني.",unavailable:"الدخول مش متاح دلوقتي. جرّب تاني بعد شوية."};
  function reveal(show){pass.type=show?"text":"password";toggle.textContent=show?"إخفاء":"إظهار";toggle.setAttribute("aria-pressed",String(show));}
  function selectMode(next,focus=true){
    if(busy)return;
    if(mode==="claim"&&next!=="claim")invite="";
    if(mode==="password"&&next!=="password")passwordLink="";
    mode=next;
    const [title,subtitle,button]=copy[mode];
    const asksName=mode==="register"||mode==="claim", forgot=mode==="forgot";
    $("title").textContent=title;$("subtitle").textContent=subtitle;submit.textContent=button||"";
    $("nameField").hidden=!asksName;name.disabled=!asksName;name.required=asksName;
    email.parentElement.hidden=forgot||mode==="claim"||mode==="password";email.disabled=email.parentElement.hidden;email.required=!email.disabled;
    $("passwordField").hidden=forgot;pass.disabled=forgot;pass.required=!forgot;
    pass.autocomplete=asksName||mode==="password"?"new-password":"current-password";
    $("loginOptions").hidden=mode!=="login";$("switcher").hidden=forgot||mode==="claim"||mode==="password";$("back").hidden=!$("switcher").hidden;submit.hidden=forgot;
    document.querySelectorAll(".switch button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mode===mode)));
    pass.value="";notice.hidden=true;reveal(false);
    if(focus)(forgot?$("back").querySelector("button"):asksName?name:mode==="password"?pass:email).focus();
  }
  document.querySelectorAll("[data-mode]").forEach(b=>b.addEventListener("click",()=>selectMode(b.dataset.mode)));
  toggle.addEventListener("click",()=>reveal(pass.type==="password"));
  form.addEventListener("submit",async e=>{
    e.preventDefault();if(busy||mode==="forgot")return;
    const credential=pass.value, current=mode;
    const body=current==="register"?{mode,email:email.value,name:name.value,password:credential}:current==="claim"?{mode,token:invite,name:name.value,password:credential}:current==="password"?{mode,token:passwordLink,password:credential}:{mode,email:email.value,password:credential,remember:$("remember").checked};
    busy=true;submit.disabled=true;notice.hidden=true;
    try {
      const response=await fetch("/api/workspace-account",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store"});
      if(response.ok){pass.value="";invite="";passwordLink="";location.replace(current==="claim"||query.get("next")==="admin"?"/admin":"/studio");return;}
      const result=await response.json();
      notice.textContent=errors[result.error]||errors.unavailable;
    }catch{notice.textContent=errors.unavailable;}
    notice.hidden=false;busy=false;submit.disabled=false;
  });
  if(/^[A-Za-z0-9_-]{43}$/.test(invite))selectMode("claim",false);
  else if(/^[A-Za-z0-9_-]{43}$/.test(passwordLink))selectMode("password",false);
  else selectMode("login",false);
})();
