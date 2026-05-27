import React, { useState, useEffect, useRef, useCallback } from 'react';

const COLORS = {
  oak: '#2C1A0E', bark: '#5C3A1E', moss: '#4A7C59', cream: '#FAF6F0',
  sand: '#E8DDD0', gold: '#C9973A', fog: '#8C7B6E', leaf: '#6B9E78',
  sky: '#4A7FAA', rose: '#B85C6E', border: '#D4C8BB', muted: '#8C7B6E'
};

const REL_COLORS = { parent:'#4A7FAA', child:'#4A7FAA', spouse:'#B85C6E', sibling:'#4A7C59', partner:'#C9973A' };
const REL_LABELS = { parent:'Parent', child:'Child', spouse:'Spouse', sibling:'Sibling', partner:'Partner' };

function getInitials(name) {
  return name.split(' ').map(w => w[0] || '').join('').slice(0, 2).toUpperCase() || '?';
}

const SAMPLE_PEOPLE = [
  { id: 1, name: 'William Smith', relationship: 'Great-grandfather', gender: 'male', birth: '1890-03-12', death: '1965-11-04', birthplace: 'Cork, Ireland', occupation: 'Farmer', notes: 'Emigrated to the US in 1912.', image: '' },
  { id: 2, name: "Mary O'Brien", relationship: 'Great-grandmother', gender: 'female', birth: '1895-07-23', death: '1970-02-14', birthplace: 'Killarney, Ireland', occupation: 'Homemaker', notes: '', image: '' },
  { id: 3, name: 'Thomas Smith', relationship: 'Grandfather', gender: 'male', birth: '1920-05-10', death: '2001-08-30', birthplace: 'Boston, MA', occupation: 'Carpenter', notes: '', image: '' },
  { id: 4, name: 'Eleanor Hayes', relationship: 'Grandmother', gender: 'female', birth: '1922-09-18', death: '2010-12-25', birthplace: 'Providence, RI', occupation: 'Nurse', notes: '', image: '' },
  { id: 5, name: 'Robert Smith', relationship: 'Father', gender: 'male', birth: '1950-01-04', death: '', birthplace: 'Boston, MA', occupation: 'Engineer', notes: '', image: '' },
  { id: 6, name: 'You', relationship: '', gender: '', birth: '1978-06-15', death: '', birthplace: '', occupation: '', notes: '', image: '' },
];
const SAMPLE_RELS = [
  { id: 'r1', from: 1, to: 3, type: 'parent' },
  { id: 'r2', from: 2, to: 3, type: 'parent' },
  { id: 'r3', from: 1, to: 2, type: 'spouse' },
  { id: 'r4', from: 3, to: 4, type: 'spouse' },
  { id: 'r5', from: 3, to: 5, type: 'parent' },
  { id: 'r6', from: 4, to: 5, type: 'parent' },
  { id: 'r7', from: 5, to: 6, type: 'parent' },
];

function buildLayout(people, relationships) {
  if (!people.length) return { nodes: [], edges: [] };
  const NODE_W = 160, NODE_H = 80, H_GAP = 40, V_GAP = 100;
  const children = {}, parents = {};
  people.forEach(p => { children[p.id] = []; parents[p.id] = []; });
  relationships.forEach(r => {
    if (r.type === 'parent') { children[r.from].push(r.to); parents[r.to].push(r.from); }
    if (r.type === 'child') { children[r.to].push(r.from); parents[r.from].push(r.to); }
  });
  const roots = people.filter(p => parents[p.id].length === 0).map(p => p.id);
  if (!roots.length) roots.push(people[0].id);
  const placed = new Map();
  let colCursor = 0;
  function placeSubtree(id, depth) {
    if (placed.has(id)) return;
    const kids = children[id] || [];
    if (!kids.length) {
      placed.set(id, { x: colCursor * (NODE_W + H_GAP), y: depth * (NODE_H + V_GAP) });
      colCursor++;
    } else {
      kids.forEach(kid => placeSubtree(kid, depth + 1));
      const first = placed.get(kids[0]), last = placed.get(kids[kids.length - 1]);
      placed.set(id, { x: first && last ? (first.x + last.x) / 2 : colCursor * (NODE_W + H_GAP), y: depth * (NODE_H + V_GAP) });
      if (!first) colCursor++;
    }
  }
  roots.forEach(r => placeSubtree(r, 0));
  people.forEach(p => { if (!placed.has(p.id)) { placed.set(p.id, { x: colCursor * (NODE_W + H_GAP), y: 0 }); colCursor++; } });
  const nodes = people.map(p => ({ ...p, ...placed.get(p.id), w: NODE_W, h: NODE_H }));
  const edges = [];
  relationships.forEach(r => {
    const from = placed.get(r.from), to = placed.get(r.to);
    if (!from || !to) return;
    if (r.type === 'spouse' || r.type === 'sibling' || r.type === 'partner') {
      edges.push({ ...r, x1: from.x + NODE_W, y1: from.y + NODE_H / 2, x2: to.x, y2: to.y + NODE_H / 2, horizontal: true });
    } else {
      edges.push({ ...r, x1: from.x + NODE_W / 2, y1: from.y + NODE_H, x2: to.x + NODE_W / 2, y2: to.y });
    }
  });
  return { nodes, edges };
}

// ─── PERSON FORM ────────────────────────────────────────────────────
function PersonForm({ person, people, relationships, onSave, onCancel, onDelete, onDeleteRel }) {
  const [form, setForm] = useState({
    name: person?.name || '', relationship: person?.relationship || '',
    gender: person?.gender || '', birth: person?.birth || '',
    death: person?.death || '', birthplace: person?.birthplace || '',
    occupation: person?.occupation || '', notes: person?.notes || '',
    image: person?.image || ''
  });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const handleImg = (e) => {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => set('image', ev.target.result);
    reader.readAsDataURL(file);
  };
  const myRels = person ? relationships.filter(r => r.from === person.id || r.to === person.id) : [];

  return (
    <div>
      {/* Photo */}
      <div style={{ marginBottom: 14 }}>
        <label style={labelStyle}>Photo</label>
        <label style={{ display: 'block', border: `2px dashed ${COLORS.border}`, borderRadius: 10, padding: 14, textAlign: 'center', cursor: 'pointer' }}>
          {form.image
            ? <img src={form.image} alt="preview" style={{ width: 60, height: 60, borderRadius: '50%', objectFit: 'cover', display: 'block', margin: '0 auto 8px' }} />
            : <div style={{ fontSize: 28, marginBottom: 6 }}>📷</div>}
          <span style={{ fontSize: 12, color: COLORS.muted }}>{form.image ? 'Click to change' : 'Click to upload photo'}</span>
          <input type="file" accept="image/*" onChange={handleImg} style={{ display: 'none' }} />
        </label>
      </div>
      <Field label="Full Name *" value={form.name} onChange={v => set('name', v)} placeholder="e.g. Margaret Rose Smith" />
      <Field label="Role / Title" value={form.relationship} onChange={v => set('relationship', v)} placeholder="e.g. Grandmother, Uncle" />
      <div style={{ marginBottom: 14 }}>
        <label style={labelStyle}>Gender</label>
        <select value={form.gender} onChange={e => set('gender', e.target.value)} style={inputStyle}>
          <option value="">Prefer not to say</option>
          <option value="male">Male</option>
          <option value="female">Female</option>
          <option value="other">Other</option>
        </select>
      </div>
      <Field label="Date of Birth" value={form.birth} onChange={v => set('birth', v)} type="date" />
      <Field label="Date of Death (blank if living)" value={form.death} onChange={v => set('death', v)} type="date" />
      <Field label="Birthplace" value={form.birthplace} onChange={v => set('birthplace', v)} placeholder="e.g. Dublin, Ireland" />
      <Field label="Occupation" value={form.occupation} onChange={v => set('occupation', v)} placeholder="e.g. Teacher, Farmer" />
      <div style={{ marginBottom: 14 }}>
        <label style={labelStyle}>Notes / Biography</label>
        <textarea value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Stories, memories…" style={{ ...inputStyle, resize: 'vertical', minHeight: 60 }} />
      </div>
      {person && myRels.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <label style={labelStyle}>Linked Relationships</label>
          <div>
            {myRels.map(r => {
              const other = people.find(p => p.id === (r.from === person.id ? r.to : r.from));
              if (!other) return null;
              return (
                <span key={r.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: COLORS.sand, border: `1px solid ${COLORS.border}`, borderRadius: 20, padding: '3px 8px', fontSize: 11, margin: 2 }}>
                  {REL_LABELS[r.type]} of {other.name}
                  <button onClick={() => onDeleteRel(r.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: COLORS.muted, fontSize: 13 }}>×</button>
                </span>
              );
            })}
          </div>
        </div>
      )}
      <button onClick={() => { if (!form.name.trim()) { alert('Name is required'); return; } onSave(form); }} style={btnPrimary}>
        {person ? 'Save Changes' : 'Add to Tree'}
      </button>
      {onCancel && <button onClick={onCancel} style={btnSecondary}>Cancel</button>}
      {onDelete && <button onClick={onDelete} style={btnDanger}>Remove from tree</button>}
    </div>
  );
}

function Field({ label, value, onChange, placeholder, type = 'text' }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={labelStyle}>{label}</label>
      <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} style={inputStyle} />
    </div>
  );
}

// ─── TREE SVG ────────────────────────────────────────────────────────
function TreeSVG({ nodes, edges, selectedId, onSelect }) {
  if (!nodes.length) return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', color: COLORS.muted }}>
      <div style={{ fontSize: 48, marginBottom: 12 }}>🌳</div>
      <p style={{ fontSize: 14 }}>Add people to grow your family tree</p>
    </div>
  );
  const PAD = 80;
  const minX = Math.min(...nodes.map(n => n.x)) - PAD;
  const minY = Math.min(...nodes.map(n => n.y)) - PAD;
  const maxX = Math.max(...nodes.map(n => n.x + n.w)) + PAD;
  const maxY = Math.max(...nodes.map(n => n.y + n.h)) + PAD;
  const W = maxX - minX, H = maxY - minY;

  return (
    <svg width={W} height={H} xmlns="http://www.w3.org/2000/svg">
      <defs>
        {Object.entries(REL_COLORS).map(([t, c]) => (
          <marker key={t} id={`arr-${t}`} markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
            <path d="M0,0 L0,6 L8,3 z" fill={c} />
          </marker>
        ))}
      </defs>
      {edges.filter(e => !e.horizontal).map(e => {
        const x1 = e.x1 - minX, y1 = e.y1 - minY, x2 = e.x2 - minX, y2 = e.y2 - minY;
        const my = (y1 + y2) / 2;
        return (
          <g key={e.id}>
            <path d={`M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2}`} fill="none" stroke={REL_COLORS[e.type]} strokeWidth="1.5" opacity="0.7" markerEnd={`url(#arr-${e.type})`} />
            <text x={(x1 + x2) / 2} y={my} textAnchor="middle" fontSize="9" fill={REL_COLORS[e.type]} fontFamily="sans-serif" opacity="0.8">{REL_LABELS[e.type]}</text>
          </g>
        );
      })}
      {edges.filter(e => e.horizontal).map(e => (
        <g key={e.id + '-h'}>
          <line x1={e.x1 - minX} y1={e.y1 - minY} x2={e.x2 - minX} y2={e.y2 - minY} stroke={REL_COLORS[e.type]} strokeWidth="2" strokeDasharray="6,3" opacity="0.6" />
          <text x={(e.x1 + e.x2) / 2 - minX} y={e.y1 - minY - 6} textAnchor="middle" fontSize="9" fill={REL_COLORS[e.type]} fontFamily="sans-serif" opacity="0.8">{REL_LABELS[e.type]}</text>
        </g>
      ))}
      {nodes.map(n => {
        const x = n.x - minX, y = n.y - minY;
        const sel = selectedId === n.id;
        return (
          <g key={n.id} onClick={() => onSelect(n.id)} style={{ cursor: 'pointer' }}>
            <rect x={x} y={y} width={n.w} height={n.h} rx="12" fill={n.death ? '#F5F0EB' : '#FFFFFF'} stroke={sel ? COLORS.gold : COLORS.border} strokeWidth={sel ? 2.5 : 1} filter={sel ? 'drop-shadow(0 0 6px rgba(201,151,58,0.4))' : ''} />
            {n.image
              ? <image href={n.image} x={x + 8} y={y + 10} width="40" height="40" clipPath="inset(0 round 20px)" />
              : <>
                <rect x={x + 8} y={y + 10} width="40" height="40" rx="20" fill={COLORS.sand} />
                <text x={x + 28} y={y + 36} textAnchor="middle" fontSize="14" fontWeight="500" fill={COLORS.bark} fontFamily="sans-serif">{getInitials(n.name)}</text>
              </>}
            {n.death && <><rect x={x + n.w - 44} y={y + 6} width={38} height={14} rx="7" fill={COLORS.sand} /><text x={x + n.w - 25} y={y + 17} textAnchor="middle" fontSize="9" fill={COLORS.muted} fontFamily="sans-serif">Deceased</text></>}
            <text x={x + 58} y={y + 26} fontSize="13" fontWeight="500" fill={COLORS.oak} fontFamily="sans-serif">{n.name.length > 14 ? n.name.slice(0, 13) + '…' : n.name}</text>
            {n.relationship && <text x={x + 58} y={y + 40} fontSize="10" fill={COLORS.muted} fontFamily="sans-serif">{n.relationship.slice(0, 16)}</text>}
            <text x={x + 58} y={y + 55} fontSize="10" fill={COLORS.muted} fontFamily="sans-serif">
              {n.birth ? (n.death ? `${n.birth.slice(0, 4)}–${n.death.slice(0, 4)}` : `b. ${n.birth.slice(0, 4)}`) : ''}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// ─── MAIN APP ────────────────────────────────────────────────────────
export default function App() {
  const stored = JSON.parse(localStorage.getItem('ft-data') || 'null');
  const [people, setPeople] = useState(stored?.people || SAMPLE_PEOPLE);
  const [relationships, setRelationships] = useState(stored?.relationships || SAMPLE_RELS);
  const [nextId, setNextId] = useState(stored?.nextId || 7);
  const [tab, setTab] = useState('list');
  const [selectedId, setSelectedId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [showRelModal, setShowRelModal] = useState(false);
  const [relFrom, setRelFrom] = useState('');
  const [relTo, setRelTo] = useState('');
  const [relType, setRelType] = useState('parent');
  const [transform, setTransform] = useState({ x: 60, y: 60, scale: 1 });
  const [panState, setPanState] = useState(null);
  const wrapRef = useRef();

  const save = useCallback((p, r, n) => {
    localStorage.setItem('ft-data', JSON.stringify({ people: p, relationships: r, nextId: n }));
  }, []);

  const { nodes, edges } = buildLayout(people, relationships);

  // Auto-fit on load
  useEffect(() => { setTimeout(fitView, 200); }, [nodes.length]);

  function fitView() {
    if (!wrapRef.current || !nodes.length) return;
    const PAD = 80;
    const minX = Math.min(...nodes.map(n => n.x)) - PAD;
    const minY = Math.min(...nodes.map(n => n.y)) - PAD;
    const maxX = Math.max(...nodes.map(n => n.x + 160)) + PAD;
    const maxY = Math.max(...nodes.map(n => n.y + 80)) + PAD;
    const sw = maxX - minX, sh = maxY - minY;
    const ww = wrapRef.current.clientWidth, wh = wrapRef.current.clientHeight;
    const scale = Math.min(ww / sw, wh / sh, 1) * 0.85;
    setTransform({ x: (ww - sw * scale) / 2, y: (wh - sh * scale) / 2, scale });
  }

  function addPerson(form) {
    const newPeople = [...people, { id: nextId, ...form }];
    const newId = nextId + 1;
    setPeople(newPeople); setNextId(newId); save(newPeople, relationships, newId);
    setTab('list'); setTimeout(fitView, 100);
  }

  function updatePerson(id, form) {
    const newPeople = people.map(p => p.id === id ? { ...p, ...form } : p);
    setPeople(newPeople); save(newPeople, relationships, nextId);
    setTab('list');
  }

  function deletePerson(id) {
    if (!window.confirm('Remove this person from the tree?')) return;
    const newPeople = people.filter(p => p.id !== id);
    const newRels = relationships.filter(r => r.from !== id && r.to !== id);
    setPeople(newPeople); setRelationships(newRels);
    save(newPeople, newRels, nextId); setTab('list');
    if (selectedId === id) setSelectedId(null);
  }

  function deleteRel(rid) {
    const newRels = relationships.filter(r => r.id !== rid);
    setRelationships(newRels); save(people, newRels, nextId);
  }

  function saveRelationship() {
    const from = parseInt(relFrom), to = parseInt(relTo);
    if (!from || !to || from === to) { alert('Select two different people.'); return; }
    const newRels = [...relationships, { id: `r${Date.now()}`, from, to, type: relType }];
    setRelationships(newRels); save(people, newRels, nextId); setShowRelModal(false);
  }

  // Pan & zoom
  const onMouseDown = e => { if (e.target.closest('g')) return; setPanState({ startX: e.clientX, startY: e.clientY, ox: transform.x, oy: transform.y }); };
  const onMouseMove = e => { if (!panState) return; setTransform(t => ({ ...t, x: panState.ox + e.clientX - panState.startX, y: panState.oy + e.clientY - panState.startY })); };
  const onMouseUp = () => setPanState(null);
  const onWheel = e => { e.preventDefault(); const f = e.deltaY < 0 ? 1.1 : 0.9; setTransform(t => ({ ...t, scale: Math.min(3, Math.max(0.2, t.scale * f)) })); };
  useEffect(() => {
    const el = wrapRef.current; if (!el) return;
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  });

  const editingPerson = people.find(p => p.id === editingId);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', fontFamily: "'DM Sans', sans-serif", background: '#FAF6F0', color: COLORS.oak, overflow: 'hidden' }}>
      {/* HEADER */}
      <div style={{ background: COLORS.oak, color: COLORS.cream, padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
        <span style={{ fontSize: 20 }}>🌳</span>
        <span style={{ fontFamily: 'Georgia, serif', fontSize: 18, fontWeight: 600, flex: 1 }}>Family Tree</span>
        <Hbtn onClick={() => setTab('list')}>People</Hbtn>
        <Hbtn onClick={() => { setRelFrom(String(people[0]?.id || '')); setRelTo(String(people[1]?.id || '')); setShowRelModal(true); }}>+ Link</Hbtn>
        <Hbtn gold onClick={() => setTab('add')}>+ Add Person</Hbtn>
      </div>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* CANVAS */}
        <div ref={wrapRef} style={{ flex: 1, position: 'relative', overflow: 'hidden', cursor: panState ? 'grabbing' : 'grab' }}
          onMouseDown={onMouseDown} onMouseMove={onMouseMove} onMouseUp={onMouseUp} onMouseLeave={onMouseUp}>
          <div style={{ position: 'absolute', inset: 0, opacity: 0.04, backgroundImage: 'repeating-linear-gradient(0deg,#5C3A1E 0,#5C3A1E 1px,transparent 1px,transparent 40px),repeating-linear-gradient(90deg,#5C3A1E 0,#5C3A1E 1px,transparent 1px,transparent 40px)' }} />
          <div style={{ position: 'absolute', top: 0, left: 0, transform: `translate(${transform.x}px,${transform.y}px) scale(${transform.scale})`, transformOrigin: '0 0' }}>
            <TreeSVG nodes={nodes} edges={edges} selectedId={selectedId} onSelect={id => { setSelectedId(s => s === id ? null : id); }} />
          </div>
          {/* Zoom controls */}
          <div style={{ position: 'absolute', bottom: 16, right: 16, display: 'flex', flexDirection: 'column', gap: 6 }}>
            {[{ label: '+', action: () => setTransform(t => ({ ...t, scale: Math.min(3, t.scale * 1.2) })) },
              { label: '−', action: () => setTransform(t => ({ ...t, scale: Math.max(0.2, t.scale * 0.8) })) },
              { label: '⊡', action: fitView }
            ].map(b => (
              <button key={b.label} onClick={b.action} style={{ width: 36, height: 36, background: '#fff', border: `1px solid ${COLORS.border}`, borderRadius: 8, fontSize: 16, cursor: 'pointer', color: COLORS.bark }}>{b.label}</button>
            ))}
          </div>
        </div>

        {/* SIDE PANEL */}
        <div style={{ width: 300, background: '#fff', borderLeft: `1px solid ${COLORS.border}`, display: 'flex', flexDirection: 'column', overflow: 'hidden', flexShrink: 0 }}>
          <div style={{ padding: '12px 16px 8px', borderBottom: `1px solid ${COLORS.border}` }}>
            <div style={{ fontFamily: 'Georgia, serif', fontSize: 15, fontWeight: 600 }}>
              {tab === 'list' ? 'People' : tab === 'add' ? 'Add Person' : 'Edit Person'}
            </div>
            <div style={{ fontSize: 11, color: COLORS.muted, marginTop: 2 }}>
              {people.length} people · {relationships.length} relationships
            </div>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: 12 }}>
            {tab === 'list' && (
              people.length === 0
                ? <div style={{ textAlign: 'center', padding: 32, color: COLORS.muted }}><div style={{ fontSize: 32 }}>👨‍👩‍👧</div><p style={{ fontSize: 13, marginTop: 8 }}>No people yet. Click + Add Person.</p></div>
                : people.map(p => (
                  <div key={p.id} onClick={() => { setSelectedId(s => s === p.id ? null : p.id); }}
                    style={{ display: 'flex', alignItems: 'center', gap: 10, background: selectedId === p.id ? '#fef6e8' : '#FAF6F0', border: `1px solid ${selectedId === p.id ? COLORS.gold : COLORS.border}`, borderRadius: 10, padding: '10px 12px', marginBottom: 8, cursor: 'pointer' }}>
                    {p.image
                      ? <img src={p.image} alt={p.name} style={{ width: 38, height: 38, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
                      : <div style={{ width: 38, height: 38, borderRadius: '50%', background: COLORS.sand, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 500, color: COLORS.bark, flexShrink: 0 }}>{getInitials(p.name)}</div>}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</div>
                      <div style={{ fontSize: 11, color: COLORS.muted }}>{p.relationship || ''} {p.birth ? 'b.' + p.birth.slice(0, 4) : ''}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button onClick={e => { e.stopPropagation(); setEditingId(p.id); setTab('edit'); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: COLORS.muted, fontSize: 14 }}>✎</button>
                      <button onClick={e => { e.stopPropagation(); deletePerson(p.id); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: COLORS.rose, fontSize: 14 }}>✕</button>
                    </div>
                  </div>
                ))
            )}
            {tab === 'add' && (
              <PersonForm people={people} relationships={relationships} onSave={addPerson} onCancel={() => setTab('list')} onDeleteRel={deleteRel} />
            )}
            {tab === 'edit' && editingPerson && (
              <PersonForm person={editingPerson} people={people} relationships={relationships}
                onSave={form => updatePerson(editingPerson.id, form)}
                onCancel={() => setTab('list')}
                onDelete={() => deletePerson(editingPerson.id)}
                onDeleteRel={deleteRel} />
            )}
          </div>
        </div>
      </div>

      {/* REL MODAL */}
      {showRelModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(44,26,14,0.4)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={e => { if (e.target === e.currentTarget) setShowRelModal(false); }}>
          <div style={{ background: '#fff', borderRadius: 16, padding: 20, width: 320, maxWidth: '90vw' }}>
            <div style={{ fontFamily: 'Georgia, serif', fontSize: 17, marginBottom: 16, color: COLORS.oak }}>Add Relationship</div>
            <div style={{ marginBottom: 10 }}><label style={labelStyle}>From Person</label>
              <select value={relFrom} onChange={e => setRelFrom(e.target.value)} style={inputStyle}>
                {people.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select></div>
            <div style={{ marginBottom: 10 }}><label style={labelStyle}>Relationship</label>
              <select value={relType} onChange={e => setRelType(e.target.value)} style={inputStyle}>
                <option value="parent">Parent of →</option>
                <option value="child">Child of →</option>
                <option value="spouse">Spouse ↔</option>
                <option value="sibling">Sibling ↔</option>
                <option value="partner">Partner ↔</option>
              </select></div>
            <div style={{ marginBottom: 16 }}><label style={labelStyle}>To Person</label>
              <select value={relTo} onChange={e => setRelTo(e.target.value)} style={inputStyle}>
                {people.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select></div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => setShowRelModal(false)} style={{ ...btnSecondary, flex: 1 }}>Cancel</button>
              <button onClick={saveRelationship} style={{ ...btnPrimary, flex: 1 }}>Save Link</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── STYLE CONSTANTS ────────────────────────────────────────────────
function Hbtn({ children, onClick, gold }) {
  return <button onClick={onClick} style={{ background: gold ? '#C9973A' : 'rgba(255,255,255,0.12)', border: `1px solid ${gold ? '#C9973A' : 'rgba(255,255,255,0.2)'}`, color: '#FAF6F0', padding: '6px 12px', borderRadius: 20, fontSize: 12, cursor: 'pointer', fontFamily: 'sans-serif', fontWeight: 500 }}>{children}</button>;
}
const labelStyle = { fontSize: 11, fontWeight: 500, color: '#8C7B6E', letterSpacing: '0.05em', textTransform: 'uppercase', display: 'block', marginBottom: 4 };
const inputStyle = { width: '100%', background: '#FAF6F0', border: '1px solid #D4C8BB', borderRadius: 8, padding: '8px 10px', fontSize: 13, fontFamily: 'sans-serif', color: '#2C1A0E', outline: 'none', boxSizing: 'border-box' };
const btnPrimary = { width: '100%', padding: 9, borderRadius: 8, border: 'none', fontSize: 13, fontWeight: 500, cursor: 'pointer', background: '#2C1A0E', color: '#FAF6F0', marginBottom: 6, fontFamily: 'sans-serif' };
const btnSecondary = { width: '100%', padding: 9, borderRadius: 8, border: 'none', fontSize: 13, fontWeight: 500, cursor: 'pointer', background: '#E8DDD0', color: '#2C1A0E', marginBottom: 6, fontFamily: 'sans-serif' };
const btnDanger = { width: '100%', padding: 9, borderRadius: 8, border: '1px solid #e8b8c0', fontSize: 13, fontWeight: 500, cursor: 'pointer', background: '#f8e8eb', color: '#B85C6E', marginBottom: 6, fontFamily: 'sans-serif' };