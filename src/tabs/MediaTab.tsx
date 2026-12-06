import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { uploadAndCompressImage } from '../utils/imageCompressor';
import {
  Folder,
  FolderOpen,
  Upload,
  Image as ImageIcon,
  Trash2,
  Edit3,
  Copy,
  Check,
  Search,
  RefreshCw,
  Eye,
  X,
  HardDrive,
  FileImage,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

export interface MediaFileItem {
  fileName: string;
  category: 'member-photos' | 'site-assets';
  url: string;
  sizeKb: number;
  createdAt: string;
}

export const MediaTab: React.FC = () => {
  const { showToast, sessionToken } = useApp();

  const [activeCategory, setActiveCategory] = useState<'member-photos' | 'site-assets'>('member-photos');
  const [files, setFiles] = useState<MediaFileItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState<number>(1);
  const PAGE_SIZE = 20;

  // Edit / Rename Modal State
  const [editingFile, setEditingFile] = useState<MediaFileItem | null>(null);
  const [newFileName, setNewFileName] = useState<string>('');

  // Preview Lightbox State
  const [previewFile, setPreviewFile] = useState<MediaFileItem | null>(null);

  // Drag & drop status
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const getAuthToken = () =>
    sessionToken ||
    (typeof window !== 'undefined'
      ? sessionStorage.getItem('bk_judo_session_token') || localStorage.getItem('bk_judo_session_token')
      : null);

  // Fetch files for active category
  const fetchMediaFiles = async () => {
    setIsLoading(true);
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`/api/media/files?category=${activeCategory}`, { headers });
      const json = await res.json();
      if (json.success) {
        setFiles(json.files || []);
      } else {
        showToast(`❌ Medya dosyaları alınamadı: ${json.error}`);
      }
    } catch (err: any) {
      console.error('Fetch media error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMediaFiles();
    setCurrentPage(1);
  }, [activeCategory]);

  // Upload file handler with automatic WebP compression (100-200 KB target)
  const handleUploadFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast('⚠️ Lütfen yalnızca görsel dosyası (JPG, PNG, WEBP, SVG) seçiniz.', 'error');
      return;
    }

    setIsLoading(true);
    try {
      showToast(`⏳ "${file.name}" optimize ediliyor (WebP)...`);
      const res = await uploadAndCompressImage(file, activeCategory, {
        maxWidth: 1200,
        maxHeight: 1200,
        quality: 0.85,
        maxSizeBytes: 200 * 1024,
      });

      showToast(`🎉 "${file.name}" görseli optimize edildi (${res.sizeKb} KB) ve ${activeCategory === 'member-photos' ? 'Üye Fotoğrafları' : 'Site Görselleri'} klasörüne kaydedildi!`);
      await fetchMediaFiles();
    } catch (err: any) {
      showToast(`❌ Yükleme hatası: ${err.message}`, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Browse file selection
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      for (let i = 0; i < e.target.files.length; i++) {
        await handleUploadFile(e.target.files[i]);
      }
    }
    // reset input
    if (e.target) e.target.value = '';
  };

  // Dropzone Handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      for (let i = 0; i < e.dataTransfer.files.length; i++) {
        await handleUploadFile(e.dataTransfer.files[i]);
      }
    }
  };

  // Delete file handler
  const handleDeleteFile = async (file: MediaFileItem) => {
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch('/api/media/delete', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          category: file.category,
          fileName: file.fileName,
        }),
      });

      const json = await res.json();
      if (json.success) {
        showToast('🗑️ Görsel başarıyla silindi.');
        setFiles((prev) => prev.filter((f) => f.fileName !== file.fileName));
      } else {
        showToast(`❌ Silme başarısız: ${json.error}`);
      }
    } catch (err: any) {
      showToast(`❌ Silme hatası: ${err.message}`);
    }
  };

  // Rename file handler
  const handleRenameFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFile || !newFileName.trim()) return;

    try {
      const token = getAuthToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch('/api/media/rename', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          category: editingFile.category,
          oldFileName: editingFile.fileName,
          newFileName: newFileName.trim(),
        }),
      });

      const json = await res.json();
      if (json.success) {
        showToast('✏️ Dosya adı başarıyla güncellendi.');
        setEditingFile(null);
        fetchMediaFiles();
      } else {
        showToast(`❌ Ad değiştirilemedi: ${json.error}`);
      }
    } catch (err: any) {
      showToast(`❌ Güncelleme hatası: ${err.message}`);
    }
  };

  // Copy link
  const handleCopyUrl = (url: string) => {
    const fullUrl = `${window.location.origin}${url}`;
    navigator.clipboard.writeText(fullUrl);
    setCopiedUrl(url);
    showToast('📋 Görsel adresi panoya kopyalandı.');
    setTimeout(() => setCopiedUrl(null), 2500);
  };

  const filteredFiles = files.filter((f) =>
    f.fileName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <HardDrive className="w-5 h-5 text-emerald-400" />
            <span>Medya & Dosya Depolama Yöneticisi</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Üye fotoğrafları ve site görsellerini kendi sunucu alanınızda klasörler bazında yönetin, gözat diyerek yükleyin veya düzenleyin.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={fetchMediaFiles}
            className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition border border-slate-700 flex items-center gap-1.5 text-xs font-semibold"
            title="Yenile"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-emerald-400' : ''}`} />
            <span>Yenile</span>
          </button>

          {/* Browse / Gözat diyerek Yükle Button */}
          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs transition shadow-lg shadow-emerald-500/20 flex items-center gap-2"
          >
            <Upload className="w-4 h-4" />
            <span>Gözat & Görsel Yükle</span>
          </button>

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/*"
            className="hidden"
          />
        </div>
      </div>

      {/* Directory Selector Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-3 rounded-2xl">
        {/* Directory Switcher */}
        <div className="flex items-center gap-2 bg-slate-800/80 p-1 rounded-xl">
          <button
            onClick={() => setActiveCategory('member-photos')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition ${
              activeCategory === 'member-photos'
                ? 'bg-emerald-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-slate-100 hover:bg-slate-700/50'
            }`}
          >
            <FolderOpen className="w-4 h-4" />
            <span>📸 Üye Fotoğrafları</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-950/30">
              /uploads/member-photos
            </span>
          </button>

          <button
            onClick={() => setActiveCategory('site-assets')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition ${
              activeCategory === 'site-assets'
                ? 'bg-emerald-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-slate-100 hover:bg-slate-700/50'
            }`}
          >
            <Folder className="w-4 h-4" />
            <span>🖼️ Site Görselleri & Logo</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-950/30">
              /uploads/site-assets
            </span>
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Görsel adıyla ara..."
            className="w-full bg-slate-800 border border-slate-700 text-slate-100 pl-9 pr-3 py-2 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      {/* Drag & Drop Upload Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition flex flex-col items-center justify-center gap-2 ${
          isDragging
            ? 'border-emerald-500 bg-emerald-500/10'
            : 'border-slate-800 bg-slate-900/60 hover:border-slate-700 hover:bg-slate-900'
        }`}
      >
        <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-2xl border border-emerald-500/20">
          <Upload className="w-6 h-6 animate-bounce" />
        </div>
        <p className="font-bold text-sm text-white">
          Bilgisayarınızdan görsel seçmek için <span className="text-emerald-400 underline">Gözatın</span> veya buraya sürükleyip bırakın
        </p>
        <p className="text-xs text-slate-400">
          Desteklenen Formatlar: JPG, PNG, WEBP, SVG • Seçilen Klasör: {' '}
          <strong className="text-emerald-400">
            {activeCategory === 'member-photos' ? '/uploads/member-photos/' : '/uploads/site-assets/'}
          </strong>
        </p>
      </div>

      {/* Files Grid View */}
      {isLoading ? (
        <div className="text-center py-12 text-slate-400 text-xs flex flex-col items-center gap-2">
          <RefreshCw className="w-6 h-6 animate-spin text-emerald-400" />
          <span>Klasör içeriği taranıyor...</span>
        </div>
      ) : filteredFiles.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-slate-400 space-y-2">
          <FileImage className="w-12 h-12 mx-auto text-slate-600" />
          <p className="font-bold text-sm text-slate-300">Bu klasörde henüz görsel bulunmuyor.</p>
          <p className="text-xs">Yukarıdaki "Gözat & Görsel Yükle" butonuna tıklayarak ilk fotoğrafı ekleyebilirsiniz.</p>
        </div>
      ) : (
        (() => {
          const totalPages = Math.ceil(filteredFiles.length / PAGE_SIZE) || 1;
          const safePage = Math.min(currentPage, totalPages);
          const paginatedFiles = filteredFiles.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

          return (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {paginatedFiles.map((file) => (
                  <div
                    key={file.fileName}
                    className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden hover:border-slate-700 transition group flex flex-col justify-between shadow-lg"
                  >
                    {/* Image Thumbnail Container */}
                    <div 
                      onClick={() => setPreviewFile(file)}
                      className="relative aspect-square bg-slate-950 overflow-hidden group cursor-pointer"
                      title="Büyütmek için tıklayın"
                    >
                      <img
                        src={file.url}
                        alt={file.fileName}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300 bg-slate-950"
                        onError={(e) => {
                          // fallback if broken
                          (e.target as HTMLElement).style.display = 'none';
                        }}
                      />

                      {/* Desktop Hover Overlay Controls */}
                      <div 
                        onClick={(e) => e.stopPropagation()} 
                        className="hidden sm:flex absolute inset-0 bg-slate-950/70 backdrop-blur-xs opacity-0 group-hover:opacity-100 transition items-center justify-center gap-2"
                      >
                        <button
                          onClick={() => setPreviewFile(file)}
                          className="p-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl shadow transition"
                          title="Büyüt / İncele"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => handleCopyUrl(file.url)}
                          className="p-2 bg-slate-800 hover:bg-slate-700 text-emerald-400 rounded-xl shadow transition"
                          title="URL Adresini Kopyala"
                        >
                          {copiedUrl === file.url ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        </button>

                        <button
                          onClick={() => {
                            setEditingFile(file);
                            setNewFileName(file.fileName);
                          }}
                          className="p-2 bg-slate-800 hover:bg-slate-700 text-sky-400 rounded-xl shadow transition"
                          title="Ad Değiştir"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => handleDeleteFile(file)}
                          className="p-2 bg-rose-500/20 hover:bg-rose-500 text-rose-300 hover:text-white rounded-xl shadow transition"
                          title="Sil"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* File Info Footer */}
                    <div className="p-3 text-xs space-y-2 bg-slate-900">
                      <p className="font-bold text-white truncate" title={file.fileName}>
                        {file.fileName}
                      </p>
                      <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-800/80">
                        <span>{file.sizeKb} KB</span>
                        <span>{file.createdAt.split(' ')[0]}</span>
                      </div>

                      {/* Mobile Touch Action Buttons (Always visible on mobile/tablet) */}
                      <div className="sm:hidden grid grid-cols-4 gap-1.5 pt-1.5 border-t border-slate-800">
                        <button
                          onClick={() => setPreviewFile(file)}
                          className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg flex items-center justify-center transition"
                          title="Büyüt / Önizle"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleCopyUrl(file.url)}
                          className="p-2 bg-emerald-500/15 hover:bg-emerald-500/30 text-emerald-400 rounded-lg flex items-center justify-center transition"
                          title="URL Kopyala"
                        >
                          {copiedUrl === file.url ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          onClick={() => {
                            setEditingFile(file);
                            setNewFileName(file.fileName);
                          }}
                          className="p-2 bg-sky-500/15 hover:bg-sky-500/30 text-sky-400 rounded-lg flex items-center justify-center transition"
                          title="Ad Değiştir"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteFile(file)}
                          className="p-2 bg-rose-500/20 hover:bg-rose-500/40 text-rose-400 rounded-lg flex items-center justify-center transition"
                          title="Sil"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900 border border-slate-800 p-4 rounded-2xl shadow-md">
                  <div className="text-xs text-slate-400">
                    Toplam <span className="font-bold text-white">{filteredFiles.length}</span> görselden{' '}
                    <span className="font-bold text-emerald-400">
                      {(safePage - 1) * PAGE_SIZE + 1} - {Math.min(safePage * PAGE_SIZE, filteredFiles.length)}
                    </span>{' '}
                    arası gösteriliyor (Sayfa {safePage} / {totalPages})
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={safePage === 1}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 text-xs font-semibold rounded-xl transition border border-slate-700 flex items-center gap-1"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Önceki</span>
                    </button>

                    {Array.from({ length: totalPages }, (_, i) => i + 1)
                      .filter((p) => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1)
                      .map((p, idx, arr) => {
                        const prev = arr[idx - 1];
                        return (
                          <React.Fragment key={p}>
                            {prev && p - prev > 1 && <span className="text-slate-500 text-xs px-1">...</span>}
                            <button
                              type="button"
                              onClick={() => setCurrentPage(p)}
                              className={`min-w-[32px] h-8 text-xs font-bold rounded-xl transition ${
                                p === safePage
                                  ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                              }`}
                            >
                              {p}
                            </button>
                          </React.Fragment>
                        );
                      })}

                    <button
                      type="button"
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={safePage === totalPages}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 text-xs font-semibold rounded-xl transition border border-slate-700 flex items-center gap-1"
                    >
                      <span>Sonraki</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          );
        })()
      )}

      {/* Rename File Modal */}
      {editingFile && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-md p-3 sm:p-4 flex items-start sm:items-center justify-center">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-4 sm:p-6 text-slate-100 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => setEditingFile(null)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-white mb-2 flex items-center gap-2">
              <Edit3 className="w-4 h-4 text-sky-400" />
              <span>Görsel Dosya Adını Düzenle</span>
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Orijinal Dosya: <strong className="text-slate-200">{editingFile.fileName}</strong>
            </p>

            <form onSubmit={handleRenameFile} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold mb-1 text-slate-300">Yeni Dosya Adı *</label>
                <input
                  type="text"
                  required
                  value={newFileName}
                  onChange={(e) => setNewFileName(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:ring-2 focus:ring-sky-500 font-bold"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingFile(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-semibold"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold rounded-xl shadow-lg shadow-sky-500/20"
                >
                  Güncelle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lightbox / Preview Modal */}
      {previewFile && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/90 backdrop-blur-md p-3 sm:p-4 flex items-start sm:items-center justify-center"
          onClick={() => setPreviewFile(null)}
        >
          <div
            className="bg-slate-900 border border-slate-700 rounded-3xl max-w-2xl w-full p-4 sm:p-6 text-slate-100 shadow-2xl relative space-y-4 my-auto max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setPreviewFile(null)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-100 rounded-xl hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-emerald-400" />
              <h3 className="font-bold text-base text-white">{previewFile.fileName}</h3>
            </div>

            <div className="bg-slate-950 rounded-2xl overflow-hidden flex items-center justify-center max-h-[60vh]">
              <img src={previewFile.url} alt={previewFile.fileName} className="max-h-[55vh] object-contain" />
            </div>

            <div className="flex flex-wrap items-center justify-between text-xs text-slate-400 bg-slate-800/60 p-3 rounded-xl">
              <div>
                <span>Konum: </span>
                <strong className="text-emerald-400">{previewFile.url}</strong>
              </div>
              <div className="flex items-center gap-3">
                <span>Boyut: {previewFile.sizeKb} KB</span>
                <button
                  onClick={() => handleCopyUrl(previewFile.url)}
                  className="px-3 py-1 bg-emerald-500 text-slate-950 font-bold rounded-lg hover:bg-emerald-400 transition"
                >
                  Adresi Kopyala
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
