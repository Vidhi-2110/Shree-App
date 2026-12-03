import Modal from '@/components/ui/Modal'
import { markdownToHtml } from '@/lib/markdown'

// The text as the app will show it. which: 'terms' | 'privacy' | null.
export default function TermsPreviewDialog({ which, text, onClose }) {
  return (
    <Modal open={!!which} onClose={onClose} title={which === 'terms' ? 'Terms of Service' : 'Privacy Policy'}>
      {which && <div className="max-h-96 space-y-2 overflow-y-auto text-sm [&_blockquote]:border-l-4 [&_blockquote]:border-amber-400 [&_blockquote]:bg-amber-50 [&_blockquote]:px-3 [&_blockquote]:py-1 [&_h1]:text-lg [&_h1]:font-semibold [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:pl-5"
        dangerouslySetInnerHTML={{ __html: markdownToHtml(text[which]) }} />}
    </Modal>
  )
}
