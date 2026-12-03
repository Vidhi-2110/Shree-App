import { Input } from '@/components/ui/Input'
import SettingCard from '@/features/settings/components/SettingCard'
import PictureUpload from '@/features/settings/components/PictureUpload'
import { Section } from '@/features/settings/components/SettingFields'

// Shree's name, label, bio and pictures.
export default function ShreeSection({ cards, readOnly }) {
  return (
    <Section title="Shree">
      <SettingCard cardKey="shreeProfile" data={cards.shreeProfile} readOnly={readOnly} wide title="Shree's profile"
        desc="Shree's name, label, bio and pictures in the app (display only: her replies come from the persona)."
        fields={(d, set) => (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Input label="Name" value={d.name} onChange={(e) => set({ name: e.target.value })} />
              <Input label="Label under the name" value={d.label} onChange={(e) => set({ label: e.target.value })} />
              <Input label="About her" value={d.about} onChange={(e) => set({ about: e.target.value })} />
              <Input label="Hometown" value={d.hometown} onChange={(e) => set({ hometown: e.target.value })} />
            </div>
            <div className="grid gap-6 sm:grid-cols-2">
              <PictureUpload label="Small round picture" min={192} round value={d.smallPicture} onChange={(v) => set({ smallPicture: v })} />
              <PictureUpload label="Profile photo" min={720} value={d.profilePhoto} onChange={(v) => set({ profilePhoto: v })} />
            </div>
          </div>
        )} />
    </Section>
  )
}
