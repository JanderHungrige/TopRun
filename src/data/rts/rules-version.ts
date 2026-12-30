// The version of the Ground Command's rules (doc 231). A mission left half-way is replayed from its orders, so it only
// fits the rules it was played under: raise this with every change to the simulation or its tables (src/game/rts,
// src/data/rts), and a play saved before starts anew.
export const RULES_VERSION = 3;
