# Panahon Bataan

An independent weather and official-advisory tracker for Bataan’s 11 municipalities and Balanga City.

**Live site:** https://lakbaysignal27.github.io/panahon-bataan/ · **Repository:** https://github.com/lakbaysignal27/panahon-bataan

Panahon Bataan shows Open-Meteo model estimates at one geocoded point near each LGU center and active Bataan notices from PAGASA’s CAP feed. It is a community project, not an official forecast or emergency service.

## Data and coverage

- The 12 LGUs are Abucay, Bagac, Balanga City, Dinalupihan, Hermosa, Limay, Mariveles, Morong, Orani, Orion, Pilar and Samal.
- Weather: Open-Meteo current conditions and hourly forecast at the coordinates in `data/locations.json`. The values are model estimates, not observations at every barangay.
- Advisories: active notices in PAGASA’s public alerts API that name Bataan. This may not include every municipal announcement or every area described only by a map polygon.
- A missing match is not an all-clear. Check PAGASA and the LGU for official instructions.
- The GitHub Actions workflow checks both sources about every 30 minutes, validates the snapshot and deploys the static site. GitHub may delay scheduled runs. Visitors check for a new snapshot in the background every three minutes.

Open-Meteo’s API does not require an API key for these requests. Non-commercial use follows Open-Meteo’s current free-use terms and rate limits. Weather data is credited under CC BY 4.0. The site does not use an LLM or collect visitor location data. The updater includes a public CA certificate needed to validate PAGASA’s HTTPS endpoint in GitHub Actions; no token or private key is stored in the repository.

## Local preview

Node.js 22 or newer is required. No package installation is needed.

```powershell
node scripts/check-data.mjs
node scripts/build.mjs
node scripts/serve.mjs
```

Then open http://localhost:4173.

## Contributing

Open a repository issue with a public source link and the time of the notice. Do not include personal information or private reports. Proposed changes to official advisories need an authoritative source; AI-generated text is not an official notice.

The software is MIT licensed. External data keeps its own terms and attribution.
