// Active business config. The actual values live in the selected profile under
// lib/profiles/ (see lib/active-profile.ts). Types come from config-types.
// Existing imports of `business` and the config types from this path still work.
export { business } from "./active-profile";
export type {
  BusinessConfig,
  Service,
  DayHours,
  Domain,
  PriceItem,
  UiConfig,
} from "./config-types";
