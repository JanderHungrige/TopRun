// The COMMAND campaign's radio (doc 176): Major Brennan briefs and calls the objectives, Captain Ortega warns and talks a
// defence through. Same {placeholders} in every variant; German in lines-command-de.ts. Nested in lines-steppe-en.ts.
export const COMMAND_LINES_EN = {
  'cmd.open.adm': ["{callsign}, the Fleet has put a ground force down on the desert world. Alien bands are raiding our outposts there. I need a commander on the ground — and that's you."],
  'cmd.open.major': ["Major Brennan, ground forces. This is your command post. Tell me how hard you want it, then we start small: a base in the sand."],
  'cmd.go.c1m1': ["Welcome to the sand, {callsign}. Engineers first: a generator, then a barracks. I'll be on the radio."],
  'cmd.go.c1m2': ["Ortega here. They come through the two gaps in the ridge. Wall them in, MG nests behind the sandbags — and keep your head down."],
  'cmd.go.c1m3': ["Fuel vents right by the base, {callsign}. Pumps on them, then the depot. Tanks don't run on hope."],
  'cmd.go.c1m4': ["Their home ground. Watch the war-cry meter up top — when it fills, they storm. Hit the ringleaders and the cry dies down."],
  'cmd.go.c1m5': ["Salt flats ahead. Those shields heal if you let them breathe. Send the buggy ahead and light them up with a flare."],
  'cmd.go.c1m6': ["This is it, {callsign}. The gate behind their lines brings their fallen back. Knock it down and it's over."],
  'cmd.goal': ["Objective done. On to the next one.", "That's one off the list. Keep going.", "Good work — next objective."],
  'cmd.contact': ["Contact! Enemy near the base.", "Hostiles closing on the base — get your squads up front!"],
  'cmd.hq': ["The HQ is taking a beating! Pull something back!", "HQ under heavy fire — defend it, or we lose the base!"],
  'cmd.half': ["Halfway there. {min} more minutes, then the convoy arrives."],
  'cmd.last': ["One more minute! The convoy is in sight — hold!"],
  'cmd.ringleader': ["A ringleader runs with that pack. Take it down and the war cry falters."],
  'cmd.won': ["Mission accomplished, {callsign}! Fine work.", "That's a win, {callsign}. Bring them home."],
  'cmd.lost': ["We lost the base. Regroup, {callsign} — we go again.", "Pull out, {callsign}! We'll be back, and better prepared."],
  'cmd.back': ["Welcome back, {callsign}. The fight goes on where you left it."],
} as const satisfies Record<string, readonly string[]>;
