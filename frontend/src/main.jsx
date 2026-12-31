// Mounts the React application with the BuildIQ Auth Provider.
import React from 'react'
import { createRoot } from 'react-dom/client'
import { AuthProvider } from './auth/AuthProvider'
import { App } from './App'
import './styles.css'

createRoot(document.getElementById('root')).render(
  React.createElement(
    React.StrictMode,
    null,
    React.createElement(
      AuthProvider,
      null,
      React.createElement(App),
    ),
  ),
)
