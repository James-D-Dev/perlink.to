import { buildLlms } from '../utils/llms'

// /llms.txt with each page's questions and answers
export default defineEventHandler((event) => {
  setHeader(event, 'Content-Type', 'text/plain; charset=utf-8')
  setHeader(event, 'Cache-Control', 'public, max-age=3600')
  return buildLlms(true)
})
