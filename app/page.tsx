'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { copyToClipboard } from '@/lib/clipboard'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  FiPlay,
  FiCopy,
  FiSave,
  FiRefreshCw,
  FiPlus,
  FiClock,
  FiTrendingUp,
  FiX,
  FiCheck,
  FiAlertCircle,
  FiMessageSquare,
  FiFilm,
  FiMusic,
  FiEdit3,
  FiType,
  FiZap,
  FiSearch,
  FiFileText,
  FiVolume2,
  FiChevronRight,
  FiExternalLink
} from 'react-icons/fi'
import { HiOutlineSparkles } from 'react-icons/hi2'

// ─── Constants ──────────────────────────────────────────────────────────────

const MANAGER_AGENT_ID = '699314b1cb2b470c78df002e'
const REDDIT_SCOUT_AGENT_ID = '6993149a1642f60bc6632804'
const SCRIPT_WRITER_AGENT_ID = '6993149ab3c66312fa478bda'
const HISTORY_KEY = 'reddit-shorts-history'

// ─── Types ──────────────────────────────────────────────────────────────────

interface ScriptResult {
  post_title?: string
  subreddit?: string
  upvotes?: string
  comments?: string
  post_url?: string
  post_content?: string
  selection_reason?: string
  viral_score?: string
  narration_script?: string
  text_overlays?: string
  background_footage?: string
  music_suggestions?: string
  hook_text?: string
  cta_text?: string
  total_duration?: string
  production_notes?: string
}

interface HistoryEntry {
  id: string
  title: string
  subreddit: string
  date: string
  topic: string
  visualStyle: string
  duration: string
  tone: string
  result: ScriptResult
}

// ─── Sample Data ────────────────────────────────────────────────────────────

const SAMPLE_RESULT: ScriptResult = {
  post_title: "TIFU by accidentally sending my boss a meme instead of the quarterly report",
  subreddit: "r/TIFU",
  upvotes: "24.3k",
  comments: "1,847",
  post_url: "https://reddit.com/r/TIFU/example",
  post_content: "So this happened yesterday. I was working late, juggling about 15 tabs, and my boss Slack messages me asking for the Q3 report. I had it ready, but instead of dragging the PDF, I accidentally sent him the 'this is fine' dog meme I had saved for my group chat. He replied with a single word: 'Accurate.' Turns out Q3 numbers were so bad, the meme was actually a perfect summary.",
  selection_reason: "High engagement rate with universal office humor appeal. The twist ending provides natural storytelling arc perfect for short-form video.",
  viral_score: "8.5/10 - Strong relatability factor, surprise ending, clean humor suitable for all audiences",
  narration_script: "[0-3s] HOOK: You ever accidentally send your boss a meme... instead of the quarterly report?\n\n[3-8s] So picture this. It's late at night. I'm juggling fifteen browser tabs. My boss messages me on Slack.\n\n[8-15s] 'Hey, can you send me the Q3 report?' No problem, I had it ready. I go to drag the PDF...\n\n[15-25s] But my tired brain clicks the WRONG file. Instead of the quarterly report, I send him... the 'this is fine' dog meme. You know the one. The dog sitting in the burning room.\n\n[25-35s] My heart STOPS. I'm already writing my resignation letter in my head.\n\n[35-45s] Then I see the typing indicator. Three dots. The longest three dots of my life.\n\n[45-55s] He replies with ONE word: 'Accurate.'\n\n[55-60s] PLOT TWIST: The Q3 numbers were so bad, the meme was actually a PERFECT summary of the report. I still have my job. Follow for more workplace chaos!",
  text_overlays: "[{\"text\": \"POV: You just sent your boss a MEME\", \"start_time\": \"0s\", \"end_time\": \"3s\"}, {\"text\": \"15 tabs open... late at night...\", \"start_time\": \"3s\", \"end_time\": \"8s\"}, {\"text\": \"*sends wrong file*\", \"start_time\": \"15s\", \"end_time\": \"20s\"}, {\"text\": \"THE TYPING INDICATOR...\", \"start_time\": \"35s\", \"end_time\": \"45s\"}, {\"text\": \"His reply: 'Accurate.'\", \"start_time\": \"45s\", \"end_time\": \"55s\"}, {\"text\": \"FOLLOW FOR MORE\", \"start_time\": \"55s\", \"end_time\": \"60s\"}]",
  background_footage: "0-3s: Quick zoom into phone screen showing Slack notification. Subway Surfers gameplay in background with character dodging obstacles.\n3-15s: Split screen - top: Subway Surfers continuous gameplay. Bottom overlay: Reddit post screenshot animation.\n15-25s: Gameplay speeds up during the 'wrong file' moment for comedic tension.\n25-45s: Intense Subway Surfers near-miss sequences synchronized with the suspenseful narration.\n45-60s: Character celebration animation in Subway Surfers as the plot twist lands.",
  music_suggestions: "Track: Lofi suspense beat (low tempo) for 0-25s building tension.\nSFX: Record scratch at 15s when wrong file is sent.\nSFX: Heartbeat sound effect at 25-35s.\nTrack: Switch to upbeat/comedic track at 45s for the plot twist.\nSFX: Victory chime at 55s.",
  hook_text: "You ever accidentally send your boss a meme... instead of the quarterly report?",
  cta_text: "Follow for more workplace chaos! Drop a comment if this has happened to you!",
  total_duration: "60 seconds",
  production_notes: "Key timing notes:\n- The pause at 25s is critical for suspense - let the music carry the tension\n- Text overlays should use bold white Impact font with black outline for readability\n- The 'Accurate' reveal should have a brief beat before the explanation\n- Consider adding a subtle screen shake effect at the 15s mark when the wrong file is sent\n- End card should include channel branding and a teaser for the next video"
}

// ─── Utility Functions ──────────────────────────────────────────────────────

function safeParseJson(str: string): unknown {
  if (!str) return null
  try {
    return JSON.parse(str)
  } catch {
    return null
  }
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1 text-foreground">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1 text-foreground">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2 text-foreground">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm text-muted-foreground">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm text-muted-foreground">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm text-muted-foreground">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold text-foreground">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function formatScriptForClipboard(data: ScriptResult): string {
  const lines: string[] = []
  lines.push('=== REDDIT TO YOUTUBE SHORTS - PRODUCTION SCRIPT ===')
  lines.push('')
  if (data?.post_title) lines.push(`SOURCE POST: ${data.post_title}`)
  if (data?.subreddit) lines.push(`SUBREDDIT: ${data.subreddit}`)
  if (data?.upvotes) lines.push(`UPVOTES: ${data.upvotes}`)
  if (data?.comments) lines.push(`COMMENTS: ${data.comments}`)
  if (data?.post_url) lines.push(`URL: ${data.post_url}`)
  if (data?.viral_score) lines.push(`VIRAL SCORE: ${data.viral_score}`)
  if (data?.selection_reason) {
    lines.push('')
    lines.push(`SELECTION REASON: ${data.selection_reason}`)
  }
  if (data?.hook_text) {
    lines.push('')
    lines.push('--- HOOK ---')
    lines.push(data.hook_text)
  }
  if (data?.narration_script) {
    lines.push('')
    lines.push('--- TTS NARRATION SCRIPT ---')
    lines.push(data.narration_script)
  }
  if (data?.text_overlays) {
    lines.push('')
    lines.push('--- TEXT OVERLAYS ---')
    lines.push(data.text_overlays)
  }
  if (data?.background_footage) {
    lines.push('')
    lines.push('--- BACKGROUND FOOTAGE ---')
    lines.push(data.background_footage)
  }
  if (data?.music_suggestions) {
    lines.push('')
    lines.push('--- MUSIC & SFX ---')
    lines.push(data.music_suggestions)
  }
  if (data?.cta_text) {
    lines.push('')
    lines.push('--- CTA ---')
    lines.push(data.cta_text)
  }
  if (data?.total_duration) {
    lines.push('')
    lines.push(`DURATION: ${data.total_duration}`)
  }
  if (data?.production_notes) {
    lines.push('')
    lines.push('--- PRODUCTION NOTES ---')
    lines.push(data.production_notes)
  }
  return lines.join('\n')
}

// ─── Sub-Components ─────────────────────────────────────────────────────────

function GlassCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`backdrop-blur-[12px] bg-card/[0.15] border border-white/10 rounded-sm ${className ?? ''}`}>
      {children}
    </div>
  )
}

function SectionHeader({ icon, title, badge }: { icon: React.ReactNode; title: string; badge?: string }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <span className="text-primary">{icon}</span>
      <h3 className="font-semibold text-sm tracking-wide text-foreground" style={{ textShadow: '0 0 8px rgba(0,255,255,0.3)' }}>
        {title}
      </h3>
      {badge && (
        <Badge className="bg-secondary/20 text-secondary border-secondary/30 text-xs ml-auto">
          {badge}
        </Badge>
      )}
    </div>
  )
}

function LoadingState({ phase }: { phase: number }) {
  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="relative">
          <div className="w-10 h-10 rounded-sm border-2 border-primary/50 border-t-primary animate-spin" />
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground tracking-wide">
            {phase < 1 ? 'Initializing...' : phase < 2 ? 'Scouting Reddit...' : 'Writing Script...'}
          </p>
          <p className="text-xs text-muted-foreground">
            {phase < 1 ? 'Preparing agent pipeline' : phase < 2 ? 'Finding the most viral post for your topic' : 'Crafting the perfect narration and production plan'}
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${phase >= 1 ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground'}`}>
            {phase >= 2 ? <FiCheck className="w-3 h-3" /> : phase >= 1 ? <FiSearch className="w-3 h-3 animate-pulse" /> : <span>1</span>}
          </div>
          <span className={`text-sm ${phase >= 1 ? 'text-foreground' : 'text-muted-foreground'}`}>Reddit Content Scout</span>
          {phase >= 1 && phase < 2 && <span className="text-xs text-primary animate-pulse ml-auto">Active</span>}
          {phase >= 2 && <span className="text-xs text-green-400 ml-auto">Complete</span>}
        </div>
        <div className="flex items-center gap-3">
          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${phase >= 2 ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground'}`}>
            {phase >= 3 ? <FiCheck className="w-3 h-3" /> : phase >= 2 ? <FiEdit3 className="w-3 h-3 animate-pulse" /> : <span>2</span>}
          </div>
          <span className={`text-sm ${phase >= 2 ? 'text-foreground' : 'text-muted-foreground'}`}>Script Writer</span>
          {phase >= 2 && phase < 3 && <span className="text-xs text-primary animate-pulse ml-auto">Active</span>}
        </div>
      </div>

      <Separator className="bg-border/30" />

      <div className="space-y-4">
        <Skeleton className="h-6 w-3/4 bg-muted" />
        <Skeleton className="h-4 w-1/2 bg-muted" />
        <div className="space-y-2 mt-4">
          <Skeleton className="h-4 w-full bg-muted" />
          <Skeleton className="h-4 w-full bg-muted" />
          <Skeleton className="h-4 w-5/6 bg-muted" />
        </div>
        <div className="grid grid-cols-2 gap-3 mt-4">
          <Skeleton className="h-20 bg-muted rounded-sm" />
          <Skeleton className="h-20 bg-muted rounded-sm" />
        </div>
      </div>
    </div>
  )
}

function SourcePostSection({ data }: { data: ScriptResult }) {
  return (
    <GlassCard className="p-4">
      <SectionHeader icon={<FiTrendingUp className="w-4 h-4" />} title="SOURCE POST" badge={data?.viral_score ?? undefined} />
      <div className="space-y-3">
        <h4 className="font-bold text-base text-foreground leading-tight" style={{ textShadow: '0 0 6px rgba(0,255,255,0.2)' }}>
          {data?.post_title ?? 'Untitled Post'}
        </h4>
        <div className="flex flex-wrap items-center gap-2">
          <Badge className="bg-primary/15 text-primary border-primary/30 text-xs">{data?.subreddit ?? 'r/unknown'}</Badge>
          <Badge className="bg-accent/15 text-accent border-accent/30 text-xs flex items-center gap-1">
            <FiTrendingUp className="w-3 h-3" /> {data?.upvotes ?? '0'}
          </Badge>
          <Badge className="bg-secondary/15 text-secondary border-secondary/30 text-xs flex items-center gap-1">
            <FiMessageSquare className="w-3 h-3" /> {data?.comments ?? '0'}
          </Badge>
        </div>
        {data?.post_url && (
          <a
            href={data.post_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs text-primary/70 hover:text-primary transition-colors"
          >
            <FiExternalLink className="w-3 h-3" /> View Original Post
          </a>
        )}
        {data?.post_content && (
          <div className="mt-2 p-3 bg-muted/30 rounded-sm border border-white/5">
            <p className="text-xs text-muted-foreground leading-relaxed">{data.post_content}</p>
          </div>
        )}
        {data?.selection_reason && (
          <div className="mt-2">
            <p className="text-xs text-muted-foreground">
              <span className="text-primary/80 font-semibold">Selection Reason: </span>
              {data.selection_reason}
            </p>
          </div>
        )}
      </div>
    </GlassCard>
  )
}

function NarrationSection({ data, isEditing, editedNarration, onEditToggle, onNarrationChange }: {
  data: ScriptResult
  isEditing: boolean
  editedNarration: string
  onEditToggle: () => void
  onNarrationChange: (val: string) => void
}) {
  const narrationText = isEditing ? editedNarration : (data?.narration_script ?? '')

  return (
    <GlassCard className="p-4">
      <div className="flex items-center justify-between mb-3">
        <SectionHeader icon={<FiVolume2 className="w-4 h-4" />} title="TTS NARRATION" />
        <Button
          variant="ghost"
          size="sm"
          onClick={onEditToggle}
          className="text-xs text-muted-foreground hover:text-primary h-7 px-2"
        >
          <FiEdit3 className="w-3 h-3 mr-1" />
          {isEditing ? 'Done' : 'Edit'}
        </Button>
      </div>

      {data?.hook_text && (
        <div className="mb-3 p-2 rounded-sm border border-accent/30 bg-accent/5">
          <p className="text-xs text-accent font-semibold flex items-center gap-1">
            <FiZap className="w-3 h-3" /> HOOK
          </p>
          <p className="text-sm text-foreground mt-1">{data.hook_text}</p>
        </div>
      )}

      {isEditing ? (
        <textarea
          value={editedNarration}
          onChange={(e) => onNarrationChange(e.target.value)}
          className="w-full min-h-[200px] bg-muted/30 border border-white/10 rounded-sm p-3 font-mono text-xs text-foreground resize-y focus:outline-none focus:border-primary/50"
        />
      ) : (
        <pre className="whitespace-pre-wrap font-mono text-xs text-muted-foreground leading-relaxed p-3 bg-muted/20 rounded-sm border border-white/5 max-h-[300px] overflow-y-auto">
          {narrationText || 'No narration script available.'}
        </pre>
      )}
    </GlassCard>
  )
}

function TextOverlaysSection({ data }: { data: ScriptResult }) {
  const overlaysRaw = data?.text_overlays ?? ''
  const parsed = safeParseJson(overlaysRaw)
  const overlays = Array.isArray(parsed) ? parsed : []

  return (
    <GlassCard className="p-4">
      <SectionHeader icon={<FiType className="w-4 h-4" />} title="TEXT OVERLAYS" badge={overlays.length > 0 ? `${overlays.length} overlays` : undefined} />
      {overlays.length > 0 ? (
        <div className="space-y-2">
          {overlays.map((overlay: { text?: string; start_time?: string; end_time?: string }, idx: number) => (
            <div key={idx} className="flex items-start gap-3 p-2 bg-muted/20 rounded-sm border border-white/5">
              <div className="flex-shrink-0 w-20">
                <span className="text-[10px] font-mono text-primary/80">
                  {overlay?.start_time ?? '?'} - {overlay?.end_time ?? '?'}
                </span>
              </div>
              <p className="text-sm text-foreground font-medium">{overlay?.text ?? ''}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-3 bg-muted/20 rounded-sm border border-white/5">
          {overlaysRaw ? renderMarkdown(overlaysRaw) : <p className="text-xs text-muted-foreground">No text overlays available.</p>}
        </div>
      )}
    </GlassCard>
  )
}

function BackgroundFootageSection({ data }: { data: ScriptResult }) {
  return (
    <GlassCard className="p-4">
      <SectionHeader icon={<FiFilm className="w-4 h-4" />} title="BACKGROUND FOOTAGE" />
      <div className="p-3 bg-muted/20 rounded-sm border border-white/5">
        {data?.background_footage ? renderMarkdown(data.background_footage) : (
          <p className="text-xs text-muted-foreground">No background footage direction available.</p>
        )}
      </div>
    </GlassCard>
  )
}

function MusicSection({ data }: { data: ScriptResult }) {
  return (
    <GlassCard className="p-4">
      <SectionHeader icon={<FiMusic className="w-4 h-4" />} title="MUSIC & SFX" />
      <div className="p-3 bg-muted/20 rounded-sm border border-white/5">
        {data?.music_suggestions ? renderMarkdown(data.music_suggestions) : (
          <p className="text-xs text-muted-foreground">No music suggestions available.</p>
        )}
      </div>
    </GlassCard>
  )
}

function HookCtaSection({ data }: { data: ScriptResult }) {
  return (
    <GlassCard className="p-4">
      <SectionHeader icon={<FiZap className="w-4 h-4" />} title="HOOK & CTA" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="p-3 rounded-sm border border-accent/20 bg-accent/5">
          <p className="text-[10px] uppercase font-semibold tracking-widest text-accent mb-1">Opening Hook</p>
          <p className="text-sm text-foreground">{data?.hook_text ?? 'N/A'}</p>
        </div>
        <div className="p-3 rounded-sm border border-secondary/20 bg-secondary/5">
          <p className="text-[10px] uppercase font-semibold tracking-widest text-secondary mb-1">Closing CTA</p>
          <p className="text-sm text-foreground">{data?.cta_text ?? 'N/A'}</p>
        </div>
      </div>
    </GlassCard>
  )
}

function ProductionNotesSection({ data }: { data: ScriptResult }) {
  return (
    <GlassCard className="p-4">
      <SectionHeader icon={<FiFileText className="w-4 h-4" />} title="PRODUCTION NOTES" badge={data?.total_duration ?? undefined} />
      {data?.total_duration && (
        <div className="mb-3 flex items-center gap-2">
          <FiClock className="w-3 h-3 text-primary" />
          <span className="text-xs text-muted-foreground">Estimated Duration: </span>
          <span className="text-sm font-semibold text-foreground">{data.total_duration}</span>
        </div>
      )}
      <div className="p-3 bg-muted/20 rounded-sm border border-white/5">
        {data?.production_notes ? renderMarkdown(data.production_notes) : (
          <p className="text-xs text-muted-foreground">No production notes available.</p>
        )}
      </div>
    </GlassCard>
  )
}

function HistorySidebarItem({ entry, isActive, onSelect, onDelete }: {
  entry: HistoryEntry
  isActive: boolean
  onSelect: () => void
  onDelete: () => void
}) {
  return (
    <div
      className={`group relative p-3 rounded-sm cursor-pointer transition-all duration-200 border ${isActive ? 'bg-primary/10 border-primary/30' : 'bg-transparent border-transparent hover:bg-muted/30 hover:border-white/5'}`}
      onClick={onSelect}
    >
      <div className="pr-6">
        <p className="text-xs font-semibold text-foreground truncate leading-tight">
          {entry.title}
        </p>
        <p className="text-[10px] text-primary/70 mt-0.5">{entry.subreddit}</p>
        <p className="text-[10px] text-muted-foreground mt-0.5">{entry.date}</p>
      </div>
      <button
        onClick={(e) => { e.stopPropagation(); onDelete() }}
        className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-sm hover:bg-destructive/20 text-muted-foreground hover:text-destructive"
      >
        <FiX className="w-3 h-3" />
      </button>
    </div>
  )
}

function AgentInfoSection({ activeAgentId }: { activeAgentId: string | null }) {
  const agents = [
    { id: MANAGER_AGENT_ID, name: 'Shorts Production Manager', purpose: 'Coordinates workflow and aggregates final script' },
    { id: REDDIT_SCOUT_AGENT_ID, name: 'Reddit Content Scout', purpose: 'Finds trending viral Reddit posts' },
    { id: SCRIPT_WRITER_AGENT_ID, name: 'Script Writer', purpose: 'Transforms posts into production scripts' },
  ]

  return (
    <GlassCard className="p-3 mt-auto mx-2 mb-2">
      <div className="flex items-center gap-1.5 mb-2">
        <HiOutlineSparkles className="w-3 h-3 text-primary" />
        <span className="text-[10px] font-semibold uppercase tracking-widest text-primary/80">Agent Pipeline</span>
      </div>
      <div className="space-y-1.5">
        {agents.map((agent) => (
          <div key={agent.id} className="flex items-center gap-2">
            <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${activeAgentId === agent.id ? 'bg-primary animate-pulse shadow-[0_0_8px_rgba(0,255,255,0.5)]' : 'bg-muted-foreground/30'}`} />
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold text-foreground truncate">{agent.name}</p>
              <p className="text-[9px] text-muted-foreground truncate">{agent.purpose}</p>
            </div>
          </div>
        ))}
      </div>
    </GlassCard>
  )
}

// ─── Main Page ──────────────────────────────────────────────────────────────

export default function Page() {
  // Form state
  const [topic, setTopic] = useState('')
  const [visualStyle, setVisualStyle] = useState('Subway Surfers')
  const [duration, setDuration] = useState('60')
  const [tone, setTone] = useState('Funny')

  // App state
  const [loading, setLoading] = useState(false)
  const [loadingPhase, setLoadingPhase] = useState(0)
  const [result, setResult] = useState<ScriptResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [copyStatus, setCopyStatus] = useState<string | null>(null)
  const [saveStatus, setSaveStatus] = useState<string | null>(null)

  // Editing state
  const [isEditingNarration, setIsEditingNarration] = useState(false)
  const [editedNarration, setEditedNarration] = useState('')

  // History state
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [activeHistoryId, setActiveHistoryId] = useState<string | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(true)

  // Sample data toggle
  const [showSample, setShowSample] = useState(false)

  // Refs for timer cleanup
  const phaseTimer1Ref = useRef<ReturnType<typeof setTimeout> | null>(null)
  const phaseTimer2Ref = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Load history from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(HISTORY_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) {
          setHistory(parsed)
        }
      }
    } catch {
      // Ignore parse errors
    }
  }, [])

  // Save history to localStorage
  const saveHistoryToStorage = useCallback((entries: HistoryEntry[]) => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(entries))
    } catch {
      // Ignore storage errors
    }
  }, [])

  // Handle sample data toggle
  useEffect(() => {
    if (showSample) {
      setTopic('r/TIFU')
      setVisualStyle('Subway Surfers')
      setDuration('60')
      setTone('Funny')
      setResult(SAMPLE_RESULT)
      setEditedNarration(SAMPLE_RESULT.narration_script ?? '')
      setError(null)
    } else {
      if (result === SAMPLE_RESULT) {
        setResult(null)
        setEditedNarration('')
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showSample])

  // Generate script
  const handleGenerate = useCallback(async () => {
    if (!topic.trim()) {
      setError('Please enter a subreddit or topic.')
      return
    }

    setLoading(true)
    setLoadingPhase(0)
    setResult(null)
    setError(null)
    setActiveAgentId(MANAGER_AGENT_ID)
    setActiveHistoryId(null)
    setShowSample(false)
    setIsEditingNarration(false)

    // Phase progression timers
    phaseTimer1Ref.current = setTimeout(() => setLoadingPhase(1), 500)
    phaseTimer2Ref.current = setTimeout(() => setLoadingPhase(2), 5000)

    const message = `Find a trending viral Reddit post from ${topic.trim()} and create a complete YouTube Shorts production script.

Visual Style: ${visualStyle}
Target Duration: ${duration} seconds
Tone: ${tone}

Please search Reddit for the most engaging, viral text post from this topic, then transform it into a production-ready YouTube Short script with TTS narration, text overlays with timing, background footage suggestions matching the ${visualStyle} style, and music/SFX recommendations.`

    try {
      const apiResult = await callAIAgent(message, MANAGER_AGENT_ID)

      if (phaseTimer1Ref.current) clearTimeout(phaseTimer1Ref.current)
      if (phaseTimer2Ref.current) clearTimeout(phaseTimer2Ref.current)

      if (apiResult?.success) {
        const data = apiResult?.response?.result as ScriptResult | undefined
        if (data && typeof data === 'object') {
          setResult(data)
          setEditedNarration(data?.narration_script ?? '')
        } else {
          setError('Received an empty response from the agent. Please try again.')
        }
      } else {
        setError(apiResult?.error ?? apiResult?.response?.message ?? 'Failed to generate script. Please try again.')
      }
    } catch {
      setError('Network error. Please check your connection and try again.')
    } finally {
      setLoading(false)
      setLoadingPhase(0)
      setActiveAgentId(null)
    }
  }, [topic, visualStyle, duration, tone])

  // Save to history
  const handleSave = useCallback(() => {
    if (!result) return

    const entry: HistoryEntry = {
      id: generateId(),
      title: result?.post_title ?? `${topic} Short`,
      subreddit: result?.subreddit ?? topic,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      topic,
      visualStyle,
      duration,
      tone,
      result: { ...result, narration_script: isEditingNarration ? editedNarration : (result?.narration_script ?? '') },
    }

    const newHistory = [entry, ...history]
    setHistory(newHistory)
    saveHistoryToStorage(newHistory)
    setActiveHistoryId(entry.id)
    setSaveStatus('Saved!')
    setTimeout(() => setSaveStatus(null), 2000)
  }, [result, topic, visualStyle, duration, tone, history, saveHistoryToStorage, isEditingNarration, editedNarration])

  // Copy to clipboard
  const handleCopy = useCallback(async () => {
    if (!result) return
    const scriptData = { ...result }
    if (isEditingNarration || editedNarration) {
      scriptData.narration_script = editedNarration || result?.narration_script || ''
    }
    const text = formatScriptForClipboard(scriptData)
    const success = await copyToClipboard(text)
    setCopyStatus(success ? 'Copied!' : 'Failed to copy')
    setTimeout(() => setCopyStatus(null), 2000)
  }, [result, isEditingNarration, editedNarration])

  // Load from history
  const handleLoadHistory = useCallback((entry: HistoryEntry) => {
    setTopic(entry.topic)
    setVisualStyle(entry.visualStyle)
    setDuration(entry.duration)
    setTone(entry.tone)
    setResult(entry.result)
    setEditedNarration(entry.result?.narration_script ?? '')
    setActiveHistoryId(entry.id)
    setError(null)
    setIsEditingNarration(false)
    setShowSample(false)
  }, [])

  // Delete history entry
  const handleDeleteHistory = useCallback((id: string) => {
    const newHistory = history.filter((e) => e.id !== id)
    setHistory(newHistory)
    saveHistoryToStorage(newHistory)
    if (activeHistoryId === id) {
      setActiveHistoryId(null)
    }
  }, [history, saveHistoryToStorage, activeHistoryId])

  // Regenerate
  const handleRegenerate = useCallback(() => {
    handleGenerate()
  }, [handleGenerate])

  // New short
  const handleNewShort = useCallback(() => {
    setTopic('')
    setVisualStyle('Subway Surfers')
    setDuration('60')
    setTone('Funny')
    setResult(null)
    setError(null)
    setActiveHistoryId(null)
    setIsEditingNarration(false)
    setEditedNarration('')
    setShowSample(false)
  }, [])

  const displayData = result

  return (
    <div className="flex h-screen overflow-hidden font-sans tracking-wide">
      {/* ─── Sidebar ──────────────────────────────────────────────── */}
      <aside className={`${sidebarOpen ? 'w-[260px]' : 'w-0'} flex-shrink-0 transition-all duration-300 overflow-hidden border-r border-border/30`}>
        <div className="w-[260px] h-full flex flex-col bg-card/10 backdrop-blur-[12px]">
          <div className="p-4 border-b border-border/20">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-widest text-primary/80" style={{ textShadow: '0 0 6px rgba(0,255,255,0.3)' }}>
                History
              </h2>
              <span className="text-[10px] text-muted-foreground">{history.length} saved</span>
            </div>
          </div>
          <ScrollArea className="flex-1">
            <div className="p-2 space-y-1">
              {history.length === 0 ? (
                <div className="p-4 text-center">
                  <FiFileText className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
                  <p className="text-xs text-muted-foreground leading-relaxed">No saved scripts yet -- generate your first Short!</p>
                </div>
              ) : (
                history.map((entry) => (
                  <HistorySidebarItem
                    key={entry.id}
                    entry={entry}
                    isActive={activeHistoryId === entry.id}
                    onSelect={() => handleLoadHistory(entry)}
                    onDelete={() => handleDeleteHistory(entry.id)}
                  />
                ))
              )}
            </div>
          </ScrollArea>
          <AgentInfoSection activeAgentId={activeAgentId} />
        </div>
      </aside>

      {/* ─── Main Content ─────────────────────────────────────────── */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className="flex-shrink-0 border-b border-border/20 bg-card/5 backdrop-blur-[12px]">
          <div className="flex items-center justify-between px-6 py-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="p-1.5 rounded-sm hover:bg-muted/30 text-muted-foreground hover:text-foreground transition-colors"
              >
                <FiChevronRight className={`w-4 h-4 transition-transform duration-200 ${sidebarOpen ? 'rotate-180' : ''}`} />
              </button>
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-sm bg-primary/10 border border-primary/30 flex items-center justify-center shadow-[0_0_12px_rgba(0,255,255,0.2)]">
                  <FiPlay className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <h1 className="text-sm font-bold tracking-wide text-foreground" style={{ textShadow: '0 0 10px rgba(0,255,255,0.4)' }}>
                    Reddit to YouTube Shorts Automator
                  </h1>
                  <p className="text-[10px] text-muted-foreground">Viral Reddit posts to production-ready Shorts</p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer select-none">Sample Data</Label>
              <Switch
                id="sample-toggle"
                checked={showSample}
                onCheckedChange={setShowSample}
              />
            </div>
          </div>
        </header>

        <ScrollArea className="flex-1">
          <div className="p-6 space-y-6 max-w-4xl mx-auto w-full">
            {/* ─── Input Panel ────────────────────────────────────── */}
            <GlassCard className="p-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Topic Field */}
                <div className="md:col-span-2">
                  <label className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold mb-1.5 block">
                    Subreddit / Topic
                  </label>
                  <Input
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g., r/TIFU or 'scary stories'"
                    className="bg-input/50 border-white/10 text-foreground placeholder:text-muted-foreground/50 focus:border-primary/50 focus:shadow-[0_0_12px_rgba(0,255,255,0.15)] transition-shadow"
                    onKeyDown={(e) => { if (e.key === 'Enter' && !loading) handleGenerate() }}
                  />
                </div>

                {/* Visual Style */}
                <div>
                  <label className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold mb-1.5 block">
                    Visual Style
                  </label>
                  <Select value={visualStyle} onValueChange={setVisualStyle}>
                    <SelectTrigger className="bg-input/50 border-white/10 text-foreground focus:border-primary/50">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-popover border-border">
                      <SelectItem value="Subway Surfers">Subway Surfers</SelectItem>
                      <SelectItem value="Minecraft Parkour">Minecraft Parkour</SelectItem>
                      <SelectItem value="Stock Footage">Stock Footage</SelectItem>
                      <SelectItem value="Abstract">Abstract</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Duration */}
                <div>
                  <label className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold mb-1.5 block">
                    Duration
                  </label>
                  <div className="flex rounded-sm overflow-hidden border border-white/10">
                    {['30', '45', '60'].map((d) => (
                      <button
                        key={d}
                        onClick={() => setDuration(d)}
                        className={`flex-1 py-2 text-xs font-semibold transition-all duration-200 ${duration === d ? 'bg-primary text-primary-foreground shadow-[0_0_12px_rgba(0,255,255,0.3)]' : 'bg-input/30 text-muted-foreground hover:text-foreground hover:bg-muted/30'}`}
                      >
                        {d}s
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tone */}
                <div className="md:col-span-2">
                  <label className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold mb-1.5 block">
                    Tone
                  </label>
                  <div className="flex gap-2">
                    {['Funny', 'Dramatic', 'Serious'].map((t) => (
                      <button
                        key={t}
                        onClick={() => setTone(t)}
                        className={`flex-1 py-2 text-xs font-semibold rounded-sm border transition-all duration-200 ${tone === t ? 'bg-secondary/20 border-secondary/50 text-secondary shadow-[0_0_12px_rgba(200,0,200,0.2)]' : 'bg-input/30 border-white/10 text-muted-foreground hover:text-foreground hover:border-white/20'}`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Generate Button */}
              <div className="mt-5">
                <Button
                  onClick={handleGenerate}
                  disabled={loading || !topic.trim()}
                  className="w-full bg-primary text-primary-foreground hover:shadow-[0_0_20px_rgba(0,255,255,0.5)] transition-all duration-300 font-semibold tracking-wide disabled:opacity-50"
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <FiRefreshCw className="w-4 h-4 animate-spin" />
                      Generating...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <HiOutlineSparkles className="w-4 h-4" />
                      Generate Short Script
                    </span>
                  )}
                </Button>
              </div>

              {/* Error Display */}
              {error && (
                <div className="mt-3 p-3 rounded-sm bg-destructive/10 border border-destructive/30 flex items-start gap-2">
                  <FiAlertCircle className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-destructive">{error}</p>
                </div>
              )}
            </GlassCard>

            {/* ─── Loading State ───────────────────────────────────── */}
            {loading && (
              <GlassCard>
                <LoadingState phase={loadingPhase} />
              </GlassCard>
            )}

            {/* ─── Script Output ──────────────────────────────────── */}
            {!loading && displayData && (
              <div className="space-y-4">
                {/* Action Bar */}
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleSave}
                    className="border-primary/30 text-foreground hover:bg-primary/10 hover:border-primary/50 text-xs"
                  >
                    {saveStatus === 'Saved!' ? <FiCheck className="w-3 h-3 mr-1.5" /> : <FiSave className="w-3 h-3 mr-1.5" />}
                    {saveStatus ?? 'Save Script'}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCopy}
                    className="border-primary/30 text-foreground hover:bg-primary/10 hover:border-primary/50 text-xs"
                  >
                    {copyStatus === 'Copied!' ? <FiCheck className="w-3 h-3 mr-1.5" /> : <FiCopy className="w-3 h-3 mr-1.5" />}
                    {copyStatus ?? 'Copy to Clipboard'}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleRegenerate}
                    disabled={loading}
                    className="border-secondary/30 text-foreground hover:bg-secondary/10 hover:border-secondary/50 text-xs"
                  >
                    <FiRefreshCw className="w-3 h-3 mr-1.5" />
                    Regenerate
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleNewShort}
                    className="border-accent/30 text-foreground hover:bg-accent/10 hover:border-accent/50 text-xs ml-auto"
                  >
                    <FiPlus className="w-3 h-3 mr-1.5" />
                    New Short
                  </Button>
                </div>

                {/* Tabbed Output */}
                <Tabs defaultValue="overview" className="w-full">
                  <TabsList className="bg-muted/30 border border-white/5 w-full justify-start flex-wrap h-auto gap-0.5 p-1">
                    <TabsTrigger value="overview" className="text-xs data-[state=active]:bg-primary/20 data-[state=active]:text-primary">Overview</TabsTrigger>
                    <TabsTrigger value="narration" className="text-xs data-[state=active]:bg-primary/20 data-[state=active]:text-primary">Narration</TabsTrigger>
                    <TabsTrigger value="overlays" className="text-xs data-[state=active]:bg-primary/20 data-[state=active]:text-primary">Overlays</TabsTrigger>
                    <TabsTrigger value="production" className="text-xs data-[state=active]:bg-primary/20 data-[state=active]:text-primary">Production</TabsTrigger>
                  </TabsList>

                  <TabsContent value="overview" className="space-y-4 mt-4">
                    <SourcePostSection data={displayData} />
                    <HookCtaSection data={displayData} />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <GlassCard className="p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <FiClock className="w-4 h-4 text-primary" />
                          <span className="text-xs font-semibold text-foreground tracking-wide">Duration</span>
                        </div>
                        <p className="text-2xl font-bold text-primary" style={{ textShadow: '0 0 12px rgba(0,255,255,0.4)' }}>
                          {displayData?.total_duration ?? 'N/A'}
                        </p>
                      </GlassCard>
                      <GlassCard className="p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <FiTrendingUp className="w-4 h-4 text-accent" />
                          <span className="text-xs font-semibold text-foreground tracking-wide">Viral Score</span>
                        </div>
                        <p className="text-lg font-bold text-accent" style={{ textShadow: '0 0 12px rgba(255,255,0,0.3)' }}>
                          {displayData?.viral_score ?? 'N/A'}
                        </p>
                      </GlassCard>
                    </div>
                  </TabsContent>

                  <TabsContent value="narration" className="space-y-4 mt-4">
                    <NarrationSection
                      data={displayData}
                      isEditing={isEditingNarration}
                      editedNarration={editedNarration}
                      onEditToggle={() => setIsEditingNarration(!isEditingNarration)}
                      onNarrationChange={setEditedNarration}
                    />
                  </TabsContent>

                  <TabsContent value="overlays" className="space-y-4 mt-4">
                    <TextOverlaysSection data={displayData} />
                  </TabsContent>

                  <TabsContent value="production" className="space-y-4 mt-4">
                    <BackgroundFootageSection data={displayData} />
                    <MusicSection data={displayData} />
                    <ProductionNotesSection data={displayData} />
                  </TabsContent>
                </Tabs>
              </div>
            )}

            {/* ─── Empty State ─────────────────────────────────────── */}
            {!loading && !displayData && !error && (
              <GlassCard className="p-8">
                <div className="text-center space-y-4">
                  <div className="w-16 h-16 rounded-sm bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto shadow-[0_0_20px_rgba(0,255,255,0.15)]">
                    <FiPlay className="w-8 h-8 text-primary/60" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground tracking-wide" style={{ textShadow: '0 0 8px rgba(0,255,255,0.3)' }}>
                      Ready to Create Your Short
                    </h3>
                    <p className="text-xs text-muted-foreground mt-1 max-w-md mx-auto leading-relaxed">
                      Enter a subreddit or topic above, choose your visual style and tone, then hit Generate to create a production-ready YouTube Shorts script from viral Reddit content.
                    </p>
                  </div>
                  <div className="flex justify-center gap-4 pt-2">
                    <div className="text-center">
                      <FiSearch className="w-5 h-5 text-primary/50 mx-auto mb-1" />
                      <p className="text-[10px] text-muted-foreground">Scout Reddit</p>
                    </div>
                    <FiChevronRight className="w-4 h-4 text-muted-foreground/30 self-center" />
                    <div className="text-center">
                      <FiEdit3 className="w-5 h-5 text-secondary/50 mx-auto mb-1" />
                      <p className="text-[10px] text-muted-foreground">Write Script</p>
                    </div>
                    <FiChevronRight className="w-4 h-4 text-muted-foreground/30 self-center" />
                    <div className="text-center">
                      <FiFilm className="w-5 h-5 text-accent/50 mx-auto mb-1" />
                      <p className="text-[10px] text-muted-foreground">Production Ready</p>
                    </div>
                  </div>
                </div>
              </GlassCard>
            )}
          </div>
        </ScrollArea>
      </main>
    </div>
  )
}
