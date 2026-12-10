// Which model addresses a room loads (./customModels does the loading, and is
// only fetched by rooms that have a model). Only the site's own uploads: an
// address elsewhere would let a room make every visitor's browser fetch it.
export const isRoomModelUrl = (url: string | undefined): url is string => !!url && /^\/media\/rooms\/[\w-]+\/[\w-]+\.glb$/.test(url)
export const isRoomModelThumb = (url: string | undefined): url is string => !!url && /^\/media\/rooms\/[\w-]+\/[\w-]+\.(webp|png)$/.test(url)
