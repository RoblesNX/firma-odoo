// Datos públicos de Cloudinary: el preset debe ser "unsigned". Nunca pongas aquí el API secret.
const CLOUDINARY = { cloudName: 'vmrlrtz1', uploadPreset: 'firma_odoo' };
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const PHOTO_MAX_MB = 5;
// Recorte cuadrado al doble del tamaño mostrado (84px).
const PHOTO_TRANSFORM = 'c_fill,g_face,w_168,h_168,b_white,f_jpg,q_auto';
// Outlook ignora border-radius: las fotos subidas llevan las esquinas ya recortadas, en PNG transparente.
const roundPhoto = (url, radius) => url.replace(`/image/upload/${PHOTO_TRANSFORM}/`, `/image/upload/c_fill,g_face,w_168,h_168,r_${radius === 'max' ? 'max' : radius * 2},f_png,q_auto/`);
export async function uploadPhoto(file) {
  if (!CLOUDINARY.cloudName || !CLOUDINARY.uploadPreset) throw new Error('La subida de fotos aún no está configurada. Puedes pegar la URL de una imagen.');
  if (!PHOTO_TYPES.includes(file.type)) throw new Error('Formato no válido. Usa una imagen JPG, PNG o WebP.');
  if (file.size > PHOTO_MAX_MB * 1024 * 1024) throw new Error(`La imagen supera los ${PHOTO_MAX_MB} MB.`);
  const data = new FormData();
  data.append('file', file);
  data.append('upload_preset', CLOUDINARY.uploadPreset);
  let response;
  try { response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY.cloudName}/image/upload`, { method: 'POST', body: data }); } catch { throw new Error('No se pudo conectar con el servicio de imágenes. Inténtalo de nuevo.'); }
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.secure_url) { console.error('Cloudinary:', response.status, result.error?.message); throw new Error('No se pudo subir la imagen. Inténtalo de nuevo.'); }
  return result.secure_url.replace('/image/upload/', `/image/upload/${PHOTO_TRANSFORM}/`);
}
// Texto legal corporativo: es igual para todas las firmas y no se puede editar desde la web.
const LEGAL_TEXT = `Este mensaje y sus archivos adjuntos van dirigidos exclusivamente a su destinatario, pudiendo contener información confidencial sometida a secreto profesional. No está permitida su reproducción o distribución sin la autorización expresa de ODOO ERP SP, S.L. Si usted no es el destinatario final por favor elimínelo e infórmenos por esta vía.

Información de Protección de Datos Personales:

Normativa: RGPD (UE) 2016/679 y LOPD-GDD 3/2018; Responsable: ODOO ERP SP, S.L.; Finalidad: La gestión de clientes administrativa y comercial; Derechos: Puede ejercitar sus derechos de acceso, rectificación, supresión u olvido, limitación, oposición y portabilidad, enviando un correo electrónico a privacy@odoo.com. Asimismo, puede dirigirse a la Autoridad de Control en materia de Protección de Datos competente para obtener información adicional o presentar una reclamación; Cesiones: No está previsto la cesión de datos personales a terceros, salvo la existencia de una obligación legal; Plazo de conservación: Los datos proporcionados se conservarán mientras se mantenga la relación comercial o durante los años necesarios para cumplir con las obligaciones legales. Si usted no desea recibir nuestra información, póngase en contacto con nosotros enviando un correo electrónico a la siguiente dirección: privacy@odoo.com

Datos identificativos:

ODOO ERP SP, S.L., B72659014, AV. CORTES VALENCIANAS, 58, BAJO 10 - 46015 - VALENCIA - 911870701`;
// Datos iguales para todas las firmas.
const COMPANY = 'Odoo';
const WEBSITE = { url: 'https://www.odoo.com/es', label: 'odoo.com/es' };
export const DEFAULT_FORM = { nombre:'', puesto:'', email:'', tel:'', linkedin:'', linkedinLabel:'LinkedIn', booking:'', bookingLabel:'Agenda una reunión', avatarUrl:'', accent1:'#714B67', accent2:'#017E84', text:'#2F2430' };
const URL_FIELDS = ['linkedin', 'booking', 'avatarUrl'];
export const COLOR_FIELDS = ['accent1', 'accent2', 'text'];
export const STORAGE_KEY = 'firma-odoo';
// Añade https:// si falta y solo acepta enlaces web. Devuelve '' si el enlace no es válido.
export function normalizeUrl(value) {
  const raw = value.trim();
  if (!raw || /\s/.test(raw)) return '';
  try {
    const url = new URL(/^[a-z][a-z0-9+-]*:/i.test(raw) ? raw : `https://${raw}`);
    return ['http:', 'https:'].includes(url.protocol) && url.hostname.includes('.') ? url.href : '';
  } catch { return ''; }
}
export const isEmail = (value) => /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(value.trim());
const isPhone = (value) => /^\+?[\d\s().-]+$/.test(value.trim()) && /^\d{6,15}$/.test(value.replace(/\D/g, ''));
export const isColor = (value) => /^#[0-9a-f]{6}$/i.test(value);
const luminance = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
// Contraste mínimo recomendado (WCAG AA) sobre fondo blanco: 4,5.
export const isHardToRead = (hex) => isColor(hex) && 1.05 / (luminance(hex) + 0.05) < 4.5;
export function validate(form) {
  const errors = {};
  if (!form.nombre.trim()) errors.nombre = 'Escribe tu nombre.';
  if (!form.puesto.trim()) errors.puesto = 'Escribe tu puesto.';
  if (!form.email.trim()) errors.email = 'Escribe tu email.';
  else if (!isEmail(form.email)) errors.email = 'Revisa el email: no parece válido.';
  if (form.tel.trim() && !isPhone(form.tel)) errors.tel = 'Revisa el teléfono: usa solo números, espacios y el prefijo +34.';
  URL_FIELDS.forEach((name) => { if (form[name].trim() && !normalizeUrl(form[name])) errors[name] = 'Revisa el enlace: no parece válido.'; });
  COLOR_FIELDS.forEach((name) => { if (!isColor(form[name])) errors[name] = 'Usa un color como #714B67.'; });
  return errors;
}
export function loadSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    const form = { ...DEFAULT_FORM };
    Object.keys(form).forEach((key) => { if (typeof saved.form?.[key] === 'string') form[key] = saved.form[key]; });
    return { form, template: saved.template };
  } catch { return { form: DEFAULT_FORM }; }
}
export const TEMPLATES = [
  { id: 'clasica', name: 'Clásica', description: 'Foto a la izquierda y datos a la derecha.', photoRadius: 18 },
  { id: 'compacta', name: 'Compacta', description: 'Sin foto y en dos líneas. Para quien responde muchos correos.' },
  { id: 'agenda', name: 'Con agenda', description: 'Foto redonda y tu agenda como botón destacado.', photoRadius: 'max' }
];
// Devuelve el HTML de la firma. Usa tablas y estilos en línea para que se vea igual en Odoo, Gmail y Outlook.
const escapeHtml = (value = '') => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
export function buildSignature(form, templateId) {
  const currentTemplate = TEMPLATES.find((tpl) => tpl.id === templateId) || TEMPLATES[0];
  // Solo entran en la firma los valores válidos.
  const url = Object.fromEntries(URL_FIELDS.map((name) => [name, escapeHtml(normalizeUrl(form[name]))]));
  const color = Object.fromEntries(COLOR_FIELDS.map((name) => [name, isColor(form[name]) ? form[name] : DEFAULT_FORM[name]]));
  const email = isEmail(form.email) ? escapeHtml(form.email.trim()) : '';
  const tel = isPhone(form.tel) ? form.tel.trim() : '';
  const role = [form.puesto.trim(), COMPANY].filter(Boolean).map(escapeHtml).join(' · ');
  const font = 'font-family:Arial,Helvetica,sans-serif;';
  const table = 'cellpadding="0" cellspacing="0" border="0"';
  const name = escapeHtml(form.nombre.trim());
  const link = (href, label, linkColor) => `<a href="${href}" style="color:${linkColor};text-decoration:none;">${label}</a>`;
  const emailLink = email && link(`mailto:${email}`, email, color.text);
  const telLink = tel && link(`tel:${tel.replace(/[^+\d]/g, '')}`, escapeHtml(tel), color.text);
  const linkedinLink = url.linkedin && form.linkedinLabel.trim() && link(url.linkedin, escapeHtml(form.linkedinLabel.trim()), color.accent2);
  const hasBooking = url.booking && form.bookingLabel.trim();
  const bookingLink = (linkColor) => link(url.booking, escapeHtml(form.bookingLabel.trim()), linkColor);
  const isAgenda = currentTemplate.id === 'agenda';
  const links = [link(WEBSITE.url, WEBSITE.label, color.accent2), linkedinLink, !isAgenda && hasBooking && bookingLink(color.accent2)];
  const join = (items) => items.filter(Boolean).join(' &nbsp;·&nbsp; ');
  const legal = `<table width="100%" ${table} style="width:100%;border-collapse:collapse;margin-top:12px;table-layout:fixed;"><tr><td style="${font}font-size:11px;line-height:1.6;color:#756d76;word-break:normal;overflow-wrap:anywhere;">${escapeHtml(LEGAL_TEXT).replace(/\n/g, '<br />')}</td></tr></table>`;
  if (currentTemplate.id === 'compacta') {
    return `<table ${table} style="${font}color:${color.text};max-width:640px;border-collapse:collapse;"><tr><td style="${font}font-size:14px;line-height:1.5;color:${color.text};"><strong style="color:${color.accent1};">${name}</strong>${name ? ' · ' : ''}${role}</td></tr><tr><td style="${font}font-size:13px;line-height:1.6;color:${color.text};">${join([emailLink, telLink, ...links])}</td></tr></table>${legal}`;
  }
  const radius = currentTemplate.photoRadius;
  const photo = url.avatarUrl ? `<td width="84" valign="top" style="vertical-align:top;width:84px;"><img src="${roundPhoto(url.avatarUrl, radius)}" alt="${name}" width="84" height="84" style="display:block;width:84px;height:84px;max-width:none;border-radius:${radius === 'max' ? '50%' : `${radius}px`};object-fit:cover;border:0;" /></td><td width="18" style="width:18px;font-size:0;line-height:0;">&nbsp;</td>` : '';
  const contact = [emailLink, telLink].filter(Boolean).map((item) => `<div>${item}</div>`).join('');
  const divider = isAgenda ? '' : `<td width="4" bgcolor="${color.accent1}" style="width:4px;background:${color.accent1};font-size:0;line-height:0;">&nbsp;</td>`;
  // El texto del botón es blanco u oscuro según el color elegido, para que siempre se lea.
  const button = isAgenda && hasBooking ? `<tr><td style="padding-bottom:12px;"><table ${table} style="border-collapse:separate;"><tr><td bgcolor="${color.accent1}" style="${font}background:${color.accent1};border-radius:8px;padding:9px 16px;font-size:13px;font-weight:700;line-height:1.3;">${bookingLink(isHardToRead(color.accent1) ? '#1F1F1F' : '#FFFFFF')}</td></tr></table></td></tr>` : '';
  return `<table ${table} style="${font}color:${color.text};max-width:640px;width:100%;border-collapse:collapse;"><tr>${photo}<td valign="top" style="${font}vertical-align:top;"><table ${table} style="border-collapse:collapse;width:100%;"><tr><td style="${font}padding-bottom:${isAgenda ? 6 : 12}px;"><div style="font-size:20px;font-weight:700;line-height:1.15;color:${color.accent1};">${name}</div><div style="margin-top:4px;font-size:14px;font-weight:600;line-height:1.4;color:${color.text};">${role}</div></td></tr><tr><td style="padding:0 0 12px 0;"><table ${table} style="border-collapse:collapse;width:100%;"><tr>${divider}<td style="${font}${isAgenda ? '' : 'padding-left:14px;'}font-size:13px;line-height:1.7;color:${color.text};">${contact}<div style="margin-top:4px;">${join(links)}</div></td></tr></table></td></tr>${button}</table></td></tr></table>${legal}`;
}
