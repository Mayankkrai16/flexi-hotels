// Clear confirmation fragments before loading the rest of the page.
if(location.hash)history.replaceState(null,'','login.html');
function loginPage(configured){
  const msg=$('#notice'),form=$('#credentials'),pass=$('#password'),confirm=$('#confirm');
  const email=$('#email'),code=$('#code'),submit=$('#submitLogin'),mode=$('#switchLogin');
  msg.textContent='';
  if(account){
    $('#heading').textContent='Your account';
    $('#intro').textContent=account.email;
    $('#profile').hidden=false;
    $('#guest').textContent='Back to home';
    $('#logout').onclick=async()=>{
      try{await authRequest('logout',{});location.replace('index.html')}
      catch{msg.textContent='Could not log out. Please retry.'}
    };
    return;
  }
  if(!configured){
    $('#heading').textContent='Guest access';
    $('#intro').textContent='Sign-in is unavailable. You can still search and compare hotels.';
    return;
  }
  let action='login';
  const screens={
    login:['Welcome back','Log in to see your saved hotels on this browser.','Log in →'],
    signup:['Create an account','Keep your saved hotels separate on this browser.','Create account →'],
    recover:['Forgot password?','Enter your account email to request a reset code.','Email me a code →'],
    reset:['Reset password','If an account exists, check your email for a one-time code.','Save new password →']
  };
  function reveal(button,show){
    const field=document.getElementById(button.dataset.show);
    field.type=show?'text':'password';
    button.textContent=show?'Hide':'Show';
    button.setAttribute('aria-label',button.textContent+(field===pass?' password':' confirmation password'));
  }
  const toggles=$$('[data-show]');
  toggles.forEach(b=>b.onclick=()=>reveal(b,document.getElementById(b.dataset.show).type==='password'));
  function check(){
    const checks=passwordChecks(pass.value);
    const items=checks.map(([ok,label],i)=>{
      const row=document.createElement('li');
      row.textContent=label;
      row.className=ok?'met':'';
      row.setAttribute('aria-label',label+(ok?' met':' required'));
      row.hidden=i===5&&ok;
      return row;
    });
    $('#rules').replaceChildren(...items);
    const same=pass.value===confirm.value;
    $('#match').textContent=!confirm.value?'':same?'Passwords match':'Passwords do not match';
    $('#match').className=same?'met':'';
    return checks.every(([ok])=>ok)&&same;
  }
  pass.oninput=confirm.oninput=()=>{if(!confirm.disabled)check()};
  function screen(next,focus=true){
    action=next;
    const creating=next==='signup'||next==='reset';
    const [title,info,label]=screens[next];
    $('#heading').textContent=title;$('#intro').textContent=info;submit.textContent=label;
    document.title=title+' · Flexi Hotels';
    msg.textContent='';pass.value=confirm.value=code.value='';
    toggles.forEach(b=>reveal(b,false));
    code.required=next==='reset';
    code.disabled=$('#codeRow').hidden=!code.required;
    pass.disabled=$('#passRow').hidden=next==='recover';
    pass.autocomplete=creating?'new-password':'current-password';
    $('#passLabel').textContent=next==='reset'?'New password':'Password';
    confirm.required=creating;
    confirm.disabled=$('#newFields').hidden=!creating;
    if(creating){pass.setAttribute('aria-describedby','rules');check()}
    else pass.removeAttribute('aria-describedby');
    $('#forgot').hidden=next!=='login';$('#resend').hidden=next!=='reset';
    mode.textContent=next==='login'?'Create an account':'Back to log in';
    if(focus)$('#heading').focus();
  }
  mode.onclick=()=>screen(action==='login'?'signup':'login');
  $('#forgot').onclick=$('#resend').onclick=()=>screen('recover');
  form.onsubmit=async e=>{
    e.preventDefault();
    if($('#fields').disabled)return;
    const fields={email:email.value.trim()};
    if(!pass.disabled)fields.password=pass.value;
    if(!confirm.disabled){
      if(!check()){
        msg.textContent='Meet the password requirements and enter the same password twice.';
        (passwordChecks(pass.value).every(([ok])=>ok)?confirm:pass).focus();
        return;
      }
      fields.confirm=confirm.value;
    }
    if(!code.disabled)fields.code=code.value;
    $('#fields').disabled=true;msg.textContent='Please wait…';
    try{
      await authRequest(action,fields);
      if(action==='login')location.replace('index.html');
      if(action==='signup'){screen('login');msg.textContent='Check your inbox for a confirmation link. If already registered, log in.'}
      else if(action==='recover')screen('reset');
      else if(action==='reset'){screen('login');msg.textContent='Password updated. Log in with your new password.'}
    }catch(err){msg.textContent=err.message}
    finally{$('#fields').disabled=false}
  };
  form.hidden=false;screen('login',false);
}
