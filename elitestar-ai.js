// ELITESTAR AI - v1.5 - Always Sends
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInAnonymously, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, addDoc, query, where, orderBy, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getVertexAI, getGenerativeModel } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-vertexai.js";

const firebaseConfig = {
  apiKey: "AIzaSyC6Yxm8F-U3-h0jngg6474UJNF5mONLH-Q",
  authDomain: "elitestar-ai.firebaseapp.com",
  projectId: "elitestar-ai",
  storageBucket: "elitestar-ai.firebasestorage.app",
  messagingSenderId: "252636542895",
  appId: "1:252636542895:web:625e31e09232d466c2e15a"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
let model = null;
try {
  const vertexAI = getVertexAI(app);
  model = getGenerativeModel(vertexAI, { model: "gemini-2.5-flash" });
} catch(e) { console.log("Vertex init error:", e.message); }

let currentUser = null;
let currentChatId = 'chat_' + Date.now();

async function initAI(){
  setupUI();
  try {
    await signInAnonymously(auth);
  } catch(e) { console.log("Auth error:", e.message); }
  onAuthStateChanged(auth, (user) => {
    currentUser = user;
    if (user) loadChats();
  });
  // Fallback if auth never comes
  setTimeout(() => {
    if (!currentUser) currentUser = { uid: "guest_" + Date.now() };
  }, 3000);
}

function setupUI(){
  const sendBtn = document.getElementById('sendBtn');
  const input = document.getElementById('chatInput');
  if (!sendBtn || !input) {
    console.log("Buttons not found! Check HTML IDs");
    return;
  }
  sendBtn.onclick = () => sendMessage();
  input.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); sendMessage(); } };
  const newBtn = document.getElementById('newChatBtn');
  if (newBtn) newBtn.onclick = () => startNewChat();
  console.log("UI ready");
}

function startNewChat(){
  currentChatId = 'chat_' + Date.now();
  const box = document.getElementById('chatMessages');
  if (box) box.innerHTML = '';
  const title = document.getElementById('chatTitle');
  if (title) title.innerText = 'New Chat';
}

async function sendMessage(){
  console.log("Send clicked");
  const input = document.getElementById('chatInput');
  if (!input) { alert("chatInput not found"); return; }
  const text = input.value.trim();
  if (!text) return;
  if (!currentChatId) startNewChat();
  if (!currentUser) currentUser = { uid: "guest_" + Date.now() };
  addBubble(text, 'user');
  input.value = '';
  // Save user msg - don't block if Firestore fails
  try {
    await addDoc(collection(db, 'chats'), { userId: currentUser.uid, chatId: currentChatId, role: 'user', text: text, createdAt: serverTimestamp() });
  } catch(e) { console.log("Save user failed:", e.message); }
  const thinking = addBubble('EliteStar is thinking...', 'ai');
  try{
    if (!model) throw new Error("AI model not loaded - check Firebase AI Logic is enabled");
    const result = await model.generateContent(`You are EliteStar AI, smart, helpful, friendly. Answer clearly, simple English. User: ${text}`);
    const reply = result.response.text() || "No reply";
    thinking.innerText = reply;
    try {
      await addDoc(collection(db, 'chats'), { userId: currentUser.uid, chatId: currentChatId, role: 'ai', text: reply, createdAt: serverTimestamp() });
    } catch(e) { console.log("Save AI failed:", e.message); }
  } catch(e) {
    thinking.innerText = "Error: " + e.message;
  }
}

function addBubble(text, who){
  const box = document.getElementById('chatMessages');
  if (!box) { alert("chatMessages not found"); return null; }
  const div = document.createElement('div');
  div.className = 'bubble ' + who;
  div.innerText = text;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
  return div;
}

function loadChats(){
  try {
    const q = query(collection(db, 'chats'), where('userId', '==', currentUser.uid), orderBy('createdAt', 'asc'));
    onSnapshot(q, (snap) => { console.log("Chats:", snap.size); }, (err) => { console.log("loadChats:", err.message); });
  } catch(e) { console.log("loadChats error:", e.message); }
}

initAI();
