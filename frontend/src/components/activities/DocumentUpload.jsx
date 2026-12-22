import { useRef, useState } from 'react'
import { FileUp, X } from 'lucide-react'

const acceptedExtensions = ['pdf', 'jpg', 'jpeg', 'png']
const maximumSize = 10 * 1024 * 1024

function readableSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return ''
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export default function DocumentUpload({ value = '', onChange }) {
  const inputRef = useRef(null)
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')

  function acceptFile(candidate) {
    if (!candidate) return
    const extension = candidate.name.split('.').pop()?.toLowerCase()
    if (!acceptedExtensions.includes(extension)) {
      setError('Choose a PDF, JPG, or PNG file.')
      return
    }
    if (candidate.size > maximumSize) {
      setError('The file must be 10 MB or smaller.')
      return
    }
    setError('')
    setFile(candidate)

    const reader = new FileReader()
    reader.onload = (event) => {
      const dataUrl = String(event.target.result || '')
      if (dataUrl.startsWith('data:image/')) setPreview(dataUrl)
      else setPreview('')
      onChange?.({ name: candidate.name, data: dataUrl })
    }
    reader.onerror = () => {
      setPreview('')
      onChange?.({ name: candidate.name, data: '' })
    }
    reader.readAsDataURL(candidate)
  }

  function removeFile() {
    setFile(null)
    setPreview('')
    setError('')
    onChange?.('')
    if (inputRef.current) inputRef.current.value = ''
  }

  const filename = file?.name ?? value
  const type = file?.type?.split('/').pop()?.toUpperCase() || filename?.split('.').pop()?.toUpperCase()
  const size = file ? readableSize(file.size) : ''

  return (
    <div>
      <input
        ref={inputRef}
        id="activity-document"
        type="file"
        className="peer sr-only"
        accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
        onChange={(event) => acceptFile(event.target.files?.[0])}
      />
      <div
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          acceptFile(event.dataTransfer.files?.[0])
        }}
        className={`rounded-[12px] border border-dashed p-6 text-center transition-colors ${
          dragging
            ? 'border-[#2563EB] bg-[#EFF6FF]'
            : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#2563EB] hover:bg-[#EFF6FF]/50'
        }`}
      >
        <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#EFF6FF] text-[#2563EB]">
          <FileUp size={22} />
        </span>
        <p className="mt-3 text-[14px] font-semibold text-[#142B4A]">Upload Certificate or Proof</p>
        <p className="mt-1 text-[12px] text-[#64748B]">
          Drag and drop a file here, or click to browse &bull; PDF, JPG, PNG up to 10 MB
        </p>
        <label
          htmlFor="activity-document"
          className="mt-3.5 inline-flex h-9 cursor-pointer items-center rounded-[8px] border border-[#2563EB]/30 bg-white px-4 text-[13px] font-semibold text-[#2563EB] transition hover:bg-[#EFF6FF]"
        >
          Choose File
        </label>
      </div>

      {filename && (
        <div className="mt-3 rounded-[10px] border border-[#E2E8F0] bg-white p-3">
          <div className="flex items-center gap-3">
            {preview ? (
              <img src={preview} alt="Certificate preview" className="h-11 w-11 shrink-0 rounded-[6px] border border-[#E2E8F0] object-cover" />
            ) : (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] bg-[#EFF6FF] text-[#2563EB]">
                <FileUp size={18} />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-[#142B4A]">{filename}</p>
              <p className="text-[12px] text-[#64748B]">
                {type || 'Document'}
                {size ? ` • ${size}` : ''}
              </p>
            </div>
            <button
              type="button"
              aria-label="Remove selected file"
              onClick={removeFile}
              className="flex h-8 w-8 items-center justify-center rounded-[6px] text-[#94A3B8] transition hover:bg-[#FEF2F2] hover:text-[#DC2626] cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {error && (
        <p className="mt-2 text-[12px] font-medium text-[#DC2626]" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
