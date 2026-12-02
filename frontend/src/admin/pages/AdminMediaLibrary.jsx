import { useCallback, useEffect, useState } from 'react';
import { Search, UploadCloud, Trash2, Copy, Image as ImageIcon, Loader2 } from 'lucide-react';
import { mediaService } from '../../services/api.service.js';
import useToast from '../../hooks/useToast.js';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';

const PAGE_SIZE = 30;
export default function AdminMediaLibrary() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await mediaService.getAll({ search, limit: PAGE_SIZE });
      setItems(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch { toast.error('Failed to load Media Library.'); }
    finally { setLoading(false); }
  }, [search]);

  useEffect(() => { load(); }, [load]);

  const handleUpload = async (files) => {
    if (!files?.length) return;
    setUploading(true);
    let success = 0;
    for (const file of Array.from(files)) {
      const form = new FormData();
      form.append('image', file);
      try { await mediaService.upload(form); success += 1; }
      catch { toast.error(`Could not upload ${file.name}.`); }
    }
    if (success) toast.success(`${success} image(s) added to your library.`);
    setUploading(false);
    load();
  };

  const remove = async () => {
    if (!deleting) return;
    try {
      await mediaService.delete(deleting.id);
      toast.success('Image deleted.');
      setDeleting(null);
      load();
    } catch (error) {
      toast.error(error.message || 'Could not delete image.');
    }
  };

  return <div className="space-y-5">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div><h1 className="text-2xl font-bold text-gray-900">Media Library</h1><p className="mt-1 text-sm text-gray-500">Upload once and reuse your images across the website.</p></div>
      <label className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark ${uploading ? 'pointer-events-none opacity-60' : ''}`}>
        {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />} {uploading ? 'Uploading…' : 'Upload images'}
        <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml" className="sr-only" disabled={uploading} onChange={e => { handleUpload(e.target.files); e.target.value = ''; }} />
      </label>
    </div>
    <form onSubmit={e => { e.preventDefault(); setSearch(searchInput.trim()); }} className="flex max-w-xl gap-2">
      <div className="relative min-w-0 flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" /><input value={searchInput} onChange={e => setSearchInput(e.target.value)} placeholder="Search filename, folder or alt text" className="w-full rounded-xl border border-gray-300 py-2.5 pl-9 pr-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20" /></div>
      <button className="rounded-xl bg-gray-900 px-4 py-2 text-sm font-medium text-white">Search</button>
    </form>
    <div className="flex items-center justify-between text-xs text-gray-500"><span>{total} image{total === 1 ? '' : 's'} stored</span><span>Images are stored in Cloudinary</span></div>
    {loading ? <div className="flex justify-center py-20"><Loader2 className="h-7 w-7 animate-spin text-brand" /></div> :
    items.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {items.map(item => <article key={item.id} className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex aspect-square items-center justify-center bg-gray-50 p-3"><img src={item.url} alt={item.altText || item.filename} loading="lazy" className="h-full w-full object-contain" /></div>
        <div className="space-y-2 p-3"><p className="truncate text-sm font-medium text-gray-800" title={item.filename}>{item.filename}</p><p className="text-xs text-gray-500">{item.folder} · {(item.size / 1024).toFixed(0)} KB</p>
          <div className="flex gap-2"><button type="button" onClick={async () => { await navigator.clipboard.writeText(item.url); toast.success('Image URL copied.'); }} className="inline-flex min-h-9 flex-1 items-center justify-center gap-1 rounded-lg border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50"><Copy className="h-3.5 w-3.5" /> Copy URL</button><button type="button" onClick={() => setDeleting(item)} className="flex min-h-9 w-9 items-center justify-center rounded-lg border border-red-100 text-red-600 hover:bg-red-50" aria-label="Delete image"><Trash2 className="h-4 w-4" /></button></div>
        </div>
      </article>)}
    </div> : <div className="rounded-2xl border border-dashed border-gray-300 bg-white py-16 text-center"><ImageIcon className="mx-auto h-9 w-9 text-gray-300" /><h2 className="mt-3 font-semibold text-gray-800">Your Media Library is empty</h2><p className="mt-1 text-sm text-gray-500">Upload a logo, product photo or banner to get started.</p></div>}
    <ConfirmDialog isOpen={!!deleting} title="Delete image" message={`Delete "${deleting?.filename}" from the library? Images in use by site content are protected.`} confirmLabel="Delete image" onConfirm={remove} onCancel={() => setDeleting(null)} danger />
  </div>;
}
