import type { Scene } from './scene';
import { gsm } from './gsm';
import { fiveG, lte, umts } from './mobile';
import { stp, stpVariants, vtp, vtpModes, wan } from './networks';
import { describeNetwork } from './descriptions';
import { vlans, etherchannel } from './switching';
import { hsrp, routing } from './routing';
import { acl, qos } from './policy';
import { lan, evolution } from './design';

/** Network lesson scenes, kept independent from the interactive map renderer. */
export const maps: Record<string, Scene[]> = {
  '2g': gsm,
  '3g': umts,
  '4g': lte,
  '5g': fiveG,
  'dn-stp': stp,
  'stp-variants': stpVariants,
  vtp,
  'vtp-variants': vtpModes,
  wan,
  vlans: describeNetwork('vlans', vlans),
  etherchannel: describeNetwork('etherchannel', etherchannel),
  hsrp: describeNetwork('hsrp', hsrp),
  routing: describeNetwork('routing', routing),
  acl: describeNetwork('acl', acl),
  qos: describeNetwork('qos', qos),
  lan: describeNetwork('lan', lan),
  evolution: describeNetwork('evolution', evolution),
};
