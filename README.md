# phone-normalizer-20261222

[![make.fun · u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)
[![make.fun rank](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/fahimrahman4090-ops/phone-normalizer-20261222/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)
[![make.fun reward](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/fahimrahman4090-ops/phone-normalizer-20261222/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)

A Node 22 program that normalizes messy international phone numbers to E.164, one per line, writing `INVALID` for any line the brief's seven steps cannot read. Correct entries are ranked by CPU time, so the normalizer makes a single pass over the input bytes with no per-line strings: extension tails are validated in place, noise is skipped byte by byte, and each of the 46 calling codes is one packed integer (allowed national lengths as bits, plus a trunk-prefix flag) in a single lookup. The work lives in `phone.mjs`, imported by a one-line `main.ts`, so Node's type-stripping at startup stays minimal.

## Run it

Place one input file in `/input` (for example `/input/test.in`, one raw number per line), then:

```sh
node main.ts
```

Answers are written to the matching file in `/output` (`/output/test.out`), creating `/output` if needed. Node.js built-in modules only, no network.

---

Built for [make.fun](https://make.fun/?ref=578mvb1t).
