import mongoose from 'mongoose';

const profileSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true, index: true }, // Links to Better Auth user.id
    emailHash: { type: String, unique: true, sparse: true }, // Ready for Phase 2 mutual-friend graph

    // Basic Info
    name: { type: String, required: true },
    dob: { type: Date, required: true },
    gender: { type: String, enum: ['MAN', 'WOMAN', 'NON_BINARY'], required: true },
    onboardingComplete: { type: Boolean, default: false },

    // Location (GeoJSON format required for MongoDB distance math)
    // IMPORTANT: MongoDB always stores [longitude, latitude] — longitude FIRST!
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], default: [0, 0] }, // [lng, lat]
      displayName: { type: String, trim: true }, // e.g., "Indiranagar, Bengaluru"
      neighborhood: { type: String, trim: true },
      city: { type: String, trim: true },
      country: { type: String, trim: true },
    },

    // Optional Work Details -> renders as "{jobTitle} at {company}"
    work: {
      jobTitle: { type: String, trim: true, maxlength: 80 },
      company: { type: String, trim: true, maxlength: 80 },
      isVisible: { type: Boolean, default: true },
    },

    // Optional Education Details -> renders as "{degreeTitle} at {institution}"
    education: {
      degreeTitle: { type: String, trim: true, maxlength: 80 },
      institution: { type: String, trim: true, maxlength: 100 },
      highestDegreeLevel: {
        type: String,
        enum: ['HIGH_SCHOOL', 'UNDERGRAD', 'POSTGRAD', 'DOCTORATE', 'OTHER', 'NONE'],
        default: 'NONE',
      },
      isVisible: { type: Boolean, default: true },
    },

    // Structured Vitals (Used for Free Filtering)
    vitals: {
      heightCm: Number,
      datingIntention: {
        type: String,
        enum: ['LONG_TERM', 'LONG_TERM_OPEN', 'SHORT_TERM_OPEN', 'SHORT_TERM', 'FIGURING_OUT'],
      },
      familyPlans: { type: String, enum: ['WANTS_KIDS', 'NO_KIDS', 'OPEN', 'NOT_SURE'] },
      drinking: { type: String, enum: ['YES', 'SOMETIMES', 'NO'] },
      smoking: { type: String, enum: ['YES', 'SOMETIMES', 'NO'] },
      hometown: String,
      ethnicity: String,
      religion: String,
      politics: String,
    },

    // Optional Voice Prompt
    voicePrompt: {
      question: String,
      audioUrl: String,
      publicId: String,
      durationSec: { type: Number, default: 18 },
    },

    // Fields the user toggled off from public profile visibility
    hiddenFields: [String],

    // Embedded Media (Max 6 items - each gets its own _id so users can like a specific photo)
    media: [
      {
        url: { type: String, required: true },
        publicId: String, // Cloudinary/R2 ID for deletion
        mediaType: { type: String, enum: ['IMAGE', 'VIDEO'], default: 'IMAGE' },
        position: Number,
      },
    ],

    // Embedded Prompts (Max 3 items - each gets its own _id so users can like a specific prompt)
    prompts: [
      {
        question: { type: String, required: true },
        answer: { type: String, required: true },
        position: Number,
      },
    ],

    // FREE Preferences & Dealbreakers
    preferences: {
      seekingGenders: [{ type: String, enum: ['MAN', 'WOMAN', 'NON_BINARY','ALL'] }],
      minAge: { type: Number, default: 18 },
      maxAge: { type: Number, default: 60 },
      maxDistanceKm: { type: Number, default: 50 },
      minHeightCm: Number,
      maxHeightCm: Number,
      datingIntentions: [String],
      familyPlans: [String],
      drinking: [String],
      smoking: [String],
      educationLevels: [
        {
          type: String,
          enum: ['HIGH_SCHOOL', 'UNDERGRAD', 'POSTGRAD', 'DOCTORATE', 'OTHER'],
        },
      ],
      ethnicities: [String],
      religions: [String],

      // If true = strict filter (hide anyone who doesn't match).
      // If false = soft preference (show them lower in the feed).
      dealbreakers: {
        distance: { type: Boolean, default: true },
        age: { type: Boolean, default: true },
        datingIntention: { type: Boolean, default: true },
        height: { type: Boolean, default: false },
        familyPlans: { type: Boolean, default: false },
        drinking: { type: Boolean, default: false },
        smoking: { type: Boolean, default: false },
        education: { type: Boolean, default: false },
        ethnicity: { type: Boolean, default: false },
        religion: { type: Boolean, default: false },
      },
    },

    // Temporary discovery filters (separate from permanent preferences)
    feedFilters: {
      newHere: { type: Boolean, default: false },
      activeToday: { type: Boolean, default: false },
    },

    lastActiveAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// CRITICAL INDEXES for fast feed queries
profileSchema.index({ location: '2dsphere' });
profileSchema.index({ gender: 1, onboardingComplete: 1, lastActiveAt: -1 });

const Profile = mongoose.model('Profile', profileSchema);

export default Profile;
