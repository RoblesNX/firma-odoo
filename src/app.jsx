import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  COLOR_FIELDS, DEFAULT_FORM, PHOTO_MAX_MB, PHOTO_TYPES, STORAGE_KEY, TEMPLATES,
  buildSignature, isColor, isEmail, isHardToRead, loadSaved, normalizeUrl, uploadPhoto, validate,
} from './signature.js';

const INSTALL_GUIDES = [
  // Pasos comprobados con el código de Odoo 18 y 20: el botón </> solo existe en modo desarrollador y sale al seleccionar texto.
  { id: 'odoo', name: 'Odoo', steps: [
    { title: 'Copia el código', items: ['Rellena tus datos y elige una plantilla.', <>Pulsa <b>Copiar HTML</b> en el editor.</>] },
    { title: 'Activa el modo desarrollador', items: ['Entra en tu Odoo.', <>Al final de la dirección del navegador, añade <code>?debug=1</code> y pulsa Intro. Por ejemplo: <code>tuempresa.odoo.com/odoo?debug=1</code></>, 'Sabrás que está activo porque aparece un icono de un bicho arriba a la derecha.'] },
    { title: 'Abre el código de tu firma', items: [<>Pulsa tu foto, arriba a la derecha, y entra en <b>Mis preferencias</b>.</>, <>En la pestaña <b>Preferencias</b>, busca <b>Firma de correo electrónico</b>.</>, 'Selecciona con el ratón el texto de la firma. Si está vacía, escribe una palabra y selecciónala.', <>En la barra que aparece, pulsa <code>&lt;/&gt;</code>. Si no lo ves, pulsa antes los tres puntos.</>] },
    { title: 'Pega, revisa y guarda', items: ['Borra todo el código que haya y pega el tuyo.', <>Pulsa otra vez <code>&lt;/&gt;</code> para ver cómo queda la firma.</>, 'Guarda los cambios y envíate un correo de prueba.', <>Para salir del modo desarrollador, cambia <code>?debug=1</code> por <code>?debug=0</code>.</>] },
  ] },
  { id: 'gmail', name: 'Gmail', steps: ['Pulsa «Copiar firma visual» en el editor.', 'En Gmail, abre la rueda de ajustes y pulsa «Ver todos los ajustes».', 'En la pestaña «General», baja hasta «Firma», crea una y pégala.', 'Elígela para mensajes nuevos y respuestas, y pulsa «Guardar cambios» al final de la página.'] },
  { id: 'outlook', name: 'Outlook', steps: ['Pulsa «Copiar firma visual» en el editor.', 'En el Outlook nuevo o web, entra en Configuración → Cuentas → Firmas. En el clásico, abre un mensaje nuevo y entra en Mensaje → Firma → Firmas.', 'Crea una firma, pégala y elígela para mensajes nuevos y respuestas.', 'Guarda los cambios.'] },
];
const TIPS = [
  ['Haz una prueba', 'Envíate un correo y comprueba la foto y los enlaces.'],
  ['Cuida la foto', 'Usa una reciente, con la cara centrada y un fondo sencillo.'],
  ['Vuelve a copiarla si cambias algo', 'La firma que ya instalaste no se actualiza sola.'],
  ['Guarda la anterior', 'Haz una copia de tu firma actual antes de sustituirla.'],
];

const ICONS = {
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8c.8-3.4 3.600-5 7-5s6.200 1.600 7 5',
  brush: 'M4 6h16M4 12h16M4 18h16M9 4v4M15 10v4M8 16v4',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400',
  moon: 'M20 14.500A8 8 0 0 1 9.500 4a8 8 0 1 0 10.500 10.500Z',
  code: 'm8 7-5 5 5 5M16 7l5 5-5 5',
  copy: 'M9 9h10v11H9zM5 15V4h10',
  upload: 'M12 16V5M7.500 9 12 4.500 16.500 9M5 19.500h14',
  down: 'm6 9 6 6 6-6',
};
const Icon = ({ name }) => <svg viewBox="0 0 24 24" className="h-4 w-4 flex-none" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name]} /></svg>;

function Segmented({ label, options, value, onChange }) {
  return <div role="group" aria-label={label} className="segmented">{options.map((option) => (
    <button key={option.id} type="button" aria-pressed={option.id === value} onClick={() => onChange(option.id)} className="segment">{option.icon && <Icon name={option.icon} />}{option.name}</button>
  ))}</div>;
}

function FieldError({ id, children }) { return children ? <p id={id} role="alert" className="mt-1.5 text-[13px] font-medium text-red-700">{children}</p> : null; }

function Field({ label, name, value, onChange, placeholder, type = 'text', required, error, showErrors, wide }) {
  const [touched, setTouched] = useState(false);
  const visibleError = error && (showErrors || (touched && value)) ? error : '';
  return <div className={wide ? 'sm:col-span-2' : ''}>
    <label htmlFor={name} className="label">{label}{required && <span className="text-primary"> *</span>}</label>
    <input id={name} name={name} type={type} value={value} onChange={onChange} onBlur={() => setTouched(true)} placeholder={placeholder} aria-required={required} aria-invalid={!!visibleError} aria-describedby={visibleError ? `${name}-error` : undefined} className="input" />
    <FieldError id={`${name}-error`}>{visibleError}</FieldError>
  </div>;
}

function PhotoField({ value, onChange, onUploaded, linkError, showErrors }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [touched, setTouched] = useState(false);
  const visibleError = error || (linkError && (showErrors || touched) ? linkError : '');
  const photo = normalizeUrl(value);
  const handleFile = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setError(''); setUploading(true);
    try { onUploaded(await uploadPhoto(file)); } catch (err) { setError(err.message); } finally { setUploading(false); }
  };
  return <div className="sm:col-span-2">
    <div className="flex items-center gap-4">
      <div className="flex h-14 w-14 flex-none items-center justify-center overflow-hidden rounded-full bg-tint text-primary">{photo ? <img src={photo} alt="" className="h-full w-full object-cover" /> : <Icon name="user" />}</div>
      <div className="flex flex-wrap gap-2">
        <input ref={inputRef} type="file" accept={PHOTO_TYPES.join(',')} onChange={handleFile} className="hidden" aria-label="Archivo de foto" />
        <button type="button" disabled={uploading} onClick={() => inputRef.current.click()} className="btn btn-small btn-light"><Icon name="upload" />{uploading ? 'Subiendo…' : value ? 'Cambiar foto' : 'Subir foto'}</button>
        {value && !uploading && <button type="button" onClick={() => { setError(''); onUploaded(''); }} className="btn btn-small btn-ghost">Quitar</button>}
      </div>
    </div>
    <label htmlFor="avatarUrl" className="sr-only">Enlace de la foto</label>
    <input id="avatarUrl" name="avatarUrl" type="text" value={value} onChange={onChange} onBlur={() => setTouched(true)} disabled={uploading} placeholder="O pega el enlace de una imagen" aria-invalid={!!visibleError} aria-describedby="avatarUrl-help" className="input mt-3" />
    <FieldError>{visibleError}</FieldError>
    <p id="avatarUrl-help" className="mt-1.5 text-xs leading-5 text-muted">JPG, PNG o WebP, hasta {PHOTO_MAX_MB} MB. Quien tenga el enlace podrá verla.</p>
  </div>;
}

function ColorField({ label, name, value, onChange, error }) {
  return <div className="border-b border-line py-3 last:border-0">
    <div className="flex items-center justify-between gap-4">
      <label htmlFor={name} className="text-sm font-medium text-ink">{label}</label>
      <div className="flex items-center gap-2">
        <input type="color" name={name} aria-label={`${label}: selector`} value={error ? DEFAULT_FORM[name] : value} onChange={onChange} className="swatch" />
        <input id={name} name={name} type="text" value={value} onChange={onChange} aria-invalid={!!error} className="input !w-28 font-mono !text-[13px]" />
      </div>
    </div>
    <FieldError>{error}</FieldError>
    {isHardToRead(value) && <p role="status" className="mt-1.5 text-[13px] font-medium text-amber-800">Color muy claro: costará leerlo sobre fondo blanco.</p>}
  </div>;
}

function TemplateSketch({ id }) {
  const bar = (size, tone) => <span className={`block h-1.5 rounded-full ${size} ${tone}`} />;
  if (id === 'compacta') return <span className="block w-full space-y-2">{bar('w-4/5', 'bg-primary')}{bar('w-full', 'bg-teal/40')}</span>;
  const agenda = id === 'agenda';
  return <span className="flex w-full items-center gap-2"><span className={`h-7 w-7 flex-none bg-[#D9CBD6] ${agenda ? 'rounded-full' : 'rounded-lg'}`} />{!agenda && <span className="h-7 w-0.5 flex-none bg-primary" />}<span className="min-w-0 flex-1 space-y-1.5">{bar('w-full', 'bg-primary')}{agenda ? <span className="block h-3 w-4/5 rounded bg-primary" /> : bar('w-3/4', 'bg-teal/40')}</span></span>;
}

function EmailPreview({ form, signature, dark }) {
  const name = form.nombre.trim();
  const initials = name.split(/\s+/).slice(0, 2).map((word) => word.charAt(0).toUpperCase()).join('') || '?';
  return <>
    <div className={`signature-preview rounded-2xl border border-line bg-white p-5 sm:p-8 ${dark ? 'dark-preview' : ''}`}>
      <div className="email-sample">
        <p className="text-xl">Propuesta para tu proyecto</p>
        <div className="mt-4 flex items-center gap-3">
          <div className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-[#e6dde4] text-sm font-bold text-primary">{initials}</div>
          <div className="min-w-0 text-sm leading-5"><p className="break-words"><strong>{name || 'Tu nombre'}</strong> <span className="text-xs text-[#5f5f5f]">&lt;{isEmail(form.email) ? form.email.trim() : 'tu.email@odoo.com'}&gt;</span></p><p className="text-xs text-[#5f5f5f]">para mí</p></div>
        </div>
        <div className="my-5 space-y-3 text-sm leading-6"><p>Hola, Marta:</p><p>Gracias por la reunión de hoy. Te envío la propuesta que comentamos. Si tienes cualquier duda, aquí me tienes.</p><p>Un saludo,</p></div>
      </div>
      <div dangerouslySetInnerHTML={{ __html: signature }} />
    </div>
    <p className="mt-3 text-center text-xs leading-5 text-muted">{dark ? 'Simulación orientativa: cada correo adapta los colores a su manera.' : 'El mensaje es un ejemplo. Solo se copia la firma.'}</p>
  </>;
}

function Editor() {
  const [saved] = useState(loadSaved);
  const [form, setForm] = useState(saved.form);
  const [template, setTemplate] = useState(TEMPLATES.some((tpl) => tpl.id === saved.template) ? saved.template : TEMPLATES[0].id);
  const [panel, setPanel] = useState('datos');
  const [view, setView] = useState('claro');
  const [showErrors, setShowErrors] = useState(false);
  const [status, setStatus] = useState(null);
  const errors = useMemo(() => validate(form), [form]);
  const signature = useMemo(() => buildSignature(form, template), [form, template]);
  useEffect(() => { setStatus(null); try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ form, template })); } catch { /* sin almacenamiento: la web funciona igual */ } }, [form, template]);
  useEffect(() => { if (!status?.ok) return undefined; const timer = setTimeout(() => setStatus(null), 6000); return () => clearTimeout(timer); }, [status]);

  const handleChange = (e) => { const { name, value } = e.target; setForm((prev) => ({ ...prev, [name]: value })); };
  const bind = (name) => ({ name, value: form[name], onChange: handleChange, error: errors[name], showErrors });
  const resetForm = () => { if (!confirm('¿Borrar los datos guardados en este navegador?')) return; setForm(DEFAULT_FORM); setTemplate(TEMPLATES[0].id); setShowErrors(false); };
  const resetColors = () => setForm((prev) => ({ ...prev, ...Object.fromEntries(COLOR_FIELDS.map((name) => [name, DEFAULT_FORM[name]])) }));
  const customColors = COLOR_FIELDS.some((name) => form[name].toLowerCase() !== DEFAULT_FORM[name].toLowerCase());

  const canCopy = () => {
    const first = Object.keys(DEFAULT_FORM).find((name) => errors[name]);
    if (!first) return true;
    setShowErrors(true);
    setPanel(COLOR_FIELDS.includes(first) ? 'diseno' : 'datos');
    setStatus({ ok: false, text: 'No se ha copiado: revisa los campos marcados en rojo.' });
    setTimeout(() => document.getElementById(first)?.focus(), 0);
    return false;
  };
  const copyHtml = async () => {
    if (!canCopy()) return;
    try { await navigator.clipboard.writeText(signature); setStatus({ ok: true, text: 'HTML de la firma copiado.' }); }
    catch { setView('codigo'); setStatus({ ok: false, text: 'El navegador no ha permitido copiar. Selecciona el código y cópialo a mano.' }); }
  };
  const copySignature = () => {
    if (!canCopy()) return;
    const wrapper = document.createElement('div');
    wrapper.innerHTML = signature;
    document.body.appendChild(wrapper);
    const range = document.createRange();
    range.selectNodeContents(wrapper);
    const selection = window.getSelection();
    selection.removeAllRanges(); selection.addRange(range);
    // Se copia el HTML de la firma tal cual, sin los estilos de esta página.
    const onCopy = (e) => { e.clipboardData.setData('text/html', signature); e.clipboardData.setData('text/plain', wrapper.innerText); e.preventDefault(); };
    document.addEventListener('copy', onCopy);
    let copied = false;
    try { copied = document.execCommand('copy'); } catch { copied = false; }
    document.removeEventListener('copy', onCopy);
    selection.removeAllRanges(); wrapper.remove();
    if (!copied) setView('codigo');
    setStatus(copied ? { ok: true, text: 'Firma copiada. Ya puedes pegarla en tu correo.' } : { ok: false, text: 'El navegador no ha permitido copiar. Usa el código HTML.' });
  };

  return <div className="window">
    <div className="grid lg:grid-cols-[430px_minmax(0,1fr)]">
      <div className="border-b border-line p-5 sm:p-6 lg:border-b-0 lg:border-r">
        <Segmented label="Sección del editor" value={panel} onChange={setPanel} options={[{ id: 'datos', name: 'Datos', icon: 'user' }, { id: 'diseno', name: 'Diseño', icon: 'brush' }]} />
        <div hidden={panel !== 'datos'}>
          <div className="mt-6 grid gap-x-3 gap-y-4 sm:grid-cols-2">
            <PhotoField value={form.avatarUrl} onChange={handleChange} linkError={errors.avatarUrl} showErrors={showErrors} onUploaded={(url) => setForm((prev) => ({ ...prev, avatarUrl: url }))} />
            <Field label="Nombre" {...bind('nombre')} placeholder="Nicolás Robles" required />
            <Field label="Puesto" {...bind('puesto')} placeholder="Business Advisor" required />
            <Field label="Email" {...bind('email')} type="email" placeholder="nombre@odoo.com" required />
            <Field label="Teléfono" {...bind('tel')} placeholder="+34 600 123 456" />
            <Field label="Enlace de LinkedIn" {...bind('linkedin')} placeholder="linkedin.com/in/tu-perfil" />
            <Field label="Texto del enlace" {...bind('linkedinLabel')} />
            <Field label="Enlace de agenda" {...bind('booking')} placeholder="odoo.com/book/tu-agenda" />
            <Field label="Texto de la agenda" {...bind('bookingLabel')} />
          </div>
          <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4 text-xs text-muted"><p>Se guarda solo en este navegador.</p><button type="button" onClick={resetForm} className="text-link flex-none">Borrar datos</button></div>
        </div>
        <div hidden={panel !== 'diseno'}>
          <h3 className="mt-6 text-sm font-medium text-ink">Plantilla</h3>
          <div className="mt-2 space-y-2">{TEMPLATES.map((tpl) => <button key={tpl.id} type="button" aria-pressed={tpl.id === template} onClick={() => setTemplate(tpl.id)} className="template"><span className="flex h-14 w-24 flex-none items-center rounded-xl bg-tint px-3"><TemplateSketch id={tpl.id} /></span><span><strong className="block text-sm font-semibold text-ink">{tpl.name}</strong><span className="mt-0.5 block text-[13px] leading-5 text-muted">{tpl.description}</span></span></button>)}</div>
          {template === 'agenda' && !normalizeUrl(form.booking) && <p role="status" className="mt-3 text-[13px] font-medium text-amber-800">Añade tu enlace de agenda en «Datos» para que aparezca el botón.</p>}
          <div className="mt-6 flex items-center justify-between"><h3 className="text-sm font-medium text-ink">Colores</h3>{customColors && <button type="button" onClick={resetColors} className="text-link text-xs">Volver a los de Odoo</button>}</div>
          <div className="mt-1"><ColorField label="Principal" {...bind('accent1')} /><ColorField label="Enlaces" {...bind('accent2')} /><ColorField label="Texto" {...bind('text')} /></div>
        </div>
      </div>
      <div className="min-w-0 bg-panel p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Segmented label="Vista previa" value={view} onChange={setView} options={[{ id: 'claro', name: 'Claro', icon: 'sun' }, { id: 'oscuro', name: 'Oscuro', icon: 'moon' }, { id: 'codigo', name: 'HTML', icon: 'code' }]} />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={copyHtml} className="btn btn-light"><Icon name="code" />Copiar HTML</button>
            <button type="button" onClick={copySignature} className="btn btn-primary"><Icon name="copy" />Copiar firma visual</button>
          </div>
        </div>
        {view === 'codigo'
          ? <textarea readOnly aria-label="Código HTML de la firma" value={signature} rows="24" className="code-area" />
          : <EmailPreview form={form} signature={signature} dark={view === 'oscuro'} />}
      </div>
    </div>
    <div aria-live="polite" className="toast-area">{status && <p className={`toast ${status.ok ? 'bg-ink' : 'bg-red-700'}`}>{status.text}</p>}</div>
  </div>;
}

function InstallGuide() {
  const [guideId, setGuideId] = useState('odoo');
  const guide = INSTALL_GUIDES.find((item) => item.id === guideId);
  return <section id="instalar" className="section text-center">
    <h2 className="heading">Instálala en tu correo.</h2>
    <p className="lead">Elige tu programa y sigue estos cuatro pasos.</p>
    <div className="mt-8"><Segmented label="Programa de correo" value={guideId} onChange={setGuideId} options={INSTALL_GUIDES} /></div>
    <ol className={`mt-12 grid gap-x-12 gap-y-10 text-left sm:grid-cols-2 ${guide.steps[0].title ? '' : 'lg:grid-cols-4'}`}>{guide.steps.map((step, index) => <li key={`${guide.id}-${index}`} className="guide-step">
      <span className="text-sm font-semibold text-primary">{index + 1}</span>
      {step.title
        ? <><h3 className="mt-2 text-[19px] font-semibold tracking-[-0.025em] text-ink">{step.title}</h3><ul className="mt-3 space-y-2.5">{step.items.map((item, i) => <li key={i} className="flex gap-3"><span className="mt-[10px] h-1 w-1 flex-none rounded-full bg-primary" /><span className="min-w-0">{item}</span></li>)}</ul></>
        : <p className="mt-2">{step}</p>}
    </li>)}</ol>
    <p className="mt-8 text-[13px] text-muted">Los nombres de los menús pueden cambiar un poco según la versión.</p>
  </section>;
}

function Logo() {
  return <a href="#inicio" className="flex items-center gap-2.5 text-[17px] font-semibold tracking-[-0.03em] text-ink"><svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#714B67" /><path d="M8 19.500c3.200-7.500 6-9.500 6.800-7.500.9 2.300-3.600 8.600-1.500 8.600 1.700 0 2.500-3.600 4-3.600 1.300 0 .5 2.600 2 2.600 1.200 0 1.800-1.100 4.700-1.100" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>Firmas Odoo</a>;
}

function App() {
  return <>
    <header className="site-header"><div className="wrap flex h-16 items-center justify-between gap-4">
      <Logo />
      <nav aria-label="Secciones" className="hidden gap-7 text-sm text-body md:flex"><a href="#editor" className="hover:text-ink">Editor</a><a href="#instalar" className="hover:text-ink">Instalación</a><a href="#consejos" className="hover:text-ink">Consejos</a></nav>
    </div></header>
    <main id="inicio">
      <div className="stage">
        <div className="wrap pb-10 pt-12 text-center md:pt-16">
          <h1 className="display">Tu firma de correo.<span className="block text-primary">Lista en minutos.</span></h1>
          <p className="lead">Pon tus datos, elige un diseño y cópiala. El texto legal se añade solo.</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3"><a href="#editor" className="btn btn-primary btn-large">Crear mi firma<Icon name="down" /></a><a href="#instalar" className="btn btn-light btn-large">Cómo instalarla</a></div>
        </div>
        <div id="editor" className="wrap scroll-mt-5 pb-16 md:pb-24"><Editor /></div>
      </div>
      <InstallGuide />
      <section id="consejos" className="section !pt-0">
        <h2 className="heading text-center">Antes de darla por terminada.</h2>
        <ul className="mt-10 grid gap-x-12 md:grid-cols-2">{TIPS.map(([title, text]) => <li key={title} className="border-b border-line py-5"><h3 className="text-[17px] font-semibold tracking-[-0.02em] text-ink">{title}</h3><p className="mt-1 text-[15px] leading-6 text-body">{text}</p></li>)}</ul>
      </section>
    </main>
    <footer className="border-t border-line"><div className="wrap flex flex-col items-center gap-3 py-10 text-center text-[13px] text-muted"><Logo /><p>Creado por <a href="https://www.linkedin.com/in/nicolas-x-robles/" target="_blank" rel="noopener noreferrer" className="text-link">Nicolás Robles</a></p><p className="-mt-1 text-[11px]">Las imágenes se alojan en <a href="https://cloudinary.com/privacy" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">Cloudinary</a>.</p></div></footer>
  </>;
}
createRoot(document.getElementById('root')).render(<App />);
