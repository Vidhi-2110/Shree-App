import { useRef, useState } from 'react'
import Button from '@/components/ui/Button'
import { Hint } from '@/features/settings/components/SettingFields'

// A picture upload: square JPEG, PNG or WebP, minimum size, up to 2 MB, checked before it is used.
export default function PictureUpload({ label, min, value, onChange, round }) {
  const input = useRef(null)
  const [error, setError] = useState('')
  const pick = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setError('')
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return setError('Use a JPEG, PNG or WebP picture.')
    if (file.size > 2 * 1024 * 1024) return setError('The picture is bigger than 2 MB.')
    const url = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(file) })
    const img = new Image()
    img.onload = () => {
      if (img.width !== img.height) return setError(`The picture must be square (this one is ${img.width} × ${img.height}).`)
      if (img.width < min) return setError(`The picture must be at least ${min} × ${min} pixels (this one is ${img.width}).`)
      onChange(url)
    }
    img.onerror = () => setError('That file could not be read as a picture.')
    img.src = url
  }
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium text-slate-700">{label}</p>
      {value
        ? <img src={value} alt={label} className={`h-20 w-20 object-cover ${round ? 'rounded-full' : 'rounded-lg'}`} />
        : <div className={`flex h-20 w-20 items-center justify-center bg-slate-100 text-xs text-slate-400 ${round ? 'rounded-full' : 'rounded-lg'}`}>none yet</div>}
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pick} />
      <Button type="button" variant="secondary" onClick={() => input.current.click()}>Upload new picture…</Button>
      <Hint>Square JPEG, PNG or WebP, at least {min} × {min} pixels, up to 2 MB. It is checked first, then live in the app after you save.</Hint>
      {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
    </div>
  )
}
