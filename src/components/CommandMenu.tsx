import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Check, Copy, Github, Layers, Linkedin, Mail, Terminal, X } from 'lucide-react'
import { KOPY_NOTES, PROFILE, SOCIAL_LINKS } from '../data/portfolio'

interface CommandMenuProps {
  open: boolean
  onClose: () => void
  onCopyEmail: () => void
  copied: boolean
  onOpenProjectDetails: () => void
  onReplayCursor: () => void
}

export function CommandMenu({
  open,
  onClose,
  onCopyEmail,
  copied,
  onOpenProjectDetails,
  onReplayCursor,
}: CommandMenuProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null)
  const pressedOutsideRef = useRef(false)
  const [query, setQuery] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      setQuery('')
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  const isOutsideDialog = (e: React.PointerEvent<HTMLDialogElement>, dialog: HTMLDialogElement) => {
    const r = dialog.getBoundingClientRect()
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
  }

  const actions = [
    {
      id: 'copy-email',
      label: copied ? 'Copied techdesh5@gmail.com' : `Copy email (${PROFILE.email})`,
      hint: 'C',
      icon: copied ? Check : Copy,
      run: () => {
        onCopyEmail()
      },
    },
    {
      id: 'send-email',
      label: 'Send email via mail client',
      hint: '↗',
      icon: Mail,
      href: `mailto:${PROFILE.email}`,
      external: false,
    },
    {
      id: 'kopy-live',
      label: 'Open Kopy Notes live web app',
      hint: '↗',
      icon: ArrowUpRight,
      href: KOPY_NOTES.liveUrl,
      external: true,
    },
    {
      id: 'kopy-details',
      label: 'Inspect Kopy Notes architecture',
      hint: 'Sheet',
      icon: Layers,
      run: () => {
        dialogRef.current?.close()
        onOpenProjectDetails()
      },
    },
    {
      id: 'replay-cursor',
      label: 'Replay creation cursor animation',
      hint: 'R',
      icon: Terminal,
      run: () => {
        dialogRef.current?.close()
        onReplayCursor()
      },
    },
    {
      id: 'github',
      label: 'GitHub (@ADIxxDEV)',
      hint: '↗',
      icon: Github,
      href: SOCIAL_LINKS[0].href,
      external: true,
    },
    {
      id: 'linkedin',
      label: 'LinkedIn (in/ADIxxDEV)',
      hint: '↗',
      icon: Linkedin,
      href: SOCIAL_LINKS[1].href,
      external: true,
    },
    {
      id: 'x',
      label: 'X (@adi_x_dev)',
      hint: '↗',
      icon: Terminal,
      href: SOCIAL_LINKS[2].href,
      external: true,
    },
  ]

  const filtered = actions.filter((a) => a.label.toLowerCase().includes(query.trim().toLowerCase()))

  return (
    <dialog
      ref={dialogRef}
      className="cmd-dialog"
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="cmd-title"
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = ''
        onClose()
      }}
      onPointerDown={(e) => {
        const dialog = dialogRef.current
        if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return
        pressedOutsideRef.current = isOutsideDialog(e, dialog)
      }}
      onPointerUp={(e) => {
        const dialog = dialogRef.current
        if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return
        if (pressedOutsideRef.current && isOutsideDialog(e, dialog)) dialog.close()
        pressedOutsideRef.current = false
      }}
    >
      <div className="cmd-head">
        <label htmlFor="cmd-input" className="visually-hidden" id="cmd-title">
          Quick commands
        </label>
        <input
          id="cmd-input"
          type="text"
          autoComplete="off"
          spellCheck={false}
          className="cmd-input"
          placeholder="Type a command or jump..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
        <button
          type="button"
          className="sheet-close-btn"
          aria-label="Close command palette"
          onClick={() => dialogRef.current?.close()}
        >
          <X size={14} strokeWidth={1.6} aria-hidden="true" />
        </button>
      </div>

      <div className="cmd-list" role="list">
        {filtered.length === 0 ? (
          <div className="cmd-empty">No matching actions</div>
        ) : (
          filtered.map((item) => {
            const Icon = item.icon
            if (item.href) {
              return (
                <a
                  key={item.id}
                  href={item.href}
                  target={item.external ? '_blank' : undefined}
                  rel={item.external ? 'noopener noreferrer' : undefined}
                  className="cmd-item"
                  onClick={() => dialogRef.current?.close()}
                >
                  <span className="cmd-item-left">
                    <Icon size={14} strokeWidth={1.6} aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                  <kbd className="kbd-hint">{item.hint}</kbd>
                </a>
              )
            }
            return (
              <button key={item.id} type="button" className="cmd-item" onClick={item.run}>
                <span className="cmd-item-left">
                  <Icon
                    size={14}
                    strokeWidth={1.6}
                    style={item.id === 'copy-email' && copied ? { color: 'var(--signal-live)' } : undefined}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </span>
                <kbd className="kbd-hint">{item.hint}</kbd>
              </button>
            )
          })
        )}
      </div>
    </dialog>
  )
}
