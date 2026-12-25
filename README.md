# Sysmon Dynamix

> **Your detections need the right telemetry.**

[![GitHub stars](https://img.shields.io/github/stars/Marduk-Projects/SysmonDynamix?style=social)](https://github.com/Marduk-Projects/SysmonDynamix/stargazers)
[![Latest release](https://img.shields.io/github/v/release/Marduk-Projects/SysmonDynamix?label=latest%20release)](https://github.com/Marduk-Projects/SysmonDynamix/releases/latest)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)

## Overview

Sysmon Dynamix is a catalog of Windows and Linux Sysmon detection configurations mapped to MITRE ATT&CK. Explore individual detections, inspect their metadata, and assemble rules into a configuration for review.

## Why Sysmon Dynamix?

Security detections depend on the right telemetry. Sysmon Dynamix makes it easier to find the event collection rules behind detections and understand the ATT&CK techniques and event types they use.

## Key Features

- Search and filter detections by name, platform, detection tier, ATT&CK mapping, and Sysmon event type; optionally search XML content and attributes.
- Review detection descriptions, references, and attribution.
- Select individual detections or all matching catalog results.
- Build a merged XML configuration with rules grouped by event type.
- Build broad event collection XML by selecting Sysmon Event IDs.
- Browse the configuration files directly in the repository.
- Review references, project contributors, revision numbers, and new, changed, or deprecated status for each config.

## Supported Platforms

- **Windows:** Sysmon for Windows configurations.
- **Linux:** Sysmon for Linux configurations.

Platform-specific configs are provided separately. Use the configuration that matches the Sysmon implementation and operating system on your host.

## Compatibility

The project configurations use **Sysmon configuration schema 4.90**. The latest published binary versions checked on **December 25, 2026** are **Sysmon for Windows 15.31** and **Sysmon for Linux 1.6.0**. Binary releases and configuration schema versions are separate version numbers; check the official Sysmon release notes and documentation for current platform support before deployment.

## Getting Started

1. Browse the [configuration catalog](https://sdx.marduk.io/explore/) or open the [configs directory](configs/).
2. Choose the platform and detections relevant to your environment.
3. Review the XML, its attribution banner, and any linked detection references.
4. Build and inspect a configuration, then validate it on a representative system before production use.

## Explore and Build

The [Explore page](https://sdx.marduk.io/explore/) lets you search the full catalog, filter results, and select detections. The [Build page](https://sdx.marduk.io/build/) reviews selected detections and generates platform-specific XML.

**Build from Event IDs** creates broad collection filters for selected Sysmon event types. It does not include the detection rules from the catalog. Some Event IDs share a filter tag, so selecting a tag can collect more than one Event ID. Review expected event volume and collection costs before deployment.

## Detection Tiers

Detection tiers describe the project's classification of detections, based on the available metadata and project criteria. A tier is guidance for browsing and prioritization; assess each detection in the context of your own environment.

Each config starts at revision 1. Increment its revision when its detection XML changes. New and changed configs appear first in Explore; deprecated configs are excluded from merged builds unless you enable **Include deprecated configs**.

## FAQ

### What is Sysmon Dynamix?

It is a searchable catalog and builder for Windows and Linux Sysmon detection configurations, organized with MITRE ATT&CK mappings where available.

### Does Sysmon Dynamix replace my existing Sysmon configuration?

No. The builder creates XML for you to review. Decide how to incorporate it into your existing configuration and validate the result for your environment.

### What is the difference between Explore and Build?

Explore searches and filters the catalog and lets you select detections. Build reviews those selections and generates the corresponding XML.

### What is the difference between Detection Configurations and Build from Event IDs?

Detection Configurations contain rules and conditions from catalog detections. Build from Event IDs creates event collection filters without those detection-specific rules.

### How are detections mapped to MITRE ATT&CK?

Mappings are recorded in detection metadata and represented in the catalog. A mapping indicates a relationship to an ATT&CK tactic or technique; review the source detection and references for context.

### Can I use the generated XML directly in production?

Treat generated XML as a starting point. Review its rules, validate it with the matching Sysmon implementation, and test its event volume and operational impact in your environment before production deployment.

### Does the project support both Windows and Linux?

Yes. It maintains separate configurations for Sysmon for Windows and Sysmon for Linux. Select and deploy the files for the matching platform.

### Which Sysmon versions and configuration schemas are supported?

The project XML uses configuration schema **4.90**. At this release, the latest published binaries are Sysmon for Windows **15.31** and Sysmon for Linux **1.6.0**. Check the official platform documentation for current releases and compatibility details.

### How can I contribute a new detection?

Read [Contributing](CONTRIBUTING.md), then open a pull request with the detection, its attribution, useful metadata, and a clear explanation of the telemetry and behavior it covers.

### How can I report a bug or request a feature?

Open an issue using the **bugfix**, **enhancement**, or **feature** template, and include the relevant page, configuration, steps, and expected behavior.

## Contributing

Contributions are welcome. Please review [CONTRIBUTING.md](CONTRIBUTING.md), follow the attribution and licensing terms in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), and use the appropriate issue or pull request template.

## License and Notices

The Apache License 2.0 in [LICENSE](LICENSE) applies to original Sysmon Dynamix project contributions. Third-party and adapted content retains its own terms; read [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and each configuration banner before reuse. MITRE ATT&CK and Sysmon are trademarks or products of their respective owners; Sysmon Dynamix is independent and is not affiliated with or endorsed by MITRE or Microsoft.

For communication, contact **sdx@marduk.io**.
