import { config } from "dotenv";
config({ path: ".env.local" });
config();

import { PrismaClient } from "../lib/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { slugify } from "../lib/format";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const title = "Enumerators for an Off-Farm Enterprise Survey (Potato Value Chain)";

const description = `
<p><strong>Kenya Jobs, Agriculture and Digital Ecosystems (K-JADE) Program</strong><br>
Potato Value Chain · Nakuru and Nairobi Counties · January to March 2027</p>
<p>Do you know how to get a busy trader to stop and talk to you? As part of the K-JADE program, SAFE Africa Ltd is building a field team to survey off-farm enterprises &mdash; traders, transporters and input dealers &mdash; in the Irish potato value chain for an international agricultural research institute, in selected markets and villages of Nakuru and Nairobi counties. Listing will start in mid January 2027 to build the sampling frame, followed by training, a pilot and face to face interviews on tablets (CAPI) through March 2027.</p>

<h3>What you will do</h3>
<ul>
<li><strong>List the market.</strong> Map traders, transporters and input dealers in markets and villages.</li>
<li><strong>Train and pilot.</strong> Attend the full six day training and the pilot, and pass the end of training assessment.</li>
<li><strong>Interview with care.</strong> Conduct face to face tablet interviews, with each respondent's consent.</li>
<li><strong>Work when the market works.</strong> Be in the field early mornings and late evenings, when traders are free.</li>
<li><strong>Keep the data clean.</strong> Upload interviews daily and correct any errors flagged by the data team.</li>
<li><strong>Respect people and data.</strong> Follow the field schedule, value respondents' time and keep data confidential.</li>
<li><strong>Support the team.</strong> Report to your field supervisor and perform other duties as assigned.</li>
</ul>

<h3>Who we are looking for</h3>
<ul>
<li><strong>Education.</strong> A diploma or degree in agriculture, economics, statistics, social sciences or a related field.</li>
<li><strong>Proven field experience.</strong> At least three completed urban surveys in agricultural value chains, especially interviewing traders, transporters or input dealers with busy schedules.</li>
<li><strong>Digital data collection.</strong> Data collection on tablets or phones with SurveyCTO, ODK, KoboToolbox or similar.</li>
<li><strong>Quality and conduct.</strong> A record of quality data, teamwork, respect for supervisors and good field conduct.</li>
<li><strong>Languages.</strong> Fluent spoken and written English and Kiswahili.</li>
<li><strong>Flexibility.</strong> Willingness to work odd hours in busy, demanding market environments.</li>
<li><strong>Availability.</strong> Free for the full training and field period, January to March 2027.</li>
</ul>

<h3>You will stand out if you have</h3>
<ul>
<li><strong>Value chain depth.</strong> Experience interviewing transporters, or work in the Irish potato value chain.</li>
<li><strong>Local know-how.</strong> Knowledge of Nakuru or Nairobi markets and their local languages.</li>
<li><strong>Supervision experience.</strong> Having supervised data teams in agricultural value chain, transporter or Irish potato surveys is a further plus.</li>
</ul>

<p><em>Applications will be reviewed on a rolling basis, so apply early. Shortlisted applicants will be invited to training. SAFE Africa charges no fee at any stage of recruitment.</em></p>
`.trim();

const applyInstructions = `Send a CV of no more than two pages, with a short bio at the top (about 100 words) telling us how your experience fits this role. Include two referees, at least one of them a supervisor from a past survey.

Email it as one PDF to w.omondi@safeafrika.com, copying info@safeafrika.com, with the subject "Enumerator application, Off-farm enterprise survey, Round 1", by 11:59 pm on 1 January 2027.`;

async function main() {
  const slug = slugify(title);
  const deadline = new Date("2027-01-01T23:59:00+03:00");

  const vacancy = await prisma.vacancy.upsert({
    where: { slug },
    update: {
      title,
      type: "CONSULTANCY",
      location: "Nakuru and Nairobi Counties, Kenya",
      summary:
        "Field enumerators for an off-farm enterprise (traders, transporters, input dealers) survey in the Irish potato value chain under the K-JADE program.",
      deadline,
      description,
      status: "OPEN",
      externalApply: true,
      applyEmail: "w.omondi@safeafrika.com",
      applyInstructions,
    },
    create: {
      slug,
      title,
      type: "CONSULTANCY",
      location: "Nakuru and Nairobi Counties, Kenya",
      summary:
        "Field enumerators for an off-farm enterprise (traders, transporters, input dealers) survey in the Irish potato value chain under the K-JADE program.",
      deadline,
      description,
      status: "OPEN",
      externalApply: true,
      applyEmail: "w.omondi@safeafrika.com",
      applyInstructions,
    },
  });

  console.log("Vacancy ready:", vacancy.slug, vacancy.id);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
