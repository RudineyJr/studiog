let sessionReady = false;
let pendingSaves = 0;
let sessionVersion = 0;
let loginBusy = false;

function clearPrivateState(){
  alunas = []; pagamentos = []; gastos = []; presencas = {};
  ['sg_alunas','sg_pags','sg_gastos','sg_presencas'].forEach(k=>{
    try { localStorage.removeItem(k); } catch(e) {}
  });
  document.querySelectorAll('.overlay').forEach(el=>el.classList.remove('open'));
  document.querySelectorAll('#app .content .screen').forEach(el=>{
    // Remove rendered personal information as well as hiding the application.
    el.querySelectorAll('[id$="-list"], #aniv-home, #fin-gastos-list').forEach(list=>list.textContent='');
  });
  document.getElementById('det-content').textContent = '';
  document.getElementById('pay-aluna').textContent = '';
  document.querySelectorAll('.overlay input').forEach(el=>el.value='');
}

function showAuth(message){
  document.getElementById('app').hidden = true;
  document.getElementById('auth-screen').hidden = false;
  document.getElementById('auth-message').textContent = message;
  const user = REMOTE_STORAGE.auth && REMOTE_STORAGE.auth.currentUser;
  document.getElementById('auth-account').textContent = user ? user.email + '\nIdentificador: ' + user.uid : '';
  document.getElementById('auth-signout').hidden = !user;
  document.getElementById('auth-retry').hidden = !user;
  document.getElementById('google-login').hidden = !!user;
}

async function loginWithGoogle(){
  if(loginBusy || !REMOTE_STORAGE.auth) return;
  loginBusy = true;
  const button = document.getElementById('google-login');
  button.disabled = true;
  const provider = new firebase.auth.GoogleAuthProvider();
  provider.setCustomParameters({prompt:'select_account'});
  try {
    // Start directly in the click handler so Safari allows the popup.
    await REMOTE_STORAGE.auth.signInWithPopup(provider);
  } catch(e) {
    showAuth(e.code === 'auth/popup-blocked'
      ? 'Permita a janela de login no Safari e tente novamente.'
      : e.code === 'auth/popup-closed-by-user'
        ? 'Login cancelado. Toque para tentar novamente.'
        : 'Não foi possível entrar com Google. Verifique a conexão e a configuração do Firebase.');
    console.warn('Google login:', e.code);
  } finally { loginBusy = false; button.disabled = false; }
}

async function openAuthorizedSession(user){
  const version = ++sessionVersion;
  sessionReady = false;
  showAuth(user ? 'Verificando seu acesso…' : 'Entre com sua conta Google para acessar o estúdio.');
  if(!user){ clearPrivateState(); return; }
  try {
    const token = await user.getIdTokenResult();
    if(token.claims.firebase.sign_in_provider !== 'google.com') throw new Error('Google obrigatório.');
    const access = await REMOTE_STORAGE.db.ref('studio_g_access/' + user.uid).once('value');
    if(version !== sessionVersion) return;
    if(access.val() !== true){
      clearPrivateState();
      showAuth('Esta conta ainda não está autorizada. Use o identificador abaixo na configuração de acesso.');
      return;
    }
    await loadRemoteState();
    if(version !== sessionVersion){ clearPrivateState(); return; }
    sessionReady = true;
    document.getElementById('auth-screen').hidden = true;
    document.getElementById('app').hidden = false;
    document.getElementById('logout-btn').style.display = '';
    document.getElementById('sync-status').textContent = 'Conectado ao Firebase';
    goScreen(state.screen, Math.max(0, ['home','alunas','mens','financeiro','aniv'].indexOf(state.screen)));
  } catch(e) {
    if(version !== sessionVersion) return;
    clearPrivateState();
    showAuth('Não foi possível carregar os dados. Verifique sua conexão e sua autorização e tente novamente.');
    console.warn('Session:', e.code || e.message);
  }
}

async function logout(){
  if(pendingSaves){ alert('Aguarde a confirmação das gravações antes de sair.'); return; }
  sessionReady = false;
  ++sessionVersion;
  clearPrivateState();
  showAuth('Saindo…');
  try { await REMOTE_STORAGE.auth.signOut(); }
  catch(e){ showAuth('Não foi possível sair. Tente novamente.'); }
}

async function initAuthentication(){
  showAuth('Preparando acesso seguro…');
  try {
    if(!REMOTE_STORAGE.db || typeof firebase.auth !== 'function') throw new Error('SDK indisponível.');
    REMOTE_STORAGE.auth = firebase.auth();
    await REMOTE_STORAGE.auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
    REMOTE_STORAGE.auth.onAuthStateChanged(openAuthorizedSession, ()=>{
      sessionReady = false; clearPrivateState(); showAuth('Não foi possível verificar a sessão.');
    });
  } catch(e){ showAuth('Não foi possível iniciar o login. Verifique a conexão e recarregue a página.'); }
}
