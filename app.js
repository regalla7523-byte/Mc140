// MC one four zero — Firebase + WebRTC starter.
// Add your Firebase web config below, then follow README.md.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, doc, setDoc, getDoc, collection, addDoc, query, where, orderBy, onSnapshot, updateDoc, serverTimestamp, getDocs } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "PASTE_API_KEY",
  authDomain: "PASTE_PROJECT.firebaseapp.com",
  projectId: "PASTE_PROJECT_ID",
  storageBucket: "PASTE_PROJECT.appspot.com",
  messagingSenderId: "PASTE_SENDER_ID",
  appId: "PASTE_APP_ID"
};
// Set this to the UID of the admin account created manually in Firebase Authentication.
const ADMIN_UID = "regalla7523@gmail.com";
const app = initializeApp(firebaseConfig), auth = getAuth(app), db = getFirestore(app);
const $ = id => document.getElementById(id);
let mode="login", currentUser=null, profile=null, stopMessages=null, stopCalls=null, peer=null, localStream=null, activeCallId=null;

$("loginTab").onclick=()=>setMode("login"); $("registerTab").onclick=()=>setMode("register");
function setMode(m){mode=m;$("loginTab").classList.toggle("active",m==="login");$("registerTab").classList.toggle("active",m==="register");$("authButton").textContent=m==="login"?"Login":"Request account";$("authMessage").textContent="";}
function emailFor(name){return name.trim().toLowerCase()+"@mc140.invalid";}
$("authButton").onclick=async()=>{
 const name=$("username").value.trim(), pass=$("password").value;
 if(!/^[a-zA-Z0-9_.-]{3,24}$/.test(name)){return say("Username 3–24 అక్షరాలు; letters/numbers/._- మాత్రమే.");}
 if(pass.length<8){return say("Password కనీసం 8 అక్షరాలు ఉండాలి.");}
 try{
  if(mode==="register"){
   const c=await createUserWithEmailAndPassword(auth,emailFor(name),pass);
   await setDoc(doc(db,"users",c.user.uid),{username:name,status:"pending",voiceAllowed:false,videoAllowed:false,createdAt:serverTimestamp()});
   await signOut(auth); say("రిక్వెస్ట్ పంపబడింది. Admin అనుమతి కోసం వేచి ఉండండి.");
  }else{await signInWithEmailAndPassword(auth,emailFor(name),pass);}
 }catch(e){say(friendly(e));}
};
function say(t){$("authMessage").textContent=t;}
function friendly(e){return e.code?.replace("auth/","").replaceAll("-"," ")||e.message;}
onAuthStateChanged(auth,async u=>{
 currentUser=u;
 if(!u){$("auth").classList.remove("hidden");$("app").classList.add("hidden");return;}
 try{
  const snap=await getDoc(doc(db,"users",u.uid)); profile=snap.data();
  if(!profile || (u.uid!==ADMIN_UID && profile.status!=="approved")){await signOut(auth);say("నీ అకౌంట్ ఇంకా Admin approve చేయలేదు.");return;}
  $("auth").classList.add("hidden");$("app").classList.remove("hidden");
  const admin=u.uid===ADMIN_UID;
  $("welcome").textContent=admin?"Admin":"@"+profile.username;$("roleLabel").textContent=admin?"Admin account":"Private user";
  $("adminPanel").classList.toggle("hidden",!admin);
  $("chatPanel").classList.toggle("hidden",admin);
  if(admin)watchAdmin();else startUser();
 }catch(e){say(friendly(e));}
});
$("logout").onclick=()=>signOut(auth);

function watchAdmin(){
 onSnapshot(query(collection(db,"users"),where("status","==","pending")),s=>{
  $("requests").innerHTML="";s.forEach(d=>{const p=d.data();const el=document.createElement("div");el.className="item";el.innerHTML=`<span>${escapeHtml(p.username)}</span><span><button data-ok>Accept</button><button data-no>Decline</button></span>`;el.querySelector("[data-ok]").onclick=()=>updateDoc(d.ref,{status:"approved"});el.querySelector("[data-no]").onclick=()=>updateDoc(d.ref,{status:"rejected"});$("requests").append(el);});
 });
 onSnapshot(query(collection(db,"users"),where("status","==","approved")),s=>{
  $("users").innerHTML="";s.forEach(d=>{if(d.id===ADMIN_UID)return;const p=d.data();const el=document.createElement("div");el.className="item";el.innerHTML=`<span>${escapeHtml(p.username)}</span><span><button data-v>${p.voiceAllowed?"Voice ✓":"Allow voice"}</button><button data-c>${p.videoAllowed?"Video ✓":"Allow video"}</button><button data-r>Remove</button></span>`;el.querySelector("[data-v]").onclick=()=>updateDoc(d.ref,{voiceAllowed:!p.voiceAllowed});el.querySelector("[data-c]").onclick=()=>updateDoc(d.ref,{videoAllowed:!p.videoAllowed});el.querySelector("[data-r]").onclick=()=>updateDoc(d.ref,{status:"blocked"});$("users").append(el);});
 });
 // Admin inbox: users send messages to the admin. Click a sender to open their thread.
 onSnapshot(query(collection(db,"messages"),where("adminUid","==",ADMIN_UID),orderBy("createdAt","desc")),s=>{
  const senders=[...new Set(s.docs.map(x=>x.data().senderUid))];
  $("users").insertAdjacentHTML("afterbegin",`<p class="muted">Inbox sender IDs: ${senders.map(escapeHtml).join(", ")||"No messages yet"}</p>`);
 });
}
function startUser(){
 $("chatUser").textContent="నీ మెసేజ్‌లు Admin‌కు మాత్రమే వెళ్తాయి.";
 const q=query(collection(db,"messages"),where("senderUid","==",currentUser.uid),orderBy("createdAt"));
 stopMessages=onSnapshot(q,s=>{renderMessages(s.docs.map(d=>d.data()));});
 $("sendForm").onsubmit=async e=>{e.preventDefault();const body=$("messageInput").value.trim();if(!body)return;await addDoc(collection(db,"messages"),{senderUid:currentUser.uid,adminUid:ADMIN_UID,body,createdAt:serverTimestamp(),read:false});$("messageInput").value="";};
 $("voiceBtn").onclick=()=>requestCall("voice");$("videoBtn").onclick=()=>requestCall("video");
 watchUserCalls();
}
function renderMessages(items){$("messages").innerHTML="";items.forEach(m=>{const el=document.createElement("div");el.className="bubble mine";el.textContent=m.body+"  ✓";$("messages").append(el);});$("messages").scrollTop=$("messages").scrollHeight;}
async function requestCall(type){
 const allowed=type==="voice"?profile.voiceAllowed:profile.videoAllowed;
 if(!allowed){$("callStatus").textContent="Admin ఇంకా ఈ కాల్‌కు permission ఇవ్వలేదు.";return;}
 const r=await addDoc(collection(db,"calls"),{callerUid:currentUser.uid,adminUid:ADMIN_UID,type,status:"ringing",createdAt:serverTimestamp()});
 activeCallId=r.id;$("callStatus").textContent="Call request పంపబడింది. Admin response కోసం వేచి ఉండండి.";
}
function watchUserCalls(){
 stopCalls=onSnapshot(query(collection(db,"calls"),where("callerUid","==",currentUser.uid),orderBy("createdAt","desc")),s=>{
  const c=s.docs[0];if(c){const d=c.data();$("callStatus").textContent=d.status==="declined"?"Call declined":d.status==="accepted"?"Call accepted — WebRTC connection setup is required.":d.status==="ringing"?"Waiting for Admin…":d.status;}
 });
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
setMode("login");
