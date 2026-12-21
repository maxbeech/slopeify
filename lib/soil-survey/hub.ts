// Copy and links for the /soil hub, kept as data so the page, llms.txt and the tests read one list.
export const SOIL_GUIDES = ["web-soil-survey-guide", "perc-test", "soil-bearing-capacity-by-soil-type", "retaining-wall-soil-and-backfill"];

export const SOIL_FAQS = [
  {
    q: "Where does the soil report come from?",
    a: "From the USDA NRCS Soil Survey Geographic Database (SSURGO), read live through the NRCS Soil Data Access service. It is the same data Web Soil Survey shows. Addresses are placed with the U.S. Census Bureau geocoder. Each report gives the survey area and the date NRCS last updated it.",
  },
  {
    q: "Is this the same as a perc test?",
    a: "No. A perc test measures how fast water soaks into holes dug on your lot, and the health department needs it before it will permit a septic system. The soil survey tells you, before you pay for one, whether the mapped soil is rated very limited for a drain field and why, such as a shallow water table, slow water movement or shallow bedrock.",
  },
  {
    q: "How does the soil get into the retaining wall calculator?",
    a: "NRCS lists a Unified (USCS) class for each soil layer. We take the most cautious class between about 1 and 3 ft down for the soil under the base, and between the surface and about 4 ft for the soil behind the wall, skipping topsoil. Those map onto the IBC Table 1610.1 and 1806.2 soil classes the calculator already uses. You can change them there.",
  },
  {
    q: "How accurate is it for my lot?",
    a: "The survey maps soils at a scale meant for planning, usually 1:12,000 to 1:24,000, so a map unit can hide small pockets of different soil, and fill or grading on a built-up lot is often not shown. Use it to plan and to ask the right questions. A wall over 4 ft, or one holding up a driveway or a house, needs an engineer, and a septic system needs a site evaluation.",
  },
  {
    q: "Why does my address say Urban land?",
    a: "NRCS maps ground that has been cut, filled, paved or built over as Urban land and does not rate it, because the original soil is gone or buried. The report says so rather than guessing. A test pit or a geotechnical report is the way to know what is there.",
  },
  {
    q: "Can I use the soil lookup from my own software?",
    a: "Yes. GET /api/soil?q= with an address, or lat and lon, returns the full reading as JSON with its sources and survey date. It is free and needs no key, with a fair-use limit of 20 lookups per 10 minutes. The OpenAPI description is at /api/soil/openapi.json, and ?sandbox=1 returns a recorded real response for testing.",
  },
];
