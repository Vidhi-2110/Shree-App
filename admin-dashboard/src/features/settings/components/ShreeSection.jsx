import { Input, Textarea } from '@/components/ui/Input'
import SettingCard from '@/features/settings/components/SettingCard'
import PictureUpload from '@/features/settings/components/PictureUpload'
import { Section } from '@/features/settings/components/SettingFields'

// Shree's name, label, bio and pictures.
export default function ShreeSection({ cards, readOnly }) {
  return (
    <Section title="Shree">
      <SettingCard cardKey="companion" data={cards.companion} readOnly={readOnly} wide
        fields={(d, set) => (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Input label="Name" maxLength={30} value={d.name} onChange={(e) => set({ name: e.target.value })} />
              <Input label="Label under the name" maxLength={40} value={d.label} onChange={(e) => set({ label: e.target.value })} />
              <Input label="Hometown (optional)" maxLength={60} value={d.hometown ?? ''} onChange={(e) => set({ hometown: e.target.value || null })} />
            </div>
            <Textarea label="About her" rows={2} maxLength={200} value={d.about} onChange={(e) => set({ about: e.target.value })} />
            <div className="grid gap-6 sm:grid-cols-2">
              <PictureUpload label="Small round picture" use="avatar" min={192} round value={d.avatar_url} onChange={(v) => set({ avatar_url: v })} />
              <PictureUpload label="Profile photo" use="photo" min={720} value={d.photo_url} onChange={(v) => set({ photo_url: v })} />
            </div>
          </div>
        )} />
    </Section>
  )
}
