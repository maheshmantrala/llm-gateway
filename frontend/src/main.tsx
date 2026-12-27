import { CssBaseline, ThemeProvider, createTheme } from '@mui/material';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './contexts/AuthContext';
import './index.css';

const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: '#818cf8', light: '#a5b4fc', dark: '#6366f1', contrastText: '#090e1a' },
    secondary: { main: '#a78bfa', light: '#c4b5fd', dark: '#8b5cf6' },
    background: { default: 'var(--color-canvas)', paper: 'var(--color-surface)' },
    text: { primary: '#e2e8f0', secondary: '#94a3b8' },
    // MUI color utilities parse this value; keep it concrete and in sync with --color-stroke.
    divider: '#263449',
    success: { main: '#34d399' },
    warning: { main: '#fbbf24' },
    error: { main: '#fb7185' },
  },
  typography: {
    fontFamily: "'DM Sans', ui-sans-serif, system-ui, sans-serif",
  },
  shape: { borderRadius: 12 },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { backgroundColor: 'var(--color-canvas)', color: '#e2e8f0' },
        '#root': { minHeight: '100vh', backgroundColor: 'var(--color-canvas)' },
      },
    },
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none', backgroundColor: 'var(--color-surface)' } } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: { backgroundColor: 'var(--color-field)' },
        notchedOutline: { borderColor: 'var(--color-stroke)' },
      },
    },
    MuiTableCell: { styleOverrides: { root: { borderColor: 'var(--color-stroke)' } } },
    MuiDialog: { styleOverrides: { paper: { backgroundImage: 'none', backgroundColor: 'var(--color-surface)' } } },
    MuiTooltip: { styleOverrides: { tooltip: { backgroundColor: '#1e293b', color: '#e2e8f0' } } },
  },
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  </React.StrictMode>,
);
