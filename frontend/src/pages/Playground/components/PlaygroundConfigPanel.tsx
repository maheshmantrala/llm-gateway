import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { FormControl, InputLabel, MenuItem, Select, TextField, Tooltip } from '@mui/material';
import { supportedModels } from '../../../services/playground';

type PlaygroundConfigPanelProps = {
  model: string;
  maxTokens: string;
  disabled: boolean;
  onModelChange: (model: string) => void;
  onMaxTokensChange: (value: string) => void;
};

const fieldSx = {
  '& .MuiInputLabel-root': { color: '#94a3b8' },
  '& .MuiInputLabel-root.Mui-focused': { color: '#a5b4fc' },
  '& .MuiOutlinedInput-root': {
    color: '#e2e8f0',
    backgroundColor: 'var(--color-field)',
    '& fieldset': { borderColor: 'var(--color-stroke)' },
    '&:hover fieldset': { borderColor: '#475569' },
    '&.Mui-focused fieldset': { borderColor: '#818cf8' },
  },
  '& .MuiFormHelperText-root': { color: '#64748b' },
};

export function PlaygroundConfigPanel({ model, maxTokens, disabled, onModelChange, onMaxTokensChange }: PlaygroundConfigPanelProps) {
  return (
    <aside className="h-fit rounded-2xl border border-stroke bg-surface p-5 shadow-xl shadow-black/10" aria-label="Generation configuration">
      <div className="mb-5">
        <p className="text-[11px] font-bold tracking-[0.16em] text-indigo-300 uppercase">Configuration</p>
        <h2 className="mt-1 font-display text-lg font-bold text-white">Request settings</h2>
      </div>
      <div className="space-y-5">
        <div>
          <div className="mb-2 flex items-center gap-1.5">
            <label className="text-xs font-semibold text-slate-300" htmlFor="playground-model">Model</label>
            <Tooltip title="Only models configured with backend pricing are offered here. The backend remains authoritative.">
              <InfoOutlinedIcon aria-label="Model selection information" className="text-slate-500" sx={{ fontSize: 14 }} />
            </Tooltip>
          </div>
          <FormControl fullWidth size="small" sx={fieldSx}>
            <InputLabel id="playground-model-label">Model</InputLabel>
            <Select
              disabled={disabled}
              id="playground-model"
              label="Model"
              labelId="playground-model-label"
              onChange={(event) => onModelChange(event.target.value)}
              value={model}
            >
              {supportedModels.map((option) => (
                <MenuItem key={option.id} value={option.id}>{option.label}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] leading-5 text-slate-500">
            {supportedModels.find((option) => option.id === model)?.isConfiguredDefault && (
              <span className="font-semibold text-indigo-300">Configured default</span>
            )}
            <span>Only backend-configured models are offered.</span>
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center gap-1.5">
            <label className="text-xs font-semibold text-slate-300" htmlFor="playground-max-tokens">Maximum tokens</label>
            <Tooltip title="The backend accepts integer values from 1 to 1000. Its configured default is 500.">
              <InfoOutlinedIcon aria-label="Maximum tokens information" className="text-slate-500" sx={{ fontSize: 14 }} />
            </Tooltip>
          </div>
          <TextField
            disabled={disabled}
            fullWidth
            helperText="Backend default: 500 · allowed range: 1–1000"
            id="playground-max-tokens"
            onChange={(event) => onMaxTokensChange(event.target.value)}
            size="small"
            slotProps={{ htmlInput: { min: 1, max: 1000, step: 1 } }}
            sx={fieldSx}
            type="number"
            value={maxTokens}
          />
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-stroke bg-field p-3.5">
        <p className="text-[11px] font-semibold text-slate-300">Gateway controlled</p>
        <p className="mt-1 text-[11px] leading-5 text-slate-500">Provider credentials, pricing and request handling stay on the Spring Boot backend.</p>
      </div>
    </aside>
  );
}
