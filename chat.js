/* LiggaCuba Citas — Chat interno (chat.js)
 *
 * Módulo autocontenido. No tiene dependencias externas salvo las que ya
 * expone app.js: state, $, toast, tg, showPremium, screenStack.
 *
 * API pública:
 *   window.LiggaChat.open(matchId)          → abre el chat de un match
 *   window.LiggaChat.renderList(container)  → pinta la lista en el tab Matches
 *   window.LiggaChat.handleDeepLink(param)  → procesa startapp=chat_<matchId>
 *   window.LiggaChat.destroy()              → limpia timers al salir
 */
(function () {
  'use strict';

  // ── constantes ────────────────────────────────────────────────────────────
  // Límite free viene del backend. Fallback 8 por compatibilidad.
  let FREE_MSG_LIMIT = 8;
  const LOAD_LIMIT       = 40;     // mensajes por carga
  const SSE_RECONNECT_MS = 800;    // delay al reconectar el stream tras "done" o error

  // ── textos ────────────────────────────────────────────────────────────────
  const TX = {
    es: {
      loading: 'Cargando…', error: 'Ocurrió un error', send: 'Enviar',
      placeholder: 'Escribe un mensaje…', empty_chat: 'Aún no hay mensajes. ¡Di hola!',
      empty_list: 'Cuando hagas match con alguien aparecerá aquí para chatear.',
      match_event: '¡Es un match!', read: 'Visto',
      limit_title: 'Límite alcanzado',
      limit_text: 'Con el plan gratuito puedes enviar {n} mensajes por match. Mejora a Premium para escribir sin límite.',
      go_premium: 'Ver Premium', cancel: 'Cancelar',
      view_profile: 'Ver perfil', open_tg: 'Telegram', open_wa: 'WhatsApp',
      mute: 'Silenciar', unmute: 'Activar notificaciones', muted_label: 'Silenciado', report: 'Reportar', block: 'Bloquear', unmatch: 'Deshacer match', typing: 'escribiendo…', online: 'en línea', load_older: 'Cargar anteriores', match_card: '¡Es un match!', seen: 'Visto',
      unmatch_confirm: '¿Deshacer este match? Dejarás de chatear con esta persona.',
      block_confirm: '¿Bloquear a esta persona? No volverán a verse.',
      unmatched: 'Match eliminado', blocked: 'Usuario bloqueado',
      report_reason: 'Motivo del reporte', report_send: 'Enviar reporte', report_sent: 'Reporte enviado',
      r_fake: 'Perfil falso', r_inappropriate_photo: 'Foto inapropiada',
      r_harassment: 'Acoso o falta de respeto', r_minor: 'Parece menor de edad',
      r_scam: 'Estafa o spam', r_other: 'Otro motivo',
      back: 'Atrás', unread: '{n} sin leer', chat_closed: 'Este chat ya no está disponible.',
      msg_limit_banner: 'Llevas {n} de {max} mensajes gratuitos en este match.',
    },
    en: {
      loading: 'Loading…', error: 'Something went wrong', send: 'Send',
      placeholder: 'Write a message…', empty_chat: 'No messages yet. Say hi!',
      empty_list: 'When you match with someone they will appear here to chat.',
      match_event: "It's a match!", read: 'Seen',
      limit_title: 'Limit reached',
      limit_text: 'Free users can send {n} messages per match. Upgrade to Premium for unlimited messaging.',
      go_premium: 'See Premium', cancel: 'Cancel',
      view_profile: 'View profile', open_tg: 'Telegram', open_wa: 'WhatsApp',
      mute: 'Mute', unmute: 'Unmute', muted_label: 'Muted', report: 'Report', block: 'Block', unmatch: 'Remove match', typing: 'typing…', online: 'online', load_older: 'Load earlier', match_card: "It's a match!", seen: 'Seen',
      unmatch_confirm: 'Remove this match? You will stop chatting with this person.',
      block_confirm: 'Block this person? You will not see each other again.',
      unmatched: 'Match removed', blocked: 'User blocked',
      report_reason: 'Report reason', report_send: 'Send report', report_sent: 'Report sent',
      r_fake: 'Fake profile', r_inappropriate_photo: 'Inappropriate photo',
      r_harassment: 'Harassment or disrespect', r_minor: 'Looks underage',
      r_scam: 'Scam or spam', r_other: 'Other',
      back: 'Back', unread: '{n} unread', chat_closed: 'This chat is no longer available.',
      msg_limit_banner: 'You have sent {n} of {max} free messages in this match.',
    },
  };
  const C = (k, vars) => {
    const lang = (typeof state !== 'undefined' && state.language === 'en') ? 'en' : 'es';
    let s = TX[lang][k] ?? TX.es[k] ?? k;
    if (vars) for (const [a, b] of Object.entries(vars)) s = s.replaceAll('{' + a + '}', b);
    return s;
  };

  // PLACEHOLDER - FULL CONTENT TOO LONG FOR THIS CALL
}