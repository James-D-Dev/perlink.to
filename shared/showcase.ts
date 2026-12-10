/** A site on perlink.to/showcase (server/api/showcase.get.ts) */
export interface ShowcaseSite {
  username: string
  title: string
  bio: string
  avatarUrl: string | null
  /** The page's main colour and background, for the card */
  color: string | null
  background: string | null
  /** The 3D room's picture, when the site opens in 3D and has no unpublished edits */
  roomPosterUrl: string | null
}
