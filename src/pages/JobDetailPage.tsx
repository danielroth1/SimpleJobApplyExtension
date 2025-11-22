import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useAppState } from '@/state/AppStateContext'
import { Job, JobStatus, OfficeLocation } from '@/state/types'
import ModalPrompt from '@/components/ModalPrompt'
import RichTextEditor from '@/components/RichTextEditor'
import { JobStatusBadge, STATUS_COLORS, STATUS_LABELS } from '@/components/JobStatusControl'

const OFFICE_OPTIONS: { value: OfficeLocation; label: string; icon: string }[] = [
  { value: 'on-site', label: 'On site', icon: '🏢' },
  { value: 'hybrid', label: 'Hybrid', icon: '🔀' },
  { value: 'remote', label: 'Remote', icon: '🏡' },
  { value: 'custom', label: 'Custom', icon: '✨' },
]

export default function JobDetailPage({ jobId, onBack }: { jobId: string | null; onBack: () => void }) {
  const { state, actions } = useAppState()
  const jobMaybe = useMemo(() => state.jobs.find(j => j.id === jobId) || null, [state.jobs, jobId])
  const [showStatusMenu, setShowStatusMenu] = useState(false)
  const [showOfficeMenu, setShowOfficeMenu] = useState(false)
  const [showAddLink, setShowAddLink] = useState(false)
  const [newLinkUrl, setNewLinkUrl] = useState('')
  const [newLinkPreview, setNewLinkPreview] = useState('')
  const [fillError, setFillError] = useState<string | null>(null)
  const [fillSuccess, setFillSuccess] = useState(false)
  const statusBtnRef = useRef<HTMLButtonElement>(null)
  const officeBtnRef = useRef<HTMLButtonElement>(null)
  const statusMenuRef = useRef<HTMLDivElement>(null)
  const officeMenuRef = useRef<HTMLDivElement>(null)
  const addLinkBtnRef = useRef<HTMLButtonElement>(null)
  const addLinkPopupRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const closeOnOutside = (e: MouseEvent) => {
      const t = e.target as Element
      const clickedInStatus = !!(statusBtnRef.current && statusBtnRef.current.contains(t)) || !!(statusMenuRef.current && statusMenuRef.current.contains(t))
      const clickedInOffice = !!(officeBtnRef.current && officeBtnRef.current.contains(t)) || !!(officeMenuRef.current && officeMenuRef.current.contains(t))
      const clickedInLink = !!(addLinkBtnRef.current && addLinkBtnRef.current.contains(t)) || !!(addLinkPopupRef.current && addLinkPopupRef.current.contains(t))
      if (!clickedInStatus) setShowStatusMenu(false)
      if (!clickedInOffice) setShowOfficeMenu(false)
      if (!clickedInLink) setShowAddLink(false)
    }
    document.addEventListener('mousedown', closeOnOutside)
    return () => document.removeEventListener('mousedown', closeOnOutside)
  }, [])

  if (!jobMaybe) {
    return (
      <div className="jobs-page">
        <h3 style={{ margin: 0, marginBottom: 12 }}>Job not found</h3>
        <p>It looks like this job was removed.</p>
      </div>
    )
  }

  const job: Job = jobMaybe

  const update = (patch: Partial<Job>) => actions.updateJob(job.id, { ...patch, updatedAt: Date.now() })

  const handleFillFromPage = async () => {
    setFillError(null)
    setFillSuccess(false)
    try {
      const data = await actions.extractJobDataFromPage()
      if (data && Object.keys(data).length > 0) {
        // Only update fields that were extracted
        const filteredData: Partial<Job> = {}
        if (data.title) filteredData.title = data.title
        if (data.company) filteredData.company = data.company
        if (data.location) filteredData.location = data.location
        if (data.officeLocation) filteredData.officeLocation = data.officeLocation
        if (data.description) filteredData.description = data.description
        if (data.recruiter) filteredData.recruiter = data.recruiter
        if (data.link) filteredData.link = data.link
        if (data.links) filteredData.links = data.links
        
        if (Object.keys(filteredData).length > 0) {
          update(filteredData)
          setFillSuccess(true)
          setTimeout(() => setFillSuccess(false), 3000)
        } else {
          setFillError('No job information found on this page')
        }
      } else {
        setFillError('No matching site rule for this page or no job data found')
      }
    } catch (e) {
      console.error('Failed to extract job data:', e)
      setFillError('Failed to extract job data from page')
    }
  }

  return (
    <div className="jobs-page">
      {/* Fill from page button - top right */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12, gap: 8, alignItems: 'center' }}>
        {fillSuccess && <span style={{ color: 'var(--success, #10b981)', fontSize: '14px' }}>✓ Filled from page</span>}
        {fillError && <span style={{ color: 'var(--danger, #ef4444)', fontSize: '14px' }}>{fillError}</span>}
        <button 
          className="btn btn-outline-secondary btn-sm"
          onClick={handleFillFromPage}
          title="Extract job information from the current page"
        >
          📄 Fill from open page
        </button>
      </div>

      {/* Company */}
      <div style={{ marginBottom: 16 }}>
        <h6 style={{ margin: 0, marginBottom: 6, color: 'var(--text)', fontSize: '14px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: 6 }}>
          <span title="Company">🏢</span> Company
        </h6>
        <input
          className="form-control"
          value={job.company}
          placeholder="Company name"
          onChange={(e) => update({ company: e.target.value })}
        />
      </div>

      {/* Location */}
      <div style={{ marginBottom: 16 }}>
        <h6 style={{ margin: 0, marginBottom: 6, color: 'var(--text)', fontSize: '14px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: 6 }}>
          <span title="Location">📍</span> Office Location
        </h6>
        <input
          className="form-control"
          value={job.location}
          placeholder="City, Country"
          onChange={(e) => update({ location: e.target.value })}
        />
      </div>

      {/* Recruiter */}
      <div style={{ marginBottom: 16 }}>
        <h6 style={{ margin: 0, marginBottom: 6, color: 'var(--text)', fontSize: '14px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: 6 }}>
          <span title="Recruiter">👤</span> Recruiter
        </h6>
        <input
          className="form-control"
          value={job.recruiter || ''}
          placeholder="Recruiter name"
          onChange={(e) => update({ recruiter: e.target.value })}
        />
      </div>

      {/* Office location, status, and links in a flex row */}
      <div className="d-flex flex-wrap gap-2 align-items-center mb-3">
        {/* Office location */}
        <div className="d-flex align-items-center gap-2" style={{ position: 'relative' }}>
          <button
            ref={officeBtnRef}
            className="detail-btn"
            onClick={() => setShowOfficeMenu(v => !v)}
            title="Select office location"
          >
            <span style={{ marginRight: 4 }}>🧭</span>
            {OFFICE_OPTIONS.find(o => o.value === job.officeLocation)?.label || 'Office location'} ▾
          </button>
          {job.officeLocation === 'custom' && (
            <input
              className="form-control"
              style={{ maxWidth: 200 }}
              placeholder="Custom office location"
              value={job.officeLocationCustom || ''}
              onChange={(e) => update({ officeLocationCustom: e.target.value })}
            />
          )}
          {showOfficeMenu && officeBtnRef.current && (
            <div
              ref={officeMenuRef}
              style={{
                position: 'fixed',
                top: officeBtnRef.current.getBoundingClientRect().bottom + 6,
                left: officeBtnRef.current.getBoundingClientRect().left,
                background: 'var(--panel-bg)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                padding: 8,
                boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                zIndex: 1000,
                minWidth: 200,
              }}
            >
              {OFFICE_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  className="context-menu-item office-menu-item"
                  onClick={() => { update({ officeLocation: opt.value }); setShowOfficeMenu(false) }}
                >
                  <span className="office-icon" style={{ fontSize: 16 }}>{opt.icon}</span>
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Status */}
        <div className="d-flex align-items-center gap-2">
          <JobStatusBadge
            status={job.status}
            onChange={(s) => update({ status: s })}
          />
        </div>

        {/* Links and Add Link button */}
        {job.links && job.links.length > 0 && job.links.map(link => (
          <button
            key={link.id}
            className="detail-btn"
            onClick={() => window.open(link.url, '_blank', 'noopener,noreferrer')}
            title={link.url}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '13px',
            }}
          >
            <span>🌐 {link.previewText || 'Open Link'}</span>
            <span
              onClick={(e) => {
                e.stopPropagation()
                setNewLinkUrl(link.url)
                setNewLinkPreview(link.previewText || '')
                setShowAddLink(true)
              }}
              style={{
                cursor: 'pointer',
                color: 'var(--muted)',
                fontSize: '14px',
              }}
              title="Edit link"
            >
              ✏️
            </span>
            <span
              onClick={(e) => {
                e.stopPropagation()
                actions.removeJobLink(job.id, link.id)
              }}
              style={{
                cursor: 'pointer',
                color: 'var(--muted)',
                fontWeight: 600,
              }}
              title="Remove link"
            >
              ×
            </span>
          </button>
        ))}

        <button 
          ref={addLinkBtnRef}
          className="detail-btn" 
          onClick={() => {
            setNewLinkUrl('')
            setNewLinkPreview('')
            setShowAddLink(true)
          }} 
          title="Add link"
        >
          ➕ Add Link
        </button>

        {showAddLink && addLinkBtnRef.current && (() => {
          const rect = addLinkBtnRef.current!.getBoundingClientRect()
          let left = rect.left
          let top = rect.bottom + 6
          const popupW = 350
          const popupH = 150
          if (left + popupW > window.innerWidth - 8) left = Math.max(8, window.innerWidth - popupW - 8)
          if (top + popupH > window.innerHeight - 8) top = Math.max(8, rect.top - popupH - 6)
          return (
            <div
              ref={addLinkPopupRef}
              style={{
                position: 'fixed',
                top,
                left,
                background: 'var(--panel-bg)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                padding: 10,
                boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                zIndex: 1000,
                minWidth: popupW,
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <input
                  value={newLinkPreview}
                  onChange={(e) => setNewLinkPreview(e.target.value)}
                  placeholder="Preview text (optional)"
                  className="form-control"
                />

                <input
                  value={newLinkUrl}
                  onChange={(e) => setNewLinkUrl(e.target.value)}
                  placeholder="https://..."
                  className="form-control"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newLinkUrl.trim()) {
                      actions.addJobLink(job.id, newLinkUrl, newLinkPreview || undefined)
                      setNewLinkUrl('')
                      setNewLinkPreview('')
                      setShowAddLink(false)
                    } else if (e.key === 'Escape') {
                      setShowAddLink(false)
                    }
                  }}
                />

                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                  <button 
                    className="btn btn-primary btn-sm" 
                    onClick={() => {
                      if (newLinkUrl.trim()) {
                        actions.addJobLink(job.id, newLinkUrl, newLinkPreview || undefined)
                        setNewLinkUrl('')
                        setNewLinkPreview('')
                        setShowAddLink(false)
                      }
                    }}
                  >
                    Add
                  </button>
                  <button 
                    className="btn btn-outline-secondary btn-sm" 
                    onClick={() => {
                      setNewLinkUrl('')
                      setNewLinkPreview('')
                      setShowAddLink(false)
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )
        })()}
      </div>

      {/* Description */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1, minHeight: 0 }}>
        <h6 style={{ margin: 0, color: 'var(--text)', fontSize: '14px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: 6 }}>
          <span title="Description / Notes">📝</span> Description
        </h6>
        <RichTextEditor
          content={job.description || ''}
          onChange={(html) => update({ description: html })}
          placeholder="Job description / notes..."
          showToolbar={true}
        />
      </div>
    </div>
  )
}
