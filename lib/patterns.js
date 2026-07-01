// lib/patterns.js
// Regex patterns for common secret/credential formats.
// Each entry: { name, regex, severity }
// Severity: "high" = near-certain secret, "medium" = likely, "low" = worth a look

module.exports = [
  { name: 'AWS Access Key ID', regex: /\b(AKIA|ASIA)[0-9A-Z]{16}\b/g, severity: 'high' },
  { name: 'AWS Secret Access Key', regex: /aws(.{0,20})?['"][0-9a-zA-Z\/+]{40}['"]/gi, severity: 'high' },
  { name: 'GitHub Token', regex: /\bgh[pousr]_[0-9A-Za-z]{36,255}\b/g, severity: 'high' },
  { name: 'GitLab Token', regex: /\bglpat-[0-9A-Za-z\-_]{20,}\b/g, severity: 'high' },
  { name: 'Slack Token', regex: /\bxox[baprs]-[0-9A-Za-z-]{10,}\b/g, severity: 'high' },
  { name: 'Slack Webhook', regex: /https:\/\/hooks\.slack\.com\/services\/[A-Za-z0-9+/]{6,}\/[A-Za-z0-9+/]{6,}\/[A-Za-z0-9+/]{6,}/g, severity: 'high' },
  { name: 'Stripe Live Key', regex: /\bsk_live_[0-9A-Za-z]{20,}\b/g, severity: 'high' },
  { name: 'Stripe Restricted Key', regex: /\brk_live_[0-9A-Za-z]{20,}\b/g, severity: 'high' },
  { name: 'OpenAI API Key', regex: /\bsk-[A-Za-z0-9]{20,}\b/g, severity: 'high' },
  { name: 'Anthropic API Key', regex: /\bsk-ant-[A-Za-z0-9\-_]{20,}\b/g, severity: 'high' },
  { name: 'Google API Key', regex: /\bAIza[0-9A-Za-z\-_]{35}\b/g, severity: 'high' },
  { name: 'Google OAuth Client Secret', regex: /\bGOCSPX-[0-9A-Za-z\-_]{28}\b/g, severity: 'high' },
  { name: 'Firebase Cloud Messaging Key', regex: /\bAAAA[A-Za-z0-9_-]{7}:[A-Za-z0-9_-]{140}\b/g, severity: 'high' },
  { name: 'Twilio API Key', regex: /\bSK[0-9a-fA-F]{32}\b/g, severity: 'high' },
  { name: 'SendGrid API Key', regex: /\bSG\.[0-9A-Za-z\-_]{22}\.[0-9A-Za-z\-_]{43}\b/g, severity: 'high' },
  { name: 'Mailgun API Key', regex: /\bkey-[0-9a-zA-Z]{32}\b/g, severity: 'medium' },
  { name: 'Private Key Block', regex: /-----BEGIN (RSA|EC|DSA|OPENSSH|PGP)? ?PRIVATE KEY-----/g, severity: 'high' },
  { name: 'JWT', regex: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g, severity: 'medium' },
  { name: 'Generic API Key Assignment', regex: /(api[_-]?key|apikey|secret[_-]?key|access[_-]?token|auth[_-]?token)\s*[:=]\s*['"][0-9a-zA-Z\-_]{16,}['"]/gi, severity: 'medium' },
  { name: 'Generic Password Assignment', regex: /(password|passwd|pwd)\s*[:=]\s*['"][^'"\s]{6,}['"]/gi, severity: 'low' },
  { name: 'Database Connection String', regex: /(mongodb|postgres|postgresql|mysql|redis):\/\/[^:\s]+:[^@\s]+@[^\s'"]+/gi, severity: 'high' },
];
