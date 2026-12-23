import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
// Datos públicos de Cloudinary: el preset debe ser "unsigned". Nunca pongas aquí el API secret.
const CLOUDINARY = { cloudName: 'vmrlrtz1', uploadPreset: 'firma_odoo' };
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const PHOTO_MAX_MB = 5;
// Recorte cuadrado al doble del tamaño mostrado (84px).
const PHOTO_TRANSFORM = 'c_fill,g_face,w_168,h_168,b_white,f_jpg,q_auto';
// Outlook ignora border-radius: las fotos subidas llevan las esquinas ya recortadas, en PNG transparente.
const roundPhoto = (url, radius) => url.replace(`/image/upload/${PHOTO_TRANSFORM}/`, `/image/upload/c_fill,g_face,w_168,h_168,r_${radius === 'max' ? 'max' : radius * 2},f_png,q_auto/`);
async function uploadPhoto(file) {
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
const DEFAULT_FORM = { nombre:'', puesto:'', email:'', tel:'', linkedin:'', linkedinLabel:'LinkedIn', booking:'', bookingLabel:'Agenda una reunión', avatarUrl:'', accent1:'#714B67', accent2:'#017E84', text:'#2F2430' };
const URL_FIELDS = ['linkedin', 'booking', 'avatarUrl'];
const COLOR_FIELDS = ['accent1', 'accent2', 'text'];
const STORAGE_KEY = 'firma-odoo';
// Añade https:// si falta y solo acepta enlaces web. Devuelve '' si el enlace no es válido.
function normalizeUrl(value) {
  const raw = value.trim();
  if (!raw || /\s/.test(raw)) return '';
  try {
    const url = new URL(/^[a-z][a-z0-9+-]*:/i.test(raw) ? raw : `https://${raw}`);
    return ['http:', 'https:'].includes(url.protocol) && url.hostname.includes('.') ? url.href : '';
  } catch { return ''; }
}
const isEmail = (value) => /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(value.trim());
const isPhone = (value) => /^\+?[\d\s().-]+$/.test(value.trim()) && /^\d{6,15}$/.test(value.replace(/\D/g, ''));
const isColor = (value) => /^#[0-9a-f]{6}$/i.test(value);
const luminance = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
// Contraste mínimo recomendado (WCAG AA) sobre fondo blanco: 4,5.
const isHardToRead = (hex) => isColor(hex) && 1.05 / (luminance(hex) + 0.05) < 4.5;
function validate(form) {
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
function loadSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    const form = { ...DEFAULT_FORM };
    Object.keys(form).forEach((key) => { if (typeof saved.form?.[key] === 'string') form[key] = saved.form[key]; });
    return { form, template: saved.template };
  } catch { return { form: DEFAULT_FORM }; }
}
const TEMPLATES = [
  { id: 'clasica', name: 'Clásica', description: 'Foto a la izquierda y datos a la derecha.', photoRadius: 18 },
  { id: 'compacta', name: 'Compacta', description: 'Sin foto y en dos líneas. Para quien responde muchos correos.' },
  { id: 'agenda', name: 'Con agenda', description: 'Foto redonda y tu agenda como botón destacado.', photoRadius: 'max' }
];
const STEPS = ['Rellena tus datos', 'Elige plantilla y colores', 'Copia la firma e instálala'];
const INSTALL_GUIDES = [
  { id: 'odoo', name: 'Odoo', steps: ['Pulsa «Copiar firma visual».', 'En Odoo, abre el menú de tu usuario, arriba a la derecha, y entra en tus preferencias.', 'Busca el campo de la firma de correo, borra la anterior y pega la nueva.', 'Guarda los cambios.'] },
  { id: 'gmail', name: 'Gmail', steps: ['Pulsa «Copiar firma visual».', 'En Gmail, abre la rueda de ajustes y pulsa «Ver todos los ajustes».', 'En la pestaña «General», baja hasta «Firma», crea una y pégala.', 'Elígela para mensajes nuevos y respuestas, y pulsa «Guardar cambios» al final de la página.'] },
  { id: 'outlook', name: 'Outlook', steps: ['Pulsa «Copiar firma visual».', 'En el Outlook nuevo o web, entra en Configuración → Cuentas → Firmas. En el clásico, abre un mensaje nuevo y entra en Mensaje → Firma → Firmas.', 'Crea una firma, pégala y elígela para mensajes nuevos y respuestas.', 'Guarda los cambios.'] }
];
const TIPS = ['Envíate un correo de prueba y comprueba la foto y los enlaces.', 'Usa una foto reciente, con la cara centrada y un fondo sencillo.', 'Si cambias algún dato, vuelve a copiar la firma: la que ya instalaste no se actualiza sola.', 'Guarda una copia de tu firma anterior antes de sustituirla.'];
function FieldError({ id, children }) { return children ? <p id={id} role="alert" className="mt-1.5 text-sm font-medium text-red-700">{children}</p> : null; }
function Field({ label, name, value, onChange, placeholder, type = 'text', required, error, showErrors }) {
  const [touched, setTouched] = useState(false);
  const visibleError = error && (showErrors || (touched && value)) ? error : '';
  return <div><label htmlFor={name} className="mb-2 block text-sm font-medium text-odoo-ink">{label}{required && <span className="text-odoo-primary"> *</span>}</label><input id={name} type={type} name={name} value={value} onChange={onChange} onBlur={() => setTouched(true)} placeholder={placeholder} aria-required={required} aria-invalid={!!visibleError} aria-describedby={visibleError ? `${name}-error` : undefined} className={`h-12 w-full rounded-xl border bg-white px-4 text-[15px] text-odoo-ink shadow-sm outline-none transition placeholder:text-[#a79da5] focus:border-odoo-teal focus:ring-4 focus:ring-cyan-100 ${visibleError ? 'border-red-600' : 'border-odoo-line'}`} /><FieldError id={`${name}-error`}>{visibleError}</FieldError></div>;
}
function PhotoField({ value, onChange, onUploaded, linkError, showErrors }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [touched, setTouched] = useState(false);
  const visibleError = error || (linkError && (showErrors || touched) ? linkError : '');
  const handleFile = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setError(''); setUploading(true);
    try { onUploaded(await uploadPhoto(file)); } catch (err) { setError(err.message); } finally { setUploading(false); }
  };
  return <div className="md:col-span-2">
    <label htmlFor="avatarUrl" className="mb-2 block text-sm font-medium text-odoo-ink">Foto</label>
    <div className="flex flex-col gap-3 sm:flex-row">
      <input ref={inputRef} type="file" accept={PHOTO_TYPES.join(',')} onChange={handleFile} className="hidden" aria-label="Archivo de foto" />
      <button type="button" disabled={uploading} onClick={() => inputRef.current.click()} className="inline-flex h-12 flex-none items-center justify-center rounded-xl bg-odoo-primary px-5 text-sm font-semibold text-white shadow-soft transition hover:bg-[#633f59] disabled:cursor-wait disabled:opacity-60">{uploading ? 'Subiendo…' : value ? 'Cambiar foto' : 'Subir foto'}</button>
      <input id="avatarUrl" type="text" name="avatarUrl" value={value} onChange={onChange} onBlur={() => setTouched(true)} disabled={uploading} placeholder="O pega la URL de una imagen" className="h-12 w-full min-w-0 rounded-xl border border-odoo-line bg-white px-4 text-[15px] text-odoo-ink shadow-sm outline-none transition placeholder:text-[#a79da5] focus:border-odoo-teal focus:ring-4 focus:ring-cyan-100" />
      {value && !uploading && <button type="button" onClick={() => { setError(''); onUploaded(''); }} className="inline-flex h-12 flex-none items-center justify-center rounded-xl border border-odoo-line bg-white px-4 text-sm font-semibold text-odoo-ink transition hover:bg-[#faf7fa]">Quitar</button>}
    </div>
    <p className="mt-2 text-xs leading-5 text-[#786d77]">JPG, PNG o WebP, hasta {PHOTO_MAX_MB} MB. La foto quedará accesible para cualquiera que tenga el enlace.</p>
    <FieldError>{visibleError}</FieldError>
  </div>;
}
function ColorField({ label, name, value, onChange, error }) { return <div><label htmlFor={name} className="mb-2 block text-sm font-medium text-odoo-ink">{label}</label><div className={`flex h-12 items-center gap-3 rounded-xl border bg-white px-3 shadow-sm ${error ? 'border-red-600' : 'border-odoo-line'}`}><input type="color" name={name} aria-label={`${label}: selector`} value={error ? DEFAULT_FORM[name] : value} onChange={onChange} className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent p-0" /><input id={name} type="text" name={name} value={value} onChange={onChange} className="w-full min-w-0 border-0 bg-transparent text-[15px] text-odoo-ink outline-none" /></div><FieldError>{error}</FieldError>{isHardToRead(value) && <p role="status" className="mt-1.5 text-sm font-medium text-amber-800">Color muy claro: costará leerlo sobre fondo blanco.</p>}</div>; }
function SectionCard({ eyebrow, title, description, children }) { return <section className="soft-card rounded-[24px] p-6 md:p-7"><div className="mb-5"><p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-odoo-teal">{eyebrow}</p><h2 className="text-xl font-semibold tracking-tight text-odoo-ink">{title}</h2>{description && <p className="mt-2 max-w-2xl text-sm leading-6 text-[#6f6670]">{description}</p>}</div>{children}</section>; }
function LogoMark() { return <div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-odoo-primary text-white shadow-soft"><svg viewBox="0 0 64 64" className="h-6 w-6" fill="none" aria-hidden="true"><path d="M18 32c0-7.732 6.268-14 14-14h14v28H32c-7.732 0-14-6.268-14-14Z" fill="currentColor" opacity="0.92"/><circle cx="45" cy="32" r="11" stroke="white" strokeWidth="4.5"/><circle cx="22" cy="32" r="4.2" fill="white"/></svg></div><div><p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-odoo-teal">Firma de correo</p><h1 className="text-lg font-semibold tracking-tight text-odoo-ink">Generador de firmas de Odoo</h1></div></div>; }
function InstallGuide() {
  const [guideId, setGuideId] = useState('odoo');
  const guide = INSTALL_GUIDES.find((item) => item.id === guideId);
  return <div className="soft-card rounded-[28px] p-6"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-odoo-teal">Instalación</p><h3 className="mt-2 text-xl font-semibold tracking-tight text-odoo-ink">Cómo instalar tu firma</h3><div className="mt-4 flex flex-wrap gap-2">{INSTALL_GUIDES.map((item) => <button key={item.id} type="button" aria-pressed={item.id === guideId} onClick={() => setGuideId(item.id)} className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition ${item.id === guideId ? 'border-odoo-primary bg-odoo-primary text-white' : 'border-odoo-line bg-white text-odoo-ink hover:border-odoo-primary/40'}`}>{item.name}</button>)}</div><ol className="mt-5 space-y-3">{guide.steps.map((step, index) => <li key={step} className="flex gap-3 text-sm leading-6 text-[#5f565f]"><span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-[#f4ecf2] text-xs font-bold text-odoo-primary">{index + 1}</span><span>{step}</span></li>)}</ol><p className="mt-4 text-xs leading-5 text-[#6f6670]">Los nombres de los menús pueden cambiar un poco según la versión.</p></div>;
}
function TemplateSketch({ id }) {
  const bar = (size, tone) => <div className={`h-2 rounded-full ${size} ${tone}`} />;
  if (id === 'compacta') return <div className="flex h-24 flex-col justify-center gap-2.5">{bar('w-4/5', 'bg-[#714B67]')}{bar('w-full', 'bg-[#8cd2d6]')}</div>;
  const agenda = id === 'agenda';
  return <div className="flex h-24 items-center gap-3"><div className={`h-9 w-9 flex-none bg-[#dbcfd8] ${agenda ? 'rounded-full' : 'rounded-[10px]'}`} /><div className="min-w-0 flex-1 space-y-2">{bar('w-4/5', 'bg-[#714B67]')}{agenda ? <>{bar('w-full', 'bg-[#d7ccd5]')}<div className="h-5 w-3/5 rounded-md bg-[#714B67]" /></> : <div className="flex gap-2"><div className="w-1 rounded-full bg-[#714B67]" /><div className="flex-1 space-y-2">{bar('w-full', 'bg-[#d7ccd5]')}{bar('w-3/4', 'bg-[#8cd2d6]')}</div></div>}</div></div>;
}
function SignatureBuilder() {
  const [saved] = useState(loadSaved);
  const [form, setForm] = useState(saved.form);
  const [selectedTemplate, setSelectedTemplate] = useState(TEMPLATES.some((tpl) => tpl.id === saved.template) ? saved.template : TEMPLATES[0].id);
  const [darkPreview, setDarkPreview] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [status, setStatus] = useState(null);
  const errors = useMemo(() => validate(form), [form]);
  useEffect(() => { setStatus(null); try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ form, template: selectedTemplate })); } catch { /* sin almacenamiento: la web funciona igual */ } }, [form, selectedTemplate]);
  const currentTemplate = TEMPLATES.find((tpl) => tpl.id === selectedTemplate) || TEMPLATES[0];
  const handleChange = (e) => { const { name, value } = e.target; setForm((prev) => ({ ...prev, [name]: value })); };
  const initials = form.nombre.trim().split(/\s+/).slice(0, 2).map((word) => word.charAt(0).toUpperCase()).join('') || '?';
  const bind = (name) => ({ name, value: form[name], onChange: handleChange, error: errors[name], showErrors });
  const resetForm = () => { if (!confirm('¿Borrar los datos guardados en este navegador?')) return; setForm(DEFAULT_FORM); setSelectedTemplate(TEMPLATES[0].id); setShowErrors(false); };
  const escapeHtml = (value = '') => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
  const signatureHTML = useMemo(() => {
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
  }, [form, currentTemplate]);
  const canCopy = () => {
    const invalid = Object.keys(errors);
    if (!invalid.length) return true;
    setShowErrors(true);
    setStatus({ ok: false, text: 'No se ha copiado: revisa los campos marcados en rojo.' });
    const first = Object.keys(DEFAULT_FORM).find((name) => invalid.includes(name));
    document.getElementById(first)?.focus();
    return false;
  };
  const copyHtml = async () => {
    if (!canCopy()) return;
    try { await navigator.clipboard.writeText(signatureHTML); setStatus({ ok: true, text: 'HTML de la firma copiado.' }); }
    catch { setStatus({ ok: false, text: 'El navegador no ha permitido copiar. Selecciona el código de abajo y cópialo a mano.' }); }
  };
  const copyPreview = () => {
    if (!canCopy()) return;
    const wrapper = document.createElement('div');
    wrapper.innerHTML = signatureHTML;
    document.body.appendChild(wrapper);
    const range = document.createRange();
    range.selectNodeContents(wrapper);
    const selection = window.getSelection();
    selection.removeAllRanges(); selection.addRange(range);
    // Se copia el HTML de la firma tal cual, sin los estilos de esta página.
    const onCopy = (e) => { e.clipboardData.setData('text/html', signatureHTML); e.clipboardData.setData('text/plain', wrapper.innerText); e.preventDefault(); };
    document.addEventListener('copy', onCopy);
    let copied = false;
    try { copied = document.execCommand('copy'); } catch { copied = false; }
    document.removeEventListener('copy', onCopy);
    selection.removeAllRanges(); wrapper.remove();
    setStatus(copied ? { ok: true, text: 'Firma copiada. Pégala en la configuración de firma de tu correo.' } : { ok: false, text: 'El navegador no ha permitido copiar. Prueba con «Copiar HTML».' });
  };
  return <div className="min-h-screen"><header className="border-b border-white/60"><div className="mx-auto max-w-[1720px] px-5 py-8 md:px-8 lg:px-10"><LogoMark /><div className="mt-6 flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between"><div className="max-w-2xl"><h2 className="text-3xl font-semibold tracking-tight text-odoo-ink md:text-4xl">Crea tu firma de correo en un par de minutos.</h2><p className="mt-3 text-base leading-7 text-[#675d67]">Todo el equipo usa el mismo diseño y el mismo texto legal. Tú solo pones tus datos.</p></div><ol className="grid gap-3 sm:grid-cols-3">{STEPS.map((step, index) => <li key={step} className="flex items-center gap-3 rounded-2xl border border-white/70 bg-white/80 px-4 py-3 text-sm font-medium text-odoo-ink shadow-panel"><span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-odoo-primary text-xs font-bold text-white">{index + 1}</span>{step}</li>)}</ol></div></div></header><main className="grid-bg"><div className="mx-auto grid max-w-[1720px] gap-8 px-5 py-8 md:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:px-10 lg:py-10"><div className="space-y-6"><SectionCard eyebrow="Datos" title="Información personal y corporativa" description="Rellena tus datos y verás la firma al momento. Los campos con * son obligatorios."><div className="grid gap-4 md:grid-cols-2"><Field label="Nombre completo" {...bind('nombre')} placeholder="Nicolás Robles" required /><Field label="Puesto" {...bind('puesto')} placeholder="Business Advisor" required /><Field label="Email" {...bind('email')} type="email" placeholder="nombre.apellido@odoo.com" required /><Field label="Teléfono" {...bind('tel')} placeholder="+34 600 123 456" /><PhotoField value={form.avatarUrl} onChange={handleChange} linkError={errors.avatarUrl} showErrors={showErrors} onUploaded={(url) => setForm((prev) => ({ ...prev, avatarUrl: url }))} /><Field label="LinkedIn URL" {...bind('linkedin')} placeholder="https://www.linkedin.com/in/tu-perfil" /><Field label="Texto LinkedIn" {...bind('linkedinLabel')} /><Field label="URL agenda / CTA" {...bind('booking')} placeholder="https://www.odoo.com/book/tuequipo" /><Field label="Texto CTA" {...bind('bookingLabel')} /></div><div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-odoo-line pt-4"><p className="text-xs leading-5 text-[#786d77]">Tus datos se guardan solo en este navegador.</p><button type="button" onClick={resetForm} className="text-sm font-semibold text-odoo-primary underline-offset-4 hover:underline">Borrar datos</button></div></SectionCard><SectionCard eyebrow="Plantillas" title="Elige una plantilla" description="Puedes cambiarla cuando quieras sin perder tus datos."><div className="grid gap-4 md:grid-cols-3">{TEMPLATES.map((template) => { const active = selectedTemplate === template.id; return <button key={template.id} type="button" aria-pressed={active} onClick={() => setSelectedTemplate(template.id)} className={`flex flex-col rounded-[22px] border p-4 text-left transition ${active ? 'border-odoo-primary bg-[#faf7fa] shadow-soft ring-1 ring-odoo-primary' : 'border-odoo-line bg-white hover:border-odoo-primary/40 hover:shadow-panel'}`}><div className="w-full rounded-2xl border border-odoo-line bg-[#fcfafc] px-3"><TemplateSketch id={template.id} /></div><h3 className="mt-4 text-base font-semibold text-odoo-ink">{template.name}</h3><p className="mt-1 text-sm leading-6 text-[#6f6670]">{template.description}</p></button>; })}</div>{selectedTemplate === 'agenda' && !normalizeUrl(form.booking) && <p role="status" className="mt-4 text-sm font-medium text-amber-800">Añade el enlace de tu agenda en «URL agenda / CTA» para que aparezca el botón.</p>}</SectionCard><SectionCard eyebrow="Estilo" title="Personaliza los colores" description="El texto legal es el mismo para todas las firmas y se añade automáticamente."><div className="grid gap-4 md:grid-cols-3"><ColorField label="Color principal" {...bind('accent1')} /><ColorField label="Color secundario" {...bind('accent2')} /><ColorField label="Color de texto" {...bind('text')} /></div></SectionCard><SectionCard eyebrow="Exportación" title="Copia tu firma" description="Usa «Copiar firma visual» para pegarla en tu correo. «Copiar HTML» es para editores que piden el código."><div className="flex flex-col gap-3 md:flex-row"><button type="button" onClick={copyPreview} className="inline-flex h-12 items-center justify-center rounded-xl bg-odoo-primary px-5 text-sm font-semibold text-white shadow-soft transition hover:bg-[#633f59]">Copiar firma visual</button><button type="button" onClick={copyHtml} className="inline-flex h-12 items-center justify-center rounded-xl border border-odoo-line bg-white px-5 text-sm font-semibold text-odoo-ink transition hover:border-odoo-primary/40 hover:bg-[#faf7fa]">Copiar HTML</button></div>{status && <p role="status" className={`mt-4 rounded-xl px-4 py-3 text-sm font-medium ${status.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}>{status.text}</p>}<div className="mt-5 rounded-[22px] border border-odoo-line bg-[#241c25] p-4 shadow-panel"><div className="mb-3 flex items-center justify-between"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/60">Código HTML</p><span className="rounded-full border border-white/10 px-3 py-1 text-[11px] text-white/60">Listo para Gmail, Outlook y Apple Mail</span></div><textarea readOnly value={signatureHTML} rows="12" className="code-area w-full rounded-2xl border border-white/10 bg-[#1a141b] p-4 text-xs leading-6 text-[#f4ecf2] outline-none" /></div></SectionCard></div><aside className="min-w-0 lg:sticky lg:top-6 lg:self-start"><div className="space-y-6"><div className="glass rounded-[28px] border border-white/70 p-6 shadow-soft"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-odoo-teal">Vista previa</p><h3 className="mt-2 text-2xl font-semibold tracking-tight text-odoo-ink">Resultado en tiempo real</h3></div><span className="flex-none whitespace-nowrap rounded-full bg-[#f4ecf2] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-odoo-primary">{currentTemplate.name}</span></div><div className="mt-5 rounded-[26px] border border-odoo-line bg-white p-4 shadow-panel"><div className="mb-4 flex items-center justify-between gap-3"><span className="text-xs font-medium text-[#6f6670]">Así se verá en un correo</span><button type="button" aria-pressed={darkPreview} onClick={() => setDarkPreview((prev) => !prev)} className="flex-none whitespace-nowrap rounded-full border border-odoo-line px-3 py-1 text-xs font-semibold text-odoo-primary transition hover:bg-[#faf7fa]">{darkPreview ? 'Ver en modo claro' : 'Ver en modo oscuro'}</button></div><div className={`signature-preview rounded-[14px] p-4 sm:p-6 ${darkPreview ? 'dark-preview' : 'border border-odoo-line bg-white'}`}><div style={{ fontFamily: 'Arial, Helvetica, sans-serif', color: '#1f1f1f' }}><p className="text-xl">Propuesta para tu proyecto</p><div className="mt-4 flex items-center gap-3"><div className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-[#e6dde4] text-sm font-bold text-odoo-primary">{initials}</div><div className="min-w-0 text-sm leading-5"><p className="break-words"><strong>{form.nombre.trim() || 'Tu nombre'}</strong> <span className="text-xs text-[#5f5f5f]">&lt;{isEmail(form.email) ? form.email.trim() : 'tu.email@odoo.com'}&gt;</span></p><p className="text-xs text-[#5f5f5f]">para mí</p></div></div><div className="mb-5 mt-5 space-y-3 text-sm leading-6"><p>Hola, Marta:</p><p>Gracias por la reunión de hoy. Te envío la propuesta que comentamos. Si tienes cualquier duda, aquí me tienes.</p><p>Un saludo,</p></div></div><div dangerouslySetInnerHTML={{ __html: signatureHTML }} /></div>{darkPreview && <p className="mt-3 text-xs leading-5 text-[#786d77]">Simulación orientativa: cada correo adapta los colores a su manera.</p>}</div></div><InstallGuide /><div className="soft-card rounded-[28px] p-6"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-odoo-teal">Buenas prácticas</p><h3 className="mt-2 text-xl font-semibold tracking-tight text-odoo-ink">Antes de darla por terminada</h3><ul className="mt-4 space-y-3">{TIPS.map((item) => (<li key={item} className="flex gap-3 text-sm leading-6 text-[#685f69]"><span className="mt-1 inline-flex h-5 w-5 flex-none items-center justify-center rounded-full bg-[#f4ecf2] text-[11px] font-bold text-odoo-primary">✓</span><span>{item}</span></li>))}</ul></div></div></aside></div></main></div>;
}
createRoot(document.getElementById('root')).render(<SignatureBuilder />);
