// Repository shown by the GitHub star link. Override with VITE_GITHUB_REPO=owner/name.
export const GITHUB_REPO = import.meta.env.VITE_GITHUB_REPO || 'tahzeer/inkpath'
export const GITHUB_REPO_URL = 'https://github.com/' + GITHUB_REPO
export const GITHUB_REPO_API = 'https://api.github.com/repos/' + GITHUB_REPO
