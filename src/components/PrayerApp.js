'use client'
import { useState, useEffect, useRef } from 'react'

const DEFAULT_MEMBERS = [
  'Brother Emmanuel', 'Sister Grace', 'Brother Samuel', 'Sister Ruth',
  'Brother David', 'Sister Lydia', 'Brother Paul', 'Sister Esther',
  'Brother John', 'Sister Deborah', 'Brother Matthew', 'Sister Hannah',
  'Brother Peter', 'Sister Miriam', 'Brother Daniel',
]

function getThisFriday() {
  const today = new Date()
  const day = today.getDay()
  const diff = day <= 5 ? 5 - day : 7 - day + 5
  const friday = new Date(today)
  friday.setDate(today.getDate() + (day === 5 ? 0 : diff))
  return friday
}

function formatDate(d) {
  return new Date(d).toLocaleDateString('en-GB', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  })
}

function isoDate(d) {
  return new Date(d).toISOString().split('T')[0]
}

async function callGemini(prompt, system = '') {
  const res = await fetch('/api/gemini', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, system }),
  })
  const data = await res.json()
  return data.text || 'Sorry, I could not generate a response.'
}

export default function PrayerApp() {
  const friday = getThisFriday()
  const [activeTab, setActiveTab] = useState('attendance')
  const [members, setMembers] = useState(DEFAULT_MEMBERS)
  const [attendance, setAttendance] = useState({})
  const [sessionDate, setSessionDate] = useState(isoDate(friday))
  const [sessions, setSessions] = useState([])
  const [newMemberName, setNewMemberName] = useState('')
  const [editingIndex, setEditingIndex] = useState(null)
  const [editingName, setEditingName] = useState('')

  // Prayer points state
  const [scripture, setScripture] = useState('')
  const [bibleVersion, setBibleVersion] = useState('NIV')
  const [pointsCount, setPointsCount] = useState('7')
  const [prayerPoints, setPrayerPoints] = useState([])
  const [verseText, setVerseText] = useState('')
  const [prayerLoading, setPrayerLoading] = useState(false)

  // Chat state
  const [chatMessages, setChatMessages] = useState([
    { role: 'assistant', content: 'Shalom! I am your Prayer Assistant for Kenosis. I can look up Bible verses, suggest prayer themes, summarize attendance, or draft email reports. How can I help you today?' },
  ])
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const [chatHistory, setChatHistory] = useState([])
  const chatEndRef = useRef(null)

  useEffect(() => {
    const saved = localStorage.getItem('kenosis_members')
    if (saved) setMembers(JSON.parse(saved))
    const savedSessions = localStorage.getItem('kenosis_sessions')
    if (savedSessions) setSessions(JSON.parse(savedSessions))
  }, [])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages])

  const saveMembers = (m) => { localStorage.setItem('kenosis_members', JSON.stringify(m)) }
  const saveSessions = (s) => { localStorage.setItem('kenosis_sessions', JSON.stringify(s)) }

  const setAtt = (member, value) => {
    setAttendance(prev => ({ ...prev, [member]: prev[member] === value ? null : value }))
  }
  const markAll = (value) => {
    const newAtt = {}
    members.forEach(m => newAtt[m] = value)
    setAttendance(newAtt)
  }

  const presentCount = members.filter(m => attendance[m] === true).length
  const absentCount = members.filter(m => attendance[m] === false).length
  const ratedCount = presentCount + absentCount
  const attendanceRate = ratedCount > 0 ? Math.round(presentCount / ratedCount * 100) : 0

  const saveSession = () => {
    const present = members.filter(m => attendance[m] === true)
    const absent = members.filter(m => attendance[m] === false)
    const session = { date: sessionDate, present, absent, prayerPoints, savedAt: new Date().toISOString() }
    const existing = sessions.findIndex(s => s.date === sessionDate)
    const updated = [...sessions]
    if (existing >= 0) updated[existing] = session
    else updated.unshift(session)
    setSessions(updated)
    saveSessions(updated)
    alert('Session saved successfully!')
  }

  const exportReport = () => {
    const present = members.filter(m => attendance[m] === true)
    const absent = members.filter(m => attendance[m] === false)
    const report = [
      'KENOSIS PRAYER MEETING — ATTENDANCE REPORT',
      '='.repeat(45),
      `Date: ${formatDate(sessionDate + 'T12:00:00')}`,
      '',
      `SUMMARY: Present: ${present.length} | Absent: ${absent.length} | Rate: ${attendanceRate}%`,
      '',
      'PRESENT MEMBERS:',
      ...present.map((m, i) => `  ${i + 1}. ${m}`),
      '',
      'ABSENT MEMBERS:',
      ...absent.map((m, i) => `  ${i + 1}. ${m}`),
      '',
      ...(prayerPoints.length ? ['PRAYER POINTS:', ...prayerPoints.map((p, i) => `  ${i + 1}. ${p.replace(/^\d+\.\s*/, '')}`), ''] : []),
      `Report generated: ${new Date().toLocaleString()}`,
    ].join('\n')

    const blob = new Blob([report], { type: 'text/plain' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `kenosis-prayer-report-${sessionDate}.txt`
    a.click()
  }

  const generatePrayerPoints = async () => {
    if (!scripture.trim()) { alert('Please enter a scripture reference.'); return }
    setPrayerLoading(true)
    setPrayerPoints([])
    setVerseText('')
    try {
      const prompt = `You are a Bible scholar and prayer leader. Do the following:

1. Write out the text of ${scripture} from the ${bibleVersion} Bible version.
2. Generate exactly ${pointsCount} focused, Spirit-led prayer points based on this scripture.

Format your response EXACTLY like this:

VERSE: [the actual scripture text here]

PRAYER POINTS:
1. [prayer point - 1 to 2 sentences]
2. [prayer point - 1 to 2 sentences]
3. [continue for all ${pointsCount} points]`

      const text = await callGemini(prompt)
      const verseMatch = text.match(/VERSE:\s*([\s\S]+?)(?=PRAYER POINTS:|$)/)
      if (verseMatch) setVerseText(verseMatch[1].trim())
      const points = text.match(/\d+\.\s+[^\n]+/g) || []
      setPrayerPoints(points)
    } catch (e) {
      alert('Could not generate prayer points. Please try again.')
    }
    setPrayerLoading(false)
  }

  const copyPrayerPoints = () => {
    navigator.clipboard.writeText(prayerPoints.join('\n'))
      .then(() => alert('Prayer points copied!'))
      .catch(() => alert('Please select and copy manually.'))
  }

  const getAttendanceSummary = () => {
    const present = members.filter(m => attendance[m] === true)
    const absent = members.filter(m => attendance[m] === false)
    return `Session: ${formatDate(sessionDate + 'T12:00:00')} | Present (${present.length}): ${present.join(', ') || 'None'} | Absent (${absent.length}): ${absent.join(', ') || 'None'}`
  }

  const sendChat = async (msg) => {
    const message = msg || chatInput.trim()
    if (!message || chatLoading) return
    setChatInput('')
    setChatMessages(prev => [...prev, { role: 'user', content: message }])
    setChatLoading(true)
    try {
      const system = `You are a warm, pastoral Prayer Meeting Assistant for Kenosis Ministry. 
Current session: ${getAttendanceSummary()}. 
Today: ${new Date().toDateString()}. 
Help with Bible verse lookups, prayer themes, attendance summaries, and email report drafts. 
Be encouraging, concise, and spiritually uplifting.`

      const history = chatHistory.map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`).join('\n')
      const fullPrompt = history ? `${history}\nUser: ${message}` : message

      const reply = await callGemini(fullPrompt, system)
      setChatMessages(prev => [...prev, { role: 'assistant', content: reply }])
      setChatHistory(prev => [...prev, { role: 'user', content: message }, { role: 'assistant', content: reply }])
    } catch (e) {
      setChatMessages(prev => [...prev, { role: 'assistant', content: 'Connection error. Please try again.' }])
    }
    setChatLoading(false)
  }

  const addMember = () => {
    const name = newMemberName.trim()
    if (!name) return
    const updated = [...members, name]
    setMembers(updated)
    saveMembers(updated)
    setNewMemberName('')
  }

  const removeMember = (i) => {
    if (!confirm(`Remove ${members[i]}?`)) return
    const updated = members.filter((_, idx) => idx !== i)
    setMembers(updated)
    saveMembers(updated)
    const newAtt = { ...attendance }
    delete newAtt[members[i]]
    setAttendance(newAtt)
  }

  const startEdit = (i) => { setEditingIndex(i); setEditingName(members[i]) }
  const saveEdit = () => {
    if (!editingName.trim()) return
    const updated = [...members]
    const old = updated[editingIndex]
    updated[editingIndex] = editingName.trim()
    setMembers(updated)
    saveMembers(updated)
    const newAtt = { ...attendance }
    if (newAtt[old] !== undefined) { newAtt[editingName.trim()] = newAtt[old]; delete newAtt[old] }
    setAttendance(newAtt)
    setEditingIndex(null)
  }

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0f0c1e 0%, #1a1045 50%, #0f0c1e 100%)' }}>
      {/* Header */}
      <div style={{ background: 'rgba(10,5,30,0.8)', borderBottom: '1px solid rgba(212,175,55,0.2)', padding: '14px 24px', backdropFilter: 'blur(10px)', position: 'sticky', top: 0, zIndex: 10 }}>
        <div style={{ maxWidth: 900, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 42, height: 42, borderRadius: '50%', background: 'linear-gradient(135deg, #d4af37, #f0d060)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>🕊️</div>
            <div>
              <div style={{ fontSize: 17, fontWeight: 'bold', color: '#d4af37' }}>Kenosis Prayer App</div>
              <div style={{ fontSize: 12, color: '#a89060' }}>{formatDate(sessionDate + 'T12:00:00')}</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {[['attendance', '📋 Attendance'], ['prayer', '📖 Prayer Points'], ['chat', '💬 AI Assistant'], ['history', '🕐 History'], ['members', '👥 Members']].map(([id, label]) => (
              <button key={id} className={`tab-btn ${activeTab === id ? 'active' : ''}`} onClick={() => setActiveTab(id)}>{label}</button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 900, margin: '0 auto', padding: '24px 20px' }}>

        {/* ATTENDANCE */}
        {activeTab === 'attendance' && (
          <div>
            <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
              {[['Present', presentCount, '#86efac'], ['Absent', absentCount, '#fca5a5'], ['Total', members.length, '#e8dcc8'], ['Rate', attendanceRate + '%', '#d4af37']].map(([label, val, color]) => (
                <div key={label} className="stat-card">
                  <div style={{ fontSize: 24, fontWeight: 'bold', color }}>{val}</div>
                  <div style={{ fontSize: 12, color: '#a89060', marginTop: 2 }}>{label}</div>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
              <div className="section-label" style={{ margin: 0 }}>Session Date</div>
              <input type="date" value={sessionDate} onChange={e => setSessionDate(e.target.value)} style={{ width: 'auto', fontSize: 13, padding: '5px 10px' }} />
              <div style={{ flex: 1 }} />
              <button className="ghost-btn" style={{ padding: '5px 12px', fontSize: 12 }} onClick={() => markAll(true)}>All Present</button>
              <button className="ghost-btn" style={{ padding: '5px 12px', fontSize: 12 }} onClick={() => markAll(false)}>All Absent</button>
              <button className="ghost-btn" style={{ padding: '5px 12px', fontSize: 12 }} onClick={() => markAll(null)}>Clear</button>
            </div>

            <div style={{ maxHeight: 360, overflowY: 'auto', paddingRight: 4, marginBottom: 14 }}>
              {members.map(m => (
                <div key={m} className={`member-row ${attendance[m] === true ? 'present' : attendance[m] === false ? 'absent' : ''}`}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'rgba(212,175,55,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: '#d4af37', fontWeight: 'bold', flexShrink: 0 }}>
                      {m.split(' ').map(w => w[0]).join('').slice(0, 2)}
                    </div>
                    <span style={{ fontSize: 14, color: '#e8dcc8' }}>{m}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <span className={`badge ${attendance[m] === true ? 'badge-present' : attendance[m] === false ? 'badge-absent' : 'badge-unmarked'}`}>
                      {attendance[m] === true ? 'Present' : attendance[m] === false ? 'Absent' : 'Unmarked'}
                    </span>
                    <button className={`att-btn ${attendance[m] === true ? 'present' : ''}`} onClick={() => setAtt(m, true)} title="Present">✓</button>
                    <button className={`att-btn ${attendance[m] === false ? 'absent' : ''}`} onClick={() => setAtt(m, false)} title="Absent">✗</button>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="primary-btn" style={{ flex: 1 }} onClick={saveSession}>Save Session</button>
              <button className="ghost-btn" style={{ flex: 1 }} onClick={exportReport}>Export Report (.txt)</button>
            </div>
          </div>
        )}

        {/* PRAYER POINTS */}
        {activeTab === 'prayer' && (
          <div>
            <div className="section-label">Generate prayer points from scripture</div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
              <input value={scripture} onChange={e => setScripture(e.target.value)} placeholder="e.g. John 15:7, Psalm 91, Matthew 6:9-13" style={{ flex: 1, minWidth: 200 }} onKeyDown={e => e.key === 'Enter' && generatePrayerPoints()} />
              <select value={bibleVersion} onChange={e => setBibleVersion(e.target.value)} style={{ width: 'auto', padding: '9px 12px' }}>
                {['NIV', 'KJV', 'ESV', 'NLT', 'NKJV', 'AMP', 'MSG'].map(v => <option key={v} value={v}>{v}</option>)}
              </select>
              <select value={pointsCount} onChange={e => setPointsCount(e.target.value)} style={{ width: 'auto', padding: '9px 12px' }}>
                {['5', '7', '10'].map(n => <option key={n} value={n}>{n} points</option>)}
              </select>
              <button className="primary-btn" onClick={generatePrayerPoints} disabled={prayerLoading}>
                {prayerLoading ? 'Generating...' : 'Generate'}
              </button>
            </div>

            {verseText && (
              <div style={{ padding: '12px 14px', borderRadius: 8, background: 'rgba(34,197,94,0.06)', borderLeft: '3px solid rgba(34,197,94,0.5)', marginBottom: 12, fontSize: 14, lineHeight: 1.7, color: '#d4efdc' }}>
                <div style={{ fontSize: 11, color: '#a89060', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>{scripture} ({bibleVersion})</div>
                {verseText}
              </div>
            )}

            {prayerPoints.length > 0 && (
              <>
                {prayerPoints.map((pt, i) => (
                  <div key={i} className="prayer-point">
                    <strong style={{ color: '#d4af37' }}>{i + 1}.</strong> {pt.replace(/^\d+\.\s*/, '')}
                  </div>
                ))}
                <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
                  <button className="primary-btn" onClick={copyPrayerPoints}>Copy All Points</button>
                  <button className="ghost-btn" onClick={() => alert('Prayer points will be included when you save the session.')}>Add to Session</button>
                </div>
              </>
            )}

            {!prayerLoading && prayerPoints.length === 0 && !verseText && (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: '#a89060', fontSize: 14 }}>
                Enter a scripture above and click Generate to receive Spirit-led prayer points
              </div>
            )}
          </div>
        )}

        {/* AI CHAT */}
        {activeTab === 'chat' && (
          <div>
            <div style={{ height: 360, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 12, padding: '4px 0' }}>
              {chatMessages.map((msg, i) => (
                <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
                  {msg.role === 'assistant' && (
                    <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'rgba(212,175,55,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, flexShrink: 0 }}>🕊️</div>
                  )}
                  <div className={`chat-bubble ${msg.role === 'assistant' ? 'bubble-bot' : 'bubble-user'}`}>{msg.content}</div>
                </div>
              ))}
              {chatLoading && (
                <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                  <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'rgba(212,175,55,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15 }}>🕊️</div>
                  <div className="chat-bubble bubble-bot" style={{ color: '#a89060' }}>Thinking...</div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
              {['Look up Psalm 23 (NIV)', 'Healing prayer themes', "Today's attendance summary", 'Draft email report'].map(s => (
                <span key={s} className="chip" onClick={() => sendChat(s)}>{s}</span>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <textarea value={chatInput} onChange={e => setChatInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat() } }} rows={2} placeholder="Ask about scripture, prayer themes, or attendance..." style={{ flex: 1, resize: 'none' }} />
              <button className="primary-btn" onClick={() => sendChat()} disabled={chatLoading || !chatInput.trim()} style={{ alignSelf: 'flex-end', padding: '9px 16px' }}>Send</button>
            </div>
          </div>
        )}

        {/* HISTORY */}
        {activeTab === 'history' && (
          <div>
            <div className="section-label">Past sessions</div>
            {sessions.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: '#a89060', fontSize: 14 }}>No sessions saved yet. Save your first session from the Attendance tab.</div>
            ) : (
              <div style={{ maxHeight: 500, overflowY: 'auto' }}>
                {sessions.map((s, i) => (
                  <div key={i} style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 10, padding: '14px 16px', marginBottom: 10, border: '1px solid rgba(255,255,255,0.07)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <span style={{ fontWeight: 'bold', fontSize: 14, color: '#d4af37' }}>{formatDate(s.date + 'T12:00:00')}</span>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <span className="badge badge-present">{s.present.length} present</span>
                        <span className="badge badge-absent">{s.absent.length} absent</span>
                      </div>
                    </div>
                    <div style={{ fontSize: 13, color: '#a89060' }}>
                      <strong style={{ color: '#86efac' }}>Present:</strong> {s.present.join(', ') || 'None'}
                    </div>
                    {s.absent.length > 0 && (
                      <div style={{ fontSize: 13, color: '#a89060', marginTop: 4 }}>
                        <strong style={{ color: '#fca5a5' }}>Absent:</strong> {s.absent.join(', ')}
                      </div>
                    )}
                    {s.prayerPoints?.length > 0 && (
                      <div style={{ fontSize: 12, color: '#a89060', marginTop: 4 }}>📖 {s.prayerPoints.length} prayer points recorded</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MEMBERS */}
        {activeTab === 'members' && (
          <div>
            <div className="section-label">Manage members ({members.length} total)</div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
              <input value={newMemberName} onChange={e => setNewMemberName(e.target.value)} onKeyDown={e => e.key === 'Enter' && addMember()} placeholder="Enter full name and press Enter" style={{ flex: 1 }} />
              <button className="primary-btn" onClick={addMember}>Add Member</button>
            </div>
            <div style={{ maxHeight: 420, overflowY: 'auto' }}>
              {members.map((m, i) => (
                <div key={i} className="member-row">
                  {editingIndex === i ? (
                    <>
                      <input value={editingName} onChange={e => setEditingName(e.target.value)} onKeyDown={e => e.key === 'Enter' && saveEdit()} style={{ flex: 1, marginRight: 8 }} autoFocus />
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="primary-btn" style={{ padding: '4px 12px', fontSize: 12 }} onClick={saveEdit}>Save</button>
                        <button className="ghost-btn" style={{ padding: '4px 12px', fontSize: 12 }} onClick={() => setEditingIndex(null)}>Cancel</button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'rgba(212,175,55,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: '#d4af37', fontWeight: 'bold' }}>
                          {m.split(' ').map(w => w[0]).join('').slice(0, 2)}
                        </div>
                        <span style={{ fontSize: 14 }}>{m}</span>
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="ghost-btn" style={{ padding: '4px 12px', fontSize: 12 }} onClick={() => startEdit(i)}>Edit</button>
                        <button style={{ padding: '4px 12px', fontSize: 12, borderRadius: 8, border: '1px solid rgba(239,68,68,0.4)', background: 'transparent', cursor: 'pointer', color: '#fca5a5', fontFamily: 'Georgia, serif' }} onClick={() => removeMember(i)}>Remove</button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
