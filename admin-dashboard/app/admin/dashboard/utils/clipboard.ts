/** Copies text, falling back to a hidden textarea when the async Clipboard API is unavailable (HTTP / old browsers). */
export async function copyTextToClipboard(text: string): Promise<void> {
  if (navigator?.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.left = '-999999px';
  ta.style.top = '-999999px';
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  document.execCommand('copy');
  ta.remove();
}
