import { buildLlms } from '../utils/llms'

// What Perlink is, for AI assistants (llmstxt.org); built from the site's data
export default defineEventHandler((event) => {
  setHeader(event, 'Content-Type', 'text/plain; charset=utf-8')
  setHeader(event, 'Cache-Control', 'public, max-age=3600')
  return buildLlms(false)
})
