import { useEffect, useRef } from 'react'
import { ArrowUpRight, X } from 'lucide-react'
import type { ProjectItem } from '../data/portfolio'

interface ProjectSheetProps {
  project: ProjectItem | null
  onClose: () => void
}

export function ProjectSheet({ project, onClose }: ProjectSheetProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null)
  const pressedOutsideRef = useRef(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (project && !dialog.open) {
      dialog.showModal()
    } else if (!project && dialog.open) {
      dialog.close()
    }
  }, [project])

  const isOutsideDialog = (e: React.PointerEvent<HTMLDialogElement>, dialog: HTMLDialogElement) => {
    const r = dialog.getBoundingClientRect()
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
  }

  return (
    <dialog
      ref={dialogRef}
      className="project-sheet"
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="sheet-project-title"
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
        if (pressedOutsideRef.current && isOutsideDialog(e, dialog)) {
          dialog.close()
        }
        pressedOutsideRef.current = false
      }}
    >
      {project && (
        <>
          <div className="sheet-handle-bar" aria-hidden="true">
            <span className="sheet-handle" />
          </div>

          <div className="sheet-header">
            <div>
              <div className="sheet-category">
                {project.category} · {project.year}
              </div>
              <h1 id="sheet-project-title" className="sheet-title">
                {project.title}
              </h1>
            </div>
            <button
              type="button"
              className="sheet-close-btn"
              aria-label="Close project details"
              onClick={() => dialogRef.current?.close()}
            >
              <X size={16} strokeWidth={1.6} aria-hidden="true" />
            </button>
          </div>

          <div className="sheet-content">
            <p className="sheet-summary">{project.summary}</p>

            <h2 className="sheet-subhead">Architecture &amp; highlights</h2>
            <ul className="sheet-list">
              {project.architecture.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>

            <div className="sheet-tags">
              {project.stack.map((tech) => (
                <span key={tech} className="tag">
                  {tech}
                </span>
              ))}
              <span className="tag">{project.license}</span>
            </div>

            <div className="sheet-footer" style={{ marginTop: 20 }}>
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary"
                >
                  {project.liveLabel ?? 'Live preview'}
                  <ArrowUpRight size={15} strokeWidth={1.6} aria-hidden="true" />
                </a>
              )}
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={project.liveUrl ? 'btn btn-secondary' : 'btn btn-primary'}
              >
                View on GitHub
                <ArrowUpRight size={15} strokeWidth={1.6} aria-hidden="true" />
              </a>
            </div>
          </div>
        </>
      )}
    </dialog>
  )
}
