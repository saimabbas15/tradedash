import { useState, useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import Card from '../components/Card'

const categories = [
  { id: 'photos', label: 'Photos', accept: 'image/*' },
  { id: 'videos', label: 'Videos', accept: 'video/*' },
  { id: 'work_files', label: 'Work Files', accept: '*' },
]

export default function Files() {
  const { session } = useAuth()
  const [activeCategory, setActiveCategory] = useState('photos')
  const [files, setFiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef(null)

  useEffect(() => {
    if (session) loadFiles()
  }, [session, activeCategory])

  async function loadFiles() {
    setLoading(true)
    const { data } = await supabase
      .from('files')
      .select('*')
      .eq('user_id', session.user.id)
      .eq('category', activeCategory)
      .order('created_at', { ascending: false })
    setFiles(data || [])
    setLoading(false)
  }

  async function handleUpload(e) {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    const path = `${session.user.id}/${activeCategory}/${Date.now()}_${file.name}`

    console.log('Uploading to path:', path)

    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('user-files')
      .upload(path, file)

    console.log('Storage upload result:', { uploadData, uploadError })

    if (uploadError) {
      alert('Upload failed: ' + uploadError.message)
      setUploading(false)
      return
    }

    const { data: insertData, error: insertError } = await supabase.from('files').insert({
      user_id: session.user.id,
      category: activeCategory,
      file_name: file.name,
      file_size: file.size,
      storage_path: path,
      mime_type: file.type || null,
    }).select()

    console.log('DB insert result:', { insertData, insertError })

    if (insertError) {
      alert('File uploaded but metadata save failed: ' + insertError.message)
    }

    setUploading(false)
    fileInputRef.current.value = ''
    loadFiles()
  }

  function handleDownload(f) {
    const { data } = supabase.storage
      .from('user-files')
      .getPublicUrl(f.storage_path)

    const a = document.createElement('a')
    a.href = data.publicUrl
    a.download = f.file_name
    a.target = '_blank'
    a.click()
  }

  async function handleDelete(f) {
    await supabase.storage.from('user-files').remove([f.storage_path])
    await supabase.from('files').delete().eq('id', f.id)
    loadFiles()
  }

  function formatSize(bytes) {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  const currentCat = categories.find(c => c.id === activeCategory)

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Files</h1>
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept={currentCat.accept}
            onChange={handleUpload}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="bg-accent hover:bg-accent/90 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
          >
            {uploading ? 'Uploading...' : '+ Upload File'}
          </button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex gap-1 mb-6 bg-bg-card rounded-lg p-1 w-fit">
        {categories.map(cat => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeCategory === cat.id
                ? 'bg-accent text-white'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-32">
          <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
        </div>
      ) : files.length === 0 ? (
        <Card>
          <p className="text-text-secondary text-center py-8">No files in this category yet.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {files.map(f => (
            <Card key={f.id}>
              <div className="flex items-start justify-between">
                <div className="min-w-0 flex-1">
                  <p className="font-medium truncate" title={f.file_name}>{f.file_name}</p>
                  <p className="text-text-secondary text-xs mt-1">
                    {formatSize(f.file_size)} &middot; {new Date(f.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <div className="flex gap-3 mt-3 pt-3 border-t border-border">
                <button onClick={() => handleDownload(f)} className="text-accent hover:text-accent/80 text-xs font-medium">
                  Download
                </button>
                <button onClick={() => handleDelete(f)} className="text-danger hover:text-danger/80 text-xs font-medium">
                  Delete
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
