/**
 * Curated, original topic-based Guided Study Plans.
 *
 * Every plan day anchors on a real verse from the 700-verse corpus and pairs
 * it with a clear explanation, a practical daily takeaway, and a journaling
 * reflection prompt. First plan is always free; full catalog supports Premium.
 */

export type StudyPlanDay = {
  day: number;
  title: string;
  verseRef: string;
  explanation: string;
  practice: string;
  prompt: string;
};

export type StudyPlan = {
  id: string;
  title: string;
  subtitle: string;
  icon: 'leaf-outline' | 'compass-outline' | 'flash-outline' | 'heart-outline' | 'water-outline' | 'shield-outline';
  tag: string;
  isFree: boolean;
  days: StudyPlanDay[];
};

export const STUDY_PLANS: StudyPlan[] = [
  {
    id: 'calm-anxiety',
    title: 'Calm in Anxiety & Overthinking',
    subtitle: 'Steady the mind when outcomes feel uncertain and thoughts spiral.',
    icon: 'leaf-outline',
    tag: '7 days · Free',
    isFree: true,
    days: [
      {
        day: 1,
        title: 'Release the Outcome',
        verseRef: '2.47',
        explanation:
          'Anxiety lives in the gap between effort and result. Krishna draws a clean boundary: your energy belongs to the action in front of you, never to worrying over how the future will judge it.',
        practice: 'Pick one task you have been delaying today. Commit 20 focused minutes to the work itself without checking metrics or reactions.',
        prompt: 'What outcome am I gripping tightly right now that is outside my direct control?',
      },
      {
        day: 2,
        title: 'Stay Even in Highs and Lows',
        verseRef: '2.14',
        explanation:
          'Difficult feelings arrive and pass like changing seasons. Seeing discomfort as temporary rather than permanent lowers the emotional alarm.',
        practice: 'The next time frustration spikes today, pause for three slow breaths and silently label it: "passing weather."',
        prompt: 'Which discomfort from last year once felt permanent, yet eventually passed?',
      },
      {
        day: 3,
        title: 'Lift Yourself by Yourself',
        verseRef: '6.5',
        explanation:
          'Your mind can act as your closest ally or your toughest critic. Self-respect is built by noticing harsh inner commentary and replacing it with steady coaching.',
        practice: 'Rewrite one self-critical thought today in the voice you would use for a close friend.',
        prompt: 'How has my inner voice been acting as a critic instead of a friend lately?',
      },
      {
        day: 4,
        title: 'Train the Restless Mind',
        verseRef: '6.35',
        explanation:
          'Even disciplined Arjuna admits the mind feels restless as the wind. Krishna does not shame him — he offers two practical tools: steady repetition and gentle letting go.',
        practice: 'Spend five quiet minutes tracking your breath. Every time a thought wanders, calmly return without frustration.',
        prompt: 'What single distraction pulls my mind off-center most often?',
      },
      {
        day: 5,
        title: 'Balance Without Extremes',
        verseRef: '6.17',
        explanation:
          'Mental exhaustion often comes from swinging between overwork and collapse. Balanced sleep, food, effort, and rest create the quiet soil where peace grows.',
        practice: 'Protect a hard cutoff time tonight for work and screens so your nervous system can unwind.',
        prompt: 'Which daily rhythm — sleep, meals, work, or rest — is furthest out of balance right now?',
      },
      {
        day: 6,
        title: 'Rest in Trust',
        verseRef: '9.22',
        explanation:
          'When you carry life with steadiness rather than panic, you stop fighting imagined battles alone. Trust turns constant bracing into quiet readiness.',
        practice: 'Write down one worry you cannot solve today and intentionally set it aside until tomorrow morning.',
        prompt: 'What would change today if I stopped rehearsing worst-case scenarios?',
      },
      {
        day: 7,
        title: 'Return to Stillness',
        verseRef: '18.66',
        explanation:
          'Overthinking ends when you finally lay down the burden of perfectionism and perfection-anxiety. Do not grieve what you could not force — move forward with a lighter heart.',
        practice: 'End the day by naming one thing you did honestly and letting the rest go without judgment.',
        prompt: 'What weight am I finally ready to put down at the end of this week?',
      },
    ],
  },
  {
    id: 'purpose-duty',
    title: 'Purpose, Duty & Career Clarity',
    subtitle: 'Find your true path instead of measuring life by someone else’s script.',
    icon: 'compass-outline',
    tag: '6 days · Pro',
    isFree: false,
    days: [
      {
        day: 1,
        title: 'Own Your Authentic Path',
        verseRef: '3.35',
        explanation:
          'Comparing yourself to another person’s calling leads to envy and hollow success. An honest, imperfect life aligned with your strengths outshines a polished imitation.',
        practice: 'Notice one moment of comparison today and shift attention back to the next concrete step on your own path.',
        prompt: 'Where am I borrowing someone else’s definition of success?',
      },
      {
        day: 2,
        title: 'Action Beats Avoidance',
        verseRef: '3.8',
        explanation:
          'Clarity comes through engaged action, not endless theorizing. Showing up faithfully builds momentum and reveals what truly matters.',
        practice: 'Take one small visible step on a meaningful project before checking social feeds.',
        prompt: 'What responsible action have I been postponing under the excuse of "waiting to feel ready"?',
      },
      {
        day: 3,
        title: 'See Stillness Inside Action',
        verseRef: '4.18',
        explanation:
          'Mastery is not frantic busyness. When ego steps out of the way, meaningful work feels clear, deliberate, and unhurried.',
        practice: 'Do one ordinary chore or work task today with complete presence and zero multitasking.',
        prompt: 'When does my work feel driven by pride or urgency instead of quiet craftsmanship?',
      },
      {
        day: 4,
        title: 'Offer Your Effort Upward',
        verseRef: '9.27',
        explanation:
          'Ordinary duties gain dignity when performed as an offering to something larger than personal applause.',
        practice: 'Before starting your main task today, silently dedicate the work to helping someone who will benefit from it.',
        prompt: 'Who genuinely benefits when I show up at my best in my daily work?',
      },
      {
        day: 5,
        title: 'Work in Harmony with Others',
        verseRef: '3.25',
        explanation:
          'Leadership and stewardship happen by example. People sense whether you work out of selfish grasping or steady care for the whole.',
        practice: 'Give sincere credit or encouragement to someone whose effort went unnoticed this week.',
        prompt: 'What example am I setting for the people watching how I handle pressure?',
      },
      {
        day: 6,
        title: 'Grow Through Your Natural Gifts',
        verseRef: '18.45',
        explanation:
          'Fulfillment does not require chasing a flashy title. Devotion to the craft right in front of you brings deep growth and lasting confidence.',
        practice: 'Identify one skill you already possess and invest 30 deliberate minutes refining it.',
        prompt: 'What work feels most natural to me when I am not trying to impress anyone?',
      },
    ],
  },
  {
    id: 'focus-discipline',
    title: 'Focus & Self-Discipline',
    subtitle: 'Replace scattered willpower with calm consistency and clear habits.',
    icon: 'flash-outline',
    tag: '5 days · Pro',
    isFree: false,
    days: [
      {
        day: 1,
        title: 'Steady Mind, Clear Direction',
        verseRef: '2.41',
        explanation:
          'Undecided minds scatter energy in a hundred directions. One clear priority beats ten half-finished ambitions.',
        practice: 'Choose exactly one non-negotiable priority for today and protect your first 60 minutes for it.',
        prompt: 'What are the scattered commitments diluting my focus right now?',
      },
      {
        day: 2,
        title: 'Watch the Chain of Desire',
        verseRef: '2.62',
        explanation:
          'Distraction starts quietly as repeated dwelling on a trigger. Catching the spark early is ten times easier than fighting a wildfire later.',
        practice: 'Move your single biggest phone distraction off your home screen for the next 24 hours.',
        prompt: 'What small habit loop usually derails my focus within five minutes?',
      },
      {
        day: 3,
        title: 'Quiet the Senses Gently',
        verseRef: '2.58',
        explanation:
          'Discipline is not white-knuckle suppression. Like a tortoise drawing its limbs inward, focus grows when you know when to close the tabs.',
        practice: 'Take a 10-minute silent walk or rest break today with zero headphones and zero screen.',
        prompt: 'Where do I mistake constant stimulation for real rest?',
      },
      {
        day: 4,
        title: 'Be Present at Your Center',
        verseRef: '6.26',
        explanation:
          'Notice how often the mind escapes into past regrets or future loops. Returning calmly — again and again — is the entire practice of concentration.',
        practice: 'During one conversation today, listen completely without drafting your reply early.',
        prompt: 'How many times did I catch my mind drifting today, and how kindly did I bring it back?',
      },
      {
        day: 5,
        title: 'Consistency Over Intensity',
        verseRef: '12.9',
        explanation:
          'Even if stillness feels out of reach today, steady daily practice carries you steadily forward.',
        practice: 'Keep your Gita reading streak alive tomorrow even if you only read one single verse.',
        prompt: 'What small daily habit can I reliably keep even on my hardest week?',
      },
    ],
  },
  {
    id: 'healing-grief',
    title: 'Healing from Grief & Loss',
    subtitle: 'Gentle perspectives on impermanence, memory, and quiet strength.',
    icon: 'heart-outline',
    tag: '5 days · Pro',
    isFree: false,
    days: [
      {
        day: 1,
        title: 'What Endures Beyond Change',
        verseRef: '2.13',
        explanation:
          'Just as life moves gently from childhood to youth to age, change does not erase the deeper continuity of what truly matters.',
        practice: 'Honor a cherished memory today by writing down one quiet lesson it taught you.',
        prompt: 'What lasting value or love remains alive in me even after change or loss?',
      },
      {
        day: 2,
        title: 'Time Flows Gently',
        verseRef: '2.22',
        explanation:
          'The Gita uses a tender metaphor: changing garments. Loss hurts deeply because love is real, yet the essence is never destroyed.',
        practice: 'Allow yourself honest sadness without rushing to pretend everything is fine.',
        prompt: 'What emotion have I been holding back that deserves quiet acknowledgment?',
      },
      {
        day: 3,
        title: 'Unshakeable Inner Core',
        verseRef: '2.23',
        explanation:
          'Grief touches the heart profoundly, yet your deepest self cannot be broken, burned, or erased by circumstance.',
        practice: 'Place one hand over your heart and take five steady breaths, noticing what stays calm beneath the pain.',
        prompt: 'Where have I surprised myself with quiet resilience in the past?',
      },
      {
        day: 4,
        title: 'Hold On to Steadiness',
        verseRef: '2.27',
        explanation:
          'Fighting the inevitability of change doubles the pain. Acceptance frees energy for gratitude, tenderness, and living fully now.',
        practice: 'Reach out to one person you care about today with a short message of appreciation.',
        prompt: 'Who in my life right now deserves to hear how much they mean to me?',
      },
      {
        day: 5,
        title: 'Walk Gently Forward',
        verseRef: '18.58',
        explanation:
          'Even in heavy chapters, you do not have to see the whole staircase. Steady presence carries you through the next single step.',
        practice: 'Choose one gentle act of care for your body today — water, sunlight, rest, or fresh air.',
        prompt: 'What single small step helps me feel supported tomorrow?',
      },
    ],
  },
  {
    id: 'inner-peace',
    title: 'Inner Peace & Equanimity',
    subtitle: 'Cultivate quiet steadiness that does not depend on perfect weather.',
    icon: 'water-outline',
    tag: '5 days · Pro',
    isFree: false,
    days: [
      {
        day: 1,
        title: 'The Ocean Remains Still',
        verseRef: '2.70',
        explanation:
          'Rivers constantly pour into the ocean, yet the ocean stays calm and full. Peace is not the absence of events — it is depth.',
        practice: 'Notice one incoming request or interruption today and let it land before reacting.',
        prompt: 'What situations pull me out of my depth fastest?',
      },
      {
        day: 2,
        title: 'Equal-Minded in Praise and Blame',
        verseRef: '12.18',
        explanation:
          'Riding every compliment high and crashing at every critique hands away your peace. Balance roots you inside.',
        practice: 'Treat both a compliment and a criticism today with simple, grounded gratitude.',
        prompt: 'Whose opinion currently holds too much power over my mood?',
      },
      {
        day: 3,
        title: 'Compassion Without Hostility',
        verseRef: '12.13',
        explanation:
          'The Gita’s picture of a deeply peaceful person begins with kindness, freedom from resentment, and quiet humility.',
        practice: 'Wish well silently to one person who recently irritated you.',
        prompt: 'What small grudge is quietly costing me my own peace of mind?',
      },
      {
        day: 4,
        title: 'Contentment With Enough',
        verseRef: '4.22',
        explanation:
          'Chasing "more" without pause keeps peace permanently deferred. Gratitude turns ordinary life into enough.',
        practice: 'Name three ordinary comforts you already have before sleeping tonight.',
        prompt: 'What does "enough" honestly look like for me in this season?',
      },
      {
        day: 5,
        title: 'No Peace Without Stillness',
        verseRef: '2.66',
        explanation:
          'Without quiet moments to settle the heart, even success feels hollow. Peace is practiced daily, not purchased later.',
        practice: 'Guard five silent minutes tomorrow morning before opening any app.',
        prompt: 'What simple morning habit leaves my mind clearest all day?',
      },
    ],
  },
  {
    id: 'leadership-balance',
    title: 'Leadership & Emotional Balance',
    subtitle: 'Lead teams, family, and yourself with calm clarity and integrity.',
    icon: 'shield-outline',
    tag: '5 days · Pro',
    isFree: false,
    days: [
      {
        day: 1,
        title: 'Skill in Action',
        verseRef: '2.50',
        explanation:
          'The Gita defines yoga simply as skillfulness in action — calm precision without panic, ego, or recklessness.',
        practice: 'Handle one tricky conversation today calmly, speaking fewer words with greater clarity.',
        prompt: 'Where could calm restraint make my leadership far more effective this week?',
      },
      {
        day: 2,
        title: 'Cool Under Friction',
        verseRef: '16.2',
        explanation:
          'Truthfulness, restraint from anger, gentleness, and fairness outlast intimidation every single time.',
        practice: 'Delay replying to one heated message by 30 minutes and draft a calm, constructive response.',
        prompt: 'Which virtue — patience, clarity, or fairness — do I want to lead with right now?',
      },
      {
        day: 3,
        title: 'Choose Speech Carefully',
        verseRef: '17.15',
        explanation:
          'Strong speech is honest, helpful, gentle, and well-timed. Words leave marks long after a meeting ends.',
        practice: 'Pause for two seconds before giving feedback today so your words are both true and kind.',
        prompt: 'When do I rush my words instead of speaking thoughtfully?',
      },
      {
        day: 4,
        title: 'Stay Grounded in Adversity',
        verseRef: '2.56',
        explanation:
          'People look to the steadiness of a leader when plans unravel. Unshakeable composure reassures everyone in the room.',
        practice: 'When something goes sideways today, ask first: "What is the cleanest next step?"',
        prompt: 'How do people around me feel when plans suddenly change?',
      },
      {
        day: 5,
        title: 'Serve the Whole',
        verseRef: '5.25',
        explanation:
          'The highest strength works for the welfare of everyone — never just narrow self-interest.',
        practice: 'Remove one small obstacle today for a teammate, friend, or family member.',
        prompt: 'How can my effort today make someone else’s day lighter?',
      },
    ],
  },
];

export function getStudyPlan(id: string | undefined): StudyPlan | undefined {
  return STUDY_PLANS.find((plan) => plan.id === id);
}
