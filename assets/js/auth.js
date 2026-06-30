(function(){
  const API_BASE = localStorage.getItem('betproApiBase') || 'http://127.0.0.1:3000/api';
  const form=document.querySelector('form');
  const error=document.querySelector('.error');
  if(!form) return;

  async function apiAuth(path,payload){
    const response = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const json = await response.json().catch(()=>({}));
    if(!response.ok){
      const err = new Error(json.error || 'Request failed');
      err.status = response.status;
      throw err;
    }
    return json;
  }

  form.addEventListener('submit',function(e){
    e.preventDefault();
    const data=new FormData(form);
    error.textContent='';
    if(!form.checkValidity()){
      error.textContent='Please complete every required field correctly.';
      form.reportValidity();
      return;
    }
    if(document.body.dataset.auth==='signup'&&data.get('password')!==data.get('confirmPassword')){ error.textContent='Passwords do not match.'; return; }
    if(document.body.dataset.auth==='signup'&&!data.get('terms')){ error.textContent='Please accept the Terms and Privacy Policy.'; return; }
    const mode = document.body.dataset.auth;
    const payload = mode==='signup'
      ? {
          name: String(data.get('name')||'').trim(),
          email: String(data.get('email')||'').trim(),
          phone: String(data.get('phone')||'').trim(),
          password: String(data.get('password')||'')
        }
      : {
          email: String(data.get('email')||'').trim(),
          password: String(data.get('password')||'')
        };

    const endpoint = mode==='signup' ? '/auth/signup' : '/auth/login';

    apiAuth(endpoint,payload)
      .then(result=>{
        localStorage.setItem('loggedIn','true');
        if(result.token) localStorage.setItem('authToken',result.token);
        if(result.user?.name) localStorage.setItem('username',result.user.name);
        if(typeof result.user?.balance==='number') localStorage.setItem('balance',JSON.stringify(result.user.balance));
        window.location.href='dashboard.html';
      })
      .catch((err)=>{
        // Keep demo mode only when backend is unavailable.
        if(err?.message && String(err.message).toLowerCase().includes('failed to fetch')){
          localStorage.setItem('loggedIn','true');
          if(data.get('name')) localStorage.setItem('username',data.get('name'));
          window.location.href='dashboard.html';
          return;
        }
        error.textContent = err?.message || 'Authentication failed.';
      });
  });
})();
