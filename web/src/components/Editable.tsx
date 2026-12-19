import { useId, useState } from 'react'

export function Editable({ value, label, rows = 1, className = '', placeholder = '', options = [], onSave }: {
  value: string; label: string; rows?: number; className?: string; placeholder?: string; options?: string[]; onSave?: (value: string) => void
}) {
  const [editing, setEditing] = useState(false)
  const list = useId()
  const finish = (next: string) => {
    setEditing(false)
    if (next !== value) onSave?.(next)
  }
  if (editing && onSave) {
    const shared = { autoFocus: true, defaultValue: value, className: 'cellinput', 'aria-label': label, onFocus: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => e.target.select() }
    const leave = (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      e.stopPropagation()
      if (e.key === 'Escape') setEditing(false)
      if (e.key === 'Enter' && !e.shiftKey) e.currentTarget.blur()
    }
    return rows > 1
      ? <textarea {...shared} rows={rows} maxLength={2000} onBlur={e => finish(e.target.value)} onKeyDown={leave} />
      : <><input {...shared} list={options.length ? list : undefined} maxLength={200} onBlur={e => finish(e.target.value)} onKeyDown={leave} />{options.length > 0 && <datalist id={list}>{options.map(option => <option key={option} value={option} />)}</datalist>}</>
  }
  return (
    <div className={`cellvalue ${className}`} title={onSave && 'Double-click to edit'} onDoubleClick={() => setEditing(true)}>
      {value || <span className="noprint hint">{placeholder}</span>}{!value && !placeholder && ' '}
    </div>
  )
}
