import type { ToolSummary } from '../types';

/**
 * Derive honest "Before you start" prerequisites strictly from curated tool metadata.
 * Never invents hardware benchmarks, quotas, or account tiers.
 */
export function getPrerequisites(tool: ToolSummary): string[] {
  const items: string[] = [];

  if (tool.runs_locally) {
    items.push(
      'Local computer setup required — install or run it on your own machine with enough RAM/disk for your task.',
    );
  } else {
    items.push('A modern web browser and internet connection to access the official site.');
  }

  if (tool.requires_signup) {
    items.push('A free account/sign-in is required on the official platform before using core features.');
  } else {
    items.push('Can be explored without mandatory signup (optional accounts may unlock saved history).');
  }

  if (tool.has_free_tier) {
    items.push(
      tool.pricing_model === 'Free & Open Source'
        ? 'Open-source tool — review license and local hardware requirements before use.'
        : 'Confirm current free-tier usage limits on the official website before starting a large task.',
    );
  }

  return items;
}

/**
 * Build concise practical tips & limitations strictly from curated fields.
 */
export function getTipsAndLimitations(tool: ToolSummary): string[] {
  const tips: string[] = [];
  if (tool.free_tier_note) {
    tips.push(tool.free_tier_note);
  }
  if (tool.verification_note) {
    tips.push(tool.verification_note);
  }
  if (tool.runs_locally) {
    tips.push('Speed and output quality depend on your local hardware (CPU, RAM, or GPU).');
  }
  return tips;
}

/**
 * Format a safe external hostname label for display alongside official links.
 */
export function getOfficialHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'official site';
  }
}

/**
 * Copy text to clipboard with a textarea fallback for restricted local browser contexts.
 */
export async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to execCommand below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
