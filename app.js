



import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://xxyogpowlftbrhefkuke.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_C3b3_Dx7uYvfrcWySOBM3w_h7edpK8U';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let username = '';
let currentRoom = 'general';
let roomChannel = null;

const ADMIN_USERNAME = 'admin7825';

function appendMessage(msg) {
  const messagesEl = document.getElementById('messages');
  if (!messagesEl) return;
  const item = document.createElement('div');
  item.className = 'message';
  const sender = msg.username || 'Unknown';
  const text = msg.content || '';
  item.textContent = `${sender}: ${text}`;
  messagesEl.appendChild(item);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

export function subscribeToRoom(roomId) {
  if (roomChannel) {
    supabase.removeChannel(roomChannel);
    roomChannel = null;
  }
  currentRoom = roomId;
  roomChannel = supabase
    .channel(`room:${roomId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: "room_id=eq." + roomId
      },
      (payload) => {
        if (payload && payload.new) {
          appendMessage(payload.new);
        }
      }
    )
    .subscribe((status) => {
      console.log('Realtime subscription status:', status);
    });
}

export async function sendMessage(text) {
  const input = document.getElementById('messageInput');
  const content = (text !== undefined ? text : (input ? input.value : '')).trim();
  if (!content || !username) return;

  const { error } = await supabase.from('messages').insert([
    {
      room_id: currentRoom,
      username: username,
      content: content,
    }
  ]);

  if (error) {
    console.error('Failed to send message:', error.message);
    return;
  }

  if (input && text === undefined) {
    input.value = '';
  }
}

export function handleLogin() {
  const usernameInput = document.getElementById('username');
  if (!usernameInput) return;
  const value = usernameInput.value.trim();
  if (!value) return;

  username = value;

  if (username === ADMIN_USERNAME) {
    console.log('Admin logged in');
  }

  const loginEl = document.getElementById('login');
  const chatEl = document.getElementById('chat');
  if (loginEl) loginEl.style.display = 'none';
  if (chatEl) chatEl.style.display = 'block';

  subscribeToRoom(currentRoom);
}

document.addEventListener('DOMContentLoaded', () => {
  const loginButton = document.getElementById('loginButton');
  if (loginButton) {
    loginButton.addEventListener('click', handleLogin);
  }
  const sendButton = document.getElementById('sendButton');
  if (sendButton) {
    sendButton.addEventListener('click', () => sendMessage());
  }
});
