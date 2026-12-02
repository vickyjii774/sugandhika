import { useEffect, useState } from 'react';
import { ImagePlus, Search, UploadCloud, X, Check, Loader2 } from 'lucide-react';
import { mediaService } from '../../services/api.service.js';
import useToast from '../../hooks/useToast.js';

export default function MediaPicker({ value, onChange, label = 'Choose from Media Library' }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await mediaService.getAll({ search, limit: 60 });
      setItems(res.data?.items || []);
    } catch {
      toast.error('Could not load the Media Library.');
    } finally { setLoading(false); }
  };

  useEffect(() => { if (open) load(); }, [open, search]);

  const upload = async (file) => {
    if (!file) return;
    const form = new FormData();
    form.append('image', file);
    setUploading(true);
    try {
      const res = await mediaService.upload(form);
      const asset = res.data;
      onChange(asset.url, asset);
      setOpen(false);
      toast.success('Image uploaded and selected.');
    } catch (error) {
      toast.error(error.message || 'Image upload failed.');
    } finally { setUploading(false); }
  };

  return <>
    <div className="space-y-2">
      {value && <div className="rounded-xl border border-gray-200 bg-gray-50 p-2 inline-flex"><img src={value} alt="Selected media" className="h-24 max-w-full object-contain rounded-lg" /></div>}
      <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-brand/30 bg-brand/5 px-3 py-2 text-sm font-medium text-brand-dark hover:bg-brand/10">
        <ImagePlus className="h-4 w-4" /> {label}
      </button>
    </div>
    {open && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label="Choose media">
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b px-4 py-4 sm:px-6">
          <div><h2 className="text-lg font-semibold text-gray-900">Choose an image</h2><p className="text-xs text-gray-500">Reuse an existing upload or add a new image</p></div>
          <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100" aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:px-6">
          <div className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search images..." className="w-full rounded-lg border border-gray-300 py-2.5 pl-9 pr-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20" /></div>
          <label className={`inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-dark ${uploading ? 'pointer-events-none opacity-60' : ''}`}>
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />} Upload new
            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml" className="sr-only" disabled={uploading} onChange={e => { upload(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          {loading ? <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-brand" /></div> :
          items.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {items.map(item => <button key={item.id} type="button" onClick={() => { onChange(item.url, item); setOpen(false); }} className={`group overflow-hidden rounded-xl border text-left transition hover:border-brand hover:shadow-md ${value === item.url ? 'border-brand ring-2 ring-brand/20' : 'border-gray-200'}`}>
              <div className="relative flex aspect-square items-center justify-center bg-gray-50 p-2"><img src={item.url} alt={item.altText || item.filename} loading="lazy" className="h-full w-full object-contain" />{value === item.url && <span className="absolute right-2 top-2 rounded-full bg-brand p-1 text-white"><Check className="h-3 w-3" /></span>}</div>
              <div className="truncate px-2 py-2 text-xs text-gray-600">{item.filename}</div>
            </button>)}
          </div> : <div className="py-16 text-center text-sm text-gray-500">No images found. Upload your first image to start the library.</div>}
        </div>
        <div className="flex justify-end border-t px-4 py-3 sm:px-6"><button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button></div>
      </div>
    </div>}
  </>;
}
