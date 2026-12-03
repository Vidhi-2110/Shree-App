import { useRef, useState } from 'react'
import Button from '@/components/ui/Button'
import { Hint } from '@/features/settings/components/SettingFields'
import { pictureSrc, uploadPicture } from '@/features/settings/api'

// A picture upload: square JPEG, PNG or WebP, minimum size, up to 2 MB. Checked here first, then sent to the server,
// which checks and cleans it again and answers its path; saving the card shows it in the app.
//   use = 'avatar' | 'photo'   value = the saved path (/assets/...)   onChange(path)
export default function PictureUpload({ label, use, min, value, onChange, round }) {
  const input = useRef(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const send = async (file) => {
    setBusy(true)
    try { onChange(await uploadPicture(use, file)) } catch (e) { setError(e.message) } finally { setBusy(false) }
  }
  const pick = (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setError('')
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return setError('Use a JPEG, PNG or WebP picture.')
    if (file.size > 2 * 1024 * 1024) return setError('The picture is bigger than 2 MB.')
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      if (img.width !== img.height) return setError(`The picture must be square (this one is ${img.width} × ${img.height}).`)
      if (img.width < min) return setError(`The picture must be at least ${min} × ${min} pixels (this one is ${img.width}).`)
      send(file)
    }
    img.onerror = () => { URL.revokeObjectURL(url); setError('That file could not be read as a picture.') }
    img.src = url
  }
  const src = pictureSrc(value)
  const shape = round ? 'rounded-full' : 'rounded-lg'

  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium text-slate-700">{label}</p>
      {src
        ? <img src={src} alt={label} className={`h-20 w-20 object-cover ${shape}`} />
        : <div className={`flex h-20 w-20 items-center justify-center bg-slate-100 text-xs text-slate-400 ${shape}`}>none yet</div>}
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pick} />
      <Button type="button" variant="secondary" disabled={busy} onClick={() => input.current.click()}>{busy ? 'Uploading…' : 'Upload new picture…'}</Button>
      <Hint>Square JPEG, PNG or WebP, at least {min} × {min} pixels, up to 2 MB. Save the card to show it in the app.</Hint>
      {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
    </div>
  )
}
