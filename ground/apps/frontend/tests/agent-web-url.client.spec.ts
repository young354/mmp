import { afterEach, expect, it, vi } from 'vitest';
import { agentWebUrl, trustedAgentReturn } from '../src/utils/agent';

afterEach(() => vi.unstubAllEnvs());

it('opens the local expert runtime through the same-origin gateway so embedded trial messages are admitted', () => {
  expect(agentWebUrl).toBe(new URL('/agent/', window.location.origin).href);
});

it('returns local runtime logins to port 3080 instead of falling back to the gateway', () => {
  expect(trustedAgentReturn('http://127.0.0.1:3080/')).toBe('http://127.0.0.1:3080/');
});

it('does not admit arbitrary ports, remote hosts or URL credentials', () => {
  for (const url of ['http://127.0.0.1:3081/', 'http://example.com:3080/', 'http://user@127.0.0.1:3080/', 'https://127.0.0.1:3080/']) {
    expect(trustedAgentReturn(url)).toBeNull();
  }
});

it('does not allow the local runtime exception in production', () => {
  vi.stubEnv('DEV', false);
  expect(trustedAgentReturn('http://127.0.0.1:3080/')).toBeNull();
});

it('continues to accept the configured gateway runtime', () => {
  expect(trustedAgentReturn(agentWebUrl)).toBe(agentWebUrl);
});
