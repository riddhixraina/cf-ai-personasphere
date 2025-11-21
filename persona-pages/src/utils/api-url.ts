// Get the API URL - use production Worker URL if deployed, otherwise localhost for dev
export function getApiUrl(): string {
  // If VITE_API_URL is explicitly set, use it
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  
  // In production build, use the deployed Worker URL
  if (import.meta.env.PROD) {
    return 'https://persona-workers.rrp4822.workers.dev';
  }
  
  // In development, use localhost
  return 'http://localhost:8787';
}


