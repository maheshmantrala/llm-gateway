import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import BackspaceOutlinedIcon from '@mui/icons-material/BackspaceOutlined';
import { Button, CircularProgress, TextField } from '@mui/material';
import type { FormEvent, KeyboardEvent } from 'react';

type PromptEditorProps = {
  prompt: string;
  maxTokensError?: string;
  promptError?: string;
  isGenerating: boolean;
  canGenerate: boolean;
  onPromptChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClear: () => void;
};

export function PromptEditor({ prompt, maxTokensError, promptError, isGenerating, canGenerate, onPromptChange, onSubmit, onClear }: PromptEditorProps) {
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      event.currentTarget.closest('form')?.requestSubmit();
    }
  }

  return (
    <form className="rounded-2xl border border-stroke bg-surface p-4 shadow-xl shadow-black/10 sm:p-5" onSubmit={onSubmit}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <label className="text-sm font-bold text-slate-100" htmlFor="playground-prompt">Prompt</label>
          <p className="mt-0.5 text-xs text-slate-500">Send a prompt through your managed gateway.</p>
        </div>
        <Button
          disabled={prompt.length === 0}
          onClick={onClear}
          size="small"
          startIcon={<BackspaceOutlinedIcon fontSize="small" />}
          sx={{
            border: '1px solid rgba(129, 140, 248, 0.28)',
            borderRadius: '9px',
            backgroundColor: 'rgba(129, 140, 248, 0.1)',
            color: '#c7d2fe',
            cursor: 'pointer',
            fontWeight: 600,
            px: 1.25,
            textTransform: 'none',
            transition: 'background-color 140ms ease, border-color 140ms ease, color 140ms ease',
            '&:hover': { borderColor: 'rgba(165, 180, 252, 0.55)', color: '#eef2ff', backgroundColor: 'rgba(129, 140, 248, 0.2)' },
            '&:focus-visible': { outline: '2px solid #a5b4fc', outlineOffset: 2 },
            '&:active': { backgroundColor: 'rgba(129, 140, 248, 0.28)' },
            '&.Mui-disabled': { borderColor: '#334155', backgroundColor: 'transparent', color: '#64748b', cursor: 'not-allowed' },
          }}
          type="button"
        >
          Clear
        </Button>
      </div>
      <TextField
        disabled={isGenerating}
        error={Boolean(promptError)}
        fullWidth
        helperText={promptError}
        id="playground-prompt"
        multiline
        onChange={(event) => onPromptChange(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Ask a question, test an instruction, or explore an idea…"
        slotProps={{ htmlInput: { 'aria-describedby': promptError ? 'playground-prompt-helper-text' : undefined } }}
        sx={{
          '& .MuiInputBase-root': { alignItems: 'flex-start', color: '#e2e8f0', backgroundColor: 'var(--color-field)', borderRadius: '12px', fontSize: 14, lineHeight: 1.7 },
          '& .MuiInputBase-input': { minHeight: '220px !important', padding: '16px', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' },
          '& .MuiInputBase-input::placeholder': { color: '#64748b', opacity: 1 },
          '& .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--color-stroke)' },
          '& .MuiOutlinedInput-root:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#475569' },
          '& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#818cf8' },
          '& .MuiFormHelperText-root': { color: '#fda4af' },
        }}
        value={prompt}
      />
      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11px] text-slate-500">{Array.from(prompt).length.toLocaleString()} characters <span className="mx-1.5 text-slate-700">·</span> Ctrl/⌘ + Enter to generate</p>
        {maxTokensError && <p className="text-xs font-medium text-rose-300" role="alert">{maxTokensError}</p>}
        <Button
          disabled={!canGenerate || isGenerating}
          endIcon={isGenerating ? undefined : <AutoAwesomeRoundedIcon fontSize="small" />}
          size="large"
          startIcon={isGenerating ? <CircularProgress color="inherit" size={16} /> : undefined}
          sx={{ alignSelf: 'flex-start', borderRadius: '10px', background: 'linear-gradient(110deg, #6366f1, #8b5cf6)', color: 'white', fontWeight: 700, minWidth: 136, textTransform: 'none', '&:hover': { background: 'linear-gradient(110deg, #4f46e5, #7c3aed)' }, '&.Mui-disabled': { background: '#273449', color: '#64748b' } }}
          type="submit"
          variant="contained"
        >
          {isGenerating ? 'Generating…' : 'Generate'}
        </Button>
      </div>
    </form>
  );
}
