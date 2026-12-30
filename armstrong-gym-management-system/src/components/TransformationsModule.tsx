import React, { useState, useRef } from 'react';
import {
  Sparkles, PlusCircle, Trash2, Edit, X, Upload, Camera,
  Eye, EyeOff, ArrowUp, ArrowDown, CheckCircle2, AlertTriangle,
} from 'lucide-react';
import { Transformation, TransformationCategory } from '../types';
import toast from 'react-hot-toast';
import { uploadImage } from '../api/client';
import { ConfirmDialog } from './ConfirmDialog';
import { useFocusTrap } from '../hooks/useFocusTrap';

interface TransformationsModuleProps {
  transformations: Transformation[];
  onAdd:    (data: Partial<Transformation>) => Promise<void>;
  onUpdate: (id: string, data: Partial<Transformation>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const CATEGORY_LABELS: Record<TransformationCategory, string> = {
  fatloss:  'Fat Loss',
  muscle:   'Muscle Gain',
  recomp:   'Body Recomp',
  strength: 'Strength',
};

const CATEGORY_COLORS: Record<TransformationCategory, string> = {
  fatloss:  'bg-orange-500/20 text-orange-400 border-orange-500/30',
  muscle:   'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  recomp:   'bg-purple-500/20 text-purple-400 border-purple-500/30',
  strength: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
};

const EMPTY_FORM = {
  clientName: '', age: 0, category: 'fatloss' as TransformationCategory,
  duration: '', statPrimary: '', statSecondary: '',
  beforeImg: '', afterImg: '', trainerName: '', quote: '',
  displayOrder: 0, isPublished: true,
};

export const TransformationsModule: React.FC<TransformationsModuleProps> = ({
  transformations, onAdd, onUpdate, onDelete,
}) => {
  const [showModal, setShowModal]       = useState(false);
  const [editing, setEditing]           = useState<Transformation | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<Transformation | null>(null);
  const [form, setForm]                 = useState(EMPTY_FORM);
  const [uploadingBefore, setUploadingBefore] = useState(false);
  const [uploadingAfter,  setUploadingAfter]  = useState(false);
  const [saving, setSaving]             = useState(false);

  const beforeRef = useRef<HTMLInputElement>(null);
  const afterRef  = useRef<HTMLInputElement>(null);
  const modalRef  = useFocusTrap<HTMLDivElement>(showModal);

  const openAdd = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, displayOrder: transformations.length });
    setShowModal(true);
  };

  const openEdit = (t: Transformation) => {
    setEditing(t);
    setForm({
      clientName: t.clientName, age: t.age, category: t.category,
      duration: t.duration, statPrimary: t.statPrimary,
      statSecondary: t.statSecondary, beforeImg: t.beforeImg,
      afterImg: t.afterImg, trainerName: t.trainerName,
      quote: t.quote, displayOrder: t.displayOrder, isPublished: t.isPublished,
    });
    setShowModal(true);
  };

  const closeModal = () => { setShowModal(false); setEditing(null); setForm(EMPTY_FORM); };

  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'beforeImg' | 'afterImg'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const dataUri = ev.target?.result as string;
      if (!dataUri) return;
      setForm(prev => ({ ...prev, [field]: dataUri }));
      if (field === 'beforeImg') setUploadingBefore(true);
      else                       setUploadingAfter(true);
      try {
        const url = await uploadImage(dataUri, 'members');
        setForm(prev => ({ ...prev, [field]: url }));
      } catch {
        toast.error('Image upload failed — using local preview');
      } finally {
        if (field === 'beforeImg') setUploadingBefore(false);
        else                       setUploadingAfter(false);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.clientName.trim()) { toast.error('Client name is required'); return; }
    if (!form.beforeImg)         { toast.error('Before photo is required'); return; }
    if (!form.afterImg)          { toast.error('After photo is required');  return; }
    setSaving(true);
    try {
      if (editing) {
        await onUpdate(editing.id, form);
        toast.success('Transformation updated!');
      } else {
        await onAdd(form);
        toast.success('Transformation added!');
      }
      closeModal();
    } catch (err: any) {
      toast.error(err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (t: Transformation) => {
    try {
      await onUpdate(t.id, { isPublished: !t.isPublished });
      toast.success(t.isPublished ? 'Hidden from website' : 'Published to website');
    } catch { toast.error('Failed to update publish status'); }
  };

  const sorted = [...transformations].sort((a, b) => a.displayOrder - b.displayOrder);

  const inp  = 'w-full px-3.5 py-2 text-xs bg-white/5 text-white rounded-xl border border-white/10 focus:outline-none focus:border-[#D6AC50]';
  const lbl  = 'block text-xs font-semibold text-white/70 mb-1';

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#D6AC50]" aria-hidden="true" />
            Client Transformations
          </h1>
          <p className="text-xs text-white/50">
            Manage before &amp; after results shown on the public website
          </p>
        </div>
        <button onClick={openAdd}
          className="px-4 py-2.5 rounded-xl bg-[#D6AC50] hover:bg-[#E8C875] text-[#17120A] font-extrabold text-xs shadow-lg shadow-[#D6AC50]/20 flex items-center gap-2 transition-all">
          <PlusCircle className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
          Add Transformation
        </button>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {(Object.keys(CATEGORY_LABELS) as TransformationCategory[]).map(cat => (
          <div key={cat} className="glass-card border border-white/10 rounded-2xl p-4 text-center">
            <p className="text-2xl font-black text-white">
              {transformations.filter(t => t.category === cat).length}
            </p>
            <p className={`text-[10px] font-bold uppercase tracking-wider mt-1 px-2 py-0.5 rounded-full border inline-block ${CATEGORY_COLORS[cat]}`}>
              {CATEGORY_LABELS[cat]}
            </p>
          </div>
        ))}
      </div>

      {/* Empty state */}
      {transformations.length === 0 && (
        <div className="glass-card border border-white/10 rounded-3xl p-14 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-[#D6AC50]/10 text-[#D6AC50] flex items-center justify-center mx-auto">
            <Sparkles className="w-8 h-8" aria-hidden="true" />
          </div>
          <h3 className="text-base font-black text-white uppercase tracking-wider">No Transformations Yet</h3>
          <p className="text-xs text-white/50">Click "Add Transformation" to showcase your first client result.</p>
        </div>
      )}

      {/* Cards grid */}
      {sorted.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {sorted.map((t) => (
            <div key={t.id}
              className={`glass-card border rounded-3xl p-5 space-y-4 transition-all ${
                t.isPublished ? 'border-white/15 hover:border-white/25' : 'border-white/5 opacity-60'
              }`}>
              {/* Card header */}
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-[9px] font-black px-2 py-0.5 rounded-full border uppercase tracking-widest ${CATEGORY_COLORS[t.category]}`}>
                      {CATEGORY_LABELS[t.category]}
                    </span>
                    {!t.isPublished && (
                      <span className="text-[9px] font-black px-2 py-0.5 rounded-full border bg-white/5 text-white/40 border-white/10 uppercase tracking-widest">
                        Hidden
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-black text-white">{t.clientName}
                    <span className="text-xs text-white/40 font-normal ml-1">({t.age} yrs)</span>
                  </h3>
                  <p className="text-[10px] text-white/50 font-mono">{t.id} · Coach: {t.trainerName || '—'}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button onClick={() => togglePublish(t)}
                    title={t.isPublished ? 'Hide from website' : 'Publish to website'}
                    className={`p-1.5 rounded-lg transition-colors ${
                      t.isPublished
                        ? 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
                        : 'bg-white/5 text-white/40 hover:bg-white/10'
                    }`}>
                    {t.isPublished ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                  <button onClick={() => openEdit(t)} title="Edit"
                    className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 transition-colors">
                    <Edit className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button onClick={() => setConfirmTarget(t)} title="Delete"
                    className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 transition-colors">
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Before / After photos */}
              <div className="grid grid-cols-2 gap-2">
                <div className="relative rounded-xl overflow-hidden border border-white/10 bg-black/40">
                  {t.beforeImg
                    ? <img src={t.beforeImg} alt="Before" className="w-full h-32 object-cover filter grayscale contrast-110" />
                    : <div className="w-full h-32 flex items-center justify-center text-white/20 text-xs">No photo</div>}
                  <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-black/80 text-white/70 text-[9px] font-black uppercase">BEFORE</span>
                </div>
                <div className="relative rounded-xl overflow-hidden border border-[#D6AC50]/40 bg-black/40">
                  {t.afterImg
                    ? <img src={t.afterImg} alt="After" className="w-full h-32 object-cover" />
                    : <div className="w-full h-32 flex items-center justify-center text-white/20 text-xs">No photo</div>}
                  <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-[#D6AC50] text-[#17120A] text-[9px] font-black uppercase">AFTER</span>
                </div>
              </div>

              {/* Stats */}
              <div className="flex items-center gap-3">
                <span className="text-xs font-black text-[#D6AC50] px-3 py-1 rounded-full bg-[#D6AC50]/20 border border-[#D6AC50]/30 uppercase tracking-widest">
                  {t.statPrimary}
                </span>
                <span className="text-[10px] text-white/50 font-mono">{t.duration}</span>
              </div>

              {t.quote && (
                <p className="text-xs text-white/60 italic leading-relaxed bg-white/5 px-3.5 py-2.5 rounded-xl border border-white/10 line-clamp-2">
                  "{t.quote}"
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ── Add / Edit Modal ─────────────────────────────────────────────────── */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-start justify-center p-4 overflow-y-auto"
          role="dialog" aria-modal="true" aria-labelledby="trf-modal-title">
          <div ref={modalRef}
            className="bg-[#0D0D0D] border border-white/15 rounded-3xl w-full max-w-2xl p-6 space-y-5 shadow-2xl relative my-8">
            <button onClick={closeModal} aria-label="Close"
              className="absolute top-5 right-5 text-white/50 hover:text-white">
              <X className="w-5 h-5" aria-hidden="true" />
            </button>

            <div>
              <h2 id="trf-modal-title" className="text-lg font-black text-white">
                {editing ? 'Edit Transformation' : 'Add Client Transformation'}
              </h2>
              <p className="text-xs text-white/50">
                {editing ? `Editing ${editing.id}` : 'Upload before & after photos and enter client result details.'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Row 1 */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label htmlFor="trf-client" className={lbl}>Client Name *</label>
                  <input id="trf-client" type="text" required value={form.clientName}
                    onChange={e => setForm(p => ({...p, clientName: e.target.value}))}
                    className={inp} placeholder="e.g. Ahmed Khan" />
                </div>
                <div>
                  <label htmlFor="trf-age" className={lbl}>Age</label>
                  <input id="trf-age" type="number" min={0} max={99} value={form.age || ''}
                    onChange={e => setForm(p => ({...p, age: Number(e.target.value)}))}
                    className={inp} placeholder="28" />
                </div>
              </div>

              {/* Row 2 */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="trf-cat" className={lbl}>Category</label>
                  <select id="trf-cat" value={form.category}
                    onChange={e => setForm(p => ({...p, category: e.target.value as TransformationCategory}))}
                    className="w-full px-3.5 py-2 text-xs bg-[#0D0D0D] text-white rounded-xl border border-white/10 focus:outline-none focus:border-[#D6AC50]">
                    {(Object.entries(CATEGORY_LABELS) as [TransformationCategory, string][]).map(([v, l]) => (
                      <option key={v} value={v}>{l}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="trf-duration" className={lbl}>Duration / Timeframe</label>
                  <input id="trf-duration" type="text" value={form.duration}
                    onChange={e => setForm(p => ({...p, duration: e.target.value}))}
                    className={inp} placeholder="e.g. 12 Weeks" />
                </div>
              </div>

              {/* Row 3 */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="trf-stat1" className={lbl}>Primary Result Stat *</label>
                  <input id="trf-stat1" type="text" value={form.statPrimary}
                    onChange={e => setForm(p => ({...p, statPrimary: e.target.value}))}
                    className={inp} placeholder="e.g. -18 kg Fat Loss" />
                </div>
                <div>
                  <label htmlFor="trf-stat2" className={lbl}>Secondary Milestone</label>
                  <input id="trf-stat2" type="text" value={form.statSecondary}
                    onChange={e => setForm(p => ({...p, statSecondary: e.target.value}))}
                    className={inp} placeholder="e.g. 28% → 14% Body Fat" />
                </div>
              </div>

              {/* Row 4 */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="trf-trainer" className={lbl}>Coach / Trainer Name</label>
                  <input id="trf-trainer" type="text" value={form.trainerName}
                    onChange={e => setForm(p => ({...p, trainerName: e.target.value}))}
                    className={inp} placeholder="e.g. Quadir" />
                </div>
                <div>
                  <label htmlFor="trf-order" className={lbl}>Display Order (0 = first)</label>
                  <input id="trf-order" type="number" min={0} value={form.displayOrder}
                    onChange={e => setForm(p => ({...p, displayOrder: Number(e.target.value)}))}
                    className={inp} />
                </div>
              </div>

              {/* Quote */}
              <div>
                <label htmlFor="trf-quote" className={lbl}>Client Testimonial / Quote</label>
                <textarea id="trf-quote" rows={2} value={form.quote}
                  onChange={e => setForm(p => ({...p, quote: e.target.value}))}
                  className={inp + ' resize-none'} placeholder="What the client said about their transformation..." />
              </div>

              {/* Before / After photos */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Before */}
                <div>
                  <label className={lbl}>Before Photo *</label>
                  <input ref={beforeRef} type="file" accept="image/*" className="hidden"
                    onChange={e => handleImageUpload(e, 'beforeImg')} />
                  <div onClick={() => beforeRef.current?.click()}
                    className="relative h-36 rounded-2xl overflow-hidden border-2 border-dashed border-white/20 hover:border-[#D6AC50]/60 cursor-pointer bg-white/5 flex items-center justify-center transition-all group">
                    {form.beforeImg
                      ? <img src={form.beforeImg} alt="Before" className="w-full h-full object-cover filter grayscale" />
                      : <div className="text-center space-y-1">
                          <Camera className="w-8 h-8 text-white/20 group-hover:text-[#D6AC50]/50 mx-auto" aria-hidden="true" />
                          <p className="text-[10px] text-white/40 font-semibold">Click to upload BEFORE</p>
                        </div>}
                    {uploadingBefore && (
                      <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
                        <svg className="w-6 h-6 text-white animate-spin" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3V4a10 10 0 100 20v-2a8 8 0 01-8-8z"/>
                        </svg>
                      </div>
                    )}
                    {!uploadingBefore && form.beforeImg && (
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <Upload className="w-6 h-6 text-white" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                  {form.beforeImg && (
                    <button type="button" onClick={() => setForm(p => ({...p, beforeImg: ''}))}
                      className="mt-1 text-[10px] text-rose-400 hover:underline">Remove</button>
                  )}
                </div>

                {/* After */}
                <div>
                  <label className={lbl}>After Photo *</label>
                  <input ref={afterRef} type="file" accept="image/*" className="hidden"
                    onChange={e => handleImageUpload(e, 'afterImg')} />
                  <div onClick={() => afterRef.current?.click()}
                    className="relative h-36 rounded-2xl overflow-hidden border-2 border-dashed border-[#D6AC50]/40 hover:border-[#D6AC50]/70 cursor-pointer bg-white/5 flex items-center justify-center transition-all group">
                    {form.afterImg
                      ? <img src={form.afterImg} alt="After" className="w-full h-full object-cover" />
                      : <div className="text-center space-y-1">
                          <Camera className="w-8 h-8 text-[#D6AC50]/30 group-hover:text-[#D6AC50]/60 mx-auto" aria-hidden="true" />
                          <p className="text-[10px] text-white/40 font-semibold">Click to upload AFTER</p>
                        </div>}
                    {uploadingAfter && (
                      <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
                        <svg className="w-6 h-6 text-white animate-spin" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3V4a10 10 0 100 20v-2a8 8 0 01-8-8z"/>
                        </svg>
                      </div>
                    )}
                    {!uploadingAfter && form.afterImg && (
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <Upload className="w-6 h-6 text-white" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                  {form.afterImg && (
                    <button type="button" onClick={() => setForm(p => ({...p, afterImg: ''}))}
                      className="mt-1 text-[10px] text-rose-400 hover:underline">Remove</button>
                  )}
                </div>
              </div>

              {/* Publish toggle */}
              <div className="flex items-center gap-3 pt-1">
                <input type="checkbox" id="trf-publish" checked={form.isPublished}
                  onChange={e => setForm(p => ({...p, isPublished: e.target.checked}))}
                  className="w-4 h-4 accent-red-500" />
                <label htmlFor="trf-publish" className="text-xs text-white/70 font-semibold cursor-pointer">
                  Publish to public website immediately
                </label>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/10">
                <button type="button" onClick={closeModal}
                  className="px-4 py-2 rounded-xl bg-white/10 text-white/70 text-xs font-bold hover:bg-white/20">
                  Cancel
                </button>
                <button type="submit" disabled={saving || uploadingBefore || uploadingAfter}
                  className="px-5 py-2 rounded-xl bg-[#D6AC50] text-[#17120A] text-xs font-extrabold hover:bg-[#E8C875] transition-all shadow-lg shadow-[#D6AC50]/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2">
                  {saving
                    ? <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24" aria-hidden="true"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3V4a10 10 0 100 20v-2a8 8 0 01-8-8z"/></svg>Saving…</>
                    : <><CheckCircle2 className="w-4 h-4" aria-hidden="true" />{editing ? 'Save Changes' : 'Add Transformation'}</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!confirmTarget}
        title="Delete Transformation"
        message={`Permanently delete ${confirmTarget?.clientName}'s transformation? This cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={async () => {
          if (!confirmTarget) return;
          await onDelete(confirmTarget.id);
          toast.success('Transformation deleted');
          setConfirmTarget(null);
        }}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  );
};
