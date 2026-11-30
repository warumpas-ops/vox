declare module 'yt-search' {
  export interface VideoSearchResult {
    videoId: string
    title: string
    seconds: number
    author?: {
      name: string
    }
  }
  export interface SearchResult {
    videos: VideoSearchResult[]
  }
  export default function yts(query: string): Promise<SearchResult>
}
