import { useState } from 'react'
import {
  Modal,
  ModalPortal,
  ModalOverlay,
  ModalContainer,
  ModalContent,
  ModalTitle,
  ModalDescription,
  ModalClose,
} from '@oxog/modalkit/react'
import { X, Sparkles } from 'lucide-react'

export default function AnimatedModalDemo() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-medium rounded-lg transition-all flex items-center gap-2 cursor-pointer"
      >
        <Sparkles className="w-5 h-5" />
        Animated Modal
      </button>

      <Modal open={open} onOpenChange={setOpen} animated>
        <ModalPortal>
          <ModalOverlay className="mk-overlay fixed inset-0 bg-black/60 backdrop-blur-sm" />
          <ModalContainer className="fixed inset-0 flex items-center justify-center p-4">
            <ModalContent className="mk-scale bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl w-full max-w-md p-6">
              <div className="flex items-center justify-between mb-4">
                <ModalTitle className="text-xl font-semibold text-white">
                  Smooth Animations
                </ModalTitle>
                <ModalClose className="p-2 hover:bg-gray-800 rounded-lg transition-colors text-gray-400 hover:text-white cursor-pointer">
                  <X className="w-5 h-5" />
                </ModalClose>
              </div>

              <ModalDescription className="text-gray-400 mb-6">
                With animated set, ModalKit keeps the modal mounted while it animates out and exposes the phase as data-state for CSS keyframes.
              </ModalDescription>

              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white rounded-lg transition-all cursor-pointer"
                >
                  Beautiful!
                </button>
              </div>
            </ModalContent>
          </ModalContainer>
        </ModalPortal>
      </Modal>
    </>
  )
}

export const animatedModalCode = `import { useState } from 'react'
import {
  Modal,
  ModalPortal,
  ModalOverlay,
  ModalContainer,
  ModalContent,
  ModalTitle,
  ModalClose,
} from '@oxog/modalkit/react'

/* CSS:
@keyframes fade-in  { from { opacity: 0 } }
@keyframes fade-out { to { opacity: 0 } }
@keyframes scale-in  { from { opacity: 0; transform: scale(0.95) } }
@keyframes scale-out { to { opacity: 0; transform: scale(0.95) } }
.overlay[data-state="entering"] { animation: fade-in 200ms ease-out }
.overlay[data-state="exiting"]  { animation: fade-out 200ms ease-in forwards }
.dialog[data-state="entering"]  { animation: scale-in 200ms ease-out }
.dialog[data-state="exiting"]   { animation: scale-out 200ms ease-in forwards }
.overlay[data-state="exited"], .dialog[data-state="exited"] { opacity: 0 }
*/

function AnimatedModal() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button onClick={() => setOpen(true)}>Open</button>

      {/* animated: data-state goes entering -> entered -> exiting -> exited,
          and the modal stays mounted for animationDuration while exiting */}
      <Modal open={open} onOpenChange={setOpen} animated animationDuration={200}>
        <ModalPortal>
          <ModalOverlay className="overlay fixed inset-0 bg-black/60" />
          <ModalContainer className="fixed inset-0 flex items-center justify-center">
            <ModalContent className="dialog bg-white rounded-xl p-6 max-w-md">
              <ModalTitle>Animated Modal</ModalTitle>
              <ModalClose>×</ModalClose>
            </ModalContent>
          </ModalContainer>
        </ModalPortal>
      </Modal>
    </>
  )
}`
