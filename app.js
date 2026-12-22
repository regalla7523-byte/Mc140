import { createClient } from '@supabase/supabase-js'
export const supabase = createClient('https://xxyogpowlftbrhefkuke.supabase.co', 'sb_publishable_C3b3_Dx7uYvfrcWySOBM3w_h7edpK8U');
export async function sendMessage(roomId: string, content: string) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  return supabase
    .from('messages')
    .insert({
      room_id: roomId,
      sender_id: user.id,
      content
    })
    .select()
    .single();
}

export function subscribeToRoom(roomId: string, onMessage: (msg: any) => void) {
  return supabase
    .channel(`room:${roomId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: \`room_id=eq.\${roomId}\`
      },
      (payload) => onMessage(payload.new)
    )
    .subscribe();
}Admin Check & Controls (admin7825)
​Add to app.js.txt below subscribeToRoom
​const ADMIN_USERNAME = 'admin7825';
​export function isAdmin(user) {
return user?.user_metadata?.username === ADMIN_USERNAME || user?.role === 'admin';
}
​export async function getCurrentUserWithRole() {
const { data: { user } } = await supabase.auth.getUser();
return user ? { user, admin: isAdmin(user) } : { user: null, admin: false };
}
​export async function deleteMessageAsAdmin(messageId) {
const { data: { user } } = await supabase.auth.getUser();
if (!isAdmin(user)) throw new Error('Admin access required');
return supabase.from('messages').delete().eq('id', messageId);
}


