import copy from 'copy-to-clipboard'

export function copyText(text: string): boolean {
	void copy(text).catch(() => {})
	return true
}

export function extractPastedImageFile(event: ClipboardEvent): File | null {
	const item = Array.from(event.clipboardData?.items ?? []).find(
		(candidate) => candidate.kind === 'file' && candidate.type.startsWith('image/'),
	)
	return item?.getAsFile() ?? null
}
