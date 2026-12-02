// ELITESTAR AI - v1.0 - Powered by Gemini + Firebase
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInAnonymously, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, addDoc, query, where, orderBy, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyC6Yxm8F-U3-h0jngg6474UJNF5mONLH-Q",
  authDomain: "elitestar-ai.firebaseapp.com",
  projectId: "elitestar-ai",
  storageBucket: "elitestar-ai.firebasestorage.app",
  messagingSenderId: "252636542895",
  appId: "1:252636542895:web:625e31e09232d466c2e15a"
};
const GEMINI_KEY = "AIzaSyC6Yxm8F-U3-h0jngg6474UJNF5mONLH-Q";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let currentUser = null;
let currentChatId = null;

async function initAI(){
  await signInAnonymously(auth);
  onAuthStateChanged(auth, (user)=>{
    currentUser = user;
    if(user) loadChats();
  });
  setupUI();
}

function setupUI(){
  const sendBtn = document.getElementById('sendBtn');
  const input = document.getElementById('chatInput');
  if(!sendBtn) return;
  sendBtn.onclick = ()=> sendMessage();
  input.onkeydown = (e)=>{ if(e.key==='Enter') sendMessage(); };
  document.getElementById('newChatBtn').onclick = ()=> startNewChat();
}

function startNewChat(){
  currentChatId = 'chat_' + Date.now();
  document.getElementById('chatMessages').innerHTML = '';
  document.getElementById('chatTitle').innerText = 'New Chat';
}

async function sendMessage(){
  const input = document.getElementById('chatInput');
  const text = input.value.trim();
  if(!text) return;
  if(!currentChatId) startNewChat();
  addBubble(text, 'user');
  input.value = '';
  await addDoc(collection(db, 'chats'), {
    userId: currentUser.uid,
    chatId: currentChatId,
    role: 'user',
    text: text,
    createdAt: serverTimestamp()
  });
  const thinking = addBubble('EliteStar is thinking...', 'ai');
  try{
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_KEY}`, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({
        contents: [{parts: [{text: `You are EliteStar AI, a smart, helpful, friendly assistant for EliteStar business. Answer clearly, in simple English, help with business, coding, school, life. User: ${text}` }]}]
      })
    });
    const data = await res.json();
    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || "Sorry, I could not think. Try again.";
    thinking.innerText = reply;
    await addDoc(collection(db, 'chats'), {
      userId: currentUser.uid,
      chatId: currentChatId,
      role: 'ai',
      text: reply,
      createdAt: serverTimestamp()
    });
  }catch(e){
    thinking.innerText = "Network error, check internet and try again.";
  }
}

function addBubble(text, who){
  const box = document.getElementById('chatMessages');
  const div = document.createElement('div');
  div.className = 'bubble ' + who;
  div.innerText = text;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
  return div;
}

function loadChats(){
  const q = query(collection(db, 'chats'), where('userId','==', currentUser.uid), orderBy('createdAt','asc'));
  onSnapshot(q, (snap)=>{});
}

initAI();
