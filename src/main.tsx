
import { createRoot } from "react-dom/client";
import App from "./app/App.tsx";
import "./styles/index.css";

// Suppress Grammarly extension console errors
// These errors are from the browser extension and don't affect the application
if (typeof window !== 'undefined') {
  const originalError = console.error;
  console.error = (...args: any[]) => {
    // Filter out Grammarly extension errors
    const errorMessage = args[0]?.toString() || '';
    if (
      errorMessage.includes('Grammarly') ||
      errorMessage.includes('grm ERROR') ||
      errorMessage.includes('iterable') ||
      args.some((arg: any) => 
        typeof arg === 'string' && (
          arg.includes('Grammarly') ||
          arg.includes('grm ERROR') ||
          arg.includes('[iterable]')
        )
      )
    ) {
      // Silently ignore Grammarly errors
      return;
    }
    // Call original console.error for all other errors
    originalError.apply(console, args);
  };

  // Also filter console.warn for Grammarly warnings
  const originalWarn = console.warn;
  console.warn = (...args: any[]) => {
    const warnMessage = args[0]?.toString() || '';
    if (
      warnMessage.includes('Grammarly') ||
      warnMessage.includes('grm') ||
      args.some((arg: any) => 
        typeof arg === 'string' && (
          arg.includes('Grammarly') ||
          arg.includes('grm')
        )
      )
    ) {
      return;
    }
    originalWarn.apply(console, args);
  };
}

createRoot(document.getElementById("root")!).render(<App />);
  