import 'dotenv/config';
import mongoose from 'mongoose';
import Profile from '../src/models/Profile.js';
import Interaction from '../src/models/Interaction.js';

const dobForAge = (age) => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - age);
  d.setMonth(Math.floor(Math.random() * 12));
  d.setDate(Math.floor(Math.random() * 27) + 1);
  return d;
};

// Coordinates centered around Austin, TX [-97.7431, 30.2672] (GeoJSON: [lng, lat])
const SEED_PROFILES = [
  {
    userId: 'seed_user_01',
    name: 'Maya',
    age: 26,
    gender: 'WOMAN',
    seekingGenders: ['MAN', 'NON_BINARY'],
    coords: [-97.7431, 30.2672],
    neighborhood: 'Downtown',
    city: 'Austin',
    country: 'United States',
    work: { jobTitle: 'Architectural Designer', company: 'Lake|Flato', isVisible: true },
    education: {
      degreeTitle: 'M.Arch',
      institution: 'UT Austin',
      highestDegreeLevel: 'POSTGRAD',
      isVisible: true,
    },
    vitals: {
      heightCm: 168,
      datingIntention: 'LONG_TERM',
      familyPlans: 'OPEN',
      drinking: 'SOMETIMES',
      smoking: 'NO',
      hometown: 'Santa Fe',
      ethnicity: 'Hispanic / Latino',
      religion: 'Spiritual',
    },
    voicePrompt: {
      question: 'What a Sunday morning with me sounds like...',
      durationSec: 16,
    },
    photos: [
      'https://randomuser.me/api/portraits/women/44.jpg',
      'https://picsum.photos/id/42/800/1000',
      'https://picsum.photos/id/225/800/1000',
    ],
    prompts: [
      {
        question: 'My ideal Sunday looks like...',
        answer: 'Farmers market cold brew, sketching in Zilker Park, and handmade pasta at 7.',
      },
      {
        question: 'The way to win me over is...',
        answer: 'Send me an obscure song you think I will play three times in a row.',
      },
      {
        question: 'A non-negotiable for me is...',
        answer: 'Kindness to service workers and curiosity about the world.',
      },
    ],
  },
  {
    userId: 'seed_user_02',
    name: 'Liam',
    age: 29,
    gender: 'MAN',
    seekingGenders: ['WOMAN'],
    coords: [-97.752, 30.261],
    neighborhood: 'Zilker',
    city: 'Austin',
    country: 'United States',
    work: { jobTitle: 'Staff Software Engineer', company: 'Linear', isVisible: true },
    education: {
      degreeTitle: 'B.S. Computer Science',
      institution: 'University of Washington',
      highestDegreeLevel: 'UNDERGRAD',
      isVisible: true,
    },
    vitals: {
      heightCm: 183,
      datingIntention: 'LONG_TERM',
      familyPlans: 'WANTS_KIDS',
      drinking: 'SOMETIMES',
      smoking: 'NO',
      hometown: 'Seattle',
      ethnicity: 'White / Caucasian',
      religion: 'Agnostic',
    },
    photos: [
      'https://randomuser.me/api/portraits/men/32.jpg',
      'https://picsum.photos/id/177/800/1000',
      'https://picsum.photos/id/338/800/1000',
    ],
    prompts: [
      {
        question: 'I geek out on...',
        answer: 'Pour-over coffee ratios, mechanical keyboards, and mid-century jazz records.',
      },
      {
        question: 'Together, we could...',
        answer: 'Argue over which taco truck has the best salsa verde.',
      },
      {
        question: 'My simple pleasures...',
        answer: 'Morning runs around Lady Bird Lake before the city wakes up.',
      },
    ],
  },
  {
    userId: 'seed_user_03',
    name: 'Priya',
    age: 27,
    gender: 'WOMAN',
    seekingGenders: ['MAN'],
    coords: [-97.729, 30.274],
    neighborhood: 'East Austin',
    city: 'Austin',
    country: 'United States',
    work: { jobTitle: 'Pediatric Resident', company: "Dell Children's", isVisible: true },
    education: {
      degreeTitle: 'M.D.',
      institution: 'Northwestern Feinberg',
      highestDegreeLevel: 'DOCTORATE',
      isVisible: true,
    },
    vitals: {
      heightCm: 163,
      datingIntention: 'LONG_TERM_OPEN',
      familyPlans: 'OPEN',
      drinking: 'SOMETIMES',
      smoking: 'NO',
      hometown: 'Chicago',
      ethnicity: 'South Asian',
      religion: 'Hindu',
    },
    voicePrompt: {
      question: 'The hill I will gladly die on...',
      durationSec: 21,
    },
    photos: [
      'https://randomuser.me/api/portraits/women/68.jpg',
      'https://picsum.photos/id/292/800/1000',
      'https://picsum.photos/id/433/800/1000',
    ],
    prompts: [
      {
        question: 'My most controversial opinion is...',
        answer: 'Pineapple on pizza is actually fine if there are pickled jalapeños too.',
      },
      {
        question: 'The hallmark of a good relationship is...',
        answer: 'Being able to sit in comfortable silence after a long shift.',
      },
      {
        question: 'First round is on me if...',
        answer: 'You beat me at trivia without checking your phone.',
      },
    ],
  },
  {
    userId: 'seed_user_04',
    name: 'Noah',
    age: 31,
    gender: 'MAN',
    seekingGenders: ['WOMAN', 'NON_BINARY'],
    coords: [-97.761, 30.249],
    neighborhood: 'South Congress',
    city: 'Austin',
    country: 'United States',
    work: { jobTitle: 'Documentary Filmmaker', company: '', isVisible: true },
    education: {
      degreeTitle: 'B.A. Film Studies',
      institution: 'Reed College',
      highestDegreeLevel: 'UNDERGRAD',
      isVisible: true,
    },
    vitals: {
      heightCm: 179,
      datingIntention: 'LONG_TERM',
      familyPlans: 'NO_KIDS',
      drinking: 'NO',
      smoking: 'NO',
      hometown: 'Portland',
      ethnicity: 'White / Caucasian',
      religion: 'Atheist',
    },
    photos: [
      'https://randomuser.me/api/portraits/men/45.jpg',
      'https://picsum.photos/id/250/800/1000',
      'https://picsum.photos/id/366/800/1000',
    ],
    prompts: [
      {
        question: 'Best travel story...',
        answer: 'Missed the last ferry in Crete and got adopted by a family running an olive grove.',
      },
      {
        question: 'I’m looking for someone who...',
        answer: 'Still buys physical books and loves weird independent cinema.',
      },
      {
        question: 'My comfort movie or show...',
        answer: 'Before Sunrise on a rainy evening.',
      },
    ],
  },
  {
    userId: 'seed_user_05',
    name: 'Elena',
    age: 25,
    gender: 'WOMAN',
    seekingGenders: ['MAN', 'WOMAN'],
    coords: [-97.738, 30.289],
    neighborhood: 'Hyde Park',
    city: 'Austin',
    country: 'United States',
    work: { jobTitle: 'Ceramicist & Teacher', company: 'East Side Clay', isVisible: true },
    education: {
      degreeTitle: 'B.F.A.',
      institution: 'CU Boulder',
      highestDegreeLevel: 'UNDERGRAD',
      isVisible: true,
    },
    vitals: {
      heightCm: 171,
      datingIntention: 'FIGURING_OUT',
      familyPlans: 'NOT_SURE',
      drinking: 'YES',
      smoking: 'SOMETIMES',
      hometown: 'Denver',
      ethnicity: 'White / Caucasian',
      religion: 'Spiritual',
    },
    photos: [
      'https://randomuser.me/api/portraits/women/21.jpg',
      'https://picsum.photos/id/312/800/1000',
      'https://picsum.photos/id/429/800/1000',
    ],
    prompts: [
      {
        question: 'Unusual skills...',
        answer: 'I can throw a matching set of espresso cups blindfolded.',
      },
      {
        question: 'Let’s debate this topic...',
        answer: 'Best era of indie music: 2007 or 2013.',
      },
      {
        question: 'What I order for the table...',
        answer: 'Warm olives, burrata, and whatever the waiter recommends without hesitation.',
      },
    ],
  },
  {
    userId: 'seed_user_06',
    name: 'Mateo',
    age: 28,
    gender: 'MAN',
    seekingGenders: ['WOMAN'],
    coords: [-97.721, 30.258],
    neighborhood: 'Holly',
    city: 'Austin',
    country: 'United States',
    work: { jobTitle: 'Urban Planner', company: 'City of Austin', isVisible: true },
    education: {
      degreeTitle: 'M.U.P.',
      institution: 'Texas A&M',
      highestDegreeLevel: 'POSTGRAD',
      isVisible: true,
    },
    vitals: {
      heightCm: 180,
      datingIntention: 'LONG_TERM_OPEN',
      familyPlans: 'WANTS_KIDS',
      drinking: 'SOMETIMES',
      smoking: 'NO',
      hometown: 'San Antonio',
      ethnicity: 'Hispanic / Latino',
      religion: 'Catholic',
    },
    photos: [
      'https://randomuser.me/api/portraits/men/61.jpg',
      'https://picsum.photos/id/103/800/1000',
      'https://picsum.photos/id/164/800/1000',
    ],
    prompts: [
      {
        question: 'I go crazy for...',
        answer: 'Bikeable neighborhoods, live brass bands, and fresh sourdough.',
      },
      {
        question: 'My friends would describe me as...',
        answer: 'The person who always brings an extra jacket and a disposable camera.',
      },
      {
        question: 'On my bucket list this year...',
        answer: 'Learn salsa properly instead of improvising on beats 2 and 4.',
      },
    ],
  },
  {
    userId: 'seed_user_07',
    name: 'Sora',
    age: 27,
    gender: 'NON_BINARY',
    seekingGenders: ['ALL'],
    coords: [-97.749, 30.281],
    neighborhood: 'North Loop',
    city: 'Austin',
    country: 'United States',
    work: { jobTitle: 'Sound Designer', company: 'Fieldwork Audio', isVisible: true },
    education: {
      degreeTitle: 'B.M.',
      institution: 'USC Thornton',
      highestDegreeLevel: 'UNDERGRAD',
      isVisible: true,
    },
    vitals: {
      heightCm: 173,
      datingIntention: 'LONG_TERM',
      familyPlans: 'NO_KIDS',
      drinking: 'SOMETIMES',
      smoking: 'NO',
      hometown: 'Los Angeles',
      ethnicity: 'Asian',
      religion: 'Buddhist',
    },
    photos: [
      'https://randomuser.me/api/portraits/women/79.jpg',
      'https://picsum.photos/id/39/800/1000',
      'https://picsum.photos/id/96/800/1000',
    ],
    prompts: [
      {
        question: 'Two truths and a lie...',
        answer: 'I recorded rain in Kyoto, I have never broken a bone, I hate cilantro.',
      },
      {
        question: 'A boundary of mine is...',
        answer: 'No checking work Slack after 8pm when we are cooking dinner.',
      },
      {
        question: 'My love language is...',
        answer: 'Making you a playlist for your morning commute.',
      },
    ],
  },
  {
    userId: 'seed_user_08',
    name: 'Devon',
    age: 30,
    gender: 'MAN',
    seekingGenders: ['WOMAN'],
    coords: [-97.768, 30.273],
    neighborhood: 'Clarksville',
    city: 'Austin',
    country: 'United States',
    work: { jobTitle: 'Product Manager', company: 'Stripe', isVisible: true },
    education: {
      degreeTitle: 'MBA',
      institution: 'Emory Goizueta',
      highestDegreeLevel: 'POSTGRAD',
      isVisible: true,
    },
    vitals: {
      heightCm: 186,
      datingIntention: 'LONG_TERM',
      familyPlans: 'WANTS_KIDS',
      drinking: 'SOMETIMES',
      smoking: 'NO',
      hometown: 'Atlanta',
      ethnicity: 'Black / African Descent',
      religion: 'Christian',
    },
    photos: [
      'https://randomuser.me/api/portraits/men/75.jpg',
      'https://picsum.photos/id/180/800/1000',
      'https://picsum.photos/id/274/800/1000',
    ],
    prompts: [
      {
        question: 'Biggest green flag...',
        answer: 'Someone who gets genuinely excited talking about what they are building.',
      },
      {
        question: 'My go-to karaoke song...',
        answer: 'September by Earth, Wind & Fire — non-negotiable.',
      },
      {
        question: 'Together, we could...',
        answer: 'Host dinner parties where everybody leaves with leftovers.',
      },
    ],
  },
  {
    userId: 'seed_user_09',
    name: 'Clara',
    age: 24,
    gender: 'WOMAN',
    seekingGenders: ['MAN'],
    coords: [-97.734, 30.252],
    neighborhood: 'Travis Heights',
    city: 'Austin',
    country: 'United States',
    work: { jobTitle: 'Bookstore Buyer', company: 'BookPeople', isVisible: true },
    education: {
      degreeTitle: 'B.A. Literature',
      institution: 'Vanderbilt University',
      highestDegreeLevel: 'UNDERGRAD',
      isVisible: true,
    },
    vitals: {
      heightCm: 165,
      datingIntention: 'SHORT_TERM_OPEN',
      familyPlans: 'NOT_SURE',
      drinking: 'SOMETIMES',
      smoking: 'NO',
      hometown: 'Nashville',
      ethnicity: 'White / Caucasian',
      religion: 'Agnostic',
    },
    photos: [
      'https://randomuser.me/api/portraits/women/17.jpg',
      'https://picsum.photos/id/24/800/1000',
      'https://picsum.photos/id/106/800/1000',
    ],
    prompts: [
      {
        question: 'You should leave a comment if...',
        answer: 'You have a strong opinion about which translation of The Odyssey is best.',
      },
      {
        question: 'Worst idea I’ve ever had...',
        answer: 'Adopting a foster greyhound the week before moving apartments.',
      },
      {
        question: 'My simple pleasures...',
        answer: 'Rain on a tin roof and buttered toast at midnight.',
      },
    ],
  },
  {
    userId: 'seed_user_10',
    name: 'Tariq',
    age: 32,
    gender: 'MAN',
    seekingGenders: ['WOMAN'],
    coords: [-97.715, 30.269],
    neighborhood: 'Mueller',
    city: 'Austin',
    country: 'United States',
    work: { jobTitle: 'Civil Engineer', company: 'Arup', isVisible: true },
    education: {
      degreeTitle: 'M.S. Structural Engineering',
      institution: 'Rice University',
      highestDegreeLevel: 'POSTGRAD',
      isVisible: true,
    },
    vitals: {
      heightCm: 177,
      datingIntention: 'LONG_TERM',
      familyPlans: 'WANTS_KIDS',
      drinking: 'NO',
      smoking: 'NO',
      hometown: 'Houston',
      ethnicity: 'Middle Eastern',
      religion: 'Muslim',
    },
    photos: [
      'https://randomuser.me/api/portraits/men/22.jpg',
      'https://picsum.photos/id/145/800/1000',
      'https://picsum.photos/id/259/800/1000',
    ],
    prompts: [
      {
        question: 'My greatest strength...',
        answer: 'Stay calm when flights get delayed and always know the best bakery nearby.',
      },
      {
        question: 'A random fact I love is...',
        answer: 'Sea otters hold hands while sleeping so they do not drift apart.',
      },
      {
        question: 'I’ll brag about you to my friends if...',
        answer: 'You actually enjoy cooking together on a Wednesday night.',
      },
    ],
  },
  {
    userId: 'seed_user_11',
    name: 'Hana',
    age: 28,
    gender: 'WOMAN',
    seekingGenders: ['MAN', 'NON_BINARY'],
    coords: [-97.756, 30.295],
    neighborhood: 'Rosedale',
    city: 'Austin',
    country: 'United States',
    work: { jobTitle: 'UX Researcher', company: 'Notion', isVisible: true },
    education: {
      degreeTitle: 'M.S. HCI',
      institution: 'Tufts University',
      highestDegreeLevel: 'POSTGRAD',
      isVisible: true,
    },
    vitals: {
      heightCm: 162,
      datingIntention: 'LONG_TERM',
      familyPlans: 'OPEN',
      drinking: 'SOMETIMES',
      smoking: 'NO',
      hometown: 'Boston',
      ethnicity: 'Asian',
      religion: 'Atheist',
    },
    photos: [
      'https://randomuser.me/api/portraits/women/63.jpg',
      'https://picsum.photos/id/299/800/1000',
      'https://picsum.photos/id/342/800/1000',
    ],
    prompts: [
      {
        question: 'Weirdly attracted to...',
        answer: 'People who read the plaque at museums instead of rushing past.',
      },
      {
        question: 'I’m weirdly good at...',
        answer: 'Parallel parking in one smooth move.',
      },
      {
        question: 'My ideal Sunday looks like...',
        answer: 'Bouldering at 10, ramen at 1, and zero alarms set for Monday.',
      },
    ],
  },
  {
    userId: 'seed_user_12',
    name: 'Julian',
    age: 29,
    gender: 'MAN',
    seekingGenders: ['MAN', 'NON_BINARY'],
    coords: [-97.741, 30.264],
    neighborhood: 'Rainey Street',
    city: 'Austin',
    country: 'United States',
    work: { jobTitle: 'Creative Director', company: 'Atelier Studio', isVisible: true },
    education: {
      degreeTitle: 'B.Des',
      institution: 'RISD',
      highestDegreeLevel: 'UNDERGRAD',
      isVisible: true,
    },
    vitals: {
      heightCm: 181,
      datingIntention: 'LONG_TERM_OPEN',
      familyPlans: 'OPEN',
      drinking: 'SOMETIMES',
      smoking: 'NO',
      hometown: 'Miami',
      ethnicity: 'Hispanic / Latino',
      religion: 'Spiritual',
    },
    photos: [
      'https://randomuser.me/api/portraits/men/18.jpg',
      'https://picsum.photos/id/201/800/1000',
      'https://picsum.photos/id/287/800/1000',
    ],
    prompts: [
      {
        question: 'The way to win me over is...',
        answer: 'Be effortlessly funny without trying to perform.',
      },
      {
        question: 'Best travel story...',
        answer: 'Took a sleeper train across Vietnam and made friends for life over instant noodles.',
      },
      {
        question: 'My comfort movie or show...',
        answer: 'In the Mood for Love.',
      },
    ],
  },
  {
    userId: 'seed_user_13',
    name: 'Nora',
    age: 33,
    gender: 'WOMAN',
    seekingGenders: ['MAN'],
    coords: [-97.775, 30.283],
    neighborhood: 'Tarrytown',
    city: 'Austin',
    country: 'United States',
    work: { jobTitle: 'Environmental Attorney', company: 'Earthjustice', isVisible: true },
    education: {
      degreeTitle: 'J.D.',
      institution: 'University of Michigan',
      highestDegreeLevel: 'DOCTORATE',
      isVisible: true,
    },
    vitals: {
      heightCm: 170,
      datingIntention: 'LONG_TERM',
      familyPlans: 'WANTS_KIDS',
      drinking: 'NO',
      smoking: 'NO',
      hometown: 'Minneapolis',
      ethnicity: 'White / Caucasian',
      religion: 'Jewish',
    },
    photos: [
      'https://randomuser.me/api/portraits/women/33.jpg',
      'https://picsum.photos/id/119/800/1000',
      'https://picsum.photos/id/152/800/1000',
    ],
    prompts: [
      {
        question: 'A non-negotiable for me is...',
        answer: 'Honest communication even when a conversation feels awkward.',
      },
      {
        question: 'What I order for the table...',
        answer: 'Crispy artichokes and sparkling water with extra lime.',
      },
      {
        question: 'On my bucket list this year...',
        answer: 'Paddleboarding the whole length of Lake Austin at sunrise.',
      },
    ],
  },
  {
    userId: 'seed_user_14',
    name: 'Kai',
    age: 26,
    gender: 'NON_BINARY',
    seekingGenders: ['ALL'],
    coords: [-97.726, 30.262],
    neighborhood: 'East Cesar Chavez',
    city: 'Austin',
    country: 'United States',
    work: { jobTitle: 'Botanical Stylist', company: 'Frond & Fern', isVisible: true },
    education: {
      degreeTitle: '',
      institution: '',
      highestDegreeLevel: 'OTHER',
      isVisible: false,
    },
    vitals: {
      heightCm: 175,
      datingIntention: 'SHORT_TERM_OPEN',
      familyPlans: 'NO_KIDS',
      drinking: 'SOMETIMES',
      smoking: 'SOMETIMES',
      hometown: 'San Diego',
      ethnicity: 'Pacific Islander',
      religion: 'Spiritual',
    },
    photos: [
      'https://randomuser.me/api/portraits/men/52.jpg',
      'https://picsum.photos/id/108/800/1000',
      'https://picsum.photos/id/129/800/1000',
    ],
    prompts: [
      {
        question: 'I geek out on...',
        answer: 'Rare monstera variegation and natural wine bars with vinyl DJs.',
      },
      {
        question: 'First round is on me if...',
        answer: 'You can keep a basil plant alive for more than six months.',
      },
      {
        question: 'My simple pleasures...',
        answer: 'Late-night thrift runs and iced matcha.',
      },
    ],
  },
  {
    userId: 'seed_user_15',
    name: 'Amara',
    age: 27,
    gender: 'WOMAN',
    seekingGenders: ['MAN'],
    coords: [-97.745, 30.244],
    neighborhood: 'Bouldin Creek',
    city: 'Austin',
    country: 'United States',
    work: { jobTitle: 'Clinical Psychologist', company: 'Private Practice', isVisible: true },
    education: {
      degreeTitle: 'Ph.D.',
      institution: 'Howard University',
      highestDegreeLevel: 'DOCTORATE',
      isVisible: true,
    },
    vitals: {
      heightCm: 169,
      datingIntention: 'LONG_TERM',
      familyPlans: 'OPEN',
      drinking: 'SOMETIMES',
      smoking: 'NO',
      hometown: 'Washington, D.C.',
      ethnicity: 'Black / African Descent',
      religion: 'Christian',
    },
    voicePrompt: {
      question: 'My best travel story in 20 seconds...',
      durationSec: 19,
    },
    photos: [
      'https://randomuser.me/api/portraits/women/55.jpg',
      'https://picsum.photos/id/325/800/1000',
      'https://picsum.photos/id/367/800/1000',
    ],
    prompts: [
      {
        question: 'The hallmark of a good relationship is...',
        answer: 'Laughing in the middle of a serious disagreement because you realize you are on the same team.',
      },
      {
        question: 'Together, we could...',
        answer: 'Try every Ethiopian restaurant in town and rate the injera.',
      },
      {
        question: 'You should leave a comment if...',
        answer: 'You actually mean it when you say you love deep conversations.',
      },
    ],
  },
];

const seed = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is missing in backend/.env');
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB for seeding...');

  for (const item of SEED_PROFILES) {
    await Profile.findOneAndUpdate(
      { userId: item.userId },
      {
        $set: {
          userId: item.userId,
          name: item.name,
          dob: dobForAge(item.age),
          gender: item.gender,
          onboardingComplete: true,
          location: {
            type: 'Point',
            coordinates: item.coords,
            displayName: `${item.neighborhood}, ${item.city}`,
            neighborhood: item.neighborhood,
            city: item.city,
            country: item.country,
          },
          work: item.work,
          education: item.education,
          vitals: item.vitals,
          voicePrompt: item.voicePrompt || undefined,
          media: item.photos.map((url, idx) => ({
            url,
            mediaType: 'IMAGE',
            position: idx,
          })),
          prompts: item.prompts.map((p, idx) => ({
            question: p.question,
            answer: p.answer,
            position: idx,
          })),
          preferences: {
            seekingGenders: item.seekingGenders,
            minAge: 22,
            maxAge: 38,
            maxDistanceKm: 50,
          },
          lastActiveAt: new Date(Date.now() - Math.floor(Math.random() * 12) * 3600 * 1000),
        },
      },
      { upsert: true, returnDocument: 'after' }
    );
  }

  console.log(`Seeded ${SEED_PROFILES.length} realistic profiles.`);

  const explicitTarget = process.env.SEED_TARGET_USER_ID;
  const realUsers = explicitTarget
    ? [{ userId: explicitTarget }]
    : await Profile.find({ userId: { $not: /^seed_user_/ } })
        .select('userId prompts media')
        .lean();

  const targets = realUsers.length > 0 ? realUsers : [{ userId: 'seed_demo_viewer' }];

  const sampleLikes = [
    {
      actorId: 'seed_user_01',
      targetItemType: 'PROMPT',
      comment: 'Cold brew + handmade pasta is an undefeated Sunday plan.',
    },
    {
      actorId: 'seed_user_03',
      targetItemType: 'MEDIA',
      comment: 'Great smile in your first photo — what city was this taken in?',
    },
    {
      actorId: 'seed_user_08',
      targetItemType: 'PROMPT',
      comment: 'Okay I definitely need to hear your take on this over coffee.',
    },
    {
      actorId: 'seed_user_15',
      targetItemType: 'MEDIA',
      comment: 'Love the lighting here!',
    },
  ];

  for (const target of targets) {
    for (const sample of sampleLikes) {
      if (sample.actorId === target.userId) continue;

      let targetItemId;
      if (sample.targetItemType === 'PROMPT' && target.prompts?.[0]?._id) {
        targetItemId = target.prompts[0]._id;
      } else if (sample.targetItemType === 'MEDIA' && target.media?.[0]?._id) {
        targetItemId = target.media[0]._id;
      }

      await Interaction.findOneAndUpdate(
        { actorId: sample.actorId, targetId: target.userId },
        {
          $setOnInsert: {
            actorId: sample.actorId,
            targetId: target.userId,
            action: 'LIKE',
            targetItemType: sample.targetItemType,
            targetItemId,
            comment: sample.comment,
            status: 'PENDING',
          },
        },
        { upsert: true }
      );
    }
  }

  console.log(
    `Sample incoming likes seeded for: ${targets.map((t) => t.userId).join(', ')}`
  );

  await mongoose.disconnect();
};

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
