// Selects the active business profile. Set NEXT_PUBLIC_BUSINESS_PROFILE in the
// environment (NEXT_PUBLIC_ so it's available on both server and client) to one
// of: "electrician" | "plumber" | "braiding" | "barber" | "salon". Defaults to electrician.
//
// Per-client deploys just set this env var — no code change to re-skin.
import * as electrician from "./profiles/electrician";
import * as plumber from "./profiles/plumber";
import * as braiding from "./profiles/braiding";
import * as barber from "./profiles/barber";
import * as salon from "./profiles/salon";

const profiles = { electrician, plumber, braiding, barber, salon };

const key = (process.env.NEXT_PUBLIC_BUSINESS_PROFILE ?? "electrician") as keyof typeof profiles;
const active = profiles[key] ?? electrician;

export const ui = active.ui;
export const business = active.business;
