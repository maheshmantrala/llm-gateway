import AddRoundedIcon from '@mui/icons-material/AddRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import TerminalRoundedIcon from '@mui/icons-material/TerminalRounded';
import { Button, CircularProgress, Tooltip } from '@mui/material';
import axios from 'axios';
import type { FormEvent } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getAuthErrorMessage } from '../../services/auth';
import { checkBackendHealth, generateResponse, supportedModels } from '../../services/playground';
import type { GenerateResponse } from '../../types/playground';
import { PlaygroundConfigPanel } from './components/PlaygroundConfigPanel';
import { PromptEditor } from './components/PromptEditor';
import { RequestInsights } from './components/RequestInsights';
import { ResponseWorkspace } from './components/ResponseWorkspace';

type ConnectionStatus = 'checking' | 'online' | 'offline';

function generationErrorMessage(error: unknown): string {
  if (!axios.isAxiosError(error)) return 'The request could not be completed. Please try again.';
  const backendMessage = getAuthErrorMessage(error, '');
  switch (error.response?.status) {
    case 400:
      return backendMessage || 'The gateway rejected this request. Check your prompt and maximum token value.';
    case 401:
      return 'Your session is no longer valid. Sign in again to continue.';
    case 429:
      return backendMessage || 'The provider rate limit or quota was exceeded. Try again later.';
    case 502:
      return backendMessage || 'The LLM provider returned an error. The request outcome may be uncertain.';
    case 503:
      return backendMessage || 'The gateway or provider is temporarily unavailable. Try again later.';
    case 504:
      return backendMessage || 'The provider response timed out. The request outcome may be uncertain.';
    default:
      if (!error.response) return 'Could not reach the LLM Gateway backend. Check your connection and try again.';
      return backendMessage || `The request failed with HTTP ${error.response.status}. Please try again.`;
  }
}

function tokenValidationMessage(value: string): string {
  if (!value.trim()) return 'Maximum tokens is required.';
  const number = Number(value);
  if (!Number.isInteger(number)) return 'Maximum tokens must be a whole number.';
  if (number < 1 || number > 1000) return 'Maximum tokens must be between 1 and 1000.';
  return '';
}

export function Playground() {
  const [prompt, setPrompt] = useState('');
  const [model, setModel] = useState<string>(supportedModels[0].id);
  const [maxTokens, setMaxTokens] = useState('500');
  const [promptError, setPromptError] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [response, setResponse] = useState<GenerateResponse | null>(null);
  const [generationError, setGenerationError] = useState('');
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('checking');
  const requestIdRef = useRef(0);
  const activeRequestRef = useRef<AbortController | null>(null);

  const checkConnection = useCallback(async () => {
    setConnectionStatus('checking');
    try {
      const available = await checkBackendHealth();
      setConnectionStatus(available ? 'online' : 'offline');
    } catch {
      setConnectionStatus('offline');
    }
  }, []);

  useEffect(() => {
    void checkConnection();
  }, [checkConnection]);

  useEffect(() => () => {
    requestIdRef.current += 1;
    activeRequestRef.current?.abort();
    activeRequestRef.current = null;
  }, []);

  const maxTokensError = tokenValidationMessage(maxTokens);
  const canGenerate = prompt.trim().length > 0 && !maxTokensError;

  async function handleGenerate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isGenerating) return;
    if (!prompt.trim()) {
      setPromptError('Enter a prompt before generating.');
      return;
    }
    setPromptError('');
    if (maxTokensError) return;

    setResponse(null);
    setGenerationError('');
    setLatencyMs(null);
    setIsGenerating(true);
    const requestId = ++requestIdRef.current;
    const controller = new AbortController();
    activeRequestRef.current = controller;
    const startedAt = performance.now();
    try {
      const result = await generateResponse({ prompt: prompt.trim(), model, maxTokens: Number(maxTokens) }, controller.signal);
      if (requestId !== requestIdRef.current) return;
      setResponse(result);
      setLatencyMs(performance.now() - startedAt);
    } catch (error: unknown) {
      if (requestId !== requestIdRef.current || axios.isCancel(error)) return;
      setGenerationError(generationErrorMessage(error));
    } finally {
      if (requestId === requestIdRef.current) {
        activeRequestRef.current = null;
        setIsGenerating(false);
      }
    }
  }

  function clearSession() {
    requestIdRef.current += 1;
    activeRequestRef.current?.abort();
    activeRequestRef.current = null;
    setPrompt('');
    setPromptError('');
    setModel(supportedModels[0].id);
    setMaxTokens('500');
    setResponse(null);
    setGenerationError('');
    setLatencyMs(null);
    setIsGenerating(false);
  }

  const connectionLabel = connectionStatus === 'checking'
    ? 'Checking backend'
    : connectionStatus === 'online'
      ? 'Backend reachable'
      : 'Backend unavailable';

  return (
    <div className="-mx-5 min-h-[calc(100vh-76px)] bg-canvas px-5 py-6 text-slate-100 sm:-mx-8 sm:px-8 sm:py-8 lg:-mx-10 lg:px-10">
      <div className="mx-auto max-w-[1600px]">
        <header className="mb-6 flex flex-col gap-4 border-b border-slate-800 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl border border-indigo-400/20 bg-indigo-400/10 text-indigo-300">
              <TerminalRoundedIcon aria-hidden="true" />
            </div>
            <div>
              <p className="text-[10px] font-bold tracking-[0.18em] text-indigo-300 uppercase">LLM Gateway · Studio</p>
              <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">AI Playground</h1>
              <p className="mt-1 text-sm text-slate-400">Experiment with models and monitor every request.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            <div className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-semibold ${connectionStatus === 'online' ? 'border-emerald-900 bg-emerald-950/50 text-emerald-300' : connectionStatus === 'offline' ? 'border-rose-900 bg-rose-950/50 text-rose-300' : 'border-slate-700 bg-slate-900 text-slate-400'}`} role="status" aria-live="polite">
              {connectionStatus === 'checking' ? <CircularProgress size={12} color="inherit" /> : connectionStatus === 'online' ? <CheckCircleRoundedIcon sx={{ fontSize: 15 }} /> : <ErrorOutlineRoundedIcon sx={{ fontSize: 15 }} />}
              {connectionLabel}
            </div>
            <Tooltip title="Checks the backend health endpoint. It does not check provider availability.">
              <Button aria-label="Check backend connection" disabled={connectionStatus === 'checking'} onClick={() => void checkConnection()} sx={{ color: '#94a3b8', minWidth: 36, '&:hover': { color: '#e2e8f0', backgroundColor: '#1e293b' } }}>
                <RefreshRoundedIcon fontSize="small" />
              </Button>
            </Tooltip>
            <Button onClick={clearSession} startIcon={<AddRoundedIcon />} sx={{ borderColor: '#334155', color: '#e2e8f0', fontWeight: 700, textTransform: 'none', '&:hover': { borderColor: '#6366f1', backgroundColor: '#111827' } }} variant="outlined">
              New session
            </Button>
          </div>
        </header>

        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[270px_minmax(0,1fr)] xl:gap-5">
          <PlaygroundConfigPanel
            disabled={isGenerating}
            maxTokens={maxTokens}
            model={model}
            onMaxTokensChange={setMaxTokens}
            onModelChange={setModel}
          />
          <div className="min-w-0 space-y-4">
            <PromptEditor
              canGenerate={canGenerate}
              isGenerating={isGenerating}
              maxTokensError={maxTokensError}
              onClear={() => { setPrompt(''); setPromptError(''); }}
              onPromptChange={(value) => { setPrompt(value); setPromptError(''); }}
              onSubmit={handleGenerate}
              prompt={prompt}
              promptError={promptError}
            />
            <ResponseWorkspace error={generationError} isGenerating={isGenerating} response={response} />
            {response && latencyMs !== null && <RequestInsights latencyMs={latencyMs} response={response} />}
          </div>
        </div>
        <footer className="mt-5 text-center text-[10px] text-slate-600">Requests are sent to the LLM Gateway backend. The frontend never contacts the provider directly.</footer>
      </div>
    </div>
  );
}
