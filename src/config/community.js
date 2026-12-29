/** Grupo da comunidade Sense Bot */
export const WHATSAPP_GROUP_URL = 'https://chat.whatsapp.com/HYP3IE3Iycc0sUgKl2oGpd';
export const WHATSAPP_GROUP_NAME = 'Comunidade Sense Bot';
export const WHATSAPP_SUPPORT_MESSAGE = 'Olá! Vim da Sense Bot, e gostaria de saber como funciona.';

export function getWhatsAppGroupJoinUrl() {
  return WHATSAPP_GROUP_URL;
}

/** Copia a mensagem e abre o grupo no WhatsApp */
export async function openWhatsAppGroupSupport(message = WHATSAPP_SUPPORT_MESSAGE) {
  let copied = false;
  try {
    await navigator.clipboard.writeText(message);
    copied = true;
  } catch {
    /* sem acesso à área de transferência: abre só o grupo */
  }
  window.open(WHATSAPP_GROUP_URL, '_blank', 'noopener,noreferrer');
  return { copied, message };
}
