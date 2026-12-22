
import { createClient } from '@supabase/supabase-js'

let username = '';

const SUPABASE_URL = 'https://xxyogpowlftbrhefkuke.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_C3b3_Dx7uYvfrcWySOBM3w_h7edpK8U';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const ADMIN_USERNAME = 'admin7825';

export function handleLogin() {
  username = document.getElementById('username').value.trim();
  if (!username) return;



  if (username === ADMIN_USERNAME) {
    console.log('అడ్మిన్ లాగిన్ అయింది');
  }

  document.getElementById('login').style.display = 'none';
  document.getElementById('chat').style.display = 'block';
}

window.handleLogin = handleLogin;

export async function sendMessage(roomId, content) {
  if (!supabase.auth.getUser()) {
    
    throw new Error('Not authenticated');
  }

  return supabase
    .from('messages')
    .insert({
      room_id: roomId,
      content: content,
      sender_name: username
    });
}

export function subscribeToRoom(roomId, onMessageCallback) {
  return supabase
    .channel(`room_${roomId}`)
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'messages',
      filter: `room_id=eq.${roomId}`
    }, payload => {
      onMessageCallback(payload.new);
    })
    .subscribe();
}



