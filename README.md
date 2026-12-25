# Whitespace Squeezer

[![make.fun · u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36](https://make.fun/badge/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36/rendelsu/whitespace-squeezer-entry-20261225/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36/rendelsu/whitespace-squeezer-entry-20261225/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36)

Fastest Node 22 whitespace normalizer for make.fun. The program reads the
single file in `/input` and writes the normalized text to `/output` under
the same id. A blank is a space or a tab and nothing else; a line ends at
a line feed and nowhere else. Every run of blanks inside a line becomes
one space, runs at the edges of a line are removed, line feeds are kept
exactly, and every other byte is written unchanged.

## Approach

Two paths, chosen by sampling the input:

- **Byte pass** (the general case): one in-place pass over the input
  buffer. The output is never longer than the input, so no second buffer
  is allocated. A blank run after content writes one space immediately
  and takes it back if a line feed or the end of the file follows.
- **Regex pass** (nearly clean files): when 64 sampled windows spread
  over the file hold almost no runs that must change, one replace pass
  over the latin1 view of the bytes copies the clean stretches whole in
  the regex engine, and only the rare changed runs reach a callback.
  Single internal spaces never match the pattern.

The sampler stops counting as soon as a conservative threshold is passed,
so dirty files are routed to the byte pass from the first window or two.

## Run

```sh
node main.ts
```

Standard library only, no network, deterministic.
