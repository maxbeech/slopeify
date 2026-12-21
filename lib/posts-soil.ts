// Soil cluster guides (published 2026-12-21). Every worked example is a real
// lookup through /soil (USDA NRCS Soil Data Access, read 2026-12-21) or a real
// run of our wall engine; see test/fixtures/soil-real.json for the recorded data.
import type { Post } from "@/lib/posts";

export const SOIL_POSTS: Post[] = [
  {
    slug: "web-soil-survey-guide",
    keyword: "web soil survey",
    title: "Web Soil Survey: How to Read It, and a Faster Way",
    description:
      "How to use the USDA Web Soil Survey, what map units, ratings and soil groups mean, and a worked Iowa example read in plain English.",
    date: "2026-12-21",
    readMins: 9,
    image: "/blog/web-soil-survey-guide.jpg",
    imageCredit: "Photo by Bernd Dittrich / Unsplash",
    body: `Web Soil Survey is the USDA's free public window onto the national soil survey. It covers most of the United States, it is the same data engineers, county health departments and farm lenders use, and it is hard to use the first time. This guide walks through what it does, how to read what it gives back, and where a quicker address lookup fits.

## Key takeaways

- Web Soil Survey shows the NRCS soil survey (SSURGO) for an area you draw. The data is free and official, and it is updated every year.
- A map unit name packs three facts into one line: the soil series, the surface texture and the slope range.
- NRCS ratings use three words. "Not limited", "Somewhat limited" and "Very limited", each with reasons ranked strongest first.
- The survey describes typical soil for a mapped area. It is a screening tool, not a site investigation.
- Our [soil report by address](/soil) reads the same database for a single point and translates the parts that matter for a wall or a septic field.

## What Web Soil Survey is

The Natural Resources Conservation Service has mapped soils county by county for more than a century. The current digital version is SSURGO, the Soil Survey Geographic Database. Web Soil Survey is the official browser app that sits on top of it, at [websoilsurvey.nrcs.usda.gov](https://websoilsurvey.nrcs.usda.gov/app/). The same data is also served to programs through NRCS Soil Data Access, a public query service at [sdmdataaccess.sc.egov.usda.gov](https://sdmdataaccess.sc.egov.usda.gov).

Each county or group of counties is a survey area with its own data date. When you see "Osceola County, Iowa, data dated 8 Sep 2026", that is the date of the survey area's latest annual refresh, not the date someone walked your lot.

Most surveys were mapped at scales between 1:12,000 and 1:63,360. At those scales a map unit polygon usually covers a few acres or more. Small pockets of different soil inside a polygon are not drawn, and the data says so: each map unit lists its main soil and the minor soils found within it.

## How to use it, step by step

1. **Open the app and find your place.** Use the address search, or zoom the map to your lot.
2. **Draw an Area of Interest.** Use the rectangle or polygon tool from the toolbar. Nothing else works until an Area of Interest exists.
3. **Open the Soil Map tab.** It shows the map unit polygons inside your area and a legend with each map unit's symbol, name, acres and percentage of the area.
4. **Open Soil Data Explorer.** This is where the useful parts live. "Suitabilities and Limitations for Use" holds the ratings for building site development and sanitary facilities. "Soil Properties and Qualities" holds drainage, depth to water table, depth to restrictive layer and more.
5. **Pick a rating and press View Rating.** The map recolours by rating class and a table lists each map unit with its rating and reasons.
6. **Add what you need to the Shopping Cart** if you want a printable PDF report. It is free; the cart is only a way to assemble pages.

The friction is that every rating is a separate click, every one asks for options such as aggregation method, and the language is written for soil scientists. If you want one point and plain English, that is a lot of work.

## How to read a map unit name

Take "Primghar silty clay loam, 0 to 2 percent slopes", a map unit in north-west Iowa.

- **Primghar** is the soil series, a named kind of soil with a known profile. Every Primghar soil in the country has broadly similar layers.
- **Silty clay loam** is the texture of the surface layer only. Deeper layers can be quite different.
- **0 to 2 percent slopes** is the slope phase. The same series often appears in several map units that differ only by slope.

Names with "complex" or "association" hold two or more soils in a pattern too intricate to map apart, such as "Houston Black-Urban land complex" in Dallas. Names containing "Urban land" or "Rock outcrop" contain ground NRCS does not rate as soil, because the original soil has been built over or there is none.

## A worked example: a lot in Sibley, Iowa

We looked up 120 11th Ave NE, Sibley, IA 51249 through our [soil report](/soil?q=120%2011th%20Ave%20NE%2C%20Sibley%2C%20IA%2051249), which reads the same NRCS data a Web Soil Survey session would. These are the values NRCS returned on 21 December 2026.

| What Web Soil Survey calls it | What it means | Value at this lot |
|---|---|---|
| Map unit | The mapped soil polygon | Primghar silty clay loam, 0 to 2 percent slopes (symbol 91) |
| Survey area and data date | Whose survey, and when it was refreshed | Osceola County, Iowa, 8 Sep 2026 |
| Drainage class | How long the soil stays wet after rain | Somewhat poorly drained |
| Depth to water table (shallowest month) | Where saturated soil starts | 12 in (30 cm) |
| Hydrologic soil group | How fast water soaks in when the soil is wet; A fastest, D slowest | C/D |
| Septic tank absorption fields | NRCS rating for a conventional drain field | Very limited: depth to saturated zone, slow water movement |
| Dwellings with basements | Rating for a house with a basement | Very limited: depth to saturated zone, shrink-swell |
| Unified (USCS) class, 8 to 17 in | Engineering soil class | CH, a high-plasticity clay |
| Linear extensibility | How much the soil shrinks and swells | 6.4%, high |

Read together, the story is clear. Water sits within a foot of the surface for part of the year, the clay below the topsoil swells, and a conventional drain field is unlikely to work without design changes. None of that is a verdict on the lot. It is a strong hint about what the site investigation will find.

## Ratings, in plain English

NRCS rates each soil for each use on a three-word scale.

- **Not limited.** The soil has features that are very favourable for the use. Good performance and very low maintenance can be expected.
- **Somewhat limited.** The soil has features that are moderately favourable. The limitations can be overcome or minimised by special planning, design or installation.
- **Very limited.** One or more features are unfavourable. The limitations generally cannot be overcome without major soil reclamation, special design or expensive installation.

The reasons matter more than the label. "Very limited" because of slope on a hillside lot is a different problem from "Very limited" because of a shallow water table. Web Soil Survey lists the reasons in its rating tables; our report shows the top reasons in order, strongest first.

## Hydrologic soil group

Every component has a hydrologic soil group from A to D, set out in Chapter 7 of the NRCS National Engineering Handbook, Part 630. Group A soils, typically sands, take in water quickly even when wet. Group D soils, typically clays or soils with a high water table, take it in very slowly. A dual group such as C/D means the soil acts like D in its natural wet state and like C if it were drained. Stormwater designers use the group to estimate runoff; for a homeowner it is a quick read on how wet the ground will be.

## Web Soil Survey, SoilWeb and an address lookup

| Tool | Best for | Trade-off |
|---|---|---|
| Web Soil Survey | Official reports, whole parcels, printable PDFs | Area-of-interest workflow, one rating per click, soil science language |
| SoilWeb (UC Davis) | Fast map browsing and a mobile app for soil scientists | Shows the data, does not translate it for a building or septic decision |
| Slopeify [soil report](/soil) | One address, the wall and septic picture in plain English, a link into the [base calculator](/calculators/retaining-wall-base-calculator) | One point, main soil only, no PDF |

[SoilWeb](https://casoilresource.lawr.ucdavis.edu/gmap/) from the University of California, Davis, is excellent and fast, and it is aimed at people who already speak soil. Penn State Extension has a good walk-through of the official app if you need the full parcel report: [Web Soil Survey: a valuable source of information](https://extension.psu.edu/web-soil-survey-a-valuable-source-of-information).

## Limits worth knowing

- **One point is not a lot.** A map unit describes typical soil across an area. Your corner of it can differ, especially near a boundary.
- **Minor soils hide inside the main one.** A map unit that is 85% Nolin may hold 15% of something else, and the something else can be wetter.
- **Fill and disturbance are invisible.** Built-up urban ground often shows as "Urban land" with no rating at all.
- **Ratings are for typical designs.** A Very limited septic rating does not mean no system is possible, only that a conventional one is unlikely to work without changes. Our [perc test guide](/blog/perc-test) covers what happens next.

For a wall, the numbers that matter are the engineering class of the soil under the base and behind the wall. [Soil bearing capacity by soil type](/blog/soil-bearing-capacity-by-soil-type) shows how those classes become the values a design uses, and [retaining wall backfill](/blog/retaining-wall-soil-and-backfill) explains why the soil behind the wall often matters more than the soil under it.

## Frequently asked questions

### Is Web Soil Survey free?

Yes. Web Soil Survey and the data behind it are free, with no account. The "Shopping Cart" only assembles a free PDF report.

### How accurate is Web Soil Survey?

It is accurate for what it is: a map of typical soils at a scale of roughly 1:12,000 to 1:63,360. It is not accurate enough to replace a site investigation for a single foundation or septic system, and NRCS says on-site investigation is needed for those decisions.

### What does "Very limited" mean on Web Soil Survey?

It means one or more soil features are unfavourable for that use and generally cannot be overcome without major soil work, special design or expensive installation. Read the listed reasons to see which features cause it.

### Can I find my soil type by address?

Yes. Web Soil Survey has an address search, then you draw an area around it. Our [soil report](/soil) does the same lookup for a single point in one step and returns the main soil, its layers and its ratings.

### How often is the soil survey updated?

NRCS refreshes the published SSURGO data every year, usually in the autumn. Each survey area carries its own data date, which our report shows next to the map unit.
`,
  },
  {
    slug: "perc-test",
    keyword: "perc test",
    title: "Perc Test: What It Is, What It Costs, What Soil Predicts",
    description:
      "What a perc test measures, how it is done, what it costs in 2026, and how the USDA soil survey hints at the result before you dig. Four real lots compared.",
    date: "2026-12-21",
    readMins: 10,
    image: "/blog/perc-test.jpg",
    imageCredit: "Photo by Sergej / Unsplash",
    body: `A perc test, short for percolation test, measures how fast water soaks into the soil where a septic drain field would go. Most county health departments want one, or a soil evaluation that does the same job, before they will issue a septic permit for a lot without a sewer. If you are buying rural land, the result can decide whether the lot is buildable and how much the septic system will cost.

## Key takeaways

- A perc test times how fast water drops in a pre-soaked hole, reported as minutes per inch.
- Most quotes fall between about $750 and $1,900, with a national average near $1,300, according to Angi. Hand-dug tests can cost less.
- Rules are set locally. Ask the county health department who may do the test and what method it accepts before you hire anyone.
- The free USDA soil survey cannot replace the test, but it often predicts trouble: a high water table, shallow rock, or sand that drains too fast.
- A failed test usually means a different kind of system, not an unbuildable lot.

## What a perc test measures

A septic system sends settled wastewater from the tank into a drain field, where it trickles down through the soil. The soil does the final treatment. Too slow, and wastewater backs up or surfaces in the yard. Too fast, and it reaches groundwater before the soil has cleaned it.

The perc rate is the time water takes to fall one inch in a test hole. Each state or county sets the range it accepts and uses the rate to size the drain field. A slower rate needs a bigger field.

## How a perc test is done

Methods vary by county, but the usual sequence is:

1. **Dig test holes** where the drain field will go. Most tests need at least two holes. Hand augers make small holes; larger lots or stony ground use a backhoe.
2. **Pre-soak the holes**, often overnight, so the soil is as wet as it would be in use.
3. **Refill and time the drop**, recording how far the water falls over set intervals until the rate is steady.
4. **Report the slowest stable rate** with the hole depths and the soil seen in each hole.

Many jurisdictions now also want, or only want, a soil profile evaluation: a licensed evaluator digs a pit and describes the layers, colours and signs of seasonal wetness. Mottled grey colours near the surface are evidence that water sits there part of the year, even if the test is done in a dry month.

The test is done by a licensed soil evaluator, a septic designer, an engineer or the health department itself, depending on where you live. The health department is always the right first call.

## What a perc test costs

| Source | Typical range | Notes |
|---|---|---|
| [Angi](https://www.angi.com/articles/perc-test-cost.htm) | $750 to $1,900 | National average about $1,300 |
| [HomeGuide](https://homeguide.com/costs/perc-test-cost), hand-dug | $200 to $1,500 | Two or more holes, shallow |
| HomeGuide, excavator-dug | $500 to $3,000 or more | Deeper holes, larger lots |

Cost rises with the number of holes, the depth, access for a machine and the local permit fee. A failed test is not refunded, so it pays to look at the soil before you book one.

## What the soil survey predicts before you dig

The USDA soil survey rates every mapped soil for "Septic tank absorption fields". The rating is not a perc result, but its reasons tell you what the test is likely to run into. We looked up four real places through our [soil report](/soil) on 21 December 2026.

| Place | Main soil | NRCS septic rating | Top reasons | Water moves through the slowest layer at |
|---|---|---|---|---|
| Sibley, Iowa | Primghar silty clay loam | Very limited | Depth to saturated zone; slow water movement | 0.1 in/hr |
| Orange County, Florida | Tavares fine sand | Very limited | Seepage, bottom layer; filtering capacity; depth to saturated zone | 13 in/hr |
| Gwinnett County, Georgia | Madison sandy clay loam, 10 to 15% slopes | Somewhat limited | Slope; slow water movement | 1.28 in/hr |
| Orange County, North Carolina | Goldston channery silt loam | Very limited | Depth to bedrock; slope; seepage | 1 in/hr; rock at 15 in |

Four lots, four different stories.

- **The Iowa clay** is wet and slow. Water stands within about 12 inches of the surface in the wettest month, and the clay passes water at a tenth of an inch per hour. A perc test in a dry autumn may pass and still be overruled by a soil evaluator who sees signs of seasonal saturation.
- **The Florida sand** is the opposite problem. It is "Very limited" because it drains too fast: wastewater would reach the water table before the soil could filter it. Expect a design that slows and spreads the flow.
- **The Georgia lot** is the nearest to an ordinary pass. The limits are slope and moderately slow subsoil, both of which a designer can work around.
- **The North Carolina hillside** has weathered rock about 15 inches down. There is not enough soil depth for a conventional trench, whatever the perc rate.

A note on those rates. NRCS publishes saturated hydraulic conductivity, the speed water moves through fully saturated soil. It is a laboratory-style property of the soil, not a perc rate, and you cannot convert one into the other. Use it as a direction, slow or fast, not as a number to quote to a health department.

## If the perc test fails

A failed test rarely ends the plan. It changes the system.

The US Environmental Protection Agency lists the main alternatives on its page on [types of septic systems](https://www.epa.gov/septic/types-septic-systems). For shallow soil, a high water table or shallow bedrock, the EPA names mound systems: a built-up sand mound with a drain field in it, dosed by a pump. It notes they need more space and periodic maintenance. Other options include drip distribution, aerobic treatment units and sand filters, each with its own cost and upkeep.

Typical next steps:

1. **Ask why it failed.** Too slow, too fast, water table or rock each point to different fixes.
2. **Ask whether another spot on the lot could pass.** Soils change across short distances, especially on slopes.
3. **Get a septic designer's view on alternative systems** and their price before you decide the lot is not worth it.
4. **Check the timing rules.** Some counties only allow tests in the wet season so the result reflects the worst case.

The [EPA's septic homepage](https://www.epa.gov/septic) also covers care and maintenance once a system is in.

## Before you book a test

- Look the lot up in our [soil report](/soil). It takes seconds and reads the same NRCS data a soil scientist would. If the reasons say saturated zone, bedrock or seepage, ask the evaluator about them up front.
- Read the full Web Soil Survey picture if you are buying a large parcel; our [Web Soil Survey guide](/blog/web-soil-survey-guide) shows how.
- If you are also planning a retaining wall or a building pad on the same lot, the soil class matters there too. [Soil bearing capacity by soil type](/blog/soil-bearing-capacity-by-soil-type) explains why, and [retaining wall drainage](/blog/retaining-wall-drainage) covers wet ground behind a wall.

## Frequently asked questions

### What is a perc test?

A perc test measures how quickly water drains into soil, in minutes per inch, at the spot where a septic drain field would go. The health department uses the result to decide whether a conventional system can work and how big its drain field must be.

### How much does a perc test cost?

Most homeowners pay roughly $750 to $1,900, with a national average near $1,300 according to Angi. Simple hand-dug tests can cost a few hundred dollars; deep excavator holes on large lots can pass $3,000.

### Who does a perc test?

Depending on the county, a licensed soil evaluator, a septic designer, a professional engineer or the health department itself. Call the county health department first to find out who is allowed to do it and which method it accepts.

### What happens if land fails a perc test?

A conventional drain field is unlikely to be permitted at that spot. Options include testing another spot, or an alternative system such as a mound, drip distribution or an aerobic treatment unit, which usually cost more.

### Can the soil survey tell me if my land will pass a perc test?

Not for certain. It describes typical soil for a mapped area, not your exact spot. But its septic rating and reasons, such as a shallow water table or bedrock, are a good early warning of problems a test is likely to confirm.

### How long does a perc test take?

Usually one to two days on site, because the holes are pre-soaked before they are timed. Scheduling and the health department's review can add weeks, especially in spring.
`,
  },
  {
    slug: "soil-bearing-capacity-by-soil-type",
    keyword: "soil bearing capacity",
    title: "Soil Bearing Capacity by Soil Type: IBC Values Explained",
    description:
      "Presumptive soil bearing capacity by soil type from IBC Table 1806.2, how to find your soil's class, and one 4 ft wall run on four real soils.",
    date: "2026-12-21",
    readMins: 9,
    image: "/blog/soil-bearing-capacity-by-soil-type.jpg",
    imageCredit: "Photo by Elham Abdi / Unsplash",
    body: `Soil bearing capacity is how much pressure the ground under a footing can carry without failing or settling too far. For a house footing, a garden wall or a shed slab, the building code gives safe default values by soil type, so you do not need a laboratory to start a design. This guide shows those values, how to find which class your soil is in, and what happened when we ran the same retaining wall on four real soils.

## Key takeaways

- IBC Table 1806.2 gives presumptive allowable bearing values: 1,500 psf for clays and silts, 2,000 psf for sands and silty gravels, 3,000 psf for clean gravels, and more for bedrock.
- Organic soils, peat, mud and unprepared fill get no presumptive value at all.
- Your soil's class comes from its Unified Soil Classification (USCS) symbol, which the USDA soil survey publishes for each soil layer.
- For a retaining wall, bearing is only one of three checks, and on clay it is rarely the first to fail. The soil behind the wall usually decides the design.
- A geotechnical report replaces the default values with measured ones and is required for larger or higher-risk work.

## What allowable bearing means

A footing spreads a load over an area of soil. Divide the load by the area and you get a bearing pressure in pounds per square foot (psf). The allowable bearing value is the highest pressure the code lets you put on that soil. It already includes a margin against the soil shearing out from under the footing and against excessive settlement.

The code values are called presumptive because they are presumed safe for each broad class of soil without testing. They are deliberately conservative. A geotechnical engineer who tests your site will often allow more; occasionally, on soft or wet ground, less.

## Presumptive bearing values by soil type

These are the vertical values from IBC Table 1806.2, which our wall engine uses. Check the table in the edition your jurisdiction has adopted, since states amend it.

| Class of material | USCS symbols | Allowable bearing (psf) |
|---|---|---|
| Crystalline bedrock | | 12,000 |
| Sedimentary and foliated rock | | 4,000 |
| Sandy gravel and gravel | GW, GP | 3,000 |
| Sand, silty sand, clayey sand, silty gravel, clayey gravel | SW, SP, SM, SC, GM, GC | 2,000 |
| Clay, sandy clay, silty clay, clayey silt, silt, sandy silt | CL, ML, MH, CH | 1,500 |
| Mud, organic silt, organic clay, peat, unprepared fill | OL, OH, PT | No presumptive value |

Source: [IBC Section 1806.2, presumptive load-bearing values](https://codes.iccsafe.org/s/IBC2021P1/chapter-18-soils-and-foundations/IBC2021P1-Ch18-Sec1806.2), International Code Council. The code allows a presumptive value for the excluded materials only where data are submitted to support one.

Two things stand out. First, the whole range for ordinary soils is only 1,500 to 3,000 psf, a factor of two. Second, the table says nothing about how much a soil pushes sideways, which for a wall matters far more. That is covered by a different table, [IBC 1610.1](https://codes.iccsafe.org/s/IBC2024P1/chapter-16-structural-design/IBC2024P1-Ch16-Sec1610.1), and explained in [retaining wall backfill](/blog/retaining-wall-soil-and-backfill).

## How to find your soil's class

You need the USCS symbol of the soil at footing depth. Three ways to get it, cheapest first:

1. **Look it up.** The USDA soil survey publishes a representative USCS class for each soil layer, served free through [NRCS Soil Data Access](https://sdmdataaccess.sc.egov.usda.gov). Our [soil report](/soil) reads it for an address and picks the most cautious class between 1 and 3 ft down, where a small footing or wall base sits, skipping the topsoil that would be stripped. The [Web Soil Survey guide](/blog/web-soil-survey-guide) shows how to find the same data on the official site.
2. **Look at it.** Dig a test hole to footing depth. Gritty soil that will not hold a shape is sand or gravel. Soil that rolls into a thin thread and feels sticky when wet is clay. This is rough, but it catches the worst surprises, such as fill or a buried topsoil.
3. **Test it.** A geotechnical engineer drills or digs, tests samples, and writes a report with a design bearing value. For a tall wall, a building on fill or any slope near a structure, this is the right answer.

## A worked example: one wall, four real soils

We took a 4 ft tall, 30 ft long segmental block wall on level ground with no surcharge, and ran our engine with the soils the soil survey returned for four real places on 21 December 2026. In each case the same soil was used for the base and the backfill, as you would if you dug out and reused the site soil. The fifth row swaps the Iowa backfill for imported gravel.

| Site and soil (USCS) | Allowable bearing | Lateral pressure | Base width | Bearing used | Result |
|---|---|---|---|---|---|
| Orange County, FL: Tavares fine sand (SP-SM) | 2,000 psf | 45 pcf | 2.5 ft | 941 psf | Passes, no reinforcement |
| Belmont County, OH: Nolin silt loam (CL) | 1,500 psf | 60 pcf | 2.75 ft tried | 989 psf | Needs reinforcement: the push moves the resultant outside the middle third |
| Osceola County, IA: Primghar subsoil (CH) | 1,500 psf | 100 pcf | 2.75 ft tried | 1,552 psf | Fails bearing, sliding (0.91) and overturning (1.70) |
| Same Iowa lot, gravel backfill on CH base | 1,500 psf | 30 pcf | 2.0 ft | 960 psf | Passes, no reinforcement |

The pattern is worth noticing.

- **Bearing was not the limit on sand or silt.** The Florida and Ohio bases used well under two-thirds of the allowable value.
- **The Ohio wall failed on push, not on bearing.** Its silt pressed at 60 pounds per cubic foot equivalent, twice the clean sand figure, and the resultant moved toward the toe. That is why the engine asks for geogrid; see [when you need geogrid](/blog/when-do-you-need-geogrid).
- **On Iowa clay, everything failed together.** The clay pushes at 100 pcf, so the base pressure under the toe rose to 1,552 psf, just over the 1,500 psf allowed, while sliding and overturning fell well short.
- **Changing the backfill fixed it.** With clean gravel behind the wall, the same wall on the same Iowa clay base needed only a 2.0 ft base and used 960 psf of its 1,500 psf.

So for small walls, the best way to protect a modest bearing value is usually to reduce the load on it, by replacing clay backfill with free-draining stone. The frost depth matters too: the engine buried the Iowa base 48 inches against frost heave, against 12 inches in Florida. [Retaining wall footing depth](/blog/retaining-wall-footing-depth) explains why.

## When the presumptive value is not enough

- **The soil survey or a test hole shows organic soil, peat or fill.** There is no presumptive value; get a geotechnical report.
- **The water table is shallow.** Saturated soil is weaker, and Wisconsin's building code, for one, halves the presumptive values for it. The Iowa lot above has water within about a foot of the surface in the wettest month.
- **The soil swells.** High-plasticity clays such as the Houston Black clay under much of Dallas shrink and swell with the seasons. NRCS rates its linear extensibility at 17%, very high. Bearing values do not capture that movement.
- **The wall is over 4 ft or carries a load.** The IBC permit exemption in Section 105.2 stops at walls 4 ft high without a surcharge. Above that, expect a permit and an engineered design, and the engineer will want site data.

To check your own wall, look up the soil in our [soil report](/soil), then press "Use these soils in the wall calculator". The soils, the state and a note of where they came from carry straight into the [base calculator](/calculators/retaining-wall-base-calculator).

## Frequently asked questions

### What is the bearing capacity of clay soil?

IBC Table 1806.2 gives clays and silts (CL, ML, MH, CH) a presumptive allowable bearing of 1,500 psf. A geotechnical test may justify more, but expansive clays can cause movement problems that a bearing value does not address.

### What is the bearing capacity of sand?

Sands, silty sands and clayey sands (SW, SP, SM, SC) get 2,000 psf in IBC Table 1806.2. Clean sandy gravel and gravel (GW, GP) get 3,000 psf.

### Is 1,500 psf a good soil bearing capacity?

It is the code's default for clay and silt and the lowest presumptive value for ordinary soil. It is enough for most houses and small walls, provided the footing is sized for it.

### How do I find the soil bearing capacity for my house?

Find the soil's USCS class at footing depth, from the USDA soil survey, a test hole or a geotechnical report, then read the presumptive value from IBC Table 1806.2. Your building department may require a geotechnical report instead.

### Does the soil survey give bearing capacity?

Not directly. It gives each soil layer's Unified (USCS) class, which maps to the code's presumptive classes. It also rates soils for dwellings and roads, with reasons such as shrink-swell or low strength.
`,
  },
];
