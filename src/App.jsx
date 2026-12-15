import { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, Check, ChevronDown, Copy, Download, Eye, FilePlus2, FormInput, LayoutDashboard, Link2, ListChecks, Plus, Search, Settings2, Share2, Trash2, Type, X } from 'lucide-react'

const starter = () => ({ id: crypto.randomUUID(), title: 'Customer feedback', description: 'Help us improve your experience. This short form takes less than two minutes.', fields: [
  { id: crypto.randomUUID(), type: 'text', label: 'Your name', required: true, placeholder: 'Enter your name' },
  { id: crypto.randomUUID(), type: 'email', label: 'Email address', required: true, placeholder: 'you@example.com' },
  { id: crypto.randomUUID(), type: 'select', label: 'How did you hear about us?', required: false, options: 'Social media,Friend,Search engine,Other' },
  { id: crypto.randomUUID(), type: 'textarea', label: 'What can we improve?', required: false, placeholder: 'Share your thoughts...' }
] })
const readForms = () => { try { return JSON.parse(localStorage.getItem('qf_forms') || '[]') } catch { return [] } }
const readResponses = () => { try { return JSON.parse(localStorage.getItem('qf_responses') || '{}') } catch { return {} } }
const encode = value => btoa(unescape(encodeURIComponent(JSON.stringify(value))))
const decode = value => JSON.parse(decodeURIComponent(escape(atob(value))))
const types = [{ value: 'text', label: 'Short answer' }, { value: 'textarea', label: 'Long answer' }, { value: 'email', label: 'Email' }, { value: 'number', label: 'Number' }, { value: 'select', label: 'Dropdown' }, { value: 'checkbox', label: 'Checkbox' }]

function App() {
  const [forms, setForms] = useState(readForms)
  const [responses, setResponses] = useState(readResponses)
  const [active, setActive] = useState(null)
  const [mode, setMode] = useState('dashboard')
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [answers, setAnswers] = useState({})
  const [shareForm, setShareForm] = useState(null)
  const [mobileNav, setMobileNav] = useState(false)

  useEffect(() => localStorage.setItem('qf_forms', JSON.stringify(forms)), [forms])
  useEffect(() => localStorage.setItem('qf_responses', JSON.stringify(responses)), [responses])
  useEffect(() => {
    if (location.hash.startsWith('#form=')) {
      try { setActive(decode(location.hash.slice(6))); setMode('public') } catch { setNotice('This form link is invalid.') }
    }
  }, [])

  const totalResponses = Object.values(responses).reduce((sum, rows) => sum + rows.length, 0)
  const updateActive = patch => setActive(current => ({ ...current, ...patch }))
  const saveForm = () => {
    if (!active?.title?.trim()) return setNotice('Give your form a title first.')
    setForms(current => current.some(f => f.id === active.id) ? current.map(f => f.id === active.id ? active : f) : [active, ...current])
    setMode('builder'); setNotice('Form saved successfully.')
  }
  const createForm = () => { setActive(starter()); setMode('builder'); setNotice('') }
  const updateField = (id, patch) => updateActive({ fields: active.fields.map(f => f.id === id ? { ...f, ...patch } : f) })
  const addField = type => updateActive({ fields: [...active.fields, { id: crypto.randomUUID(), type, label: 'Untitled question', required: false, placeholder: 'Type your answer', options: 'Option 1,Option 2' }] })
  const removeField = id => updateActive({ fields: active.fields.filter(f => f.id !== id) })
  const publish = form => {
    const url = new URL(location.href); url.hash = 'form=' + encode(form)
    setShareForm(url.toString()); setNotice('Share link generated.')
  }
  const submitResponse = form => {
    const missing = form.fields.find(f => f.required && (f.type === 'checkbox' ? !answers[f.id] : !String(answers[f.id] || '').trim()))
    if (missing) return setNotice('Please complete: ' + missing.label)
    if (form.fields.some(f => f.type === 'email' && answers[f.id] && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(answers[f.id]))) return setNotice('Please enter a valid email address.')
    const row = { id: crypto.randomUUID(), submittedAt: new Date().toISOString(), answers: { ...answers } }
    setResponses(current => ({ ...current, [form.id]: [...(current[form.id] || []), row] }))
    setAnswers({}); setNotice('Thank you — your response has been recorded in this browser.'); setMode('thanks')
  }
  const exportCsv = form => {
    const rows = responses[form.id] || []
    const headers = ['Submitted at', ...form.fields.map(f => f.label)]
    const quote = value => '"' + String(value ?? '').replaceAll('"', '""') + '"'
    const csv = [headers, ...rows.map(r => [r.submittedAt, ...form.fields.map(f => r.answers[f.id] ?? '')])].map(row => row.map(quote).join(',')).join('\n')
    const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); link.download = (form.title || 'quickforms').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-responses.csv'; link.click(); URL.revokeObjectURL(link.href)
  }
  const filtered = useMemo(() => forms.filter(f => f.title.toLowerCase().includes(search.toLowerCase())), [forms, search])
  const copyLink = async () => { try { await navigator.clipboard.writeText(shareForm); setNotice('Link copied to clipboard.') } catch { setNotice('Copy is unavailable. Select and copy the link manually.') } }

  const FormPreview = ({ form, publicMode = false }) => <div className="preview-wrap"><div className="form-card"><div className="form-accent"/><div className="form-inner"><span className="eyebrow">QUICKFORMS FORM</span><h1>{form.title}</h1><p className="form-description">{form.description}</p>{form.fields.map((field, index) => <div className="question" key={field.id}><label>{field.label}{field.required && <span className="required"> *</span>}</label>{field.type === 'textarea' ? <textarea disabled={!publicMode && mode !== 'public'} placeholder={field.placeholder} value={publicMode ? answers[field.id] || '' : undefined} onChange={e => setAnswers({ ...answers, [field.id]: e.target.value })}/> : field.type === 'select' ? <select disabled={!publicMode && mode !== 'public'} value={publicMode ? answers[field.id] || '' : undefined} onChange={e => setAnswers({ ...answers, [field.id]: e.target.value })}><option value="">Choose an option</option>{(field.options || '').split(',').map(o => <option key={o}>{o.trim()}</option>)}</select> : field.type === 'checkbox' ? <label className="checkline"><input type="checkbox" checked={!!answers[field.id]} onChange={e => setAnswers({ ...answers, [field.id]: e.target.checked })} disabled={!publicMode}/>{field.placeholder || 'Yes, I agree'}</label> : <input type={field.type} placeholder={field.placeholder} disabled={!publicMode} value={publicMode ? answers[field.id] || '' : undefined} onChange={e => setAnswers({ ...answers, [field.id]: e.target.value })}/>}</div>)}{publicMode && <button className="primary submit" onClick={() => submitResponse(form)}>Submit response <ArrowUpRight size={16}/></button>}</div></div></div>

  if (mode === 'public' && active) return <div className="public-page"><header className="public-header"><div className="brand"><span className="brand-mark"><FormInput size={19}/></span> quickforms</div><span className="powered">FORM BUILDER</span></header><FormPreview form={active} publicMode/><div className="public-foot">Powered by <b>QuickForms</b></div>{notice && <div className="toast">{notice}</div>}</div>
  if (mode === 'thanks') return <div className="thanks"><div className="success-icon"><Check size={30}/></div><h1>Response received</h1><p>Thanks for taking the time to fill out this form.</p><button className="secondary" onClick={() => { setMode('dashboard'); setActive(null); setNotice('') }}>Back to dashboard</button></div>

  return <div className="app-shell">
    <aside className={'sidebar ' + (mobileNav ? 'open' : '')}><div className="brand"><span className="brand-mark"><FormInput size={19}/></span> quickforms</div><div className="workspace-label">WORKSPACE</div><button className={'nav-item ' + (mode === 'dashboard' ? 'selected' : '')} onClick={() => { setMode('dashboard'); setMobileNav(false) }}><LayoutDashboard size={17}/> Overview</button><button className={'nav-item ' + (mode === 'responses' ? 'selected' : '')} onClick={() => { setMode('responses'); setMobileNav(false) }}><ListChecks size={17}/> Responses</button><div className="sidebar-bottom"><div className="avatar">D</div><div><b>My workspace</b><small>Free plan · Local mode</small></div><Settings2 size={16}/></div></aside>
    <main className="main">
      <header className="topbar"><button className="mobile-menu" onClick={() => setMobileNav(!mobileNav)}>☰</button><div className="breadcrumb">Workspace <span>/</span> {mode === 'builder' ? 'Form editor' : mode === 'responses' ? 'Responses' : 'Overview'}</div><div className="top-actions"><span className="status-dot"/> All changes saved <div className="avatar small">D</div></div></header>
      {mode === 'builder' && active ? <section className="content">
        <div className="page-heading"><div><button className="back-link" onClick={() => setMode('dashboard')}>← Back to forms</button><h1>Form editor</h1><p>Design your form and preview it before sharing.</p></div><div className="heading-actions"><button className="secondary" onClick={() => setMode('preview')}><Eye size={16}/> Preview</button><button className="primary" onClick={saveForm}><Check size={16}/> Save form</button></div></div>
        <div className="editor-grid"><div className="editor-panel"><div className="panel-title"><div><b><Type size={16}/> Form details</b><small>Give your form a clear purpose.</small></div></div><label className="input-label">Form title</label><input className="text-input" value={active.title} onChange={e => updateActive({ title: e.target.value })}/><label className="input-label">Description</label><textarea className="text-input description-input" value={active.description} onChange={e => updateActive({ description: e.target.value })}/><div className="section-divider"/><div className="panel-title"><div><b><ListChecks size={16}/> Questions</b><small>{active.fields.length} questions in this form</small></div><span className="count-pill">{active.fields.length}</span></div>
          {active.fields.map((field, i) => <div className="field-editor" key={field.id}><div className="field-top"><span className="field-number">{String(i + 1).padStart(2, '0')}</span><select value={field.type} onChange={e => updateField(field.id, { type: e.target.value })}>{types.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}</select><button className="icon-button danger" onClick={() => removeField(field.id)} title="Delete question"><Trash2 size={16}/></button></div><label className="input-label">Question label</label><input className="text-input" value={field.label} onChange={e => updateField(field.id, { label: e.target.value })}/>{field.type !== 'checkbox' && <><label className="input-label">Placeholder</label><input className="text-input" value={field.placeholder || ''} onChange={e => updateField(field.id, { placeholder: e.target.value })}/></>}{field.type === 'select' && <><label className="input-label">Options (comma separated)</label><input className="text-input" value={field.options || ''} onChange={e => updateField(field.id, { options: e.target.value })}/></>}<label className="required-toggle"><input type="checkbox" checked={field.required} onChange={e => updateField(field.id, { required: e.target.checked })}/> Required field</label></div>)}
          <div className="add-field"><span>Add a question</span><div>{types.map(t => <button key={t.value} onClick={() => addField(t.value)}><Plus size={14}/>{t.label}</button>)}</div></div>
        </div><div className="live-panel"><div className="live-title"><span><Eye size={15}/> Live preview</span><span className="live-badge">LIVE</span></div><FormPreview form={active}/><div className="tip"><b>Quick tip</b><p>Keep forms short and questions clear to improve completion rates.</p></div></div></div>
      </section> : mode === 'preview' && active ? <section className="content"><div className="page-heading"><div><button className="back-link" onClick={() => setMode('builder')}>← Back to editor</button><h1>Preview form</h1><p>This is how your form will appear to respondents.</p></div><div className="heading-actions"><button className="secondary" onClick={() => publish(active)}><Share2 size={16}/> Get share link</button><button className="primary" onClick={saveForm}>Save form</button></div></div><FormPreview form={active}/></section> : mode === 'responses' ? <section className="content"><div className="page-heading"><div><h1>Responses</h1><p>Review submissions collected in this browser.</p></div></div>{forms.length === 0 ? <div className="empty-state">Create your first form to start collecting responses.</div> : forms.map(form => <div className="response-card" key={form.id}><div><b>{form.title}</b><p>{(responses[form.id] || []).length} responses</p></div><button className="secondary" onClick={() => exportCsv(form)}><Download size={15}/> Export CSV</button></div>)}</section> : <section className="content">
        <div className="welcome-row"><div><span className="eyebrow">YOUR WORKSPACE</span><h1>Good work starts with <span>good questions.</span></h1><p>Create forms, collect feedback and keep every response organised.</p></div><button className="primary create-button" onClick={createForm}><Plus size={17}/> Create a form</button></div>
        <div className="stats-grid"><div className="stat-card"><div className="stat-icon purple"><FormInput size={18}/></div><span>Total forms</span><b>{forms.length}</b><small>Forms in your workspace</small></div><div className="stat-card"><div className="stat-icon green"><ListChecks size={18}/></div><span>Total responses</span><b>{totalResponses}</b><small>Submissions in this browser</small></div><div className="stat-card"><div className="stat-icon orange"><Share2 size={18}/></div><span>Published forms</span><b>{forms.length}</b><small>Ready to share</small></div></div>
        <div className="section-heading"><div><h2>Your forms</h2><p>Manage and publish your forms.</p></div><div className="search-box"><Search size={16}/><input placeholder="Search forms..." value={search} onChange={e => setSearch(e.target.value)}/></div></div>
        {filtered.length ? <div className="forms-grid">{filtered.map(form => <article className="form-tile" key={form.id}><div className="tile-top"><div className="tile-icon"><FilePlus2 size={20}/></div><span className="draft-tag">SAVED</span></div><h3>{form.title}</h3><p>{form.description}</p><div className="tile-meta"><span>{form.fields.length} questions</span><span>{(responses[form.id] || []).length} responses</span></div><div className="tile-actions"><button onClick={() => { setActive(form); setMode('builder') }}>Edit form <ArrowUpRight size={14}/></button><button onClick={() => publish(form)}><Share2 size={14}/> Share</button><button className="delete-action" onClick={() => { if (confirm('Delete this form and its local responses?')) { setForms(forms.filter(f => f.id !== form.id)); const next = { ...responses }; delete next[form.id]; setResponses(next) } }}><Trash2 size={14}/></button></div></article>)}</div> : <div className="empty-state"><div className="empty-icon"><FilePlus2 size={25}/></div><h3>{search ? 'No forms found' : 'Your workspace is ready'}</h3><p>{search ? 'Try another search term.' : 'Create your first form and start collecting responses.'}</p>{!search && <button className="primary" onClick={createForm}><Plus size={16}/> Create your first form</button>}</div>}
      </section>}
    </main>
    {notice && <div className="toast" onClick={() => setNotice('')}>{notice}<button><X size={14}/></button></div>}
    {shareForm && <div className="modal-backdrop" onClick={() => setShareForm(null)}><div className="share-modal" onClick={e => e.stopPropagation()}><button className="modal-close" onClick={() => setShareForm(null)}><X size={18}/></button><div className="success-icon"><Link2 size={23}/></div><h2>Your form link is ready</h2><p>Anyone with this link can open the form. Responses are saved locally in their browser in this starter release.</p><div className="copy-row"><input readOnly value={shareForm}/><button className="primary" onClick={copyLink}><Copy size={15}/> Copy</button></div></div></div>}
  </div>
}

export default App