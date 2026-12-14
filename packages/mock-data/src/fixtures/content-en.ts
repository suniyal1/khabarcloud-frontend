import type { StorySeed } from "./content-hi";

// Fictional English stories for "The Pune Ledger" demo tenant.
export const ledgerStories: StorySeed[] = [
  {
    cat: "city", slug: "pune-metro-line-3-hinjewadi-trial", author: 0, tags: ["Pune Metro", "Transport"], breaking: true,
    title: "Hinjewadi–Shivajinagar metro line begins trial runs ahead of April opening",
    subtitle: "The 23 km elevated corridor will link the IT park to the city centre in 35 minutes",
    paras: [
      "Trial runs on Pune's third metro line, which connects the Hinjewadi IT park with Shivajinagar, began on Tuesday morning. Officials said passenger services are on track to open in April, subject to the safety commissioner's approval.",
      "The 23-km elevated line has 23 stations and is expected to carry about 2.6 lakh passengers a day once fully operational. Commuters currently spend more than an hour on the same stretch during peak traffic.",
      "Feeder buses from the city transport undertaking will be aligned with metro timings, and every station will have dedicated drop-off bays for cabs and autorickshaws.",
    ],
    quote: "Once this line opens, the daily drive to Hinjewadi stops being a test of patience.",
  },
  {
    cat: "city", slug: "pmc-water-cut-thursday", author: 1, tags: ["Water supply", "PMC"],
    title: "Water supply to remain shut in 14 wards on Thursday for pipeline repairs",
    subtitle: "Residents of Kothrud, Warje and Karve Nagar advised to store water on Wednesday",
    paras: [
      "The Pune Municipal Corporation has announced that water supply to 14 wards will remain suspended on Thursday as crews replace a leaking 1,200-mm main near Warje.",
      "Supply is expected to resume with low pressure on Friday morning. Tankers will be available on request through the corporation's helpline.",
    ],
  },
  {
    cat: "business", slug: "pune-startups-funding-q3", author: 2, tags: ["Startups", "Funding"],
    title: "Pune startups raised ₹4,200 crore in the third quarter, led by SaaS and EV firms",
    subtitle: "Deal count rose 18% even as average ticket sizes shrank",
    paras: [
      "Startups headquartered in Pune raised about ₹4,200 crore across 61 deals between July and September, according to a report released by a city-based industry body on Monday.",
      "Software-as-a-service companies accounted for nearly half of the money raised, while electric-vehicle component makers in Chakan drew the largest single cheques.",
      "Investors said early-stage activity remained healthy, though late-stage rounds now take longer to close.",
    ],
  },
  {
    cat: "sports", slug: "maharashtra-ranji-pune-win", author: 3, tags: ["Cricket", "Ranji Trophy"],
    title: "Maharashtra beat Saurashtra by an innings at the MCA stadium",
    subtitle: "Left-arm spinner returns match figures of 10 for 88 on a turning pitch",
    paras: [
      "Maharashtra completed an innings-and-34-run win over Saurashtra on the third day at the MCA stadium in Gahunje, with their left-arm spinner taking five wickets in each innings.",
      "The win takes Maharashtra to second place in Elite Group B with two league games left.",
    ],
  },
  {
    cat: "education", slug: "spu-admissions-online-portal", author: 1, tags: ["University", "Admissions"],
    title: "University moves all postgraduate admissions to a single online portal",
    subtitle: "Students can now track merit lists and fee payments in one place",
    paras: [
      "Savitribai Phule Pune University will run all postgraduate admissions through a single online portal from the next academic year, ending separate department-level forms.",
      "The university said the change should cut the admission cycle by about three weeks and reduce errors in merit lists.",
    ],
  },
  {
    cat: "culture", slug: "sawai-gandharva-festival-lineup", author: 4, tags: ["Music", "Festival"],
    title: "Sawai Gandharva music festival announces a five-night line-up",
    subtitle: "Season passes go on sale this weekend; students get a 50% discount",
    paras: [
      "The organisers of the annual classical music festival announced a five-night programme featuring 22 performers, including four young artists making their debut at the event.",
      "Season passes will be sold online and at two counters in the city from Saturday.",
    ],
  },
  {
    cat: "city", slug: "pune-aqi-winter-advisory", author: 0, kind: "live", tags: ["Air quality", "Health"],
    title: "Live: Pune air quality slips to 'poor' as winter haze settles over the city",
    subtitle: "Doctors advise masks for morning walkers; construction sites told to cover debris",
    paras: [
      "Air quality in several parts of Pune slipped into the 'poor' category for the third consecutive day. We are tracking readings and advisories through the day.",
    ],
  },
  {
    cat: "city", slug: "ganeshkhind-flyover-photos", author: 4, kind: "gallery", tags: ["Infrastructure", "Photos"],
    title: "In pictures: the new Ganeshkhind Road double-decker flyover takes shape",
    subtitle: "The structure will carry metro trains on the upper deck and road traffic below",
    paras: ["A look at the progress on the double-decker flyover near the university chowk, which is expected to open to traffic by June."],
  },
  {
    cat: "business", slug: "chakan-ev-plant-jobs-video", author: 2, kind: "video", tags: ["EV", "Jobs"],
    title: "Video: Inside the Chakan plant that will build 2 lakh EV motors a year",
    subtitle: "The facility will employ 1,800 people, a third of them women",
    paras: ["We visited the new electric-motor plant in Chakan ahead of its inauguration next month. Watch the full tour."],
  },
  {
    cat: "sports", slug: "pune-marathon-route-changes", author: 3, status: "review", tags: ["Marathon"],
    title: "Pune marathon route changes: what runners and motorists need to know",
    subtitle: "Roads around Sarasbaug will be closed from 4 am to 11 am on Sunday",
    paras: ["Traffic police have published diversions for Sunday's marathon. Here is a road-by-road guide for commuters."],
  },
  {
    cat: "education", slug: "school-timings-winter", author: 1, status: "draft", tags: ["Schools"],
    title: "Schools may shift morning timings by 30 minutes during the cold wave",
    subtitle: "Education officer to decide after a meeting with principals on Friday",
    paras: ["The district education office is considering a later start for primary schools if minimum temperatures fall below 9°C."],
  },
];

export const enCommentNames = ["Aditi Kulkarni", "Rohan Deshpande", "Sneha Patil", "Kunal Mehta", "Farah Shaikh"];
export const enComments = [
  "Finally! I have been waiting for this line for years.",
  "Useful update, thanks for the clear timings.",
  "Would be great to see a follow-up on parking near the stations.",
  "Brilliant reporting, as always.",
];
