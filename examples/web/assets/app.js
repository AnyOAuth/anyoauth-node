import * as anyoauth from './sdk/index.js';

document.querySelector('#google').onclick=()=>anyoauth.startLogin('google');
document.querySelector('#github').onclick=()=>anyoauth.startLogin('github');
document.querySelector('#logout').onclick=async()=>{await anyoauth.logout();window.location.assign('/');};

try {
  const profile=await anyoauth.getProfile();
  document.querySelector('#signed-out').hidden=Boolean(profile);
  document.querySelector('#signed-in').hidden=!profile;
  document.querySelector('#message').textContent=profile?'You are signed in.':'Choose Google or GitHub to sign in.';
  if(profile)document.querySelector('#profile').textContent=JSON.stringify(profile,null,2);
  if(!profile && new URLSearchParams(window.location.search).has('auth_error'))document.querySelector('#message').textContent='Login did not complete. Please try again.';
}catch{document.querySelector('#message').textContent='Could not read your session. Refresh to try again.';}
