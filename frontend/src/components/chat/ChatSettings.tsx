import { useId } from 'react'
import type { ChatPreferences } from '../../types/auth'
import { MODEL_LABELS, MODEL_OPTIONS } from '../../lib/models'
import { Badge } from '../ui/Badge'
import { Disclosure } from '../ui/Disclosure'
import { Switch } from '../ui/Switch'
import { TextField } from '../ui/TextField'
import { GlobeIcon, ShieldAlertIcon, SparklesIcon } from '../ui/icons'

interface ChatSettingsProps {
  settings: ChatPreferences
  onChange: (patch: Partial<ChatPreferences>) => void
}

export function ChatSettings({ settings, onChange }: ChatSettingsProps) {
  const selectId = useId()
  const urlId = useId()

  return (
    <div className="rounded-xl border border-line bg-panel/80 px-3 py-2">
      <Disclosure
        summary={
          <span className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
            <SparklesIcon className="size-3.5 text-stone-500" />
            <span className="text-xs font-medium text-ink">Answer settings</span>
            <Badge tone="outline">{MODEL_LABELS[settings.model]}</Badge>
            {settings.webSearch ? (
              <Badge tone="accent" icon={<GlobeIcon className="size-3" />}>
                Web fallback
              </Badge>
            ) : null}
            {settings.evaluation ? (
              <Badge tone="neutral" icon={<ShieldAlertIcon className="size-3" />}>
                Evaluation
              </Badge>
            ) : null}
          </span>
        }
        contentClassName="space-y-4 border-t border-line pt-3"
      >
        <div className="space-y-1.5">
          <label htmlFor={selectId} className="block text-xs font-medium text-ink">
            Model
          </label>
          <select
            id={selectId}
            value={settings.model}
            onChange={(event) => onChange({ model: event.target.value as ChatPreferences['model'] })}
            className="h-9 w-full rounded-lg border border-line bg-panel px-2.5 text-xs text-ink shadow-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
          >
            {MODEL_OPTIONS.map((model) => (
              <option key={model} value={model}>
                {MODEL_LABELS[model]}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-medium text-ink">Web search fallback</p>
              <p className="mt-0.5 text-[11px] leading-5 text-muted">
                Reach the web through an MCP server when your library is not enough.
              </p>
            </div>
            <Switch
              checked={settings.webSearch}
              onChange={(checked) => onChange({ webSearch: checked })}
              label="Web search fallback"
            />
          </div>

          {settings.webSearch ? (
            <TextField
              id={urlId}
              label="MCP server URL"
              type="url"
              inputMode="url"
              placeholder="https://your-mcp-server.com/mcp/"
              hint="The Query Processor only calls this when retrieval confidence is low."
              value={settings.mcpServerUrl}
              onChange={(event) => onChange({ mcpServerUrl: event.target.value })}
              className="h-9 text-xs"
            />
          ) : null}

          <div className="flex items-start justify-between gap-4 border-t border-line/70 pt-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-ink">Answer evaluation</p>
              <p className="mt-0.5 text-[11px] leading-5 text-muted">
                Ask the backend to score relevancy, faithfulness, and context precision.
              </p>
            </div>
            <Switch
              checked={settings.evaluation}
              onChange={(checked) => onChange({ evaluation: checked })}
              label="Answer evaluation"
            />
          </div>
        </div>
      </Disclosure>
    </div>
  )
}
