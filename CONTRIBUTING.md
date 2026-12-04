# Contributing to Sysmon Dynamix

For a detection correction, open an issue identifying the config path, OS, Sysmon version, and expected behavior. Include a sanitized event or rule example when it helps explain a false positive or a missed match.

For a pull request:

1. Place XML under `configs/windows/` or `configs/linux/`, following the existing tactic and technique directories. Keep one leading attribution banner and no other XML comments.
2. Preserve named rules and explicit AND/OR conditions. For a multi-technique detection, update all copies listed in `ttp_paths`.
3. Add or update the row in [the catalog metadata](.site/catalog/configs.csv). Paths are relative to `configs/`. Include source attribution and provide a description useful to someone reviewing the detection.
4. Describe which platform and Sysmon version you tested, the event types involved, and any expected change to logging volume. For site changes, include the browser behavior you verified.

For sensitive reports, follow [SECURITY.md](SECURITY.md).
